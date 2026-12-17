import { AppState } from "react-native";

import { listRequests, updateRequest } from "./api.gen";
import { afterAction, replaceRequest, type RequestAction, type ToolRequest } from "./request-rules";
import { readCached, useApi, writeCached } from "./use-api";

const KEY = "requests";
// As long as the Undo toast stays up. The step is sent once that time has passed, so an
// undone tap never reaches the other person as a notification.
const UNDO_WINDOW = 6500;

type Pending = { timer: ReturnType<typeof setTimeout>; send: () => void };
const pending = new Map<string, Pending>();

export function useRequests() {
  const { data, ...rest } = useApi(KEY, async () => (await listRequests()).requests);
  return { requests: data, ...rest };
}

const put = (next: ToolRequest) =>
  writeCached<ToolRequest[]>(KEY, (list) => (list ? replaceRequest(list, next) : list));

/**
 * Takes a step on a request. The screen changes at once; the step is saved when the Undo
 * time is over. Returns the Undo, which reports whether it was still in time.
 */
export function actOnRequest(request: ToolRequest, action: RequestAction, onFailed: () => void): () => boolean {
  put(afterAction(request, action));
  const send = () => {
    pending.delete(request.id);
    updateRequest({ id: request.id, action })
      .then(put)
      .catch(() => {
        put(request);
        onFailed();
      });
  };
  pending.set(request.id, { timer: setTimeout(send, UNDO_WINDOW), send });
  return () => {
    const waiting = pending.get(request.id);
    if (!waiting) return false;
    clearTimeout(waiting.timer);
    pending.delete(request.id);
    put(request);
    return true;
  };
}

// Leaving the app saves what is still waiting, so a step is not lost.
AppState.addEventListener("change", (state) => {
  if (state === "active") return;
  [...pending.values()].forEach(({ timer, send }) => {
    clearTimeout(timer);
    send();
  });
});

export function cachedRequests(): ToolRequest[] | undefined {
  return readCached<ToolRequest[]>(KEY);
}
