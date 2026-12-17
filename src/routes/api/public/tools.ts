import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneTool } from "@/lib/api-schemas/phone";
import { loadToolTypes, TOOL_COLUMNS, toPhoneTool, type ToolRow } from "@/lib/phone-api.server";

export const Route = createFileRoute("/api/public/tools")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyTools",
        output: z.object({ tools: z.array(PhoneTool) }),
        handler: async ({ supabase, userId }) => {
          const [types, { data, error }] = await Promise.all([
            loadToolTypes(supabase),
            supabase.from("tools").select(TOOL_COLUMNS).eq("owner_id", userId).order("created_at", { ascending: false }),
          ]);
          if (error) throw error;
          return { tools: ((data ?? []) as unknown as ToolRow[]).map((row) => toPhoneTool(row, types, userId)) };
        },
      }),
    ),
  },
});
