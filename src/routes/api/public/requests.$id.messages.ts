import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PhoneMessage } from "@/lib/api-schemas/phone";
import { loadMessages, loadRequest } from "@/lib/phone-api.server";

export const Route = createFileRoute("/api/public/requests/$id/messages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listRequestMessages",
        input: z.object({ id: z.uuid() }),
        output: z.object({ messages: z.array(PhoneMessage) }),
        handler: async ({ input, supabase, userId }) => {
          if (!(await loadRequest(supabase, userId, input.id))) throw apiError(404, "Request not found");
          return { messages: await loadMessages(supabase, userId, input.id) };
        },
      }),
      apiPost({
        name: "sendRequestMessage",
        summary: "Writes a message on a request; the other person is notified by the database.",
        input: z.object({ id: z.uuid(), text: z.string().trim().min(1).max(2000) }),
        output: PhoneMessage,
        handler: async ({ input, supabase, userId }) => {
          if (!(await loadRequest(supabase, userId, input.id))) throw apiError(404, "Request not found");
          const { data, error } = await supabase
            .from("request_messages")
            .insert({ request_id: input.id, sender_id: userId, content: input.text })
            .select("id, content, created_at, profiles:sender_id(display_name)")
            .single();
          if (error) throw error;
          const row = data as unknown as {
            id: string;
            content: string;
            created_at: string;
            profiles: { display_name: string | null } | null;
          };
          return {
            id: row.id,
            text: row.content,
            mine: true,
            senderName: row.profiles?.display_name?.trim() || "You",
            createdAt: row.created_at,
          };
        },
      }),
    ),
  },
});
