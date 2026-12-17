import { createFileRoute } from "@tanstack/react-router";
import GroupDetail from "@/pages/groups/GroupDetail";

export const Route = createFileRoute("/_authenticated/_app/groups/$id")({
  component: GroupDetail,
});
