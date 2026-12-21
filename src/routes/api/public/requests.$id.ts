import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PhoneRequest, PhoneRequestPage } from "@/lib/api-schemas/phone";
import { loadRequest, loadRequestPage } from "@/lib/phone-api.server";
import { allowedRequestActions, requestStatusAfter } from "@/utils/requestActions";

export const Route = createFileRoute("/api/public/requests/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getRequest",
        input: z.object({ id: z.uuid() }),
        output: PhoneRequestPage,
        handler: async ({ input, supabase, userId }) => {
          const page = await loadRequestPage(supabase, userId, input.id);
          if (!page) throw apiError(404, "Request not found");
          return page;
        },
      }),
      apiPost({
        name: "updateRequest",
        input: z.object({
          id: z.uuid(),
          action: z.enum(["approve", "deny", "cancel", "confirm_pickup", "start_return", "confirm_return"]),
        }),
        output: PhoneRequest,
        handler: async ({ input, supabase, userId }) => {
          const current = await loadRequest(supabase, userId, input.id);
          if (!current) throw apiError(404, "Request not found");
          const role = current.sentByMe ? "requester" : "owner";
          if (!allowedRequestActions(role, current.status).includes(input.action)) {
            throw apiError(409, "This request has changed. Refresh and try again.");
          }
          const now = new Date().toISOString();
          const { data, error } = await supabase
            .from("tool_requests")
            .update({
              status: requestStatusAfter(input.action),
              updated_at: now,
              ...(input.action === "confirm_pickup" ? { picked_up_at: now } : {}),
              ...(input.action === "confirm_return" ? { returned_at: now } : {}),
            })
            .eq("id", input.id)
            // Only from the status the rule was checked against, so two people cannot both act on it.
            .eq("status", current.status)
            .select("id");
          if (error) throw error;
          if (!data || data.length === 0) throw apiError(409, "This request has changed. Refresh and try again.");
          const updated = await loadRequest(supabase, userId, input.id);
          if (!updated) throw apiError(404, "Request not found");
          return updated;
        },
      }),
    ),
  },
});
