// Draft tools for the phone app. Every query runs as the caller, and the table's own rule
// lets a person reach only their own drafts.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { apiError } from "@/lib/api-route";
import type { PhoneDraft, PhoneDraftFields } from "@/lib/api-schemas/phone";
import { DRAFT_FIELDS, type DraftField } from "@/utils/draftRules";

type Db = SupabaseClient<Database>;
type DraftRow = Database["public"]["Tables"]["tool_drafts"]["Row"];
type Draft = z.input<typeof PhoneDraft>;
type Fields = z.output<typeof PhoneDraftFields>;

export const DRAFT_BUCKET = "tool-images";
/** A 1600 px JPEG is well under this; anything larger was not prepared by the app. */
export const MAX_PHOTO_BASE64 = 6_000_000;

const phoneName: Record<DraftField, keyof Fields> = {
  name: "name",
  brand: "brand",
  tool_type: "toolType",
  category_id: "categoryId",
  condition: "condition",
  power_source: "powerSource",
  short_description: "shortDescription",
  common_uses: "commonUses",
  how_to_use: "howToUse",
  common_projects: "commonProjects",
  safety_tips: "safetyTips",
};

const suggestionsOf = (value: unknown): Draft["suggestions"] =>
  Array.isArray(value)
    ? value.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const { tool_name, tool_type } = item as { tool_name?: unknown; tool_type?: unknown };
        return typeof tool_name === "string" && tool_name.trim()
          ? [{ name: tool_name.trim(), toolType: typeof tool_type === "string" ? tool_type : null }]
          : [];
      })
    : [];

export function toPhoneDraft(row: DraftRow): Draft {
  return {
    id: row.id,
    batchId: row.batch_id,
    position: row.position,
    status: row.status,
    photoUrl: row.image_url,
    name: row.name,
    brand: row.brand,
    toolType: row.tool_type,
    categoryId: row.category_id,
    condition: row.condition,
    powerSource: row.power_source,
    shortDescription: row.short_description,
    commonUses: row.common_uses,
    howToUse: row.how_to_use,
    commonProjects: row.common_projects,
    safetyTips: row.safety_tips,
    confidence: row.ai_confidence,
    suggestions: suggestionsOf(row.ai_alternatives),
    aiFilled: (row.ai_filled ?? []).flatMap((field) => (field in phoneName ? [phoneName[field as DraftField]] : [])),
    hiddenGroupIds: row.hidden_group_ids ?? [],
  };
}

/** The fields the phone sent, as table columns; an empty text becomes "not filled in". */
export function draftColumns(fields: { [K in keyof Fields]?: Fields[K] | undefined }) {
  const columns: Partial<Record<DraftField, string | null>> = {};
  for (const field of DRAFT_FIELDS) {
    const value = fields[phoneName[field]];
    if (value === undefined) continue;
    columns[field] = value?.trim() ? value.trim() : null;
  }
  return columns;
}

export async function loadDraft(supabase: Db, id: string): Promise<DraftRow> {
  const { data, error } = await supabase.from("tool_drafts").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(404, "Draft not found");
  return data;
}

/** Stores a prepared JPEG in the caller's own drafts folder. */
export async function storeDraftPhoto(supabase: Db, userId: string, base64: string) {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  } catch {
    throw apiError(400, "The photo could not be read");
  }
  // Every JPEG starts with these two bytes.
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw apiError(400, "The photo must be a JPEG");
  const path = `drafts/${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(DRAFT_BUCKET).upload(path, bytes, { contentType: "image/jpeg" });
  if (error) throw error;
  return { path, url: supabase.storage.from(DRAFT_BUCKET).getPublicUrl(path).data.publicUrl };
}
