import { createFileRoute } from "@tanstack/react-router";
import RequireAuth from "@/components/auth/RequireAuth";

// Sign-in guard for every page below it: signed-out visitors are sent to /login.
export const Route = createFileRoute("/_authenticated")({
  component: () => <RequireAuth />,
});
