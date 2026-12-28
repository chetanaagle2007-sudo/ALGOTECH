BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE FUNCTION public.append_project_document_version(
  p_project_id uuid, p_document_id uuid, p_actor_id uuid, p_expected_version integer,
  p_object_path text, p_mime_type text, p_size_bytes bigint
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  d public.project_documents%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Version registration requires an administrator' USING ERRCODE='42501'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.projects p WHERE p.id=p_project_id
      AND split_part(p_object_path,'/',1)=p.client_id::text AND split_part(p_object_path,'/',2)=p.id::text
      AND split_part(p_object_path,'/',3) ~ '^[A-Za-z0-9._-]{1,160}$'
      AND split_part(p_object_path,'/',3) NOT IN ('.','..')
      AND length(p_object_path)-length(replace(p_object_path,'/',''))=2 FOR SHARE
  ) THEN RAISE EXCEPTION 'Invalid version path' USING ERRCODE='23514'; END IF;
  SELECT * INTO d FROM public.project_documents WHERE id=p_document_id AND project_id=p_project_id
    AND bucket_id='project-documents' FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('code','NOT_FOUND'); END IF;
  IF d.current_version IS DISTINCT FROM p_expected_version THEN RETURN jsonb_build_object('code','STALE_VERSION'); END IF;
  IF EXISTS (SELECT 1 FROM public.project_documents WHERE object_path=p_object_path) THEN
    RAISE EXCEPTION 'Object already registered' USING ERRCODE='23505';
  END IF;
  INSERT INTO public.project_document_versions(document_id,project_id,version_number,object_path,mime_type,size_bytes,uploaded_by)
    VALUES(d.id,d.project_id,d.current_version+1,p_object_path,p_mime_type,p_size_bytes,p_actor_id);
  UPDATE public.project_documents SET current_version=d.current_version+1, object_path=p_object_path,
    mime_type=p_mime_type,size_bytes=p_size_bytes WHERE id=d.id RETURNING * INTO d;
  INSERT INTO public.project_document_activity(document_id,project_id,actor_id,actor_role,event_type,summary,metadata)
    VALUES(d.id,d.project_id,p_actor_id,'admin','version_uploaded','New document version uploaded.',
      jsonb_build_object('version',d.current_version));
  RETURN jsonb_build_object('code','APPENDED','document',to_jsonb(d));
END;
$$;

REVOKE ALL ON FUNCTION public.append_project_document_version(uuid,uuid,uuid,integer,text,text,bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.append_project_document_version(uuid,uuid,uuid,integer,text,text,bigint) TO service_role;
COMMIT;
