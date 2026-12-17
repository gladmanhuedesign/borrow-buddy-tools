import { createFileRoute } from "@tanstack/react-router";
import EditTool from "@/pages/tools/EditTool";

export const Route = createFileRoute("/_authenticated/_app/tools/$id/edit")({
  component: EditTool,
});
