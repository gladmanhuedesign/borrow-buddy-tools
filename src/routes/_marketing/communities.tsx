import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/content/marketing";
import Communities from "@/pages/marketing/Communities";

export const Route = createFileRoute("/_marketing/communities")({
  head: () => pageHead("communities"),
  component: Communities,
});
