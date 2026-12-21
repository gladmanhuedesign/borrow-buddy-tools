import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { PhoneDraft, PhoneDraftFields } from "@/lib/api-schemas/phone";
import {
  DRAFT_BUCKET,
  draftColumns,
  loadDraft,
  MAX_PHOTO_BASE64,
  storeDraftPhoto,
  toPhoneDraft,
} from "@/lib/phone-drafts.server";

export const Route = createFileRoute("/api/public/tool-drafts/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getToolDraft",
        input: z.object({ id: z.uuid() }),
        output: PhoneDraft,
        handler: async ({ input, supabase }) => toPhoneDraft(await loadDraft(supabase, input.id)),
      }),
      apiPatch({
        name: "updateToolDraft",
        input: PhoneDraftFields.partial().extend({
          id: z.uuid(),
          hiddenGroupIds: z.array(z.uuid()).max(200).optional(),
          /** Keeps the tool as a draft in My Tools. */
          skipped: z.boolean().optional(),
          /** A retake: replaces the photo, clears what the AI filled in and waits for a new check. */
          photoBase64: z.string().min(1).max(MAX_PHOTO_BASE64).optional(),
        }),
        output: PhoneDraft,
        handler: async ({ input, supabase, userId }) => {
          const { id, hiddenGroupIds, skipped, photoBase64, ...fields } = input;
          const current = await loadDraft(supabase, id);
          const photo = photoBase64 ? await storeDraftPhoto(supabase, userId, photoBase64) : null;
          const { data, error } = await supabase
            .from("tool_drafts")
            .update({
              ...draftColumns(fields),
              ...(hiddenGroupIds ? { hidden_group_ids: hiddenGroupIds } : {}),
              ...(skipped ? { status: "skipped" } : {}),
              ...(photo
                ? {
                    image_path: photo.path,
                    image_url: photo.url,
                    status: "checking",
                    ai_confidence: null,
                    ai_alternatives: [],
                    ai_filled: [],
                    // Only what the AI wrote is cleared; the owner's own typing stays.
                    ...Object.fromEntries((current.ai_filled ?? []).map((field) => [field, null])),
                  }
                : {}),
            })
            .eq("id", id)
            .select("*")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Draft not found");
          if (photo && current.image_path) await supabase.storage.from(DRAFT_BUCKET).remove([current.image_path]);
          return toPhoneDraft(data);
        },
      }),
      apiDelete({
        name: "deleteToolDraft",
        input: z.object({ id: z.uuid() }),
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.from("tool_drafts").delete().eq("id", input.id).select("image_path");
          if (error) throw error;
          const path = data?.[0]?.image_path;
          if (path) await supabase.storage.from(DRAFT_BUCKET).remove([path]);
          return { deleted: (data?.length ?? 0) > 0 };
        },
      }),
    ),
  },
});
