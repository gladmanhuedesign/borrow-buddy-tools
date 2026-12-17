import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/content/marketing";
import HowItWorks from "@/pages/marketing/HowItWorks";

export const Route = createFileRoute("/_marketing/how-it-works")({
  head: () => pageHead("howItWorks"),
  component: HowItWorks,
});
