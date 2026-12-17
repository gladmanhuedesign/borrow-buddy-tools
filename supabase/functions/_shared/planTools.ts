/**
 * Pure helpers for the project planner. No runtime-specific imports, so the
 * app's tests can exercise the same code the edge function runs.
 */

export interface PlannedTool {
  tool_type: string;
  display_name: string;
  required: boolean;
  reason: string;
}

const MAX_TOOLS = 25;

/**
 * Keeps only tools whose type is in the shared list, merges duplicate types
 * (a tool is required if any duplicate says so) and trims text.
 */
export function cleanPlannedTools(raw: unknown, allowedSlugs: Iterable<string>): PlannedTool[] {
  const allowed = new Set(allowedSlugs);
  const byType = new Map<string, PlannedTool>();
  if (!Array.isArray(raw)) return [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const toolType = typeof r["tool_type"] === "string" ? r["tool_type"].trim() : "";
    if (!allowed.has(toolType)) continue;

    const displayName =
      typeof r["display_name"] === "string" && r["display_name"].trim()
        ? r["display_name"].trim().slice(0, 120)
        : toolType.replace(/_/g, " ");
    const reason = typeof r["reason"] === "string" ? r["reason"].trim().slice(0, 300) : "";
    const required = r["required"] === true;

    const existing = byType.get(toolType);
    if (existing) {
      existing.required = existing.required || required;
      if (!existing.reason && reason) existing.reason = reason;
    } else {
      byType.set(toolType, { tool_type: toolType, display_name: displayName, required, reason });
    }
  }

  return [...byType.values()].slice(0, MAX_TOOLS);
}
