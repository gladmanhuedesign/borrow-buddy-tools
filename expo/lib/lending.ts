import { useSyncExternalStore } from "react";

import { type Activity, activities as initial } from "./example-data";

// Who has what, kept in memory for now. Returns are applied at once and can be undone.
let state: Activity[] = initial;
const listeners = new Set<() => void>();

function set(next: Activity[]) {
  state = next;
  listeners.forEach((listener) => listener());
}

/** Overdue first, then what needs my action, then the rest by due date. Same order as the web app. */
export function sortByUrgency(list: Activity[]): Activity[] {
  const rank = (a: Activity) => (isOverdue(a) ? 0 : nextAction(a) ? 1 : 2);
  return [...list].sort((a, b) => rank(a) - rank(b) || a.dueInDays - b.dueInDays);
}

export function isOverdue(activity: Activity): boolean {
  return activity.kind !== "request" && activity.dueInDays < 0;
}

/** The one thing I can do about a loan right now, as on the web app. */
export function nextAction(activity: Activity): "start_return" | "confirm_return" | null {
  if (activity.kind === "borrowing" && activity.status === "picked_up") return "start_return";
  if (activity.kind === "lending" && activity.status === "return_pending") return "confirm_return";
  return null;
}

export function useActivities(): Activity[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}

/** Applies the loan's next action and returns a function that puts things back. */
export function applyAction(activity: Activity): () => void {
  const before = state;
  const action = nextAction(activity);
  if (action === "start_return") {
    set(state.map((a) => (a.id === activity.id ? { ...a, status: "return_pending" } : a)));
  } else if (action === "confirm_return") {
    set(state.filter((a) => a.id !== activity.id));
  }
  return () => set(before);
}
