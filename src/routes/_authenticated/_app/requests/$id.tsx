import { createFileRoute } from "@tanstack/react-router";
import RequestDetail from "@/pages/requests/RequestDetail";

export const Route = createFileRoute("/_authenticated/_app/requests/$id")({
  component: RequestDetail,
});
