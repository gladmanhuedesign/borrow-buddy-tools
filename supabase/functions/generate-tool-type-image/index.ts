import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { GatewayError, generateImage } from "npm:@lovable.dev/ai-gateway@0.3.6";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { overLimit, STOCK_IMAGE_BUCKET, stockImagePrompt } from "../_shared/stockImage.ts";

// Makes the one stand-in photo of a tool type (public.tool_types), stores it and
// records its path. One image per type, ever: the database claim allows a single
// generation at a time and at most three attempts.

const BodySchema = z.object({
  tool_type: z.string().trim().min(1).max(80).regex(/^[a-z0-9_]+$/, "Unknown tool type"),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const sameText = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const fromBase64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration error" }, 500);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  let claimedSlug: string | null = null;
  try {
    // Who is calling: the one-off backfill (private key) or a signed-in user.
    const backfillKey = Deno.env.get("STOCK_IMAGE_BACKFILL_KEY") ?? "";
    const givenKey = req.headers.get("x-backfill-key") ?? "";
    const isBackfill = backfillKey.length >= 16 && givenKey.length > 0 && sameText(givenKey, backfillKey);
    if (givenKey && !isBackfill) return json({ error: "Unauthorized" }, 401);

    let userId: string | null = null;
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!isBackfill) {
      if (!token) return json({ error: "Unauthorized" }, 401);
      const { data: userData, error: userError } = await admin.auth.getUser(token);
      if (userError || !userData?.user) return json({ error: "Unauthorized" }, 401);
      userId = userData.user.id;
    }

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return json({ error: "Invalid input", details: parsed.error.flatten().fieldErrors }, 400);
    }
    const slug = parsed.data.tool_type;

    const { data: type, error: typeError } = await admin
      .from("tool_types")
      .select("slug, label, stock_image_path")
      .eq("slug", slug)
      .maybeSingle();
    if (typeError) throw new Error(`Could not load tool type: ${typeError.message}`);
    if (!type) return json({ error: "Unknown tool type" }, 404);
    if (type.stock_image_path) {
      // The backfill gets a short-lived link so the result can be reviewed.
      const review = isBackfill
        ? (await admin.storage.from(STOCK_IMAGE_BUCKET).createSignedUrl(type.stock_image_path, 600)).data?.signedUrl
        : undefined;
      return json({ status: "ready", path: type.stock_image_path, ...(review ? { review_url: review } : {}) });
    }

    if (userId) {
      // Only for a type where the caller can see a tool that has no photo of its own.
      // Runs as the caller, so the normal tool visibility rule applies.
      const asUser = createClient(url, anonKey, {
        auth: { persistSession: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: visible, error: visibleError } = await asUser
        .from("tools")
        .select("id")
        .eq("tool_type", slug)
        .or("image_url.is.null,image_url.eq.")
        .limit(1);
      if (visibleError) throw new Error(`Could not check tools: ${visibleError.message}`);
      if (!visible || visible.length === 0) {
        return json({ error: "No tool of this type needs a stand-in photo" }, 403);
      }

      const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const [mine, all] = await Promise.all([
        admin.from("stock_image_requests").select("id", { count: "exact", head: true })
          .eq("user_id", userId).gte("created_at", hourAgo),
        admin.from("stock_image_requests").select("id", { count: "exact", head: true })
          .not("user_id", "is", null).gte("created_at", dayAgo),
      ]);
      if (mine.error || all.error) throw new Error("Could not check the request limit");
      if (overLimit(mine.count ?? 0, all.count ?? 0)) {
        return json({ error: "Too many stand-in photos requested. Please try again later." }, 429);
      }
    }

    // Only one caller wins this; everyone else is told it is being made (or gave up).
    const { data: claimed, error: claimError } = await admin.rpc("claim_stock_image", { p_slug: slug });
    if (claimError) throw new Error(`Could not claim tool type: ${claimError.message}`);
    if (!claimed) return json({ status: "busy" });
    claimedSlug = slug;

    if (userId) {
      await admin.from("stock_image_requests").insert({ user_id: userId, tool_type: slug });
    }

    // No timer on this call: a started generation always runs to the end.
    const result = await generateImage({
      model: "openai/gpt-image-2.5-sunburst",
      prompt: stockImagePrompt(type.label),
      size: "1024x768",
      quality: "medium",
      output_format: "webp",
      output_compression: 80,
      n: 1,
    });

    const image = result.data?.[0];
    let bytes: Uint8Array | null = null;
    if (image?.b64_json) {
      bytes = fromBase64(image.b64_json);
    } else if (image?.url) {
      const res = await fetch(image.url);
      if (res.ok) bytes = new Uint8Array(await res.arrayBuffer());
    }
    if (!bytes || bytes.length === 0) throw new Error("The image model returned no image");

    const path = `${slug}.webp`;
    const { error: uploadError } = await admin.storage
      .from(STOCK_IMAGE_BUCKET)
      .upload(path, bytes, { contentType: "image/webp", upsert: true, cacheControl: "31536000" });
    if (uploadError) throw new Error(`Could not store the image: ${uploadError.message}`);

    const { error: finishError } = await admin.rpc("finish_stock_image", {
      p_slug: slug,
      p_outcome: "ready",
      p_path: path,
    });
    if (finishError) throw new Error(`Could not save the image path: ${finishError.message}`);
    claimedSlug = null;

    console.log("generate-tool-type-image: ready", slug, bytes.length, JSON.stringify(result.usage ?? null));
    return json({
      status: "ready",
      path,
      ...(isBackfill ? { bytes: bytes.length, usage: result.usage ?? null } : {}),
    });
  } catch (error) {
    const gateway = error instanceof GatewayError ? error : null;
    // Out of credits or throttled: give the claim back without using up an attempt.
    const retryLater = gateway?.httpStatus === 402 || gateway?.httpStatus === 429;
    if (claimedSlug) {
      const { error: finishError } = await admin.rpc("finish_stock_image", {
        p_slug: claimedSlug,
        p_outcome: retryLater ? "released" : "failed",
      });
      if (finishError) console.error("generate-tool-type-image: could not end claim", finishError.message);
    }
    if (gateway) {
      console.error("generate-tool-type-image gateway error:", gateway.code, gateway.httpStatus, gateway.ids);
      if (gateway.httpStatus === 429) return json({ error: "The image service is busy. Please try again later." }, 429);
      if (gateway.httpStatus === 402) return json({ error: "AI credits have run out." }, 402);
      return json({ error: "The stand-in photo could not be made." }, 502);
    }
    console.error("generate-tool-type-image error:", error);
    return json({ error: "Something went wrong while making the stand-in photo." }, 500);
  }
});
