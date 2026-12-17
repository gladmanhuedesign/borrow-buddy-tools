import { createFileRoute } from "@tanstack/react-router";
import Layout from "@/components/layout/Layout";

// Shared header and bottom navigation for the signed-in pages.
export const Route = createFileRoute("/_authenticated/_app")({
  component: Layout,
});
