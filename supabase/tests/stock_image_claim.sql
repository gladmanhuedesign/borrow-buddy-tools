-- Checks for the stand-in photo claim (one generation per tool type at a time, three attempts at most).
-- Creates a temporary tool type, exercises claim_stock_image / finish_stock_image, then rolls everything back.
-- Passes silently; any failed check aborts with "stock_image check failed: ...".
DO $$
DECLARE
  v_slug text := 'zz_stock_image_check';
  v_ok boolean; v_status text; v_attempts int; v_path text;
BEGIN
  BEGIN
    INSERT INTO public.tool_types (slug, label, sort_order) VALUES (v_slug, 'ZZ stock image check', 99999);

    -- unknown tool type is refused
    IF public.claim_stock_image('zz_no_such_type') THEN RAISE EXCEPTION 'stock_image check failed: unknown type claimed'; END IF;

    -- first claim wins, second is refused while it is being made
    IF NOT public.claim_stock_image(v_slug) THEN RAISE EXCEPTION 'stock_image check failed: first claim refused'; END IF;
    IF public.claim_stock_image(v_slug) THEN RAISE EXCEPTION 'stock_image check failed: second claim allowed'; END IF;

    -- a claim older than 10 minutes counts as abandoned and can be retaken
    UPDATE public.tool_types SET stock_image_started_at = now() - interval '11 minutes' WHERE slug = v_slug;
    IF NOT public.claim_stock_image(v_slug) THEN RAISE EXCEPTION 'stock_image check failed: stale claim not retaken'; END IF;

    -- released (out of credits / throttled) does not use up an attempt
    PERFORM public.finish_stock_image(v_slug, 'released');
    SELECT stock_image_status, stock_image_attempts INTO v_status, v_attempts FROM public.tool_types WHERE slug = v_slug;
    IF v_status <> 'none' OR v_attempts <> 1 THEN RAISE EXCEPTION 'stock_image check failed: release gave status %, attempts %', v_status, v_attempts; END IF;

    -- failures can be retried, but three attempts stop it
    IF NOT public.claim_stock_image(v_slug) THEN RAISE EXCEPTION 'stock_image check failed: retry after release refused'; END IF;
    PERFORM public.finish_stock_image(v_slug, 'failed');
    IF NOT public.claim_stock_image(v_slug) THEN RAISE EXCEPTION 'stock_image check failed: retry after failure refused'; END IF;
    PERFORM public.finish_stock_image(v_slug, 'failed');
    IF public.claim_stock_image(v_slug) THEN RAISE EXCEPTION 'stock_image check failed: fourth attempt allowed'; END IF;

    -- a finished stand-in is never generated again
    UPDATE public.tool_types SET stock_image_attempts = 0, stock_image_status = 'none' WHERE slug = v_slug;
    IF NOT public.claim_stock_image(v_slug) THEN RAISE EXCEPTION 'stock_image check failed: claim after reset refused'; END IF;
    PERFORM public.finish_stock_image(v_slug, 'ready', v_slug || '.webp');
    SELECT stock_image_status, stock_image_path INTO v_status, v_path FROM public.tool_types WHERE slug = v_slug;
    IF v_status <> 'ready' OR v_path <> v_slug || '.webp' THEN RAISE EXCEPTION 'stock_image check failed: ready not recorded'; END IF;
    IF public.claim_stock_image(v_slug) THEN RAISE EXCEPTION 'stock_image check failed: ready type claimed again'; END IF;

    -- signed-in users cannot call the claim or change the columns themselves
    IF has_function_privilege('authenticated', 'public.claim_stock_image(text)', 'EXECUTE')
       OR has_function_privilege('authenticated', 'public.finish_stock_image(text, text, text)', 'EXECUTE')
       OR has_function_privilege('anon', 'public.claim_stock_image(text)', 'EXECUTE') THEN
      RAISE EXCEPTION 'stock_image check failed: claim functions callable from the app';
    END IF;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    BEGIN
      UPDATE public.tool_types SET stock_image_path = 'hacked.webp' WHERE slug = v_slug;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    RESET ROLE;
    SELECT stock_image_path INTO v_path FROM public.tool_types WHERE slug = v_slug;
    IF v_path = 'hacked.webp' THEN RAISE EXCEPTION 'stock_image check failed: a user changed the stand-in path'; END IF;

    RAISE EXCEPTION 'rollback' USING ERRCODE = 'ZZ999';
  EXCEPTION WHEN SQLSTATE 'ZZ999' THEN
    NULL; -- all checks passed; everything created above is rolled back
  END;
END $$;
