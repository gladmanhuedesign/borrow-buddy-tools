import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/content/marketing";
import Contact from "@/pages/marketing/Contact";

export const Route = createFileRoute("/_marketing/contact")({
  head: () => pageHead("contact"),
  component: Contact,
});
