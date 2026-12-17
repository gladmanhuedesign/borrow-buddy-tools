import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/content/marketing";
import Terms from "@/pages/marketing/Terms";

export const Route = createFileRoute("/_marketing/terms")({
  head: () => pageHead("terms"),
  component: Terms,
});
