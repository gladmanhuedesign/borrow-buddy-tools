import { createFileRoute } from "@tanstack/react-router";
import CreateGroup from "@/pages/groups/CreateGroup";

export const Route = createFileRoute("/_authenticated/_app/groups/create")({
  component: CreateGroup,
});
