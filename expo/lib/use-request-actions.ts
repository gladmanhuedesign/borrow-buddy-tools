import { useCallback } from "react";

import { useToast } from "@/components/ui/Toast";

import { success, tick } from "./haptics";
import type { RequestAction, ToolRequest } from "./request-rules";
import { actOnRequest } from "./requests";

function doneMessage(request: ToolRequest, action: RequestAction): string {
  const tool = request.tool.name;
  switch (action) {
    case "approve":
      return `Approved for ${request.personName}`;
    case "deny":
      return `Declined for ${request.personName}`;
    case "confirm_pickup":
      return `${tool} marked as picked up`;
    case "start_return":
      return `Return started for ${tool}`;
    case "confirm_return":
      return `${tool} marked as returned`;
  }
}

/** Takes a step on a request with a confirmation and an Undo. */
export function useRequestActions() {
  const toast = useToast();
  return useCallback(
    (request: ToolRequest, action: RequestAction) => {
      const undo = actOnRequest(request, action, () =>
        toast.show({ message: "That didn't save. Check your connection and try again." }),
      );
      if (action === "approve" || action === "confirm_return") success();
      else tick();
      toast.show({
        message: doneMessage(request, action),
        action: {
          label: "Undo",
          onPress: () => {
            if (!undo()) toast.show({ message: "Already saved, so it can't be undone here." });
          },
        },
      });
    },
    [toast],
  );
}

export const actionLabel = {
  confirm_pickup: "Confirm Pickup",
  start_return: "Initiate Return",
  confirm_return: "Confirm Return",
} as const;
