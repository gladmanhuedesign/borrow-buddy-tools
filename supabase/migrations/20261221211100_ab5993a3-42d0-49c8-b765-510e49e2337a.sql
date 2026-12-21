ALTER TABLE public.notifications ADD COLUMN push_nonce uuid;

DROP TRIGGER IF EXISTS notifications_push_request_approved ON public.notifications;

-- A "request approved" notice asks the app's backend to push it, but only when that person has a
-- phone registered. The call carries the notice id and a one-time code stored with the notice;
-- the backend sends nothing unless both match. A failed call never stops the approval.
CREATE OR REPLACE FUNCTION public.push_request_approved()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.push_devices d WHERE d.user_id = NEW.user_id) THEN
    NEW.push_nonce := gen_random_uuid();
    BEGIN
      PERFORM net.http_post(
        url := 'https://hasit.lovable.app/api/public/hooks/approval-push',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := jsonb_build_object('notification_id', NEW.id, 'nonce', NEW.push_nonce)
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
  BEFORE INSERT ON public.notifications
  FOR EACH ROW
  WHEN (NEW.type = 'request_approved')
  EXECUTE FUNCTION public.push_request_approved();