BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE TABLE public.enquiry_client_invitations (
  enquiry_id uuid PRIMARY KEY REFERENCES public.enquiries(id) ON DELETE RESTRICT,
  email text NOT NULL UNIQUE CHECK (email=lower(email)),
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  requested_at timestamptz NOT NULL DEFAULT now(),
  invited_user_id uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','requested','review'))
);
ALTER TABLE public.enquiry_client_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiry_client_invitations FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.enquiry_client_invitations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.enquiry_client_invitations TO service_role;

CREATE FUNCTION public.reserve_enquiry_client_invite(p_enquiry_id uuid,p_actor_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  e public.enquiries%ROWTYPE;
  claimed uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Invitation requires an administrator' USING ERRCODE='42501'; END IF;
  SELECT * INTO e FROM public.enquiries WHERE id=p_enquiry_id FOR UPDATE;
  IF NOT FOUND OR e.client_id IS NOT NULL OR e.status <> 'under_review'
    OR EXISTS (SELECT 1 FROM auth.users u WHERE lower(u.email)=lower(e.email))
  THEN RETURN jsonb_build_object('code','NOT_ELIGIBLE'); END IF;
  INSERT INTO public.enquiry_client_invitations(enquiry_id,email,requested_by)
    VALUES(e.id,lower(e.email),p_actor_id) ON CONFLICT DO NOTHING RETURNING enquiry_id INTO claimed;
  IF claimed IS NULL THEN RETURN jsonb_build_object('code','HELD'); END IF;
  RETURN jsonb_build_object('code','RESERVED','email',e.email,'fullName',e.full_name);
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_enquiry_client_invite(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_enquiry_client_invite(uuid,uuid) TO service_role;

CREATE FUNCTION public.check_enquiry_conversion_identity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF NEW.status='converted' AND (OLD.status IS DISTINCT FROM NEW.status OR OLD.client_id IS DISTINCT FROM NEW.client_id)
    AND NOT EXISTS (SELECT 1 FROM auth.users u JOIN public.user_roles r ON r.user_id=u.id
      WHERE u.id=NEW.client_id AND r.role='client' AND u.email_confirmed_at IS NOT NULL
      AND lower(u.email)=lower(NEW.email))
  THEN RAISE EXCEPTION 'Verified matching client email is required for conversion' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_enquiry_conversion_identity() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER check_enquiry_conversion_identity AFTER UPDATE ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.check_enquiry_conversion_identity();
COMMIT;
