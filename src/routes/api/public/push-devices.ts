import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPost } from "@/lib/api-route";

const token = z.string().min(16).max(512);

export const Route = createFileRoute("/api/public/push-devices")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "registerPushDevice",
        summary: "Remembers this phone for the signed-in person's notifications.",
        input: z.object({ token, platform: z.enum(["ios", "android"]) }),
        output: z.object({ registered: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("push_devices")
            .upsert(
              { user_id: userId, token: input.token, platform: input.platform, updated_at: new Date().toISOString() },
              { onConflict: "user_id,token" },
            );
          if (error) throw error;
          return { registered: true };
        },
      }),
      apiDelete({
        name: "unregisterPushDevice",
        summary: "Forgets this phone, when the person signs out or turns notifications off.",
        input: z.object({ token }),
        output: z.object({ removed: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("push_devices")
            .delete()
            .eq("user_id", userId)
            .eq("token", input.token)
            .select("id");
          if (error) throw error;
          return { removed: (data?.length ?? 0) > 0 };
        },
      }),
    ),
  },
});
