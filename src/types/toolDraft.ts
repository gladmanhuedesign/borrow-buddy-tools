import type { Database } from "@/integrations/supabase/types";
import type { AnalysisAlternative } from "@/utils/draftRules";

/** A tool that was photographed but not yet reviewed and saved; only its owner can see it. */
export type ToolDraftRow = Database["public"]["Tables"]["tool_drafts"]["Row"];

/** Where a photo is on its way to becoming a reviewable draft. */
export type DraftStage = "preparing" | "uploading" | "checking" | "ready" | "unsure" | "failed" | "error";

export interface DraftItem {
  /** Stable for the life of the page, also before the draft is stored. */
  key: string;
  batchId: string;
  /** Local preview first, the stored photo once uploaded. */
  previewUrl: string | null;
  /** Null until the photo is uploaded and the draft stored (and for "Add without a photo"). */
  draft: ToolDraftRow | null;
  stage: DraftStage;
  outcome: "open" | "saved" | "skipped";
  /** Set when the draft became a tool. */
  toolId?: string | undefined;
  savedName?: string | undefined;
  /** Typed in by hand, no photo. */
  manual: boolean;
}

export const isChecking = (item: DraftItem) =>
  item.stage === "preparing" || item.stage === "uploading" || item.stage === "checking";

/** The names to offer when the AI was unsure, read safely from the stored value. */
export function alternativesOf(draft: ToolDraftRow | null): AnalysisAlternative[] {
  const raw = draft?.ai_alternatives;
  if (!Array.isArray(raw)) return [];
  const result: AnalysisAlternative[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const name = entry["tool_name"];
    const type = entry["tool_type"];
    if (typeof name !== "string" || !name.trim()) continue;
    result.push(typeof type === "string" && type ? { tool_name: name, tool_type: type } : { tool_name: name });
  }
  return result;
}
