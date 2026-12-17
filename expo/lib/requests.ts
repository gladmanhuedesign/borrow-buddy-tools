import { useSyncExternalStore } from "react";

import { requests as initial, type RequestStatus, type ToolRequest } from "./example-data";

// Tool requests, kept in memory for now. Answers are applied at once and can be undone.
let state: ToolRequest[] = initial;
const listeners = new Set<() => void>();

function set(next: ToolRequest[]) {
  state = next;
  listeners.forEach((listener) => listener());
}

/** Only the owner answers, and only while the request is still pending. */
export function canAnswer(request: ToolRequest): boolean {
  return request.direction === "received" && request.status === "pending";
}

/** The list after answering one request; a request that cannot be answered is left as it is. */
export function answered(list: ToolRequest[], id: string, status: Exclude<RequestStatus, "pending">): ToolRequest[] {
  return list.map((r) => (r.id === id && canAnswer(r) ? { ...r, status } : r));
}

export function useRequests(): ToolRequest[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}

/** Answers a request and returns a function that puts it back. */
export function answerRequest(id: string, status: Exclude<RequestStatus, "pending">): () => void {
  const before = state;
  set(answered(state, id, status));
  return () => set(before);
}
