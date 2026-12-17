import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneGroup } from "@/lib/api-schemas/phone";
import { loadToolTypes, TOOL_COLUMNS, toPhoneTool, type ToolRow } from "@/lib/phone-api.server";

export const Route = createFileRoute("/api/public/groups/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getGroup",
        input: z.object({ id: z.uuid() }),
        output: PhoneGroup,
        handler: async ({ input, supabase, userId }) => {
          const [types, group, members, tools] = await Promise.all([
            loadToolTypes(supabase),
            supabase.from("groups").select("id, name, description").eq("id", input.id).maybeSingle(),
            supabase
              .from("group_members")
              .select("user_id, role, profiles:user_id(display_name)")
              .eq("group_id", input.id),
            // Tools owned by this group's members and not hidden from it (rule enforced in the database).
            supabase.rpc("get_group_tools", { p_group_id: input.id }).select(TOOL_COLUMNS),
          ]);
          if (group.error) throw group.error;
          if (members.error) throw members.error;
          if (tools.error) throw tools.error;
          // The page is for members only, also when an invitation makes the group's name readable.
          if (!group.data || !(members.data ?? []).some((member) => member.user_id === userId)) {
            throw apiError(404, "Group not found");
          }
          return {
            id: group.data.id,
            name: group.data.name,
            description: group.data.description ?? "",
            members: (members.data ?? []).map((member) => ({
              id: member.user_id,
              name: member.profiles?.display_name?.trim() || "Unknown",
              role: member.role,
            })),
            tools: ((tools.data ?? []) as unknown as ToolRow[]).map((row) => toPhoneTool(row, types, userId)),
          };
        },
      }),
    ),
  },
});
