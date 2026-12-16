import { supabase } from "@/integrations/supabase/client";

export type VisibleGroup = { id: string; name: string };

/**
 * For the signed-in user: the groups each tool is visible through (shared with the owner and not
 * hidden there). The rule itself lives in the database (`tool_shared_groups`).
 */
export async function fetchVisibleGroups(toolIds: string[]): Promise<Map<string, VisibleGroup[]>> {
  const byTool = new Map<string, VisibleGroup[]>();
  if (toolIds.length === 0) return byTool;
  const { data, error } = await supabase.rpc("get_tool_visible_groups", { p_tool_ids: toolIds });
  if (error) throw error;
  for (const row of data ?? []) {
    const list = byTool.get(row.tool_id) ?? [];
    list.push({ id: row.group_id, name: row.group_name });
    byTool.set(row.tool_id, list);
  }
  return byTool;
}
