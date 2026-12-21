import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { PhoneDraftFields } from "@/lib/api-schemas/phone";
import { DRAFT_BUCKET, draftColumns, loadDraft } from "@/lib/phone-drafts.server";

export const Route = createFileRoute("/api/public/tool-drafts/$id/publish")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "publishToolDraft",
        summary: "Saves the reviewed fields and turns the draft into a tool.",
        input: PhoneDraftFields.extend({ id: z.uuid(), hiddenGroupIds: z.array(z.uuid()).max(200) }),
        output: z.object({ toolId: z.string(), name: z.string() }),
        handler: async ({ input, supabase }) => {
          const { id, hiddenGroupIds, ...fields } = input;
          const columns = draftColumns(fields);
          if ((columns.name ?? "").length < 2) throw apiError(422, "Give the tool a name of at least 2 characters");
          if (!columns.category_id) throw apiError(422, "Pick a category");
          const draft = await loadDraft(supabase, id);
          const saved = await supabase
            .from("tool_drafts")
            .update({ ...columns, hidden_group_ids: hiddenGroupIds })
            .eq("id", id);
          if (saved.error) throw saved.error;
          // The database turns the draft into a tool in one step, and only for its owner.
          const { data: toolId, error } = await supabase.rpc("publish_tool_draft", { p_draft_id: id });
          if (error) throw error;
          if (!toolId) throw apiError(404, "Draft not found");
          if (draft.image_path) {
            // Smaller copies for tiles, as for every tool photo; the tool is saved whether or not this finishes.
            const thumbnails = supabase.functions
              .invoke("generate-thumbnails", { body: { imagePath: draft.image_path, bucket: DRAFT_BUCKET } })
              .catch(() => undefined);
            await Promise.race([thumbnails, new Promise((resolve) => setTimeout(resolve, 1500))]);
          }
          return { toolId, name: columns.name ?? "Tool" };
        },
      }),
    ),
  },
});
