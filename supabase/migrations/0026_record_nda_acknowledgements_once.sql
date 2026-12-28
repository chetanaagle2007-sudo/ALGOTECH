BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';

CREATE FUNCTION public.acknowledge_portal_nda(p_actor_id uuid,p_agreement_id uuid,p_project_id uuid,p_name text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE
  agreement public.nda_agreements%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT FROM public.user_roles WHERE user_id=p_actor_id AND role='client' FOR SHARE)
    OR length(coalesce(btrim(p_name),'')) NOT BETWEEN 2 AND 120
  THEN RAISE EXCEPTION 'Client identity and typed name required' USING ERRCODE='42501'; END IF;
  PERFORM 1 FROM public.profiles WHERE id=p_actor_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF p_project_id IS NOT NULL AND NOT EXISTS (
    SELECT FROM public.projects WHERE id=p_project_id AND client_id=p_actor_id FOR SHARE
  ) THEN RAISE EXCEPTION 'Client does not own the project' USING ERRCODE='42501'; END IF;
  IF p_agreement_id IS NOT NULL THEN
    SELECT * INTO agreement FROM public.nda_agreements a WHERE a.id=p_agreement_id AND a.client_id=p_actor_id
      AND (p_project_id IS NULL OR a.project_id=p_project_id) FOR UPDATE;
    IF NOT FOUND THEN RETURN NULL; END IF;
    IF agreement.status='acknowledged' THEN RETURN to_jsonb(agreement); END IF;
    UPDATE public.nda_agreements SET signed_by_name=btrim(p_name),status='acknowledged',acknowledged_at=now()
      WHERE id=agreement.id RETURNING * INTO agreement;
  ELSE
    SELECT * INTO agreement FROM public.nda_agreements a WHERE a.client_id=p_actor_id
      AND a.project_id IS NOT DISTINCT FROM p_project_id AND a.terms_version='2026.1' AND a.status='acknowledged'
      ORDER BY a.acknowledged_at ASC,a.id LIMIT 1;
    IF FOUND THEN RETURN to_jsonb(agreement); END IF;
    INSERT INTO public.nda_agreements(client_id,project_id,title,terms_version,signed_by_name,status,acknowledged_at)
      VALUES(p_actor_id,p_project_id,'Mutual Confidentiality & NDA Terms','2026.1',btrim(p_name),'acknowledged',now())
      RETURNING * INTO agreement;
  END IF;
  INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
    SELECT user_id,'nda_acknowledged','Confidentiality terms acknowledged','Terms version '||agreement.terms_version||' recorded.',
      '/admin/clients','nda_agreement',agreement.id FROM public.user_roles WHERE role='admin';
  RETURN to_jsonb(agreement);
END;
$$;

REVOKE ALL ON FUNCTION public.acknowledge_portal_nda(uuid,uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.acknowledge_portal_nda(uuid,uuid,uuid,text) TO service_role;
COMMIT;
