// Loads what the phone app's operations return. Every query runs as the caller, so the
// database's own rules (who sees which tool, group or request) decide what comes back.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import type { PhoneRequest, PhoneTool } from "@/lib/api-schemas/phone";
import {
  allowedRequestActions,
  isRequestOverdue,
  requestStatusLabels,
  type RequestRole,
} from "@/utils/requestActions";
import { pickToolPhoto, STOCK_IMAGE_BUCKET } from "@/utils/toolPhoto";

type Db = SupabaseClient<Database>;
type Tool = z.input<typeof PhoneTool>;
type Request = z.input<typeof PhoneRequest>;

const SIGNED_URL_SECONDS = 60 * 60 * 24 * 7;

export interface ToolTypes {
  labelFor: (slug: string | null) => string | null;
  standInFor: (slug: string) => string | null;
}

/** The standard tool types with a signed link to each type's stand-in photo. */
export async function loadToolTypes(supabase: Db): Promise<ToolTypes> {
  const { data, error } = await supabase.from("tool_types").select("slug, label, stock_image_path");
  if (error) throw error;
  const rows = data ?? [];
  const paths = rows.map((r) => r.stock_image_path).filter((p): p is string => !!p);
  const urlByPath = new Map<string, string>();
  if (paths.length > 0) {
    const { data: signed } = await supabase.storage.from(STOCK_IMAGE_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
    signed?.forEach((s) => {
      if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
    });
  }
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return {
    labelFor: (slug) => (slug ? (bySlug.get(slug)?.label ?? null) : null),
    standInFor: (slug) => {
      const path = bySlug.get(slug)?.stock_image_path;
      return (path && urlByPath.get(path)) || null;
    },
  };
}

export const TOOL_COLUMNS =
  "id, name, tool_type, image_url, status, short_description, owner_id, profiles:owner_id(display_name)" as const;

export interface ToolRow {
  id: string;
  name: string;
  tool_type: string | null;
  image_url: string | null;
  status: string;
  short_description: string | null;
  owner_id: string;
  profiles: { display_name: string | null } | null;
}

export function toPhoneTool(row: ToolRow, types: ToolTypes, userId: string): Tool {
  return {
    id: row.id,
    name: row.name,
    toolType: row.tool_type,
    typeLabel: types.labelFor(row.tool_type),
    // The one-line description only; the old long description is never shown.
    description: row.short_description?.trim() || "",
    status: row.status,
    photoUrl: pickToolPhoto({ imageUrl: row.image_url, toolType: row.tool_type }, types.standInFor).url,
    ownerId: row.owner_id,
    ownerName: row.profiles?.display_name?.trim() || "Unknown",
    mine: row.owner_id === userId,
  };
}

const today = () => new Date().toISOString().slice(0, 10);

const REQUEST_COLUMNS =
  `id, status, start_date, end_date, requester_id, created_at, profiles:requester_id(display_name), tools!inner(${TOOL_COLUMNS})` as const;

interface RequestRow {
  id: string;
  status: string;
  start_date: string;
  end_date: string;
  requester_id: string;
  profiles: { display_name: string | null } | null;
  tools: ToolRow;
}

function toPhoneRequest(row: RequestRow, types: ToolTypes, userId: string): Request {
  const role: RequestRole = row.tools.owner_id === userId ? "owner" : "requester";
  const actions = allowedRequestActions(role, row.status);
  const tool = toPhoneTool(row.tools, types, userId);
  return {
    id: row.id,
    sentByMe: role === "requester",
    status: row.status,
    statusLabel: requestStatusLabels[row.status] ?? row.status,
    overdue: isRequestOverdue(row.status, row.end_date, today()),
    startDate: row.start_date,
    endDate: row.end_date,
    personName: role === "owner" ? row.profiles?.display_name?.trim() || "Unknown" : tool.ownerName,
    tool,
    canAnswer: actions.includes("approve"),
    canCancel: actions.includes("cancel"),
    canConfirmPickup: actions.includes("confirm_pickup"),
    canStartReturn: actions.includes("start_return"),
    canConfirmReturn: actions.includes("confirm_return"),
  };
}

/** Every request the caller sent or received, newest first. */
export async function loadRequests(supabase: Db, userId: string): Promise<Request[]> {
  const [types, sent, received] = await Promise.all([
    loadToolTypes(supabase),
    supabase
      .from("tool_requests")
      .select(REQUEST_COLUMNS)
      .eq("requester_id", userId)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("tool_requests")
      .select(REQUEST_COLUMNS)
      .eq("tools.owner_id", userId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  if (sent.error) throw sent.error;
  if (received.error) throw received.error;
  const seen = new Set<string>();
  const rows = [...(received.data ?? []), ...(sent.data ?? [])] as unknown as (RequestRow & { created_at: string })[];
  return rows
    .filter((row) => (seen.has(row.id) ? false : (seen.add(row.id), true)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((row) => toPhoneRequest(row, types, userId));
}

/** One request the caller is part of, or null when they cannot see it. */
export async function loadRequest(supabase: Db, userId: string, id: string): Promise<Request | null> {
  const [types, { data, error }] = await Promise.all([
    loadToolTypes(supabase),
    supabase.from("tool_requests").select(REQUEST_COLUMNS).eq("id", id).maybeSingle(),
  ]);
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as RequestRow;
  // Only the borrower and the tool's owner take part in a request.
  if (row.requester_id !== userId && row.tools.owner_id !== userId) return null;
  return toPhoneRequest(row, types, userId);
}
