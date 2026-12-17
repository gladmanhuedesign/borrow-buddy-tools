import { createFileRoute } from "@tanstack/react-router";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneMe } from "@/lib/api-schemas/phone";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: PhoneMe,
        handler: async ({ supabase, userId }) => {
          const [profile, tools, groups] = await Promise.all([
            supabase.from("profiles").select("id, display_name").eq("id", userId).maybeSingle(),
            supabase.from("tools").select("id", { count: "exact", head: true }).eq("owner_id", userId),
            supabase.from("group_members").select("id", { count: "exact", head: true }).eq("user_id", userId),
          ]);
          if (profile.error) throw profile.error;
          if (!profile.data) throw apiError(404, "Profile not found");
          return {
            id: profile.data.id,
            displayName: profile.data.display_name,
            toolCount: tools.count ?? 0,
            groupCount: groups.count ?? 0,
          };
        },
      }),
    ),
  },
});
