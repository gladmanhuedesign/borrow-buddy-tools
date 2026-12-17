import { createFileRoute } from "@tanstack/react-router";
import ProjectNew from "@/pages/projects/ProjectNew";

export const Route = createFileRoute("/_authenticated/_app/projects/new")({
  component: ProjectNew,
});
