import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { loadToolTypes } from "../_shared/toolTypes.ts";
import { DRAFT_FIELDS, emptyDraftFields, mergeAnalysis, type CategoryOption, type DraftFields } from "../_shared/draftRules.ts";

const DRAFT_COLUMNS = `id, status, image_path, ai_filled, ${DRAFT_FIELDS.join(", ")}`;

type UserClient = ReturnType<typeof createClient>;

/** Reads a stored photo as a data URL, in chunks so large photos do not overflow the call stack. */
async function toDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${blob.type || "image/jpeg"};base64,${btoa(binary)}`;
}

const draftFieldsOf = (row: Record<string, unknown>): DraftFields => {
  const fields = emptyDraftFields();
  for (const field of DRAFT_FIELDS) {
    const value = row[field];
    fields[field] = typeof value === "string" ? value : null;
  }
  return fields;
};

/** Marks a draft as not readable, unless the person already skipped it. */
async function markDraftFailed(client: UserClient | null, draftId: string | undefined) {
  if (!client || !draftId) return;
  await client.from("tool_drafts").update({ status: "failed" }).eq("id", draftId).eq("status", "checking");
}


const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let userClient: UserClient | null = null;
  let draftId: string | undefined;

  try {
    const requestSchema = z.object({
      image: z.string()
        .min(1, "Image required")
        .max(10 * 1024 * 1024, "Image too large (max 10MB base64)")
        .refine(
          (val) => val.startsWith('data:image/') || val.startsWith('http://') || val.startsWith('https://'),
          "Must be a valid base64 image or image URL"
        )
        .optional(),
      // A saved draft: its stored photo is read here and the answer is written back to it.
      draft_id: z.string().uuid().optional(),
    }).refine((val) => !!val.image || !!val.draft_id, "An image or a draft is required");

    const body = await req.json();
    const validationResult = requestSchema.safeParse(body);

    if (!validationResult.success) {
      console.error('Validation failed:', validationResult.error.issues);
      return new Response(
        JSON.stringify({
          error: 'Invalid input',
          details: validationResult.error.issues.map(i => i.message).join(', ')
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { image, draft_id } = validationResult.data;
    draftId = draft_id;
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Shared list of standard tool types (same list the project planner uses)
    const toolTypeSlugs = (await loadToolTypes()).map((t) => t.slug);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !serviceKey || !anonKey) throw new Error('Server configuration error');

    // The app's own categories, so the answer always matches one of them.
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { data: categoryRows, error: categoryError } = await admin
      .from('tool_categories')
      .select('id, name')
      .order('name');
    if (categoryError) throw new Error(`Could not load categories: ${categoryError.message}`);
    const categories: CategoryOption[] = categoryRows ?? [];
    const categoryNames = categories.map((c) => c.name);

    let imageForAi = image ?? '';
    if (draft_id) {
      // Acts as the caller, so only the draft's owner can read or change it.
      userClient = createClient(supabaseUrl, anonKey, {
        auth: { persistSession: false },
        global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
      });
      const { data: draft, error: draftError } = await userClient
        .from('tool_drafts')
        .select(DRAFT_COLUMNS)
        .eq('id', draft_id)
        .maybeSingle();
      if (draftError || !draft) {
        return new Response(
          JSON.stringify({ error: 'Draft not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const imagePath = (draft as Record<string, unknown>)['image_path'];
      if (typeof imagePath !== 'string' || !imagePath) {
        return new Response(
          JSON.stringify({ error: 'This draft has no photo' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const { data: photo, error: photoError } = await userClient.storage.from('tool-images').download(imagePath);
      if (photoError || !photo) {
        await markDraftFailed(userClient, draft_id);
        return new Response(
          JSON.stringify({ error: 'Could not read the photo' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      imageForAi = await toDataUrl(photo);
    }

    console.log('Analyzing tool image with Lovable AI...');

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3.8-flash',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Analyze this tool image and extract detailed structured information. Identify the tool, its brand, condition, power source, and write helpful sections that explain what the tool is for, how to use it, common projects, and safety tips. Set tool_type to the single best match from the allowed list, and leave it out if nothing fits. The short_description must be exactly one short sentence (under 150 characters). Each list item should be a single concise phrase or sentence. Choose the category only from the allowed list. Set confidence honestly from 0 to 100: use a value under 70 when the photo is unclear, shows several tools, or the tool could easily be something else. In alternatives give 2-3 other things it could be, most likely first.'
              },
              {
                type: 'image_url',
                image_url: { url: imageForAi }
              }
            ]
          }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'analyze_tool',
              description: 'Extract structured information about a tool from an image',
              parameters: {
                type: 'object',
                properties: {
                  tool_name: {
                    type: 'string',
                    description: 'The specific name of the tool (e.g., "Cordless Drill", "Hammer", "Lawn Mower")'
                  },
                  tool_type: {
                    type: 'string',
                    // The list is too long for the model to accept as an enum, so it is given
                    // as text and anything not on it is dropped below.
                    description: `The standard tool type that best matches this tool. Exactly one of these values, or left out if none fits: ${toolTypeSlugs.join(', ')}`
                  },
                  short_description: {
                    type: 'string',
                    description: 'One short sentence (under 150 characters) saying what this tool is. Used in cards and search results.'
                  },
                  common_uses: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '3-6 typical tasks this tool is good for. Each item is a short phrase.'
                  },
                  how_to_use: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '3-7 ordered steps for safely operating this tool.'
                  },
                  common_projects: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '3-5 example projects or scenarios where this tool is commonly used.'
                  },
                  safety_tips: {
                    type: 'array',
                    items: { type: 'string' },
                    description: '3-5 important safety considerations, PPE recommendations, or things to avoid.'
                  },
                  category: {
                    type: 'string',
                    enum: categoryNames,
                    description: 'The category that best matches this tool'
                  },
                  condition: {
                    type: 'string',
                    enum: ['new', 'excellent', 'good', 'fair', 'worn'],
                    description: 'Visual condition assessment'
                  },
                  confidence: {
                    type: 'number',
                    description: 'Confidence score from 0-100 for the identification'
                  },
                  brand: {
                    type: 'string',
                    description: 'The brand or manufacturer name if visible (e.g., "DeWalt", "Milwaukee", "Bosch")'
                  },
                  power_source: {
                    type: 'string',
                    enum: ['battery', 'corded', 'gas', 'manual', 'pneumatic', 'hybrid'],
                    description: 'The power source type if identifiable'
                  },
                  alternatives: {
                    type: 'array',
                    description: '2-3 other things this tool could be if the first identification is wrong, most likely first. Never repeat tool_name.',
                    items: {
                      type: 'object',
                      properties: {
                        tool_name: { type: 'string', description: 'An alternative name for the tool' },
                        tool_type: { type: 'string', description: 'The standard tool type for this alternative: one of the allowed tool_type values, or left out if none fits' }
                      },
                      required: ['tool_name']
                    }
                  }
                },
                required: ['tool_name', 'short_description', 'common_uses', 'how_to_use', 'category', 'condition', 'confidence', 'alternatives']
              }
            }
          }
        ],
        tool_choice: {
          type: 'function',
          function: { name: 'analyze_tool' }
        }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limits exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Payment required. Please add credits to your Lovable AI workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      await markDraftFailed(userClient, draftId);
      return new Response(
        JSON.stringify({ error: 'AI analysis failed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();

    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      await markDraftFailed(userClient, draftId);
      return new Response(
        JSON.stringify({ error: 'No tool analysis data received' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const toolData = JSON.parse(toolCall.function.arguments);

    // Only accept a tool_type from the shared list
    if (!toolTypeSlugs.includes(toolData.tool_type)) {
      delete toolData.tool_type;
    }

    if (Array.isArray(toolData.alternatives)) {
      for (const alternative of toolData.alternatives) {
        if (alternative && !toolTypeSlugs.includes(alternative.tool_type)) delete alternative.tool_type;
      }
    }

    let savedDraft: unknown = null;
    if (userClient && draftId) {
      // Read the draft again: anything typed while the AI was working must be kept.
      const { data: latest } = await userClient
        .from('tool_drafts')
        .select(DRAFT_COLUMNS)
        .eq('id', draftId)
        .maybeSingle();
      if (latest) {
        const row = latest as Record<string, unknown>;
        const aiFilledBefore = Array.isArray(row['ai_filled']) ? (row['ai_filled'] as string[]) : [];
        const merged = mergeAnalysis(draftFieldsOf(row), toolData, categories, aiFilledBefore);
        const { data: updated, error: updateError } = await userClient
          .from('tool_drafts')
          .update({
            ...merged.fields,
            ai_confidence: merged.confidence,
            ai_alternatives: merged.alternatives,
            ai_filled: merged.aiFilled,
            status: row['status'] === 'skipped' ? 'skipped' : merged.status,
          })
          .eq('id', draftId)
          .select('*')
          .maybeSingle();
        if (updateError) console.error('Could not save the answer to the draft:', updateError.message);
        savedDraft = updated ?? null;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: toolData,
        draft: savedDraft
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-tool-image:', error);
    await markDraftFailed(userClient, draftId).catch(() => {});
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
