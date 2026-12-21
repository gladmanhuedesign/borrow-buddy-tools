-- Checks for joining a group: nobody can add themselves without an invitation, an invitation
-- lets you join as a regular member only, and the creator and admins can add people.
-- Needs two existing accounts. Creates a temporary group and invitation, then rolls back.
-- Passes silently; any failed check aborts with "group_membership check failed: ...".
DO $$
DECLARE
  v_a uuid; v_b uuid; v_b_email text; v_group uuid; v_n int; v_blocked boolean; v_role text;
BEGIN
  BEGIN
    SELECT id INTO v_a FROM public.profiles ORDER BY created_at LIMIT 1;
    SELECT id INTO v_b FROM public.profiles WHERE id <> v_a ORDER BY created_at LIMIT 1;
    IF v_b IS NULL THEN RAISE EXCEPTION 'group_membership check failed: needs two accounts'; END IF;
    SELECT email INTO v_b_email FROM auth.users WHERE id = v_b;
    INSERT INTO public.groups (name, creator_id) VALUES ('ZZ membership check', v_a) RETURNING id INTO v_group;

    ---------------- 1. without an invitation, B cannot join as member or as admin ----------------
    PERFORM set_config('request.jwt.claims',
      json_build_object('sub', v_b, 'role', 'authenticated', 'email', v_b_email)::text, true);
    SET LOCAL ROLE authenticated;
    FOREACH v_role IN ARRAY ARRAY['member', 'admin'] LOOP
      v_blocked := false;
      BEGIN
        INSERT INTO public.group_members (group_id, user_id, role) VALUES (v_group, v_b, v_role);
      EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
      END;
      IF NOT v_blocked THEN RAISE EXCEPTION 'group_membership check failed: joined as % without an invitation', v_role; END IF;
    END LOOP;
    RESET ROLE;

    ---------------- 2. with an invitation, B joins as a member but not as an admin ----------------
    INSERT INTO public.group_invites (group_id, email, invite_code, expires_at, created_by)
    VALUES (v_group, v_b_email, 'zz-' || gen_random_uuid(), now() + interval '1 day', v_a);
    PERFORM set_config('request.jwt.claims',
      json_build_object('sub', v_b, 'role', 'authenticated', 'email', v_b_email)::text, true);
    SET LOCAL ROLE authenticated;
    v_blocked := false;
    BEGIN
      INSERT INTO public.group_members (group_id, user_id, role) VALUES (v_group, v_b, 'admin');
    EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'group_membership check failed: invitation used to join as admin'; END IF;
    -- an invitation for one person cannot be used to add someone else
    v_blocked := false;
    BEGIN
      INSERT INTO public.group_members (group_id, user_id, role) VALUES (v_group, v_a, 'member');
    EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'group_membership check failed: invitee added another person'; END IF;
    INSERT INTO public.group_members (group_id, user_id, role) VALUES (v_group, v_b, 'member');
    RESET ROLE;
    SELECT count(*) INTO v_n FROM public.group_members WHERE group_id = v_group AND user_id = v_b AND role = 'member';
    IF v_n <> 1 THEN RAISE EXCEPTION 'group_membership check failed: invited person could not join'; END IF;
    DELETE FROM public.group_members WHERE group_id = v_group AND user_id = v_b;
    DELETE FROM public.group_invites WHERE group_id = v_group;

    ---------------- 3. the creator adds themselves as admin, then adds B ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    INSERT INTO public.group_members (group_id, user_id, role) VALUES (v_group, v_a, 'admin');
    INSERT INTO public.group_members (group_id, user_id, role) VALUES (v_group, v_b, 'member');
    RESET ROLE;
    SELECT count(*) INTO v_n FROM public.group_members WHERE group_id = v_group;
    IF v_n <> 2 THEN RAISE EXCEPTION 'group_membership check failed: creator could not add members'; END IF;

    ---------------- 4. a regular member cannot make themselves admin of another group row ----------------
    PERFORM set_config('request.jwt.claims',
      json_build_object('sub', v_b, 'role', 'authenticated', 'email', v_b_email)::text, true);
    SET LOCAL ROLE authenticated;
    UPDATE public.group_members SET role = 'admin' WHERE group_id = v_group AND user_id = v_b;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n <> 0 THEN RAISE EXCEPTION 'group_membership check failed: member promoted themselves'; END IF;
    RESET ROLE;

    RAISE EXCEPTION 'rollback' USING ERRCODE = 'ZZ999';
  EXCEPTION WHEN SQLSTATE 'ZZ999' THEN
    NULL; -- all checks passed; everything created above is rolled back
  END;
END $$;
