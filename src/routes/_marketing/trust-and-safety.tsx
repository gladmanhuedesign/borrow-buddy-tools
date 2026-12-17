import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/content/marketing";
import TrustAndSafety from "@/pages/marketing/TrustAndSafety";

export const Route = createFileRoute("/_marketing/trust-and-safety")({
  head: () => pageHead("trust"),
  component: TrustAndSafety,
});
