\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
  actor uuid := gen_random_uuid();
  owner_id uuid := gen_random_uuid();
  unrelated uuid := gen_random_uuid();
  project uuid := gen_random_uuid();
  document uuid;
  initial_path text := owner_id||'/'||project||'/first.pdf';
  new_path text := owner_id||'/'||project||'/second.pdf';
  history jsonb;
  parent_folder uuid;
  nested_folder uuid;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(actor,actor||'@example.invalid'),
    (owner_id,owner_id||'@example.invalid'), (unrelated,unrelated||'@example.invalid');
  UPDATE public.user_roles SET role='admin' WHERE user_id=actor;
  INSERT INTO public.projects(id,client_id,title,assigned_admin_id) VALUES(project,owner_id,'Version delivery fixture',actor);
  ASSERT (SELECT count(*)=3 FROM public.project_document_folders WHERE project_id=project);
  document := (public.register_project_document(project,actor,'Version fixture','deliverable',initial_path,
    'application/pdf',10,true)->>'id')::uuid;
  ASSERT (public.append_project_document_version(project,document,actor,1,new_path,'application/pdf',20)->>'code')='APPENDED';
  ASSERT (public.append_project_document_version(project,document,actor,1,new_path,'application/pdf',20)->>'code')='STALE_VERSION';
  ASSERT (public.authorized_project_document_delivery(project,document,owner_id)->>'object_path')=new_path;
  ASSERT (public.authorized_document_version_delivery(project,document,owner_id,1)->>'object_path')=initial_path;
  ASSERT public.authorized_document_version_delivery(project,document,unrelated,1) IS NULL;
  ASSERT public.list_authorized_document_versions(project,document,unrelated) IS NULL;
  history := public.list_authorized_document_versions(project,document,owner_id);
  ASSERT jsonb_array_length(history)=2 AND NOT (history->0 ? 'object_path');
  ASSERT public.set_document_workspace_access(project,document,actor,NULL,'restricted',true);
  ASSERT (public.authorized_document_version_delivery(project,document,owner_id,1)->>'object_path')=initial_path;
  ASSERT public.set_document_workspace_access(project,document,actor,NULL,'restricted',false);
  ASSERT public.authorized_document_version_delivery(project,document,owner_id,1) IS NULL;
  parent_folder := public.create_document_folder(project,actor,NULL,'Hidden folder',false);
  nested_folder := public.create_document_folder(project,actor,parent_folder,'Nested folder',true);
  ASSERT public.set_document_workspace_access(project,document,actor,nested_folder,'restricted',true);
  ASSERT public.authorized_document_version_delivery(project,document,owner_id,1) IS NULL;
  BEGIN
    PERFORM public.set_document_workspace_access(project,document,actor,NULL,'restricted',true);
    RAISE EXCEPTION 'Hidden folder protection unexpectedly removed';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Moving this document would remove inherited protection' THEN RAISE; END IF;
  END;
  ASSERT (public.authorized_document_version_delivery(project,document,actor,1)->>'object_path')=initial_path;
  ASSERT NOT has_function_privilege('authenticated','public.authorized_document_version_delivery(uuid,uuid,uuid,integer)','EXECUTE');
  ASSERT NOT has_function_privilege('anon','public.list_authorized_document_versions(uuid,uuid,uuid)','EXECUTE');
END;
$$;
ROLLBACK;
