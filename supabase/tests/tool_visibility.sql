-- Checks for the tool visibility rule ("hide from group").
-- Needs two existing accounts that share at least two groups. Creates a temporary tool, hide
-- settings, a project and a request, checks the rule as each person, then rolls everything back.
-- Passes silently; any failed check aborts with "tool_visibility check failed: ...".
DO $$
DECLARE
  v_owner uuid; v_viewer uuid; v_gb uuid;
  v_stranger uuid := gen_random_uuid();
  v_tool uuid; v_type text; v_proj uuid; v_n int; v_kind text; v_gid uuid; v_blocked boolean;
BEGIN
  BEGIN
    SELECT a.user_id, b.user_id, (array_agg(a.group_id ORDER BY a.group_id))[1]
      INTO v_owner, v_viewer, v_gb
    FROM public.group_members a
    JOIN public.group_members b ON b.group_id = a.group_id AND b.user_id <> a.user_id
    GROUP BY a.user_id, b.user_id HAVING count(*) >= 2
    ORDER BY a.user_id, b.user_id LIMIT 1;
    IF v_owner IS NULL THEN
      RAISE EXCEPTION 'tool_visibility check failed: needs two accounts sharing two groups';
    END IF;

    SELECT tt.slug INTO v_type FROM public.tool_types tt
    WHERE NOT EXISTS (SELECT 1 FROM public.tools t WHERE t.tool_type = tt.slug)
    ORDER BY tt.slug LIMIT 1;

    INSERT INTO public.tools (name, owner_id, tool_type) VALUES ('ZZ visibility check', v_owner, v_type)
    RETURNING id INTO v_tool;
    INSERT INTO public.projects (owner_id, name) VALUES (v_viewer, 'ZZ visibility check') RETURNING id INTO v_proj;
    INSERT INTO public.project_tools (project_id, tool_type, display_name) VALUES (v_proj, v_type, 'ZZ');

    -- Hide from every group the two share.
    INSERT INTO public.tool_group_visibility (tool_id, group_id, is_hidden)
    SELECT v_tool, a.group_id, true
    FROM public.group_members a JOIN public.group_members b ON b.group_id = a.group_id
    WHERE a.user_id = v_owner AND b.user_id = v_viewer;

    ---------------- 1. hidden from every shared group -> not visible ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_viewer, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.tools WHERE id = v_tool;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_visibility check failed: hidden tool readable by group member'; END IF;
    SELECT count(*) INTO v_n FROM public.get_group_tools(v_gb) WHERE id = v_tool;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_visibility check failed: hidden tool listed on group page'; END IF;
    SELECT count(*) INTO v_n FROM public.get_tool_visible_groups(ARRAY[v_tool]);
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_visibility check failed: hidden tool has a visible group'; END IF;
    SELECT m.match_kind INTO v_kind FROM public.get_project_tool_matches(v_proj) m;
    IF v_kind <> 'none' THEN RAISE EXCEPTION 'tool_visibility check failed: matching offered a hidden tool (%)', v_kind; END IF;
    v_blocked := false;
    BEGIN
      INSERT INTO public.tool_requests (tool_id, requester_id, start_date, end_date)
      VALUES (v_tool, v_viewer, CURRENT_DATE, CURRENT_DATE);
    EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'tool_visibility check failed: request created for a hidden tool'; END IF;
    RESET ROLE;

    ---------------- 2. owner always sees it ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.tools WHERE id = v_tool;
    IF v_n <> 1 THEN RAISE EXCEPTION 'tool_visibility check failed: owner cannot read own hidden tool'; END IF;
    RESET ROLE;

    ---------------- 3. hidden from all but one shared group -> visible, only there ----------------
    DELETE FROM public.tool_group_visibility WHERE tool_id = v_tool AND group_id = v_gb;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_viewer, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.tools WHERE id = v_tool;
    IF v_n <> 1 THEN RAISE EXCEPTION 'tool_visibility check failed: tool not readable via the group it is shown in'; END IF;
    SELECT count(*) INTO v_n FROM public.get_group_tools(v_gb) WHERE id = v_tool;
    IF v_n <> 1 THEN RAISE EXCEPTION 'tool_visibility check failed: tool missing from the group it is shown in'; END IF;
    SELECT count(*) INTO v_n
    FROM public.group_members me, LATERAL public.get_group_tools(me.group_id) gt
    WHERE me.user_id = v_viewer AND me.group_id <> v_gb AND gt.id = v_tool;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_visibility check failed: tool listed on a group page it is hidden from'; END IF;
    SELECT count(*), min(g.group_id::text)::uuid INTO v_n, v_gid FROM public.get_tool_visible_groups(ARRAY[v_tool]) g;
    IF v_n <> 1 OR v_gid <> v_gb THEN RAISE EXCEPTION 'tool_visibility check failed: wrong visible groups (% rows)', v_n; END IF;
    SELECT m.match_kind, m.group_id INTO v_kind, v_gid FROM public.get_project_tool_matches(v_proj) m;
    IF v_kind <> 'group' OR v_gid <> v_gb THEN RAISE EXCEPTION 'tool_visibility check failed: matching did not offer the tool via the right group (%)', v_kind; END IF;
    -- a request is allowed now
    INSERT INTO public.tool_requests (tool_id, requester_id, start_date, end_date)
    VALUES (v_tool, v_viewer, CURRENT_DATE, CURRENT_DATE);
    RESET ROLE;

    ---------------- 4. no shared group -> not visible ----------------
    IF EXISTS (SELECT 1 FROM public.tool_shared_groups(v_tool, v_owner, v_stranger)) THEN
      RAISE EXCEPTION 'tool_visibility check failed: stranger shares a group';
    END IF;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_stranger, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.tools WHERE id = v_tool;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_visibility check failed: tool readable without a shared group'; END IF;
    RESET ROLE;

    ---------------- 5. borrower with a past request still sees it after hiding ----------------
    UPDATE public.tool_requests SET status = 'canceled' WHERE tool_id = v_tool;
    INSERT INTO public.tool_group_visibility (tool_id, group_id, is_hidden) VALUES (v_tool, v_gb, true);
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_viewer, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.tools WHERE id = v_tool;
    IF v_n <> 1 THEN RAISE EXCEPTION 'tool_visibility check failed: past borrower lost the tool'; END IF;
    SELECT count(*) INTO v_n FROM public.get_group_tools(v_gb) WHERE id = v_tool;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_visibility check failed: past borrower sees hidden tool on group page'; END IF;
    SELECT m.match_kind INTO v_kind FROM public.get_project_tool_matches(v_proj) m;
    IF v_kind <> 'none' THEN RAISE EXCEPTION 'tool_visibility check failed: matching offered a hidden tool to a past borrower'; END IF;
    RESET ROLE;

    RAISE EXCEPTION 'rollback' USING ERRCODE = 'ZZ999';
  EXCEPTION WHEN SQLSTATE 'ZZ999' THEN
    NULL; -- all checks passed; everything created above is rolled back
  END;
END $$;
