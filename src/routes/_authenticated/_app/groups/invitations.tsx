import { createFileRoute } from "@tanstack/react-router";
import GroupInvitations from "@/pages/groups/Invitations";

export const Route = createFileRoute("/_authenticated/_app/groups/invitations")({
  component: GroupInvitations,
});
