import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Database } from "@/integrations/supabase/types";

export type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
export type ProjectToolRow = Database["public"]["Tables"]["project_tools"]["Row"];
export type ProjectToolMatch =
  Database["public"]["Functions"]["get_project_tool_matches"]["Returns"][number];

export type ProjectWithProgress = ProjectRow & {
  project_tools: Pick<ProjectToolRow, "id" | "required" | "status">[];
};

/** The signed-in user's projects, newest first, with what the list needs for progress. */
export const useProjects = () => {
  const { currentUser } = useAuth();
  return useQuery({
    queryKey: ["projects", currentUser?.id],
    enabled: !!currentUser?.id,
    queryFn: async (): Promise<ProjectWithProgress[]> => {
      const { data, error } = await supabase
        .from("projects")
        .select("*, project_tools(id, required, status)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProjectWithProgress[];
    },
  });
};

export interface ProjectDetailData {
  project: ProjectRow;
  tools: ProjectToolRow[];
  matches: ProjectToolMatch[];
}

/**
 * One project with its checklist and matches. Matching runs in the database
 * first (it also refreshes which tools the user owns), then the checklist is read.
 * Returns null when the project does not exist or belongs to someone else.
 */
export const useProject = (projectId?: string) => {
  const { currentUser } = useAuth();
  return useQuery({
    queryKey: ["project", projectId, currentUser?.id],
    enabled: !!projectId && !!currentUser?.id,
    queryFn: async (): Promise<ProjectDetailData | null> => {
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId!)
        .maybeSingle();
      if (projectError) throw projectError;
      if (!project) return null;

      const { data: matches, error: matchError } = await supabase.rpc("get_project_tool_matches", {
        p_project_id: projectId!,
      });
      if (matchError) throw matchError;

      const { data: tools, error: toolsError } = await supabase
        .from("project_tools")
        .select("*")
        .eq("project_id", projectId!)
        .order("sort_order", { ascending: true });
      if (toolsError) throw toolsError;

      return { project, tools: tools ?? [], matches: matches ?? [] };
    },
  });
};
