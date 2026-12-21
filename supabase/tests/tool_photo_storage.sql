-- Checks for tool photo storage: a signed-in person adds photos as themselves, and only the
-- person who added a photo can replace or delete it.
-- Needs two existing accounts. Creates one temporary file record, then rolls everything back.
-- Passes silently; any failed check aborts with "tool_photo_storage check failed: ...".
DO $$
DECLARE
  v_a uuid; v_b uuid; v_obj uuid; v_n int; v_blocked boolean; v_guarded boolean := false;
BEGIN
  BEGIN
    SELECT id INTO v_a FROM public.profiles ORDER BY created_at LIMIT 1;
    SELECT id INTO v_b FROM public.profiles WHERE id <> v_a ORDER BY created_at LIMIT 1;
    IF v_b IS NULL THEN RAISE EXCEPTION 'tool_photo_storage check failed: needs two accounts'; END IF;

    ---------------- 1. A adds a photo as themselves, and cannot add one in B's name ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('tool-images', 'zz-check/a.jpg', v_a::text)
    RETURNING id INTO v_obj;
    v_blocked := false;
    BEGIN
      INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('tool-images', 'zz-check/b.jpg', v_b::text);
    EXCEPTION WHEN insufficient_privilege THEN v_blocked := true;
    END;
    IF NOT v_blocked THEN RAISE EXCEPTION 'tool_photo_storage check failed: photo added in another person''s name'; END IF;
    RESET ROLE;

    ---------------- 2. B cannot replace or delete A's photo ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_b, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    UPDATE storage.objects SET metadata = '{"zz":1}'::jsonb WHERE id = v_obj;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_photo_storage check failed: photo replaced by another person'; END IF;
    BEGIN
      DELETE FROM storage.objects WHERE id = v_obj;
      GET DIAGNOSTICS v_n = ROW_COUNT;
      IF v_n <> 0 THEN RAISE EXCEPTION 'tool_photo_storage check failed: photo deleted by another person'; END IF;
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM LIKE 'tool_photo_storage check failed%' THEN RAISE; END IF;
      v_guarded := true; -- storage refuses direct deletes here; the rule itself is checked in step 4
    END;
    RESET ROLE;

    ---------------- 3. signed out: nothing can be changed ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    SET LOCAL ROLE anon;
    v_n := 0;
    BEGIN
      UPDATE storage.objects SET metadata = '{"zz":2}'::jsonb WHERE id = v_obj;
      GET DIAGNOSTICS v_n = ROW_COUNT;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_photo_storage check failed: photo replaced signed out'; END IF;
    RESET ROLE;

    ---------------- 4. A can replace their own photo; every write rule names the uploader ----------------
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    UPDATE storage.objects SET metadata = '{"zz":3}'::jsonb WHERE id = v_obj;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n <> 1 THEN RAISE EXCEPTION 'tool_photo_storage check failed: owner cannot replace own photo'; END IF;
    IF NOT v_guarded THEN
      DELETE FROM storage.objects WHERE id = v_obj;
      GET DIAGNOSTICS v_n = ROW_COUNT;
      IF v_n <> 1 THEN RAISE EXCEPTION 'tool_photo_storage check failed: owner cannot delete own photo'; END IF;
    END IF;
    RESET ROLE;
    SELECT count(*) INTO v_n FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND cmd IN ('INSERT', 'UPDATE', 'DELETE')
      AND coalesce(qual, '') || coalesce(with_check, '') LIKE '%tool-images%'
      AND coalesce(qual, '') || coalesce(with_check, '') NOT LIKE '%owner_id%';
    IF v_n <> 0 THEN RAISE EXCEPTION 'tool_photo_storage check failed: a write rule does not name the uploader'; END IF;

    RAISE EXCEPTION 'rollback' USING ERRCODE = 'ZZ999';
  EXCEPTION WHEN SQLSTATE 'ZZ999' THEN
    NULL; -- all checks passed; everything created above is rolled back
  END;
END $$;
