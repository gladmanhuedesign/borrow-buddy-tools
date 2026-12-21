import * as Crypto from "expo-crypto";
import { useSyncExternalStore } from "react";

import {
  analyzeToolDraft,
  createToolDraft,
  deleteToolDraft,
  getToolDraft,
  listToolDrafts,
  publishToolDraft,
  updateToolDraft,
} from "./api.gen";
import { ApiError } from "./lovable-api";
import { preparePhoto, type Shot } from "./prepare-photo";
import { createQueue, RetryLater } from "./queue";
import { writeCached } from "./use-api";

export type Draft = Awaited<ReturnType<typeof getToolDraft>>;

export const DRAFT_FIELDS = [
  "name",
  "brand",
  "toolType",
  "categoryId",
  "condition",
  "powerSource",
  "shortDescription",
  "commonUses",
  "howToUse",
  "commonProjects",
  "safetyTips",
] as const;
export type DraftField = (typeof DRAFT_FIELDS)[number];
export type DraftFields = Record<DraftField, string | null>;

/** Where one photo is on its way from the camera to a reviewed tool. */
export type Stage = "preparing" | "uploading" | "checking" | "ready" | "unsure" | "failed" | "error";

export interface DraftItem {
  key: string;
  batchId: string;
  /** The photo on this phone, shown until the saved one is known. */
  localUri: string | null;
  draft: Draft | null;
  stage: Stage;
  outcome: "open" | "saved" | "skipped";
  savedName?: string;
  toolId?: string;
  /** Added without a photo. */
  manual: boolean;
}

export const emptyFields = (): DraftFields =>
  Object.fromEntries(DRAFT_FIELDS.map((field) => [field, null])) as DraftFields;

export const fieldsOf = (draft: Draft | null): DraftFields => {
  const fields = emptyFields();
  if (draft) for (const field of DRAFT_FIELDS) fields[field] = draft[field];
  return fields;
};

export const isChecking = (item: DraftItem) =>
  item.stage === "preparing" || item.stage === "uploading" || item.stage === "checking";

const stageOf = (draft: Draft): Stage =>
  draft.status === "checking" || draft.status === "unsure" || draft.status === "failed" ? draft.status : "ready";

export const newBatchId = () => Crypto.randomUUID();

// One list for the whole flow, kept while the app is open: the camera, the checking list and
// the review card all read it. The drafts themselves are saved on the backend as they arrive.
let items: DraftItem[] = [];
const listeners = new Set<() => void>();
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

// Preparing and sending a photo is heavy on the phone, so two at a time; checks run three at a time.
const uploads = createQueue({ concurrency: 2, retries: 0 });
const checks = createQueue();

/** The drafts row in My Tools reads this; it is refreshed whenever a draft changes here. */
export const DRAFTS_KEY = "tool-drafts";
export const loadDrafts = async () => (await listToolDrafts()).drafts;
const refreshDraftList = () => {
  loadDrafts()
    .then((drafts) => writeCached(DRAFTS_KEY, () => drafts))
    .catch(() => {});
};

async function runCheck(key: string) {
  const id = find(key)?.draft?.id;
  if (!id) return;
  patch(key, { stage: "checking" });
  try {
    const draft = await checks.add(async () => {
      try {
        return await analyzeToolDraft({ id });
      } catch (error) {
        if (error instanceof ApiError && error.status === 429) throw new RetryLater();
        throw error;
      }
    });
    if (find(key)) patch(key, { draft, stage: stageOf(draft) });
  } catch {
    patch(key, { stage: "failed" });
  }
}

async function ingest(key: string, shot: Shot, position: number) {
  try {
    const draft = await uploads.add(async () => {
      const photo = await preparePhoto(shot);
      const before = find(key);
      if (!before) return null;
      patch(key, { localUri: photo.uri, stage: "uploading" });
      return createToolDraft({ batchId: before.batchId, position, photoBase64: photo.base64 });
    });
    if (!draft) return;
    if (!find(key)) {
      // Removed from the tray while it was on its way.
      void deleteToolDraft({ id: draft.id }).catch(() => {});
      return;
    }
    patch(key, { draft, stage: "checking" });
    refreshDraftList();
    void runCheck(key);
  } catch {
    patch(key, { stage: "error" });
  }
}

/** Adds photos to a batch; each is shrunk, saved as a draft and checked on its own. */
export function addPhotos(batchId: string, shots: Shot[]): string[] {
  const start = items.filter((item) => item.batchId === batchId).length;
  const added = shots.map((shot, index) => ({
    key: Crypto.randomUUID(),
    batchId,
    localUri: shot.uri,
    draft: null,
    stage: "preparing" as const,
    outcome: "open" as const,
    manual: false,
    shot,
    position: start + index,
  }));
  items = [...items, ...added.map(({ shot: _shot, position: _position, ...item }) => item)];
  emit();
  added.forEach(({ key, shot, position }) => void ingest(key, shot, position));
  return added.map((item) => item.key);
}

/** A card with no photo, filled in by hand. Nothing is saved until the person saves or skips it. */
export function addManual(batchId: string): string {
  const key = Crypto.randomUUID();
  items = [...items, { key, batchId, localUri: null, draft: null, stage: "ready", outcome: "open", manual: true }];
  emit();
  return key;
}

/** Opens a saved draft for review, from the Drafts row in My Tools. Returns its batch, or null when it is gone. */
export async function openDraft(id: string): Promise<{ batchId: string; key: string } | null> {
  const known = items.find((item) => item.draft?.id === id);
  if (known) {
    if (known.outcome !== "open") patch(known.key, { outcome: "open" });
    return { batchId: known.batchId, key: known.key };
  }
  let draft: Draft;
  try {
    draft = await getToolDraft({ id });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
  const key = Crypto.randomUUID();
  // Reviewed on its own, whatever batch it was photographed in.
  const batchId = Crypto.randomUUID();
  items = [
    ...items,
    { key, batchId, localUri: null, draft, stage: stageOf(draft), outcome: "open", manual: !draft.photoUrl },
  ];
  emit();
  if (draft.status === "checking") void runCheck(key);
  return { batchId, key };
}

/** A new photo for the same card: what the AI wrote is cleared, the owner's typing stays. */
export async function retake(key: string, shot: Shot) {
  const item = find(key);
  if (!item) return;
  patch(key, { localUri: shot.uri, stage: "preparing" });
  try {
    const draft = await uploads.add(async () => {
      const photo = await preparePhoto(shot);
      patch(key, { localUri: photo.uri, stage: "uploading" });
      const current = find(key)?.draft;
      return current
        ? updateToolDraft({ id: current.id, photoBase64: photo.base64 })
        : createToolDraft({ batchId: item.batchId, position: 0, photoBase64: photo.base64 });
    });
    patch(key, { draft, stage: "checking", manual: false });
    void runCheck(key);
  } catch {
    patch(key, { stage: "error" });
  }
}

export const checkAgain = (key: string) => runCheck(key);

export type PublishResult = { ok: true; name: string } | { ok: false; message: string };

/** Saves the reviewed card as a tool. */
export async function publish(key: string, fields: DraftFields, hiddenGroupIds: string[]): Promise<PublishResult> {
  const item = find(key);
  if (!item) return { ok: false, message: "This tool is no longer here." };
  try {
    let id = item.draft?.id;
    if (!id) {
      const draft = await createToolDraft({ batchId: item.batchId, position: 0 });
      id = draft.id;
      patch(key, { draft });
    }
    const saved = await publishToolDraft({ id, ...fields, hiddenGroupIds });
    patch(key, { outcome: "saved", toolId: saved.toolId, savedName: saved.name });
    refreshDraftList();
    return { ok: true, name: saved.name };
  } catch (error) {
    if (error instanceof ApiError && error.status === 422) {
      const message = (error.body as { error?: unknown } | null)?.error;
      if (typeof message === "string") return { ok: false, message };
    }
    return { ok: false, message: "We couldn't add this tool. It is kept as a draft; please try again." };
  }
}

/** Leaves the tool as a draft in My Tools, with whatever was typed so far. */
export async function skip(key: string, fields: DraftFields, hiddenGroupIds: string[]) {
  const item = find(key);
  if (!item) return;
  if (!item.draft) {
    // Nothing was saved for a card with no photo and no typing sent yet.
    items = items.filter((other) => other.key !== key);
    emit();
    return;
  }
  patch(key, { outcome: "skipped" });
  try {
    const draft = await updateToolDraft({ id: item.draft.id, ...fields, hiddenGroupIds, skipped: true });
    patch(key, { draft });
  } catch {
    // It stays a draft either way; only the last typing may be missing.
  }
  refreshDraftList();
}

/** Takes a photo out of the batch and deletes its draft. */
export function remove(key: string) {
  const item = find(key);
  if (!item) return;
  items = items.filter((other) => other.key !== key);
  emit();
  if (item.draft) void deleteToolDraft({ id: item.draft.id }).then(refreshDraftList, () => {});
}

/** Deletes a draft from My Tools. */
export async function deleteDraft(id: string) {
  items = items.filter((item) => item.draft?.id !== id);
  emit();
  await deleteToolDraft({ id });
}

/** Forgets the flow's list, when the person signs out. */
export function clearDrafts() {
  items = [];
  emit();
}

const EMPTY: DraftItem[] = [];
const byBatch = new Map<string, { source: DraftItem[]; list: DraftItem[] }>();

/** The cards of one batch, in the order they were added. */
export function useDraftItems(batchId: string | undefined): DraftItem[] {
  return useSyncExternalStore(
    subscribe,
    () => {
      if (!batchId) return EMPTY;
      const cached = byBatch.get(batchId);
      if (cached?.source === items) return cached.list;
      const list = items.filter((item) => item.batchId === batchId);
      byBatch.set(batchId, { source: items, list });
      return list;
    },
    () => EMPTY,
  );
}
