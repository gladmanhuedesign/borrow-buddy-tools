import { useSyncExternalStore } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { DraftItem, DraftStage, ToolDraftRow } from "@/types/toolDraft";
import { createQueue, RetryLater } from "@/utils/analysisQueue";
import { DRAFT_FIELDS, isUnsure, type DraftField, type DraftFields } from "@/utils/draftRules";
import { preparePhoto } from "@/utils/preparePhoto";

/**
 * The photos being added in this browser tab and their drafts.
 * Lives outside React so a batch keeps going while the person moves between screens;
 * everything that matters is also stored as a draft, so a refresh loses nothing checked.
 */

const BUCKET = "tool-images";

let items: DraftItem[] = [];
const EMPTY: DraftItem[] = [];
const listeners = new Set<() => void>();
const loadingBatches = new Set<string>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const find = (key: string) => items.find((item) => item.key === key);
const patch = (key: string, change: Partial<DraftItem>) => {
  items = items.map((item) => (item.key === key ? { ...item, ...change } : item));
  emit();
};

// Photos are shrunk and uploaded two at a time, and checked by the AI three at a time.
let uploads: ReturnType<typeof createQueue> | null = null;
let checks: ReturnType<typeof createQueue> | null = null;
const uploadQueue = () => (uploads ??= createQueue({ concurrency: 2 }));
const checkQueue = () => (checks ??= createQueue());

const stageOf = (row: ToolDraftRow): DraftStage => {
  if (row.status === "checking" || row.status === "failed" || row.status === "unsure" || row.status === "ready") {
    return row.status;
  }
  return row.ai_confidence !== null && isUnsure(row.ai_confidence) ? "unsure" : "ready";
};

export const fieldsOf = (row: ToolDraftRow | null): DraftFields => ({
  name: row?.name ?? null,
  brand: row?.brand ?? null,
  tool_type: row?.tool_type ?? null,
  category_id: row?.category_id ?? null,
  condition: row?.condition ?? null,
  power_source: row?.power_source ?? null,
  short_description: row?.short_description ?? null,
  common_uses: row?.common_uses ?? null,
  how_to_use: row?.how_to_use ?? null,
  common_projects: row?.common_projects ?? null,
  safety_tips: row?.safety_tips ?? null,
});

const cleaned = (fields: DraftFields): DraftFields => {
  const result = { ...fields };
  for (const field of DRAFT_FIELDS) {
    const value = result[field]?.trim();
    result[field] = value ? value : null;
  }
  return result;
};

async function storePhoto(userId: string, blob: Blob) {
  const path = `drafts/${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return { path, url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}

async function runCheck(key: string) {
  const draftId = find(key)?.draft?.id;
  if (!draftId) return;
  patch(key, { stage: "checking" });
  try {
    const row = await checkQueue().add(async () => {
      const { data, error } = await supabase.functions.invoke("analyze-tool-image", { body: { draft_id: draftId } });
      if (error) {
        if (error instanceof FunctionsHttpError && (error.context as Response).status === 429) throw new RetryLater();
        throw error;
      }
      return (data as { draft?: ToolDraftRow | null } | null)?.draft ?? null;
    });
    const latest =
      row ?? (await supabase.from("tool_drafts").select("*").eq("id", draftId).maybeSingle()).data ?? null;
    if (latest) patch(key, { draft: latest, stage: stageOf(latest) });
    else patch(key, { stage: "failed" });
  } catch (error) {
    console.error("Photo check failed", error);
    await supabase.from("tool_drafts").update({ status: "failed" }).eq("id", draftId).eq("status", "checking");
    const { data } = await supabase.from("tool_drafts").select("*").eq("id", draftId).maybeSingle();
    patch(key, { draft: data ?? find(key)?.draft ?? null, stage: "failed" });
  }
}

async function ingest(key: string, userId: string, file: File, position: number) {
  try {
    const row = await uploadQueue().add(async () => {
      const blob = await preparePhoto(file);
      const before = find(key);
      if (!before) return null;
      if (before.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(before.previewUrl);
      patch(key, { previewUrl: URL.createObjectURL(blob), stage: "uploading" });

      const photo = await storePhoto(userId, blob);
      const { data, error } = await supabase
        .from("tool_drafts")
        .insert({ batch_id: before.batchId, position, image_path: photo.path, image_url: photo.url, status: "checking" })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    });
    if (!row) return;
    patch(key, { draft: row, stage: "checking" });
    await runCheck(key);
  } catch (error) {
    console.error("Could not add photo", error);
    patch(key, { stage: "error" });
  }
}

/** Starts shrinking, uploading and checking the picked photos; returns at once. */
export function addPhotos(userId: string, batchId: string, files: File[]) {
  const base = items.filter((item) => item.batchId === batchId).length;
  const fresh: DraftItem[] = files.map((file) => ({
    key: crypto.randomUUID(),
    batchId,
    previewUrl: URL.createObjectURL(file),
    draft: null,
    stage: "preparing",
    outcome: "open",
    manual: false,
  }));
  items = [...items, ...fresh];
  emit();
  fresh.forEach((item, index) => {
    const file = files[index];
    if (file) void ingest(item.key, userId, file, base + index);
  });
}

/** A blank card for "Add without a photo". Nothing is stored until it is saved. */
export function addManual(batchId: string) {
  if (items.some((item) => item.batchId === batchId)) return;
  items = [
    ...items,
    { key: crypto.randomUUID(), batchId, previewUrl: null, draft: null, stage: "ready", outcome: "open", manual: true },
  ];
  emit();
}

function adopt(rows: ToolDraftRow[], reopenSkipped: boolean) {
  const known = new Set(items.map((item) => item.draft?.id).filter(Boolean));
  const fresh: DraftItem[] = rows
    .filter((row) => !known.has(row.id))
    .map((row) => ({
      key: row.id,
      batchId: row.batch_id,
      previewUrl: row.image_url,
      draft: row,
      stage: stageOf(row),
      outcome: row.status === "skipped" && !reopenSkipped ? "skipped" : "open",
      manual: !row.image_path,
    }));
  if (reopenSkipped) {
    const ids = new Set(rows.map((row) => row.id));
    items = items.map((item) =>
      item.draft && ids.has(item.draft.id) && item.outcome === "skipped" ? { ...item, outcome: "open" } : item,
    );
  }
  items = [...items, ...fresh];
  emit();
  // A check that was cut off by a refresh is started again.
  fresh.filter((item) => item.stage === "checking").forEach((item) => void runCheck(item.key));
}

/** Brings a batch's stored drafts back after a refresh. */
export async function loadBatch(batchId: string) {
  if (loadingBatches.has(batchId)) return;
  loadingBatches.add(batchId);
  try {
    const { data, error } = await supabase
      .from("tool_drafts")
      .select("*")
      .eq("batch_id", batchId)
      .order("position", { ascending: true });
    if (error) throw error;
    adopt(data ?? [], false);
  } finally {
    loadingBatches.delete(batchId);
  }
}

/** Opens one stored draft for review (from My Tools). Returns false when it no longer exists. */
export async function loadDraft(draftId: string): Promise<boolean> {
  const { data, error } = await supabase.from("tool_drafts").select("*").eq("id", draftId).maybeSingle();
  if (error || !data) return false;
  adopt([data], true);
  return true;
}

/** Replaces a card's photo and checks the new one; fields the AI filled are cleared, typed ones stay. */
export async function retake(key: string, userId: string, file: File) {
  const item = find(key);
  if (!item) return;
  if (item.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(item.previewUrl);
  patch(key, { previewUrl: URL.createObjectURL(file), stage: "preparing" });
  try {
    const blob = await preparePhoto(file);
    patch(key, { stage: "uploading" });
    const photo = await storePhoto(userId, blob);
    const draft = find(key)?.draft ?? null;

    if (draft) {
      const cleared: Partial<Record<DraftField, null>> = {};
      for (const field of DRAFT_FIELDS) if (draft.ai_filled.includes(field)) cleared[field] = null;
      const { data, error } = await supabase
        .from("tool_drafts")
        .update({
          ...cleared,
          image_path: photo.path,
          image_url: photo.url,
          status: "checking",
          ai_confidence: null,
          ai_alternatives: [],
          ai_filled: [],
        })
        .eq("id", draft.id)
        .select("*")
        .single();
      if (error) throw error;
      if (draft.image_path) void supabase.storage.from(BUCKET).remove([draft.image_path]);
      patch(key, { draft: data, previewUrl: photo.url, manual: false });
    } else {
      const { data, error } = await supabase
        .from("tool_drafts")
        .insert({ batch_id: item.batchId, image_path: photo.path, image_url: photo.url, status: "checking" })
        .select("*")
        .single();
      if (error) throw error;
      patch(key, { draft: data, previewUrl: photo.url, manual: false });
    }
    await runCheck(key);
  } catch (error) {
    console.error("Retake failed", error);
    patch(key, { stage: find(key)?.draft ? "failed" : "error" });
  }
}

/** Asks the AI to look at a draft's photo again. */
export const checkAgain = (key: string) => runCheck(key);

/** Keeps what was typed on a draft without saving it as a tool. */
export async function saveFields(key: string, fields: DraftFields, hiddenGroupIds: string[]) {
  const draft = find(key)?.draft;
  if (!draft) return;
  const { data } = await supabase
    .from("tool_drafts")
    .update({ ...cleaned(fields), hidden_group_ids: hiddenGroupIds })
    .eq("id", draft.id)
    .select("*")
    .maybeSingle();
  if (data) patch(key, { draft: data });
}

export type PublishResult = { ok: true; toolId: string } | { ok: false; message: string };

/** Saves the card as a real tool. The draft, its hide settings and the new tool change together. */
export async function publish(key: string, fields: DraftFields, hiddenGroupIds: string[]): Promise<PublishResult> {
  const item = find(key);
  if (!item) return { ok: false, message: "This tool is no longer in the list." };
  const values = { ...cleaned(fields), hidden_group_ids: hiddenGroupIds };

  let draftId = item.draft?.id;
  if (draftId) {
    const { error } = await supabase.from("tool_drafts").update(values).eq("id", draftId);
    if (error) return { ok: false, message: "We couldn't save your changes. Please try again." };
  } else {
    const { data, error } = await supabase
      .from("tool_drafts")
      .insert({ ...values, batch_id: item.batchId, status: "ready" })
      .select("*")
      .single();
    if (error) return { ok: false, message: "We couldn't save this tool. Please try again." };
    draftId = data.id;
    patch(key, { draft: data });
  }

  const { data: toolId, error } = await supabase.rpc("publish_tool_draft", { p_draft_id: draftId });
  if (error || !toolId) {
    console.error("Publishing draft failed", error);
    return { ok: false, message: "We couldn't add this tool. It is kept as a draft; please try again." };
  }

  const imagePath = find(key)?.draft?.image_path;
  if (imagePath) {
    // Smaller copies for tiles are made in the background, as for every tool photo.
    void supabase.functions.invoke("generate-thumbnails", { body: { imagePath, bucket: BUCKET } }).catch(() => {});
  }
  patch(key, { outcome: "saved", toolId, savedName: values.name ?? "Tool" });
  return { ok: true, toolId };
}

/** Leaves the tool as a draft in My Tools, with whatever was typed so far. */
export async function skip(key: string, fields: DraftFields, hiddenGroupIds: string[]) {
  const item = find(key);
  if (!item) return;
  if (!item.draft) {
    items = items.filter((other) => other.key !== key);
    emit();
    return;
  }
  const { data } = await supabase
    .from("tool_drafts")
    .update({ ...cleaned(fields), hidden_group_ids: hiddenGroupIds, status: "skipped" })
    .eq("id", item.draft.id)
    .select("*")
    .maybeSingle();
  patch(key, { outcome: "skipped", draft: data ?? item.draft });
}

/** Removes a photo that could not be added, or a card the person no longer wants in this batch. */
export function dismiss(key: string) {
  items = items.filter((item) => item.key !== key);
  emit();
}

/** Deletes a stored draft and its photo for good. */
export async function deleteDraft(row: Pick<ToolDraftRow, "id" | "image_path">): Promise<boolean> {
  const { error } = await supabase.from("tool_drafts").delete().eq("id", row.id);
  if (error) return false;
  if (row.image_path) void supabase.storage.from(BUCKET).remove([row.image_path]);
  items = items.filter((item) => item.draft?.id !== row.id);
  emit();
  return true;
}

/** Every photo and draft this tab is working on. */
export function useDraftItems(): DraftItem[] {
  return useSyncExternalStore(subscribe, () => items, () => EMPTY);
}
