// Called by the database when a "request approved" notice is created (not by the phone app).
// The caller proves itself with the one-time code the database stored with that notice; without
// a matching, unused, recent notice nothing is read, written or sent, and no data is returned.
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { sendApprovalPush } from "@/lib/approval-push.server";

const Body = z.object({ notification_id: z.uuid(), nonce: z.uuid() });

export const Route = createFileRoute("/api/public/hooks/approval-push")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const result = await sendApprovalPush(
            supabaseAdmin,
            { notificationId: parsed.data.notification_id, nonce: parsed.data.nonce },
            {
              keyP8: process.env["APNS_KEY_P8"],
              keyId: process.env["APNS_KEY_ID"],
              teamId: process.env["APPLE_TEAM_ID"],
              topic: process.env["APNS_TOPIC"],
            },
          );
          return Response.json({ sent: result.sent });
        } catch (error) {
          console.error("Approval push failed", error);
          return Response.json({ error: "Could not send" }, { status: 500 });
        }
      },
    },
  },
});
