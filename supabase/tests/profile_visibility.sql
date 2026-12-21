-- Checks for who can see a profile: yourself, people in a group with you, and people on the
-- other side of a borrow request. Signed-out visitors and unconnected people see nothing.
-- Needs two existing accounts where one owns a tool. Creates a temporary group and request,
-- then rolls everything back.
-- Passes silently; any failed check aborts with "profile_visibility check failed: ...".
DO $$
DECLARE
  v_a uuid; v_b uuid; v_tool uuid; v_group uuid;
  v_stranger uuid := gen_random_uuid();
  v_n int;
BEGIN
  BEGIN
    SELECT owner_id, id INTO v_a, v_tool FROM public.tools ORDER BY created_at LIMIT 1;
    SELECT id INTO v_b FROM public.profiles WHERE id <> v_a ORDER BY created_at LIMIT 1;
    IF v_a IS NULL OR v_b IS NULL THEN
      RAISE EXCEPTION 'profile_visibility check failed: needs two accounts, one owning a tool';
    END IF;

    ---------------- 1. signed out: no profiles ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    SET LOCAL ROLE anon;
    v_n := 0;
    BEGIN
      SELECT count(*) INTO v_n FROM public.profiles;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    IF v_n <> 0 THEN RAISE EXCEPTION 'profile_visibility check failed: profiles readable signed out'; END IF;
    RESET ROLE;

    ---------------- 2. a signed-in person with no connection: no profiles ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_stranger, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.profiles;
    IF v_n <> 0 THEN RAISE EXCEPTION 'profile_visibility check failed: profiles readable by an unconnected person'; END IF;
    RESET ROLE;

    ---------------- 3. with no group and no request between them, B sees only themselves ----------------
    -- (the history trigger records who acted, so act as A while rearranging)
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
    DELETE FROM public.group_members WHERE user_id = v_b;
    UPDATE public.tool_requests SET requester_id = v_a WHERE requester_id = v_b;
    UPDATE public.tools SET owner_id = v_a WHERE owner_id = v_b;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.profiles;
    IF v_n <> 1 THEN RAISE EXCEPTION 'profile_visibility check failed: expected only own profile, saw %', v_n; END IF;
    SELECT count(*) INTO v_n FROM public.profiles WHERE id = v_b;
    IF v_n <> 1 THEN RAISE EXCEPTION 'profile_visibility check failed: own profile not readable'; END IF;
    RESET ROLE;

    ---------------- 4. a shared group makes them visible to each other ----------------
    INSERT INTO public.groups (name, creator_id) VALUES ('ZZ profile check', v_a) RETURNING id INTO v_group;
    INSERT INTO public.group_members (group_id, user_id, role) VALUES (v_group, v_a, 'admin'), (v_group, v_b, 'member');
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.profiles WHERE id = v_a;
    IF v_n <> 1 THEN RAISE EXCEPTION 'profile_visibility check failed: group member not visible'; END IF;
    RESET ROLE;
    DELETE FROM public.group_members WHERE group_id = v_group;

    ---------------- 5. a borrow request makes both sides visible to each other ----------------
    INSERT INTO public.tool_requests (tool_id, requester_id, status, start_date, end_date)
    VALUES (v_tool, v_b, 'pending', CURRENT_DATE, CURRENT_DATE + 1);
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.profiles WHERE id = v_a;
    IF v_n <> 1 THEN RAISE EXCEPTION 'profile_visibility check failed: tool owner not visible to the requester'; END IF;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_n FROM public.profiles WHERE id = v_b;
    IF v_n <> 1 THEN RAISE EXCEPTION 'profile_visibility check failed: requester not visible to the tool owner'; END IF;
    RESET ROLE;

    RAISE EXCEPTION 'rollback' USING ERRCODE = 'ZZ999';
  EXCEPTION WHEN SQLSTATE 'ZZ999' THEN
    NULL; -- all checks passed; everything changed above is rolled back
  END;
END $$;
