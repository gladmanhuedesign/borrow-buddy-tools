import { createFileRoute } from "@tanstack/react-router";
import Tools from "@/pages/tools/Tools";

export const Route = createFileRoute("/_authenticated/_app/tools/")({
  component: Tools,
});
