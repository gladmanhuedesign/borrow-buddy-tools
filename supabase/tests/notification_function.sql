-- Checks that notifications can only be written by the database's own steps: a direct call is
-- refused signed out and signed in, while a new request, an approval and a message still notify.
-- Needs two existing accounts where one owns a tool. Creates a temporary request, then rolls back.
-- Passes silently; any failed check aborts with "notification_function check failed: ...".
DO $$
DECLARE
  v_a uuid; v_b uuid; v_tool uuid; v_req uuid; v_n int; v_blocked boolean;
BEGIN
  BEGIN
    SELECT owner_id, id INTO v_a, v_tool FROM public.tools ORDER BY created_at LIMIT 1;
    SELECT id INTO v_b FROM public.profiles WHERE id <> v_a ORDER BY created_at LIMIT 1;
    IF v_a IS NULL OR v_b IS NULL THEN
      RAISE EXCEPTION 'notification_function check failed: needs two accounts, one owning a tool';
    END IF;

    ---------------- 1. signed out: refused ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    SET LOCAL ROLE anon;
    v_blocked := false;
    BEGIN
      PERFORM public.create_notification(v_a, 'request_approved', 'ZZ', 'ZZ', '{}'::jsonb);
    EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'notification_function check failed: callable signed out'; END IF;
    RESET ROLE;

    ---------------- 2. signed in: refused, for others and for yourself ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    v_blocked := false;
    BEGIN
      PERFORM public.create_notification(v_a, 'request_approved', 'ZZ', 'ZZ', '{}'::jsonb);
    EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'notification_function check failed: callable by a signed-in person'; END IF;
    v_blocked := false;
    BEGIN
      INSERT INTO public.notifications (user_id, type, title, message) VALUES (v_a, 'request_approved', 'ZZ', 'ZZ');
    EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'notification_function check failed: notice written straight into the table'; END IF;
    RESET ROLE;

    ---------------- 3. the app's own steps still notify ----------------
    INSERT INTO public.tool_requests (tool_id, requester_id, status, start_date, end_date)
    VALUES (v_tool, v_b, 'pending', CURRENT_DATE, CURRENT_DATE + 1) RETURNING id INTO v_req;
    SELECT count(*) INTO v_n FROM public.notifications
    WHERE user_id = v_a AND type = 'tool_request' AND data->>'request_id' = v_req::text;
    IF v_n <> 1 THEN RAISE EXCEPTION 'notification_function check failed: new request did not notify the owner'; END IF;

    UPDATE public.tool_requests SET status = 'approved' WHERE id = v_req;
    SELECT count(*) INTO v_n FROM public.notifications
    WHERE user_id = v_b AND type = 'request_approved' AND data->>'request_id' = v_req::text;
    IF v_n <> 1 THEN RAISE EXCEPTION 'notification_function check failed: approval did not notify the borrower'; END IF;

    INSERT INTO public.request_messages (request_id, sender_id, content) VALUES (v_req, v_b, 'ZZ check');
    SELECT count(*) INTO v_n FROM public.notifications
    WHERE user_id = v_a AND type = 'request_message' AND data->>'request_id' = v_req::text;
    IF v_n <> 1 THEN RAISE EXCEPTION 'notification_function check failed: message did not notify the other person'; END IF;

    ---------------- 4. the same when a signed-in borrower sends the request and a message ----------------
    SELECT t.owner_id, t.id, me.user_id INTO v_a, v_tool, v_b
    FROM public.tools t
    JOIN public.group_members them ON them.user_id = t.owner_id
    JOIN public.group_members me ON me.group_id = them.group_id AND me.user_id <> t.owner_id
    WHERE EXISTS (SELECT 1 FROM public.tool_shared_groups(t.id, t.owner_id, me.user_id))
    ORDER BY t.created_at LIMIT 1;
    IF v_tool IS NULL THEN RAISE EXCEPTION 'notification_function check failed: needs a tool shared with another member'; END IF;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    INSERT INTO public.tool_requests (tool_id, requester_id, status, start_date, end_date)
    VALUES (v_tool, v_b, 'pending', CURRENT_DATE, CURRENT_DATE + 1) RETURNING id INTO v_req;
    INSERT INTO public.request_messages (request_id, sender_id, content) VALUES (v_req, v_b, 'ZZ check');
    RESET ROLE;
    SELECT count(*) INTO v_n FROM public.notifications
    WHERE user_id = v_a AND type IN ('tool_request', 'request_message') AND data->>'request_id' = v_req::text;
    IF v_n <> 2 THEN RAISE EXCEPTION 'notification_function check failed: signed-in request or message did not notify'; END IF;

    RAISE EXCEPTION 'rollback' USING ERRCODE = 'ZZ999';
  EXCEPTION WHEN SQLSTATE 'ZZ999' THEN
    NULL; -- all checks passed; everything created above is rolled back
  END;
END $$;
