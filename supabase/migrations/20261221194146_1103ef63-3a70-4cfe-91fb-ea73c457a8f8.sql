CREATE TABLE public.tool_drafts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  batch_id uuid NOT NULL DEFAULT gen_random_uuid(),
  position integer NOT NULL DEFAULT 0,
  image_path text,
  image_url text,
  status text NOT NULL DEFAULT 'checking'
    CONSTRAINT tool_drafts_status_check CHECK (status IN ('checking','ready','unsure','failed','skipped')),
  name text,
  brand text,
  tool_type text REFERENCES public.tool_types(slug) ON DELETE SET NULL,
  category_id uuid REFERENCES public.tool_categories(id) ON DELETE SET NULL,
  condition text
    CONSTRAINT tool_drafts_condition_check CHECK (condition IS NULL OR condition IN ('new','excellent','good','fair','worn')),
  power_source text
    CONSTRAINT tool_drafts_power_source_check CHECK (power_source IS NULL OR power_source IN ('battery','corded','gas','manual','pneumatic','hybrid')),
  short_description text,
  common_uses text,
  how_to_use text,
  common_projects text,
  safety_tips text,
  ai_confidence integer,
  ai_alternatives jsonb NOT NULL DEFAULT '[]'::jsonb,
  ai_filled text[] NOT NULL DEFAULT '{}'::text[],
  hidden_group_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX tool_drafts_owner_idx ON public.tool_drafts (owner_id, created_at);
CREATE INDEX tool_drafts_batch_idx ON public.tool_drafts (batch_id);
CREATE INDEX tool_drafts_tool_type_idx ON public.tool_drafts (tool_type);
CREATE INDEX tool_drafts_category_idx ON public.tool_drafts (category_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tool_drafts TO authenticated;
GRANT ALL ON public.tool_drafts TO service_role;

ALTER TABLE public.tool_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their own tool drafts"
  ON public.tool_drafts FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE TRIGGER update_tool_drafts_updated_at
  BEFORE UPDATE ON public.tool_drafts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Turns a reviewed draft into a real tool in one step: the tool, its hide-from-group
-- settings and the removal of the draft succeed or fail together. Runs as the caller,
-- so the tables' own access rules still apply.
CREATE OR REPLACE FUNCTION public.publish_tool_draft(p_draft_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  d public.tool_drafts;
  v_tool uuid;
BEGIN
  SELECT * INTO d FROM public.tool_drafts
  WHERE id = p_draft_id AND owner_id = auth.uid()
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Draft not found' USING ERRCODE = '42501';
  END IF;
  IF d.name IS NULL OR length(btrim(d.name)) < 2 THEN
    RAISE EXCEPTION 'A tool needs a name of at least 2 characters' USING ERRCODE = '23514';
  END IF;
  IF d.category_id IS NULL THEN
    RAISE EXCEPTION 'A tool needs a category' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.tools (
    name, owner_id, category_id, image_url, status, brand, tool_type, power_source, condition,
    short_description, common_uses, how_to_use, common_projects, safety_tips)
  VALUES (
    btrim(d.name), d.owner_id, d.category_id, d.image_url, 'available',
    NULLIF(btrim(d.brand), ''), d.tool_type, d.power_source, d.condition,
    NULLIF(btrim(d.short_description), ''), NULLIF(btrim(d.common_uses), ''),
    NULLIF(btrim(d.how_to_use), ''), NULLIF(btrim(d.common_projects), ''),
    NULLIF(btrim(d.safety_tips), ''))
  RETURNING id INTO v_tool;

  INSERT INTO public.tool_group_visibility (tool_id, group_id, is_hidden)
  SELECT v_tool, gm.group_id, true
  FROM public.group_members gm
  WHERE gm.user_id = d.owner_id AND gm.group_id = ANY (d.hidden_group_ids);

  DELETE FROM public.tool_drafts WHERE id = d.id;
  RETURN v_tool;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.publish_tool_draft(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.publish_tool_draft(uuid) TO authenticated, service_role;