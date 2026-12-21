-- Checks for draft tools (photographed, not yet reviewed).
-- Needs one existing account that is in a group. Creates temporary drafts, checks that only
-- the owner can reach them and that saving a draft makes a real tool, then rolls everything back.
-- Passes silently; any failed check aborts with "tool_drafts check failed: ...".
DO $$
DECLARE
  v_owner uuid; v_group uuid; v_cat uuid;
  v_stranger uuid := gen_random_uuid();
  v_draft uuid; v_unnamed uuid; v_tool uuid; v_n int; v_blocked boolean; v_cond text;
BEGIN
  BEGIN
    SELECT user_id, group_id INTO v_owner, v_group FROM public.group_members ORDER BY created_at LIMIT 1;
    IF v_owner IS NULL THEN RAISE EXCEPTION 'tool_drafts check failed: needs an account that is in a group'; END IF;
    SELECT id INTO v_cat FROM public.tool_categories ORDER BY name LIMIT 1;

    ---------------- 1. the owner creates drafts; the owner is taken from the session ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    INSERT INTO public.tool_drafts (name, category_id, condition, power_source, hidden_group_ids, status)
    VALUES ('ZZ draft check', v_cat, 'good', 'corded', ARRAY[v_group], 'ready') RETURNING id INTO v_draft;
    INSERT INTO public.tool_drafts (status) VALUES ('unsure') RETURNING id INTO v_unnamed;
    SELECT count(*) INTO v_n FROM public.tool_drafts WHERE id IN (v_draft, v_unnamed) AND owner_id = v_owner;
    IF v_n <> 2 THEN RAISE EXCEPTION 'tool_drafts check failed: owner cannot see own drafts'; END IF;

    -- a draft cannot be created for someone else
    v_blocked := false;
    BEGIN
      INSERT INTO public.tool_drafts (owner_id, name) VALUES (v_stranger, 'ZZ not mine');
    EXCEPTION WHEN OTHERS THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'tool_drafts check failed: draft created for another person'; END IF;

    -- a draft is not a tool: nothing to see, match or request
    SELECT count(*) INTO v_n FROM public.tools WHERE name = 'ZZ draft check';
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_drafts check failed: draft appears among tools'; END IF;
    IF public.can_request_tool(v_draft) THEN RAISE EXCEPTION 'tool_drafts check failed: draft can be requested'; END IF;

    -- a draft without a name or category cannot be saved as a tool
    v_blocked := false;
    BEGIN
      PERFORM public.publish_tool_draft(v_unnamed);
    EXCEPTION WHEN OTHERS THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'tool_drafts check failed: unnamed draft was saved as a tool'; END IF;
    RESET ROLE;

    ---------------- 2. another signed-in person cannot see, change, delete or save it ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_stranger, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.tool_drafts WHERE id IN (v_draft, v_unnamed);
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_drafts check failed: draft readable by another person'; END IF;
    UPDATE public.tool_drafts SET name = 'ZZ taken' WHERE id = v_draft;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_drafts check failed: draft changed by another person'; END IF;
    DELETE FROM public.tool_drafts WHERE id = v_draft;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_drafts check failed: draft deleted by another person'; END IF;
    v_blocked := false;
    BEGIN
      PERFORM public.publish_tool_draft(v_draft);
    EXCEPTION WHEN OTHERS THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'tool_drafts check failed: draft saved by another person'; END IF;
    RESET ROLE;

    ---------------- 3. signed-out visitors cannot reach the table at all ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    SET LOCAL ROLE anon;
    v_blocked := false;
    BEGIN
      SELECT count(*) INTO v_n FROM public.tool_drafts;
    EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'tool_drafts check failed: table reachable signed out'; END IF;
    RESET ROLE;

    ---------------- 4. the owner saves it: tool, hide setting and condition, draft gone ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    v_tool := public.publish_tool_draft(v_draft);
    SELECT count(*), max(condition) INTO v_n, v_cond FROM public.tools
    WHERE id = v_tool AND owner_id = v_owner AND name = 'ZZ draft check' AND status = 'available';
    IF v_n <> 1 OR v_cond IS DISTINCT FROM 'good' THEN
      RAISE EXCEPTION 'tool_drafts check failed: saved tool is missing or lost its condition';
    END IF;
    SELECT count(*) INTO v_n FROM public.tool_group_visibility WHERE tool_id = v_tool AND group_id = v_group AND is_hidden;
    IF v_n <> 1 THEN RAISE EXCEPTION 'tool_drafts check failed: hide-from-group choice not applied'; END IF;
    SELECT count(*) INTO v_n FROM public.tool_drafts WHERE id = v_draft;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_drafts check failed: draft still there after saving'; END IF;
    RESET ROLE;

    RAISE EXCEPTION 'rollback' USING ERRCODE = 'ZZ999';
  EXCEPTION WHEN SQLSTATE 'ZZ999' THEN
    NULL; -- all checks passed; everything created above is rolled back
  END;
END $$;
