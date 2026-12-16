import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { STOCK_IMAGE_BUCKET } from "@/utils/toolPhoto";

export interface ToolType {
  slug: string;
  label: string;
  /** Link to the type's stand-in photo, when one has been made. */
  stockImageUrl: string | null;
}

// Stand-in photos live in a private bucket; links are signed for a week and
// refreshed whenever the list is reloaded.
const SIGNED_URL_SECONDS = 60 * 60 * 24 * 7;

/** The shared list of standard tool types (same list the scanner and planner use). */
export const useToolTypes = () => {
  const query = useQuery({
    queryKey: ["tool-types"],
    staleTime: 60 * 60 * 1000,
    queryFn: async (): Promise<ToolType[]> => {
      const { data, error } = await supabase
        .from("tool_types")
        .select("slug, label, stock_image_path")
        .order("label", { ascending: true });
      if (error) throw error;
      const rows = data ?? [];

      const paths = rows.map((r) => r.stock_image_path).filter((p): p is string => !!p);
      const urlByPath = new Map<string, string>();
      if (paths.length > 0) {
        const { data: signed } = await supabase.storage
          .from(STOCK_IMAGE_BUCKET)
          .createSignedUrls(paths, SIGNED_URL_SECONDS);
        signed?.forEach((s) => {
          if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
        });
      }

      return rows.map((r) => ({
        slug: r.slug,
        label: r.label,
        stockImageUrl: (r.stock_image_path && urlByPath.get(r.stock_image_path)) || null,
      }));
    },
  });

  const types = query.data;
  const labelFor = (slug?: string | null) =>
    (slug && types?.find((t) => t.slug === slug)?.label) || "";
  const stockImageFor = useCallback(
    (slug?: string | null) => (slug && types?.find((t) => t.slug === slug)?.stockImageUrl) || null,
    [types],
  );

  return { ...query, toolTypes: query.data ?? [], labelFor, stockImageFor };
};
