import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ToolType {
  slug: string;
  label: string;
}

/** The shared list of standard tool types (same list the scanner and planner use). */
export const useToolTypes = () => {
  const query = useQuery({
    queryKey: ["tool-types"],
    staleTime: 60 * 60 * 1000,
    queryFn: async (): Promise<ToolType[]> => {
      const { data, error } = await supabase
        .from("tool_types")
        .select("slug, label")
        .order("label", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const labelFor = (slug?: string | null) =>
    (slug && query.data?.find((t) => t.slug === slug)?.label) || "";

  return { ...query, toolTypes: query.data ?? [], labelFor };
};
