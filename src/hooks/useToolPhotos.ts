import { useCallback, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToolTypes } from "@/hooks/useToolTypes";
import { pickToolPhoto, type ToolPhoto, type ToolPhotoSource } from "@/utils/toolPhoto";

// Tool types this browser session has already asked the backend to make a
// stand-in for, so each type is requested at most once per session.
const requested = new Set<string>();

/**
 * The one way screens get a tool's photo: its own photo, else its tool type's
 * stand-in. Pass the tools on screen; for a photo-less tool whose type has no
 * stand-in yet, the backend is asked (once) to make one, and the grey tile
 * stays until it is ready.
 */
export const useToolPhotos = (tools: ToolPhotoSource[] = []) => {
  const queryClient = useQueryClient();
  const { stockImageFor, isSuccess } = useToolTypes();

  const missing = isSuccess
    ? Array.from(
        new Set(
          tools
            .filter((t) => !t.imageUrl?.trim() && t.toolType && !stockImageFor(t.toolType))
            .map((t) => t.toolType as string),
        ),
      )
        .sort()
        .join(",")
    : "";

  useEffect(() => {
    if (!missing) return;
    const timers: number[] = [];
    missing.split(",").forEach((slug) => {
      if (requested.has(slug)) return;
      requested.add(slug);
      supabase.functions
        .invoke("generate-tool-type-image", { body: { tool_type: slug } })
        .then(({ data, error }) => {
          if (error) return; // not allowed, over the limit or failed: keep the grey tile
          if (data?.status === "ready") {
            queryClient.invalidateQueries({ queryKey: ["tool-types"] });
          } else if (data?.status === "busy") {
            // Someone else's request is making it; look again shortly.
            timers.push(
              window.setTimeout(() => queryClient.invalidateQueries({ queryKey: ["tool-types"] }), 45_000),
            );
          }
        })
        .catch(() => undefined);
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [missing, queryClient]);

  const photoFor = useCallback(
    (tool: ToolPhotoSource): ToolPhoto => pickToolPhoto(tool, stockImageFor),
    [stockImageFor],
  );

  return { photoFor };
};
