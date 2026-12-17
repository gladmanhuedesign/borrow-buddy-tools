import { createFileRoute } from "@tanstack/react-router";
import Projects from "@/pages/projects/Projects";

export const Route = createFileRoute("/_authenticated/_app/projects/")({
  component: Projects,
});
