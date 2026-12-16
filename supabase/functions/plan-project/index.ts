import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.3.6";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { loadToolTypes } from "../_shared/toolTypes.ts";
import { cleanPlannedTools } from "../_shared/planTools.ts";

const BodySchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(120),
  description: z.string().trim().max(2000).optional().default(""),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    // Signed-in users only
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Unauthorized" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { auth: { persistSession: false } },
    );
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) return json({ error: "Unauthorized" }, 401);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return json({ error: "Invalid input", details: parsed.error.flatten().fieldErrors }, 400);
    }
    const { name, description } = parsed.data;

    // The AI only ever sees the project text and the list of allowed tool types.
    // No tool inventory, user or group data is sent; matching happens in the database.
    const toolTypes = await loadToolTypes();
    const slugs = toolTypes.map((t) => t.slug);
    if (slugs.length === 0) return json({ error: "Tool type list is empty" }, 500);

    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "You plan DIY, household and garden projects. Given a project, list the tools a person needs to complete it. " +
        "Only list tools (not materials, fasteners or consumables). " +
        "Each tool_type must be one of the allowed values; skip a tool if no allowed value fits. Never repeat a tool_type. " +
        "Mark a tool required when the project cannot reasonably be done without it, otherwise it is a nice-to-have. " +
        "display_name is a short human name for the tool. reason is one short sentence on what it is used for in this project; do not start it with a label such as Required or Nice-to-have. " +
        "Return between 3 and 15 tools, most important first.",
      input: `Project name: ${name}\nProject description: ${description || "(none given)"}`,
      text: {
        format: {
          type: "json_schema",
          name: "project_tool_plan",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["tools"],
            properties: {
              tools: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["tool_type", "display_name", "required", "reason"],
                  properties: {
                    tool_type: { type: "string", enum: slugs },
                    display_name: { type: "string" },
                    required: { type: "boolean" },
                    reason: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    });

    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
    }

    let rawTools: unknown = [];
    try {
      rawTools = JSON.parse(text)?.tools;
    } catch {
      console.error("plan-project: could not parse model output");
      return json({ error: "The planner returned an unreadable answer. Please try again." }, 502);
    }

    const labels = new Map(toolTypes.map((t) => [t.slug, t.label]));
    const tools = cleanPlannedTools(rawTools, slugs).map((t) => ({
      ...t,
      display_name: t.display_name || labels.get(t.tool_type) || t.tool_type,
    }));

    return json({ success: true, tools });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("plan-project gateway error:", error.code, error.httpStatus, error.ids);
      if (error.httpStatus === 429) {
        return json({ error: "The planner is busy right now. Please try again in a moment." }, 429);
      }
      if (error.httpStatus === 402) {
        return json({ error: "AI credits have run out. Please add credits to continue." }, 402);
      }
      return json({ error: "The planner could not finish. Please try again." }, 502);
    }
    console.error("plan-project error:", error);
    return json({ error: "Something went wrong while planning the project." }, 500);
  }
});
