import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneProject } from "@/lib/api-schemas/phone";
import {
  formatProjectDates,
  isToolReady,
  projectProgress,
  projectStatusLabels,
  projectToolStatusLabels,
  type ProjectStatus,
  type ProjectToolStatus,
} from "@/utils/projects";

export const Route = createFileRoute("/api/public/projects")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProjects",
        output: z.object({ projects: z.array(PhoneProject) }),
        handler: async ({ supabase, userId }) => {
          const { data: owned, error: ownedError } = await supabase
            .from("projects")
            .select("id")
            .eq("owner_id", userId)
            .order("created_at", { ascending: false })
            .limit(30);
          if (ownedError) throw ownedError;

          // Matching runs in the database first (it also refreshes which tools the caller owns),
          // then the checklists are read, as on the website's project page.
          const matches = (
            await Promise.all(
              (owned ?? []).map(async ({ id }) => {
                const { data, error } = await supabase.rpc("get_project_tool_matches", { p_project_id: id });
                if (error) throw error;
                return data ?? [];
              }),
            )
          ).flat();

          const { data, error } = await supabase
            .from("projects")
            .select(
              "id, name, status, start_date, end_date, project_tools(id, display_name, required, status, sort_order)",
            )
            .eq("owner_id", userId)
            .order("created_at", { ascending: false })
            .limit(30);
          if (error) throw error;

          return {
            projects: (data ?? []).map((project) => {
              const hasDates = !!(project.start_date || project.end_date);
              const rows = [...project.project_tools].sort((a, b) => a.sort_order - b.sort_order);
              const { ready, total } = projectProgress(rows);
              return {
                id: project.id,
                name: project.name,
                statusLabel: projectStatusLabels[project.status as ProjectStatus] ?? project.status,
                dates: formatProjectDates(project.start_date, project.end_date),
                ready,
                total,
                tools: rows.map((row) => {
                  const options = matches.filter((m) => m.project_tool_id === row.id && m.match_kind === "group");
                  const free = options.find((m) => m.is_available);
                  const option = free ?? options[0];
                  let statusLabel = projectToolStatusLabels[row.status as ProjectToolStatus] ?? row.status;
                  let note: string | null = null;
                  if (row.status === "needed") {
                    if (option) {
                      statusLabel = free ? "Can borrow" : hasDates ? "Booked on your dates" : "Currently borrowed";
                      note = `${option.owner_name} · ${option.group_name}`;
                    } else {
                      note = "No one in your groups has one.";
                    }
                  }
                  return {
                    id: row.id,
                    label: row.display_name,
                    required: row.required,
                    ready: isToolReady(row.status),
                    statusLabel,
                    note,
                  };
                }),
              };
            }),
          };
        },
      }),
    ),
  },
});
