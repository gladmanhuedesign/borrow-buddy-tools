// Sends the "request approved" push to the borrower's iPhone, straight to Apple.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { approvalPushText, phonesToNotify } from "@/utils/approvalPush";

// The app's own identifier, as Apple knows it.
const DEFAULT_TOPIC = "app.p848920849a3a4aa586c22c3699081a27";
// A TestFlight or App Store build uses the first; a build installed straight onto a phone uses the second.
const APNS_HOSTS = ["https://api.push.apple.com", "https://api.sandbox.push.apple.com"];
/** A notice older than this is never pushed, so an old call cannot be replayed. */
const MAX_AGE_MS = 10 * 60 * 1000;

const base64Url = (value: Uint8Array | string) => {
  const text = typeof value === "string" ? value : String.fromCharCode(...value);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

/** The short-lived token Apple asks for, signed with the push key. */
async function appleToken(keyP8: string, keyId: string, teamId: string): Promise<string> {
  const pem = keyP8
    .replace(/\\n/g, "\n")
    .replace(/-----[A-Z ]+-----/g, "")
    .replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (char) => char.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = base64Url(JSON.stringify({ alg: "ES256", kid: keyId }));
  const claims = base64Url(JSON.stringify({ iss: teamId, iat: Math.floor(Date.now() / 1000) }));
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(`${head}.${claims}`),
  );
  return `${head}.${claims}.${base64Url(new Uint8Array(signature))}`;
}

type Outcome = "sent" | "gone" | "failed";

async function sendToPhone(token: string, bearer: string, topic: string, payload: unknown): Promise<Outcome> {
  let unknownPhone = false;
  for (const host of APNS_HOSTS) {
    const response = await fetch(`${host}/3/device/${token}`, {
      method: "POST",
      headers: {
        authorization: `bearer ${bearer}`,
        "apns-topic": topic,
        "apns-push-type": "alert",
        "apns-priority": "10",
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (response.ok) return "sent";
    const reason = ((await response.json().catch(() => null)) as { reason?: string } | null)?.reason ?? "";
    console.error(`Apple answered ${response.status} ${reason}`);
    if (response.status === 410 || reason === "Unregistered") return "gone";
    if (reason !== "BadDeviceToken") return "failed";
    unknownPhone = true;
  }
  return unknownPhone ? "gone" : "failed";
}

export interface ApprovalPushResult {
  sent: number;
  reason?: "not_configured" | "nothing_to_send" | "no_phone" | "bad_key";
}

/**
 * Pushes one approval notice. `admin` is the privileged client: the borrower's phones are
 * readable by nobody else. The notice must match the one-time code the database created with
 * it, and is claimed here so it is pushed at most once.
 */
export async function sendApprovalPush(
  admin: SupabaseClient<Database>,
  input: { notificationId: string; nonce: string },
  env: { keyP8?: string | undefined; keyId?: string | undefined; teamId?: string | undefined; topic?: string | undefined },
): Promise<ApprovalPushResult> {
  // Until the Apple push key is added, nothing is sent and the notice stays unclaimed.
  if (!env.keyP8 || !env.keyId || !env.teamId) return { sent: 0, reason: "not_configured" };

  const { data: notice, error } = await admin
    .from("notifications")
    .update({ pushed_at: new Date().toISOString() })
    .eq("id", input.notificationId)
    .eq("push_nonce", input.nonce)
    .eq("type", "request_approved")
    .is("pushed_at", null)
    .gte("created_at", new Date(Date.now() - MAX_AGE_MS).toISOString())
    .select("id, user_id, data")
    .maybeSingle();
  if (error) throw error;
  if (!notice) return { sent: 0, reason: "nothing_to_send" };

  const requestId = (notice.data as { request_id?: unknown } | null)?.request_id;
  if (typeof requestId !== "string") return { sent: 0, reason: "nothing_to_send" };

  const [loan, devices] = await Promise.all([
    admin
      .from("tool_requests")
      .select("id, start_date, tools(name, profiles:owner_id(display_name))")
      .eq("id", requestId)
      .maybeSingle(),
    admin.from("push_devices").select("id, token, updated_at").eq("user_id", notice.user_id).eq("platform", "ios"),
  ]);
  if (loan.error) throw loan.error;
  if (devices.error) throw devices.error;
  if (!loan.data || devices.data.length === 0) return { sent: 0, reason: "no_phone" };

  // A phone belongs to whoever signed in on it last.
  const claims = await admin
    .from("push_devices")
    .select("token, updated_at")
    .in(
      "token",
      devices.data.map((device) => device.token),
    )
    .neq("user_id", notice.user_id);
  if (claims.error) throw claims.error;
  const { send, stale } = phonesToNotify(devices.data, claims.data);

  const tool = loan.data.tools as unknown as {
    name: string | null;
    profiles: { display_name: string | null } | null;
  } | null;
  const payload = {
    aps: {
      alert: approvalPushText({
        ownerName: tool?.profiles?.display_name,
        toolName: tool?.name,
        startDate: loan.data.start_date,
      }),
      sound: "default",
    },
    // Read by the app to open this request's page.
    requestId: loan.data.id,
    body: { requestId: loan.data.id },
  };

  let bearer: string;
  try {
    bearer = await appleToken(env.keyP8, env.keyId, env.teamId);
  } catch (signError) {
    console.error("The Apple push key could not be used", signError);
    await admin.from("notifications").update({ pushed_at: null }).eq("id", notice.id);
    return { sent: 0, reason: "bad_key" };
  }

  // One after another: a person has a phone or two, and the server allows only a few calls at once.
  const gone: string[] = stale.map((device) => device.id);
  let sent = 0;
  for (const phone of send.slice(0, 10)) {
    const outcome = await sendToPhone(phone.token, bearer, env.topic || DEFAULT_TOPIC, payload).catch(
      () => "failed" as Outcome,
    );
    if (outcome === "sent") sent += 1;
    if (outcome === "gone") gone.push(phone.id);
  }
  if (gone.length > 0) await admin.from("push_devices").delete().in("id", gone);
  return { sent };
}
