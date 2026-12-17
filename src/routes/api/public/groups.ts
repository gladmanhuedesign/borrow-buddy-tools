import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneGroupSummary } from "@/lib/api-schemas/phone";

export const Route = createFileRoute("/api/public/groups")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listGroups",
        output: z.object({ groups: z.array(PhoneGroupSummary) }),
        handler: async ({ supabase, userId }) => {
          const { data: mine, error } = await supabase
            .from("group_members")
            .select("group_id, groups:group_id(id, name, description)")
            .eq("user_id", userId);
          if (error) throw error;
          const groups = (mine ?? []).flatMap((row) => (row.groups ? [row.groups] : []));
          if (groups.length === 0) return { groups: [] };

          const ids = groups.map((group) => group.id);
          const [members, toolCounts] = await Promise.all([
            supabase.from("group_members").select("group_id, profiles:user_id(display_name)").in("group_id", ids),
            // Tools a group shows follow the hide-from-group rule, which lives in the database.
            Promise.all(
              ids.map(async (id) => {
                const { data, error: toolsError } = await supabase.rpc("get_group_tools", { p_group_id: id }).select("id");
                if (toolsError) throw toolsError;
                return [id, data?.length ?? 0] as const;
              }),
            ),
          ]);
          if (members.error) throw members.error;
          const toolCount = new Map(toolCounts);

          return {
            groups: groups
              .map((group) => {
                const names = (members.data ?? [])
                  .filter((member) => member.group_id === group.id)
                  .map((member) => member.profiles?.display_name?.trim() || "Unknown");
                return {
                  id: group.id,
                  name: group.name,
                  description: group.description ?? "",
                  memberCount: names.length,
                  toolCount: toolCount.get(group.id) ?? 0,
                  memberNames: names.slice(0, 4),
                };
              })
              .sort((a, b) => a.name.localeCompare(b.name)),
          };
        },
      }),
    ),
  },
});
