CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE TABLE public.push_devices (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  platform text NOT NULL CHECK (platform IN ('ios', 'android')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX push_devices_user_id_idx ON public.push_devices (user_id);

-- Rows are written only through claim_push_device(); a person may read and remove their own.
GRANT SELECT, DELETE ON public.push_devices TO authenticated;
GRANT ALL ON public.push_devices TO service_role;
REVOKE ALL ON public.push_devices FROM anon;

ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "People see their own phones" ON public.push_devices
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY "People remove their own phones" ON public.push_devices
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE TRIGGER update_push_devices_updated_at
  BEFORE UPDATE ON public.push_devices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Registers the caller's phone. A token belongs to one phone, so when another person signs in
-- on that phone the row moves to them; the previous person stops getting its notifications.
CREATE OR REPLACE FUNCTION public.claim_push_device(p_token text, p_platform text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign-in required' USING ERRCODE = '42501';
  END IF;
  IF p_token IS NULL OR length(p_token) < 16 OR length(p_token) > 512 THEN
    RAISE EXCEPTION 'Invalid device token' USING ERRCODE = '22023';
  END IF;
  IF p_platform IS NULL OR p_platform NOT IN ('ios', 'android') THEN
    RAISE EXCEPTION 'Invalid platform' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.push_devices (user_id, token, platform)
  VALUES (auth.uid(), p_token, p_platform)
  ON CONFLICT (token) DO UPDATE
    SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.claim_push_device(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_push_device(text, text) TO authenticated, service_role;

-- Each approval is pushed to the phone at most once.
ALTER TABLE public.notifications ADD COLUMN pushed_at timestamptz;

-- A "request approved" notice asks the sending function to push it, but only when that person
-- has a phone registered. The call carries the notice id and nothing else, and a failed call
-- never stops the approval.
CREATE OR REPLACE FUNCTION public.push_request_approved()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.push_devices d WHERE d.user_id = NEW.user_id) THEN
    BEGIN
      PERFORM net.http_post(
        url := 'https://wpmelbovrxfyrckhwonf.supabase.co/functions/v1/send-approval-push',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := jsonb_build_object('notification_id', NEW.id)
      );
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.push_request_approved() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER notifications_push_request_approved
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  WHEN (NEW.type = 'request_approved')
  EXECUTE FUNCTION public.push_request_approved();