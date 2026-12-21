import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PhoneRequest } from "@/lib/api-schemas/phone";
import { loadRequest, loadRequests } from "@/lib/phone-api.server";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const Route = createFileRoute("/api/public/requests")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listRequests",
        output: z.object({ requests: z.array(PhoneRequest) }),
        handler: async ({ supabase, userId }) => ({ requests: await loadRequests(supabase, userId) }),
      }),
      apiPost({
        name: "createRequest",
        summary: "Asks to borrow a tool. The database decides whether the caller may request it.",
        input: z.object({
          toolId: z.uuid(),
          startDate: day,
          endDate: day,
          note: z.string().trim().max(1000).optional(),
        }),
        output: PhoneRequest,
        handler: async ({ input, supabase, userId }) => {
          // A day earlier is allowed for people west of the server's clock.
          const earliest = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
          if (input.startDate < earliest) throw apiError(422, "The first day can't be in the past");
          if (input.endDate < input.startDate) throw apiError(422, "The last day can't be before the first day");
          const tool = await supabase.from("tools").select("id, owner_id, status").eq("id", input.toolId).maybeSingle();
          if (tool.error) throw tool.error;
          if (!tool.data) throw apiError(404, "Tool not found");
          if (tool.data.owner_id === userId) throw apiError(422, "This is your own tool");
          if (tool.data.status !== "available") throw apiError(409, "This tool isn't available right now");
          // The table's own rule (can_request_tool) refuses a tool that is hidden from the caller's groups.
          const { data, error } = await supabase
            .from("tool_requests")
            .insert({
              tool_id: input.toolId,
              requester_id: userId,
              start_date: input.startDate,
              end_date: input.endDate,
              message: input.note || null,
              status: "pending",
            })
            .select("id")
            .single();
          if (error) throw error;
          const created = await loadRequest(supabase, userId, data.id);
          if (!created) throw apiError(404, "Request not found");
          return created;
        },
      }),
    ),
  },
});
