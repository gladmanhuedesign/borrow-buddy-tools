import { createFileRoute } from "@tanstack/react-router";
import ProjectEdit from "@/pages/projects/ProjectEdit";

export const Route = createFileRoute("/_authenticated/_app/projects/$id/edit")({
  component: ProjectEdit,
});
