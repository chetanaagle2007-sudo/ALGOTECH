BEGIN;
CREATE FUNCTION public.update_portal_enquiry(p_actor_id uuid,p_enquiry_id uuid,p_status text,p_client_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  enquiry public.enquiries%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Enquiry updates require an administrator' USING ERRCODE='42501'; END IF;
  SELECT * INTO enquiry FROM public.enquiries WHERE id=p_enquiry_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('code','NOT_FOUND'); END IF;
  IF p_client_id IS NOT NULL AND (
    (enquiry.client_id IS NOT NULL AND enquiry.client_id<>p_client_id)
    OR NOT EXISTS (
      SELECT FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id
      WHERE p.id=p_client_id AND r.role='client' AND lower(p.email)=lower(enquiry.email)
      FOR SHARE OF p,r
    )
  ) THEN RETURN jsonb_build_object('code','CLIENT_MISMATCH'); END IF;
  IF p_status='converted' AND coalesce(p_client_id,enquiry.client_id) IS NULL
  THEN RETURN jsonb_build_object('code','CLIENT_REQUIRED'); END IF;
  IF enquiry.status IS NOT DISTINCT FROM coalesce(p_status,enquiry.status)
    AND enquiry.client_id IS NOT DISTINCT FROM coalesce(p_client_id,enquiry.client_id)
  THEN RETURN jsonb_build_object('code','UPDATED','enquiry',to_jsonb(enquiry)); END IF;
  UPDATE public.enquiries SET status=coalesce(p_status,status),client_id=coalesce(p_client_id,client_id)
    WHERE id=p_enquiry_id RETURNING * INTO enquiry;
  INSERT INTO public.admin_audit_logs(actor_user_id,action,target_type,target_id,metadata)
  VALUES(p_actor_id,'enquiry_updated','enquiry',p_enquiry_id,jsonb_build_object('status',enquiry.status,'client_id',enquiry.client_id));
  RETURN jsonb_build_object('code','UPDATED','enquiry',to_jsonb(enquiry));
END;
$$;
REVOKE ALL ON FUNCTION public.update_portal_enquiry(uuid,uuid,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_portal_enquiry(uuid,uuid,text,uuid) TO service_role;
COMMIT;
