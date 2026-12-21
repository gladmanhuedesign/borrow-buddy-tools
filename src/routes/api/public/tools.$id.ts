import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneLoan, PhoneTool } from "@/lib/api-schemas/phone";
import { loadToolTypes, TOOL_COLUMNS, toPhoneTool, type ToolRow } from "@/lib/phone-api.server";
import { isRequestOverdue } from "@/utils/requestActions";

export const Route = createFileRoute("/api/public/tools/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getTool",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          tool: PhoneTool,
          loan: PhoneLoan.nullable(),
          /** The caller may ask to borrow it: not their own, and shared with one of their groups. */
          canRequest: z.boolean().optional(),
          /** The caller's own request for this tool that is still waiting for an answer. */
          openRequestId: z.string().nullable().optional(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const [types, tool, loans, allowed, waiting] = await Promise.all([
            loadToolTypes(supabase),
            supabase.from("tools").select(TOOL_COLUMNS).eq("id", input.id).maybeSingle(),
            // The caller sees a loan only when it is theirs or the tool is theirs.
            supabase
              .from("tool_requests")
              .select("status, end_date, requester_id, profiles:requester_id(display_name)")
              .eq("tool_id", input.id)
              .in("status", ["picked_up", "overdue", "return_pending"])
              .limit(1),
            supabase.rpc("can_request_tool", { p_tool_id: input.id }),
            supabase
              .from("tool_requests")
              .select("id")
              .eq("tool_id", input.id)
              .eq("requester_id", userId)
              .eq("status", "pending")
              .order("created_at", { ascending: false })
              .limit(1),
          ]);
          if (tool.error) throw tool.error;
          if (!tool.data) throw apiError(404, "Tool not found");
          const loan = loans.data?.[0];
          return {
            canRequest: tool.data.owner_id !== userId && allowed.data === true,
            openRequestId: waiting.data?.[0]?.id ?? null,
            tool: toPhoneTool(tool.data as unknown as ToolRow, types, userId),
            loan: loan
              ? {
                  personName: loan.profiles?.display_name?.trim() || "Unknown",
                  heldByMe: loan.requester_id === userId,
                  status: loan.status,
                  endDate: loan.end_date,
                  overdue: isRequestOverdue(loan.status, loan.end_date, new Date().toISOString().slice(0, 10)),
                }
              : null,
          };
        },
      }),
    ),
  },
});
