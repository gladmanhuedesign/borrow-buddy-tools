import { createFileRoute } from "@tanstack/react-router";

import { toolConditionLabels, toolPowerSourceLabels } from "@/config/toolCategories";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneToolOptions } from "@/lib/api-schemas/phone";
import { DRAFT_CONDITIONS, DRAFT_POWER_SOURCES } from "@/utils/draftRules";

const labelled = (values: readonly string[], labels: Record<string, string>) =>
  values.map((value) => ({ value, label: labels[value] ?? value }));

export const Route = createFileRoute("/api/public/tool-options")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getToolOptions",
        summary: "The choices on the tool review card, with the same labels as the website.",
        output: PhoneToolOptions,
        handler: async ({ supabase, userId }) => {
          const [categories, types, groups] = await Promise.all([
            supabase.from("tool_categories").select("id, name").order("name"),
            supabase.from("tool_types").select("slug, label").order("label"),
            supabase.from("group_members").select("groups ( id, name )").eq("user_id", userId),
          ]);
          if (categories.error) throw categories.error;
          if (types.error) throw types.error;
          if (groups.error) throw groups.error;
          return {
            categories: categories.data ?? [],
            toolTypes: (types.data ?? []).map((type) => ({ value: type.slug, label: type.label })),
            conditions: labelled(DRAFT_CONDITIONS, toolConditionLabels),
            powerSources: labelled(DRAFT_POWER_SOURCES, toolPowerSourceLabels),
            groups: (groups.data ?? [])
              .flatMap((row) => (row.groups ? [row.groups] : []))
              .sort((a, b) => a.name.localeCompare(b.name)),
          };
        },
      }),
    ),
  },
});
