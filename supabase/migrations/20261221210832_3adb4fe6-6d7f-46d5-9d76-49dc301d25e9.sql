DROP FUNCTION IF EXISTS public.claim_push_device(text, text);

ALTER TABLE public.push_devices DROP CONSTRAINT push_devices_token_key;
ALTER TABLE public.push_devices ADD CONSTRAINT push_devices_user_token_key UNIQUE (user_id, token);
ALTER TABLE public.push_devices ADD CONSTRAINT push_devices_token_length CHECK (length(token) BETWEEN 16 AND 512);
CREATE INDEX push_devices_token_idx ON public.push_devices (token);

GRANT INSERT, UPDATE ON public.push_devices TO authenticated;

CREATE POLICY "People add their own phones" ON public.push_devices
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "People refresh their own phones" ON public.push_devices
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));