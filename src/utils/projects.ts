/**
 * Rules for Projects that the app and its tests share.
 */
export { cleanPlannedTools } from "../../supabase/functions/_shared/planTools";
export type { PlannedTool } from "../../supabase/functions/_shared/planTools";

export type ProjectStatus = "planning" | "in_progress" | "done";
export type ProjectToolStatus = "needed" | "requested" | "borrowed" | "returned" | "owned";

export const projectStatusLabels: Record<ProjectStatus, string> = {
  planning: "Planning",
  in_progress: "In progress",
  done: "Done",
};

export const projectToolStatusLabels: Record<ProjectToolStatus, string> = {
  needed: "Needed",
  requested: "Requested",
  borrowed: "Borrowed",
  returned: "Returned",
  owned: "You own it",
};

/**
 * How a checklist row follows its linked borrow request.
 * Mirrors public.project_tool_status_for_request in the database.
 */
export const requestStatusToRowStatus = (requestStatus: string): ProjectToolStatus => {
  switch (requestStatus) {
    case "pending":
    case "approved":
      return "requested";
    case "picked_up":
    case "overdue":
    case "return_pending":
      return "borrowed";
    case "returned":
      return "returned";
    default:
      // denied, canceled or anything unknown: the tool is needed again
      return "needed";
  }
};

const READY: ProjectToolStatus[] = ["owned", "borrowed", "returned"];

/** A tool is ready when the user owns it, has it on loan, or has already used and returned it. */
export const isToolReady = (status: string): boolean => READY.includes(status as ProjectToolStatus);

/** Progress counts required tools only. */
export const projectProgress = (
  tools: { required: boolean; status: string }[]
): { ready: number; total: number } => {
  const required = tools.filter((t) => t.required);
  return { ready: required.filter((t) => isToolReady(t.status)).length, total: required.length };
};

/** Formats a yyyy-mm-dd date without timezone shifts. */
export const formatProjectDate = (date?: string | null): string => {
  if (!date) return "";
  const [y = NaN, m = NaN, d = NaN] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

export const formatProjectDates = (start?: string | null, end?: string | null): string => {
  if (start && end) return start === end ? formatProjectDate(start) : `${formatProjectDate(start)} – ${formatProjectDate(end)}`;
  if (start) return `From ${formatProjectDate(start)}`;
  if (end) return `Until ${formatProjectDate(end)}`;
  return "No dates set";
};
