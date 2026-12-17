import { createFileRoute } from "@tanstack/react-router";
import SearchResults from "@/pages/SearchResults";

export const Route = createFileRoute("/_authenticated/_app/search")({
  component: SearchResults,
});
