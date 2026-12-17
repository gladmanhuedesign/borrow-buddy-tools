import { createFileRoute } from "@tanstack/react-router";
import MarketingLayout from "@/components/marketing/MarketingLayout";

// Shared shell (skip link and footer) for the public marketing pages.
export const Route = createFileRoute("/_marketing")({
  component: MarketingLayout,
});
