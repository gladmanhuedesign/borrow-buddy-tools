import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/content/marketing";
import Privacy from "@/pages/marketing/Privacy";

export const Route = createFileRoute("/_marketing/privacy")({
  head: () => pageHead("privacy"),
  component: Privacy,
});
