ALTER TABLE public.tool_types
  ADD COLUMN stock_image_path text,
  ADD COLUMN stock_image_status text NOT NULL DEFAULT 'none'
    CONSTRAINT tool_types_stock_image_status_check CHECK (stock_image_status IN ('none','generating','ready','failed')),
  ADD COLUMN stock_image_started_at timestamptz,
  ADD COLUMN stock_image_attempts integer NOT NULL DEFAULT 0;

GRANT ALL ON public.tool_types TO service_role;

CREATE TABLE public.stock_image_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  tool_type text NOT NULL REFERENCES public.tool_types(slug) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.stock_image_requests TO service_role;
ALTER TABLE public.stock_image_requests ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: only the backend (service role) reads or writes this log.
CREATE INDEX stock_image_requests_user_created_idx ON public.stock_image_requests (user_id, created_at);
CREATE INDEX stock_image_requests_created_idx ON public.stock_image_requests (created_at);
CREATE INDEX stock_image_requests_tool_type_idx ON public.stock_image_requests (tool_type);

-- Claims a tool type for generation. True only for the single caller that may generate now.
CREATE OR REPLACE FUNCTION public.claim_stock_image(p_slug text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_slug text;
BEGIN
  UPDATE public.tool_types
  SET stock_image_status = 'generating',
      stock_image_started_at = now(),
      stock_image_attempts = stock_image_attempts + 1
  WHERE slug = p_slug
    AND stock_image_path IS NULL
    AND stock_image_attempts < 3
    AND (stock_image_status IN ('none','failed')
         OR (stock_image_status = 'generating' AND stock_image_started_at < now() - interval '10 minutes'))
  RETURNING slug INTO v_slug;
  RETURN v_slug IS NOT NULL;
END;
$$;

-- Ends a claim: 'ready' (with path), 'failed' (counts as an attempt) or 'released' (does not count).
CREATE OR REPLACE FUNCTION public.finish_stock_image(p_slug text, p_outcome text, p_path text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_outcome = 'ready' THEN
    IF p_path IS NULL OR p_path = '' THEN
      RAISE EXCEPTION 'A path is required for a ready stand-in photo';
    END IF;
    UPDATE public.tool_types
    SET stock_image_status = 'ready', stock_image_path = p_path
    WHERE slug = p_slug AND stock_image_status = 'generating';
  ELSIF p_outcome = 'failed' THEN
    UPDATE public.tool_types
    SET stock_image_status = 'failed'
    WHERE slug = p_slug AND stock_image_status = 'generating';
  ELSIF p_outcome = 'released' THEN
    UPDATE public.tool_types
    SET stock_image_status = 'none',
        stock_image_started_at = NULL,
        stock_image_attempts = GREATEST(stock_image_attempts - 1, 0)
    WHERE slug = p_slug AND stock_image_status = 'generating';
  ELSE
    RAISE EXCEPTION 'Unknown outcome %', p_outcome;
  END IF;
END;
$$;

-- True when the signed-in caller can see at least one tool of this type that has no photo of its own.
CREATE OR REPLACE FUNCTION public.can_request_stock_image(p_slug text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tools t
    WHERE t.tool_type = p_slug
      AND (t.image_url IS NULL OR t.image_url = '')
      AND public.can_view_tool(t.id, t.owner_id));
$$;

REVOKE ALL ON FUNCTION public.claim_stock_image(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finish_stock_image(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_stock_image(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.finish_stock_image(text, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.can_request_stock_image(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_request_stock_image(text) TO authenticated;