BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE FUNCTION public.seed_default_document_folders() RETURNS trigger LANGUAGE plpgsql
SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  INSERT INTO public.project_document_folders(project_id,name,slug,client_visible,created_by)
  VALUES (NEW.id,'Deliverables','deliverables',true,NEW.assigned_admin_id),
    (NEW.id,'Reference files','reference-files',true,NEW.assigned_admin_id),
    (NEW.id,'Internal documents','internal-documents',false,NEW.assigned_admin_id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.seed_default_document_folders() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER seed_default_document_folders AFTER INSERT ON public.projects
  FOR EACH ROW WHEN (NEW.assigned_admin_id IS NOT NULL) EXECUTE FUNCTION public.seed_default_document_folders();

CREATE FUNCTION public.create_document_folder(p_project_id uuid,p_actor_id uuid,
  p_parent_id uuid,p_name text,p_client_visible boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  folder_id uuid := gen_random_uuid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Folder creation requires an administrator' USING ERRCODE='42501'; END IF;
  INSERT INTO public.project_document_folders(id,project_id,parent_folder_id,name,slug,client_visible,created_by)
    VALUES(folder_id,p_project_id,p_parent_id,btrim(p_name),folder_id::text,p_client_visible,p_actor_id);
  INSERT INTO public.project_document_activity(project_id,actor_id,actor_role,event_type,summary,metadata)
    VALUES(p_project_id,p_actor_id,'admin','metadata_updated','Document folder created.',jsonb_build_object('folderId',folder_id));
  RETURN folder_id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_document_folder(uuid,uuid,uuid,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_document_folder(uuid,uuid,uuid,text,boolean) TO service_role;

CREATE FUNCTION public.set_document_workspace_access(
  p_project_id uuid,p_document_id uuid,p_actor_id uuid,p_folder_id uuid,p_access_mode text,p_grant_client boolean
) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  client uuid;
  d public.project_documents%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Document access changes require an administrator' USING ERRCODE='42501'; END IF;
  IF p_access_mode IS NULL OR p_access_mode NOT IN ('client','admin_only','restricted')
    OR p_grant_client IS NULL OR (p_grant_client AND p_access_mode<>'restricted')
  THEN RAISE EXCEPTION 'Invalid document access and grant' USING ERRCODE='23514'; END IF;
  SELECT client_id INTO client FROM public.projects WHERE id=p_project_id FOR SHARE;
  SELECT * INTO d FROM public.project_documents WHERE id=p_document_id AND project_id=p_project_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE public.project_documents SET folder_id=p_folder_id,access_mode=p_access_mode WHERE id=d.id;
  IF p_grant_client THEN
    INSERT INTO public.project_document_access(document_id,project_id,user_id,granted_by)
      VALUES(d.id,p_project_id,client,p_actor_id) ON CONFLICT(document_id,user_id) DO NOTHING;
  ELSE
    DELETE FROM public.project_document_access WHERE document_id=d.id AND project_id=p_project_id;
  END IF;
  INSERT INTO public.project_document_activity(document_id,project_id,actor_id,actor_role,event_type,summary,metadata)
    VALUES(d.id,p_project_id,p_actor_id,'admin','visibility_changed','Document folder and access settings saved.',
      jsonb_build_object('folderId',p_folder_id,'accessMode',p_access_mode,'assignedClientGranted',p_grant_client));
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.set_document_workspace_access(uuid,uuid,uuid,uuid,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_document_workspace_access(uuid,uuid,uuid,uuid,text,boolean) TO service_role;
COMMIT;
