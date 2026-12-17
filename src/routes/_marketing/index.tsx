import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/content/marketing";
import Home from "@/pages/marketing/Home";

export const Route = createFileRoute("/_marketing/")({
  head: () => pageHead("home"),
  component: Home,
});
