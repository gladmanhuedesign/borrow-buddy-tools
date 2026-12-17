import type { ListRequestsOutput } from "./api.gen";

export type ToolRequest = ListRequestsOutput["requests"][number];
export type RequestAction = "approve" | "deny" | "confirm_pickup" | "start_return" | "confirm_return";

const ACTIVE = ["pending", "approved", "picked_up", "return_pending", "overdue"];

/** Loans and open requests belong on the home screen; finished ones stay in Requests only. */
export function isActive(request: ToolRequest): boolean {
  return ACTIVE.includes(request.status);
}

/** The one thing the signed-in person can do about a request right now, as on the website. */
export function nextAction(request: ToolRequest): Exclude<RequestAction, "approve" | "deny"> | null {
  if (request.canConfirmReturn) return "confirm_return";
  if (request.canStartReturn) return "start_return";
  if (request.canConfirmPickup) return "confirm_pickup";
  return null;
}

export function needsMe(request: ToolRequest): boolean {
  return request.canAnswer || nextAction(request) !== null;
}

/** Overdue first, then what needs my action, then the rest by due date. Same order as the website. */
export function sortByUrgency(list: ToolRequest[]): ToolRequest[] {
  const rank = (r: ToolRequest) => (r.overdue ? 0 : needsMe(r) ? 1 : 2);
  return [...list].sort((a, b) => rank(a) - rank(b) || a.endDate.localeCompare(b.endDate));
}

const after: Record<RequestAction, { status: string; statusLabel: string }> = {
  approve: { status: "approved", statusLabel: "Approved" },
  deny: { status: "denied", statusLabel: "Denied" },
  confirm_pickup: { status: "picked_up", statusLabel: "Picked Up" },
  start_return: { status: "return_pending", statusLabel: "Return Pending" },
  confirm_return: { status: "returned", statusLabel: "Returned" },
};

/** How a request looks straight after a tap, before the backend has answered: no further step is offered yet. */
export function afterAction(request: ToolRequest, action: RequestAction): ToolRequest {
  return {
    ...request,
    ...after[action],
    overdue: action === "confirm_return" || action === "deny" ? false : request.overdue,
    canAnswer: false,
    canCancel: false,
    canConfirmPickup: false,
    canStartReturn: false,
    canConfirmReturn: false,
  };
}

export function replaceRequest(list: ToolRequest[], next: ToolRequest): ToolRequest[] {
  return list.map((r) => (r.id === next.id ? next : r));
}
