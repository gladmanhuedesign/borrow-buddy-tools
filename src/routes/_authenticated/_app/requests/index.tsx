import { createFileRoute } from "@tanstack/react-router";
import Requests from "@/pages/requests/Requests";

export const Route = createFileRoute("/_authenticated/_app/requests/")({
  component: Requests,
});
