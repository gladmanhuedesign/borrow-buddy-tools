import { FunctionsHttpError } from "@supabase/supabase-js";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { PhoneDraft } from "@/lib/api-schemas/phone";
import { loadDraft, toPhoneDraft } from "@/lib/phone-drafts.server";

export const Route = createFileRoute("/api/public/tool-drafts/$id/analyze")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "analyzeToolDraft",
        summary: "Asks the photo scanner to identify a draft's photo; it never overwrites a field already filled in.",
        input: z.object({ id: z.uuid() }),
        output: PhoneDraft,
        handler: async ({ input, supabase }) => {
          const draft = await loadDraft(supabase, input.id);
          if (!draft.image_path) return toPhoneDraft(draft);
          // The scanner runs as the caller, so it can only read and fill in their own draft.
          const { error } = await supabase.functions.invoke("analyze-tool-image", { body: { draft_id: input.id } });
          if (error) {
            if (error instanceof FunctionsHttpError && (error.context as Response).status === 429) {
              throw apiError(429, "The photo scanner is busy. Try again in a moment.");
            }
            console.error("analyze-tool-image failed", error);
            await supabase.from("tool_drafts").update({ status: "failed" }).eq("id", input.id).eq("status", "checking");
          }
          return toPhoneDraft(await loadDraft(supabase, input.id));
        },
      }),
    ),
  },
});
