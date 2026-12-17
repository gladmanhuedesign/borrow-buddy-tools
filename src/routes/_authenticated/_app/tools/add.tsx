import { createFileRoute } from "@tanstack/react-router";
import AddTool from "@/pages/tools/AddTool";

export const Route = createFileRoute("/_authenticated/_app/tools/add")({
  component: AddTool,
});
