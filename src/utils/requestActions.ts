/**
 * Who may take which step on a borrow request, and the status each step leads to.
 * Shared by the phone app's backend and its tests; the website's buttons follow the same steps.
 */
export type RequestAction = "approve" | "deny" | "cancel" | "confirm_pickup" | "start_return" | "confirm_return";
export type RequestRole = "owner" | "requester";

const nextStatus: Record<RequestAction, string> = {
  approve: "approved",
  deny: "denied",
  cancel: "canceled",
  confirm_pickup: "picked_up",
  start_return: "return_pending",
  confirm_return: "returned",
};

/** The steps a person can take on a request in its current status. */
export function allowedRequestActions(role: RequestRole, status: string): RequestAction[] {
  if (role === "owner") {
    if (status === "pending") return ["approve", "deny"];
    if (status === "approved") return ["confirm_pickup"];
    if (status === "return_pending") return ["confirm_return"];
    return [];
  }
  if (status === "pending") return ["cancel"];
  if (status === "approved") return ["confirm_pickup"];
  // A borrower can start a return while they hold the tool, also when it is overdue.
  if (status === "picked_up" || status === "overdue") return ["start_return"];
  return [];
}

export function requestStatusAfter(action: RequestAction): string {
  return nextStatus[action];
}

const ON_LOAN = ["approved", "picked_up", "return_pending", "overdue"];

/** A loan is overdue once its last day has passed and the tool is not back. Dates are yyyy-mm-dd. */
export function isRequestOverdue(status: string, endDate: string, today: string): boolean {
  if (status === "overdue") return true;
  return ON_LOAN.includes(status) && endDate < today;
}

export const requestStatusLabels: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  picked_up: "Picked Up",
  return_pending: "Return Pending",
  denied: "Denied",
  returned: "Returned",
  canceled: "Canceled",
  overdue: "Overdue",
};
