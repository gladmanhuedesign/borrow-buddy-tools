import { createClient } from "npm:@supabase/supabase-js@2";

export interface ToolTypeRow {
  slug: string;
  label: string;
}

/**
 * Loads the shared list of standard tool types (public.tool_types).
 * The photo scanner and the project planner both use this list, so the
 * tool_type they return always matches exactly.
 */
export async function loadToolTypes(): Promise<ToolTypeRow[]> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Server configuration error");

  const admin = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await admin
    .from("tool_types")
    .select("slug, label")
    .order("sort_order", { ascending: true });

  if (error) throw new Error(`Could not load tool types: ${error.message}`);
  return data ?? [];
}
