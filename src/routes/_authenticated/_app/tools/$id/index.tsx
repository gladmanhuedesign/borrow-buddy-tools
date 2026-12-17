import { createFileRoute } from "@tanstack/react-router";
import ToolDetail from "@/pages/tools/ToolDetail";

export const Route = createFileRoute("/_authenticated/_app/tools/$id/")({
  component: ToolDetail,
});
