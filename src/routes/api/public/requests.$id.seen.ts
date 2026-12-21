import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/requests/$id/seen")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "markApprovalSeen",
        summary: "The borrower has seen that this request was approved, so the moment does not play again.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ seen: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          // A person can only change their own notices.
          const { error } = await supabase
            .from("notifications")
            .update({ read: true })
            .eq("user_id", userId)
            .eq("type", "request_approved")
            .eq("read", false)
            .contains("data", { request_id: input.id });
          if (error) throw error;
          return { seen: true };
        },
      }),
    ),
  },
});
