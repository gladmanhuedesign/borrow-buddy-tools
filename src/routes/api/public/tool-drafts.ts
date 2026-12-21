import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PhoneDraft } from "@/lib/api-schemas/phone";
import { MAX_PHOTO_BASE64, storeDraftPhoto, toPhoneDraft } from "@/lib/phone-drafts.server";

export const Route = createFileRoute("/api/public/tool-drafts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listToolDrafts",
        output: z.object({ drafts: z.array(PhoneDraft) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("tool_drafts")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(200);
          if (error) throw error;
          return { drafts: (data ?? []).map(toPhoneDraft) };
        },
      }),
      apiPost({
        name: "createToolDraft",
        input: z.object({
          /** Photos added together share one batch. */
          batchId: z.uuid(),
          position: z.number().int().min(0).max(100),
          /** A JPEG already shrunk on the phone; left out for a tool added without a photo. */
          photoBase64: z.string().min(1).max(MAX_PHOTO_BASE64).optional(),
        }),
        output: PhoneDraft,
        handler: async ({ input, supabase, userId }) => {
          const photo = input.photoBase64 ? await storeDraftPhoto(supabase, userId, input.photoBase64) : null;
          const { data, error } = await supabase
            .from("tool_drafts")
            .insert({
              batch_id: input.batchId,
              position: input.position,
              image_path: photo?.path ?? null,
              image_url: photo?.url ?? null,
              // A photo waits for its check; a tool typed in by hand has nothing to check.
              status: photo ? "checking" : "ready",
            })
            .select("*")
            .single();
          if (error) throw error;
          return toPhoneDraft(data);
        },
      }),
    ),
  },
});
