export type ActivityKind = "borrowing" | "lending" | "pending_to_me" | "pending_from_me";

export interface ActivityLike {
  type: ActivityKind;
  status: string;
  isOverdue?: boolean;
  other_party_name: string;
  tool_name: string;
}

/** True when the signed-in person is the one who has to do the next step. */
export const needsMyAction = (a: ActivityLike) =>
  a.type === "pending_to_me" ||
  (a.type === "borrowing" && ["approved", "picked_up", "overdue"].includes(a.status)) ||
  (a.type === "lending" && a.status === "return_pending");

/** Overdue first, then items needing my action, then the rest; original order kept within each group. */
export const sortByUrgency = <T extends ActivityLike>(items: T[]): T[] => {
  const rank = (a: T) => (a.isOverdue ? 0 : needsMyAction(a) ? 1 : 2);
  return items
    .map((a, i) => [a, i] as const)
    .sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1])
    .map(([a]) => a);
};

/** One-line "who has what" sentence for the big dashboard tile. */
export const activityHeadline = (a: ActivityLike) => {
  const person = a.other_party_name;
  const tool = a.tool_name;
  switch (a.type) {
    case "lending":
      return a.status === "approved" ? `${person} is picking up your ${tool}` : `${person} has your ${tool}`;
    case "borrowing":
      return a.status === "approved" ? `You're picking up ${person}'s ${tool}` : `You have ${person}'s ${tool}`;
    case "pending_to_me":
      return `${person} wants to borrow your ${tool}`;
    case "pending_from_me":
      return `You asked to borrow ${person}'s ${tool}`;
  }
};
