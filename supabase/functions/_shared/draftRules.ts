/**
 * Shared rules for draft tools (photographed, not yet reviewed).
 * Used by the analyze-tool-image function and by the app. No runtime-specific imports.
 */

/** Below this score the AI's answer is treated as a guess: amber flag, empty name, names to tap. */
export const LOW_CONFIDENCE_THRESHOLD = 70;

export const DRAFT_CONDITIONS = ["new", "excellent", "good", "fair", "worn"] as const;
export const DRAFT_POWER_SOURCES = ["battery", "corded", "gas", "manual", "pneumatic", "hybrid"] as const;

export const DRAFT_FIELDS = [
  "name",
  "brand",
  "tool_type",
  "category_id",
  "condition",
  "power_source",
  "short_description",
  "common_uses",
  "how_to_use",
  "common_projects",
  "safety_tips",
] as const;

export type DraftField = (typeof DRAFT_FIELDS)[number];
export type DraftFields = Record<DraftField, string | null>;

export interface AnalysisAlternative {
  tool_name: string;
  tool_type?: string | undefined;
}

/** What the AI returns for one photo. */
export interface ToolAnalysis {
  tool_name?: string | undefined;
  tool_type?: string | undefined;
  short_description?: string | undefined;
  common_uses?: string[] | undefined;
  how_to_use?: string[] | undefined;
  common_projects?: string[] | undefined;
  safety_tips?: string[] | undefined;
  category?: string | undefined;
  condition?: string | undefined;
  confidence?: number | undefined;
  brand?: string | undefined;
  power_source?: string | undefined;
  alternatives?: AnalysisAlternative[] | undefined;
}

export interface CategoryOption {
  id: string;
  name: string;
}

export interface MergeResult {
  fields: DraftFields;
  /** Fields whose current value came from the AI. */
  aiFilled: DraftField[];
  /** 0 to 100. */
  confidence: number;
  /** Names to offer when the AI is unsure: its best guess first. */
  alternatives: AnalysisAlternative[];
  status: "ready" | "unsure";
}

export const emptyDraftFields = (): DraftFields => ({
  name: null,
  brand: null,
  tool_type: null,
  category_id: null,
  condition: null,
  power_source: null,
  short_description: null,
  common_uses: null,
  how_to_use: null,
  common_projects: null,
  safety_tips: null,
});

/** The model's score as a whole number from 0 to 100 (it sometimes answers 0.94 instead of 94). */
export function normalizeConfidence(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  const scaled = value > 0 && value <= 1 ? value * 100 : value;
  return Math.max(0, Math.min(100, Math.round(scaled)));
}

export const isUnsure = (confidence: number): boolean => confidence < LOW_CONFIDENCE_THRESHOLD;

const text = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

const bullets = (items: unknown): string | null => {
  if (!Array.isArray(items)) return null;
  const lines = items
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .map((line) => (line.startsWith("-") || line.startsWith("•") ? line : `- ${line}`));
  return lines.length ? lines.join("\n") : null;
};

const oneOf = (value: unknown, allowed: readonly string[]): string | null => {
  const lowered = text(value)?.toLowerCase() ?? null;
  return lowered && allowed.includes(lowered) ? lowered : null;
};

function suggestions(analysis: ToolAnalysis, unsure: boolean): AnalysisAlternative[] {
  const candidates: AnalysisAlternative[] = [];
  if (unsure && text(analysis.tool_name)) {
    candidates.push({ tool_name: analysis.tool_name ?? "", tool_type: analysis.tool_type });
  }
  if (Array.isArray(analysis.alternatives)) candidates.push(...analysis.alternatives);

  const seen = new Set<string>();
  const result: AnalysisAlternative[] = [];
  for (const candidate of candidates) {
    const name = text(candidate?.tool_name);
    if (!name) continue;
    // When the AI is sure, its own answer is already in the name field.
    if (!unsure && name.toLowerCase() === text(analysis.tool_name)?.toLowerCase()) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const toolType = text(candidate.tool_type);
    result.push(toolType ? { tool_name: name, tool_type: toolType } : { tool_name: name });
    if (result.length === 3) break;
  }
  return result;
}

/**
 * Lays the AI's answer over a draft. A field that already holds something is never
 * overwritten, whether the person typed it or picked it. When the AI is unsure the
 * name is left empty so a vague guess is not saved silently.
 */
export function mergeAnalysis(
  current: DraftFields,
  analysis: ToolAnalysis,
  categories: CategoryOption[],
  previouslyAiFilled: readonly string[] = [],
): MergeResult {
  const confidence = normalizeConfidence(analysis.confidence);
  const unsure = isUnsure(confidence);
  const categoryName = text(analysis.category)?.toLowerCase();

  const proposed: DraftFields = {
    name: unsure ? null : text(analysis.tool_name),
    brand: text(analysis.brand),
    tool_type: text(analysis.tool_type),
    category_id: categories.find((c) => c.name.trim().toLowerCase() === categoryName)?.id ?? null,
    condition: oneOf(analysis.condition, DRAFT_CONDITIONS),
    power_source: oneOf(analysis.power_source, DRAFT_POWER_SOURCES),
    short_description: text(analysis.short_description),
    common_uses: bullets(analysis.common_uses),
    how_to_use: bullets(analysis.how_to_use),
    common_projects: bullets(analysis.common_projects),
    safety_tips: bullets(analysis.safety_tips),
  };

  const fields = emptyDraftFields();
  const aiFilled: DraftField[] = [];
  for (const field of DRAFT_FIELDS) {
    const existing = text(current[field]);
    if (existing) {
      fields[field] = existing;
      if (previouslyAiFilled.includes(field)) aiFilled.push(field);
    } else if (proposed[field]) {
      fields[field] = proposed[field];
      aiFilled.push(field);
    }
  }

  return {
    fields,
    aiFilled,
    confidence,
    alternatives: suggestions(analysis, unsure),
    status: unsure ? "unsure" : "ready",
  };
}
