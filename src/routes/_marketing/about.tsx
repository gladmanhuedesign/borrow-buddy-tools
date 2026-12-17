import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/content/marketing";
import About from "@/pages/marketing/About";

export const Route = createFileRoute("/_marketing/about")({
  head: () => pageHead("about"),
  component: About,
});
