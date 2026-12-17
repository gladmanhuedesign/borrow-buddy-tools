import { createFileRoute } from "@tanstack/react-router";
import JoinGroup from "@/pages/groups/JoinGroup";

export const Route = createFileRoute("/invite/$inviteCode")({
  component: JoinGroup,
});
