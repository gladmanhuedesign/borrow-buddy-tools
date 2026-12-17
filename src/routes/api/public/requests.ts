import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PhoneRequest } from "@/lib/api-schemas/phone";
import { loadRequests } from "@/lib/phone-api.server";

export const Route = createFileRoute("/api/public/requests")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listRequests",
        output: z.object({ requests: z.array(PhoneRequest) }),
        handler: async ({ supabase, userId }) => ({ requests: await loadRequests(supabase, userId) }),
      }),
    ),
  },
});
