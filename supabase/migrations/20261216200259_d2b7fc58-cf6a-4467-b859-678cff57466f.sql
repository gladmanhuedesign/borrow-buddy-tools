-- 1. Shared list of standard tool types
CREATE TABLE public.tool_types (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(_[a-z0-9]+)*$'),
  label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.tool_types TO authenticated;
GRANT ALL ON public.tool_types TO service_role;
ALTER TABLE public.tool_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read tool types" ON public.tool_types FOR SELECT TO authenticated USING (true);

INSERT INTO public.tool_types (slug, label, sort_order)
SELECT s, initcap(replace(s, '_', ' ')), ord::int
FROM unnest(ARRAY[
  'cordless_drill','corded_drill','hammer_drill','impact_driver','impact_wrench','rotary_hammer','drill_press',
  'circular_saw','miter_saw','table_saw','jigsaw','reciprocating_saw','band_saw','track_saw','tile_saw',
  'oscillating_multi_tool','rotary_tool','hand_saw','hacksaw','coping_saw','drywall_saw','pruning_saw','chainsaw','pole_saw',
  'random_orbit_sander','sheet_sander','belt_sander','detail_sander','floor_sander','angle_grinder','bench_grinder','cut_off_tool',
  'router','planer','jointer','biscuit_joiner','pocket_hole_jig','hand_plane','chisel_set','file_set',
  'brad_nailer','finish_nailer','framing_nailer','staple_gun','air_compressor',
  'claw_hammer','sledgehammer','rubber_mallet','screwdriver_set','hex_key_set','socket_set','wrench_set','adjustable_wrench',
  'pipe_wrench','torque_wrench','pliers_set','locking_pliers','wire_strippers','bolt_cutters','tin_snips','utility_knife',
  'pry_bar','nail_puller','putty_knife','clamp_set','bar_clamp','pipe_clamp','vise',
  'tape_measure','speed_square','framing_square','combination_square','level','laser_level','chalk_line','stud_finder',
  'laser_distance_measurer','calipers','multimeter','voltage_tester','moisture_meter',
  'lawn_mower','string_trimmer','leaf_blower','hedge_trimmer','edger','tiller','shovel','garden_fork','rake','leaf_rake','hoe',
  'hand_trowel','post_hole_digger','auger','pickaxe','digging_bar','tamper','wheelbarrow','loppers','pruning_shears',
  'garden_hose','sprinkler','pressure_washer','lawn_aerator','fertilizer_spreader','axe','splitting_maul','log_splitter',
  'wood_chipper','snow_blower','snow_shovel',
  'step_ladder','extension_ladder','multi_position_ladder','scaffolding','sawhorses','workbench',
  'plunger','drain_snake','pipe_cutter','basin_wrench','propane_torch','soldering_iron',
  'tile_cutter','masonry_trowel','notched_trowel','grout_float','concrete_mixer','drywall_knife_set','drywall_lift',
  'paint_sprayer','paint_roller_kit','paint_brush_set','paint_scraper','caulk_gun','heat_gun','glue_gun','wallpaper_steamer',
  'floor_jack','jack_stands','car_ramps','battery_charger','jumper_cables','tire_inflator','oil_filter_wrench','obd2_scanner',
  'shop_vac','carpet_cleaner','work_light','extension_cord','generator','welder','hand_truck','furniture_dolly','ratchet_straps',
  'safety_glasses','hearing_protection','respirator','work_gloves','hard_hat','knee_pads'
]) WITH ORDINALITY AS t(s, ord);
UPDATE public.tool_types SET label = 'OBD2 Scanner' WHERE slug = 'obd2_scanner';
UPDATE public.tool_types SET label = 'Oscillating Multi-Tool' WHERE slug = 'oscillating_multi_tool';
UPDATE public.tool_types SET label = 'Cut-Off Tool' WHERE slug = 'cut_off_tool';
UPDATE public.tool_types SET label = 'Multi-Position Ladder' WHERE slug = 'multi_position_ladder';

-- 2. tool_type on tools
ALTER TABLE public.tools ADD COLUMN tool_type text REFERENCES public.tool_types(slug) ON UPDATE CASCADE ON DELETE SET NULL;
CREATE INDEX tools_tool_type_idx ON public.tools (tool_type);

-- 3. Projects
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  description text CHECK (description IS NULL OR char_length(description) <= 2000),
  start_date date,
  end_date date,
  status text NOT NULL DEFAULT 'planning' CHECK (status IN ('planning','in_progress','done')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date)
);
CREATE INDEX projects_owner_id_idx ON public.projects (owner_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners can view their projects" ON public.projects FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Owners can create their projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners can update their projects" ON public.projects FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners can delete their projects" ON public.projects FOR DELETE TO authenticated USING (owner_id = auth.uid());
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.project_tools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  tool_type text NOT NULL REFERENCES public.tool_types(slug) ON UPDATE CASCADE,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 120),
  required boolean NOT NULL DEFAULT true,
  reason text CHECK (reason IS NULL OR char_length(reason) <= 300),
  status text NOT NULL DEFAULT 'needed' CHECK (status IN ('needed','requested','borrowed','returned','owned')),
  matched_tool_id uuid REFERENCES public.tools(id) ON DELETE SET NULL,
  request_id uuid REFERENCES public.tool_requests(id) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, tool_type)
);
CREATE INDEX project_tools_project_id_idx ON public.project_tools (project_id);
CREATE INDEX project_tools_request_id_idx ON public.project_tools (request_id);
CREATE INDEX project_tools_matched_tool_id_idx ON public.project_tools (matched_tool_id);
CREATE INDEX project_tools_tool_type_idx ON public.project_tools (tool_type);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_tools TO authenticated;
GRANT ALL ON public.project_tools TO service_role;
ALTER TABLE public.project_tools ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners can view their project tools" ON public.project_tools FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_tools.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "Owners can add project tools" ON public.project_tools FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_tools.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "Owners can update their project tools" ON public.project_tools FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_tools.project_id AND p.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_tools.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "Owners can delete their project tools" ON public.project_tools FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_tools.project_id AND p.owner_id = auth.uid()));

-- 4. Request status -> checklist row status
CREATE OR REPLACE FUNCTION public.project_tool_status_for_request(p_request_status text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p_request_status IN ('pending','approved') THEN 'requested'
    WHEN p_request_status IN ('picked_up','overdue','return_pending') THEN 'borrowed'
    WHEN p_request_status = 'returned' THEN 'returned'
    ELSE 'needed'
  END;
$$;

-- When a row is linked to a request, the request must belong to the project owner
-- and the row status is taken from the request.
CREATE OR REPLACE FUNCTION public.project_tools_apply_request()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_req record;
  v_owner uuid;
BEGIN
  IF NEW.request_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.request_id IS DISTINCT FROM OLD.request_id) THEN
    SELECT r.requester_id, r.status, r.tool_id INTO v_req FROM public.tool_requests r WHERE r.id = NEW.request_id;
    SELECT p.owner_id INTO v_owner FROM public.projects p WHERE p.id = NEW.project_id;
    IF v_req IS NULL OR v_req.requester_id IS DISTINCT FROM v_owner THEN
      RAISE EXCEPTION 'The linked request must be one of your own requests';
    END IF;
    NEW.status := public.project_tool_status_for_request(v_req.status);
    IF NEW.status = 'needed' THEN
      NEW.request_id := NULL;
    ELSE
      NEW.matched_tool_id := v_req.tool_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER project_tools_apply_request_trigger BEFORE INSERT OR UPDATE ON public.project_tools
  FOR EACH ROW EXECUTE FUNCTION public.project_tools_apply_request();

CREATE OR REPLACE FUNCTION public.sync_project_tool_from_request()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_status text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.project_tools SET status = 'needed', request_id = NULL, matched_tool_id = NULL WHERE request_id = OLD.id;
    RETURN OLD;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    v_status := public.project_tool_status_for_request(NEW.status);
    IF v_status = 'needed' THEN
      UPDATE public.project_tools SET status = 'needed', request_id = NULL, matched_tool_id = NULL WHERE request_id = NEW.id;
    ELSE
      UPDATE public.project_tools SET status = v_status WHERE request_id = NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER sync_project_tool_from_request_trigger AFTER UPDATE OF status ON public.tool_requests
  FOR EACH ROW EXECUTE FUNCTION public.sync_project_tool_from_request();
CREATE TRIGGER sync_project_tool_from_request_delete_trigger BEFORE DELETE ON public.tool_requests
  FOR EACH ROW EXECUTE FUNCTION public.sync_project_tool_from_request();

-- 5. Matching
CREATE OR REPLACE FUNCTION public.get_project_tool_matches(p_project_id uuid)
RETURNS TABLE (
  project_tool_id uuid,
  match_kind text,
  tool_id uuid,
  tool_name text,
  tool_image_url text,
  owner_id uuid,
  owner_name text,
  group_id uuid,
  group_name text,
  is_available boolean
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_uid uuid := auth.uid();
  v_start date;
  v_end date;
BEGIN
  SELECT COALESCE(p.start_date, p.end_date), COALESCE(p.end_date, p.start_date)
    INTO v_start, v_end
  FROM public.projects p
  WHERE p.id = p_project_id AND p.owner_id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Project not found' USING ERRCODE = '42501';
  END IF;

  -- Keep "owned" in step with the caller's own tools (rows linked to a request are left alone)
  UPDATE public.project_tools pt
  SET status = 'owned',
      matched_tool_id = (SELECT t.id FROM public.tools t
                         WHERE t.owner_id = v_uid AND t.tool_type = pt.tool_type
                         ORDER BY t.created_at LIMIT 1)
  WHERE pt.project_id = p_project_id
    AND pt.request_id IS NULL
    AND pt.status IN ('needed','owned')
    AND EXISTS (SELECT 1 FROM public.tools t WHERE t.owner_id = v_uid AND t.tool_type = pt.tool_type)
    AND (pt.status <> 'owned' OR pt.matched_tool_id IS NULL
         OR NOT EXISTS (SELECT 1 FROM public.tools t WHERE t.id = pt.matched_tool_id AND t.owner_id = v_uid AND t.tool_type = pt.tool_type));

  UPDATE public.project_tools pt
  SET status = 'needed', matched_tool_id = NULL
  WHERE pt.project_id = p_project_id
    AND pt.status = 'owned'
    AND NOT EXISTS (SELECT 1 FROM public.tools t WHERE t.owner_id = v_uid AND t.tool_type = pt.tool_type);

  RETURN QUERY
  WITH rows AS (
    SELECT pt.id AS pt_id, pt.tool_type AS pt_type,
           EXISTS (SELECT 1 FROM public.tools t WHERE t.owner_id = v_uid AND t.tool_type = pt.tool_type) AS is_owned
    FROM public.project_tools pt
    WHERE pt.project_id = p_project_id
  ),
  owned AS (
    SELECT r.pt_id, 'owned'::text AS kind, o.id AS t_id, o.name AS t_name, o.image_url AS t_image,
           v_uid AS o_id, NULL::text AS o_name, NULL::uuid AS g_id, NULL::text AS g_name, true AS avail
    FROM rows r
    CROSS JOIN LATERAL (
      SELECT t.id, t.name, t.image_url FROM public.tools t
      WHERE t.owner_id = v_uid AND t.tool_type = r.pt_type
      ORDER BY t.created_at LIMIT 1
    ) o
    WHERE r.is_owned
  ),
  candidates AS (
    SELECT r.pt_id, t.id AS t_id, t.name AS t_name, t.image_url AS t_image, t.owner_id AS o_id,
           pr.display_name AS o_name, g.g_id, g.g_name,
           CASE
             WHEN v_start IS NOT NULL THEN NOT EXISTS (
               SELECT 1 FROM public.tool_requests tr
               WHERE tr.tool_id = t.id
                 AND tr.status IN ('approved','picked_up')
                 AND tr.start_date <= v_end AND tr.end_date >= v_start)
             ELSE t.status <> 'borrowed'
           END AS avail
    FROM rows r
    JOIN public.tools t ON t.tool_type = r.pt_type AND t.owner_id <> v_uid
    JOIN public.profiles pr ON pr.id = t.owner_id
    CROSS JOIN LATERAL (
      SELECT gr.id AS g_id, gr.name AS g_name
      FROM public.group_members me
      JOIN public.group_members them ON them.group_id = me.group_id AND them.user_id = t.owner_id
      JOIN public.groups gr ON gr.id = me.group_id
      WHERE me.user_id = v_uid
        AND NOT EXISTS (
          SELECT 1 FROM public.tool_group_visibility v
          WHERE v.tool_id = t.id AND v.group_id = me.group_id AND v.is_hidden)
      ORDER BY gr.name
      LIMIT 1
    ) g
    WHERE NOT r.is_owned
  ),
  ranked AS (
    SELECT c.*, row_number() OVER (PARTITION BY c.pt_id ORDER BY c.avail DESC, c.o_name, c.t_id) AS rn
    FROM candidates c
  )
  SELECT o.pt_id, o.kind, o.t_id, o.t_name, o.t_image, o.o_id, o.o_name, o.g_id, o.g_name, o.avail FROM owned o
  UNION ALL
  SELECT k.pt_id, 'group'::text, k.t_id, k.t_name, k.t_image, k.o_id, k.o_name, k.g_id, k.g_name, k.avail
  FROM ranked k WHERE k.rn <= 3
  UNION ALL
  SELECT r.pt_id, 'none'::text, NULL::uuid, NULL::text, NULL::text, NULL::uuid, NULL::text, NULL::uuid, NULL::text, NULL::boolean
  FROM rows r
  WHERE NOT r.is_owned AND NOT EXISTS (SELECT 1 FROM candidates c WHERE c.pt_id = r.pt_id);
END;
$$;
REVOKE ALL ON FUNCTION public.get_project_tool_matches(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_project_tool_matches(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.project_tools_apply_request() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_project_tool_from_request() FROM PUBLIC, anon, authenticated;