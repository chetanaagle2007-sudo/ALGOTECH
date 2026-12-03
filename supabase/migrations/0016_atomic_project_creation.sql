BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
CREATE FUNCTION public.create_portal_project(p_actor_id uuid,p_project jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  input public.projects%ROWTYPE;
  project public.projects%ROWTYPE;
  proposal_version integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Project creation requires an administrator' USING ERRCODE='42501'; END IF;
  input := jsonb_populate_record(NULL::public.projects,p_project);
  IF input.enquiry_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.enquiries WHERE id=input.enquiry_id AND client_id=input.client_id FOR SHARE
  ) THEN RAISE EXCEPTION 'Enquiry is outside the client scope' USING ERRCODE='42501'; END IF;
  IF input.proposal_id IS NOT NULL THEN
    SELECT current_version INTO proposal_version FROM public.proposals
      WHERE id=input.proposal_id AND client_id=input.client_id FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Proposal is outside the client scope' USING ERRCODE='42501'; END IF;
  END IF;
  INSERT INTO public.projects(client_id,enquiry_id,proposal_id,assigned_admin_id,title,overview,description,
    service_type,status,target_start_date,target_end_date)
  VALUES(input.client_id,input.enquiry_id,input.proposal_id,p_actor_id,input.title,input.overview,input.description,
    input.service_type,input.status,input.target_start_date,input.target_end_date) RETURNING * INTO project;
  INSERT INTO public.project_milestones(project_id,sort_order,title,description,deliverable,status)
  SELECT project.id,m.sort_order,m.title,m.description,m.deliverable,'pending'
  FROM public.proposal_milestones m WHERE m.proposal_id=input.proposal_id AND m.version=proposal_version;
  INSERT INTO public.project_activity(project_id,actor_id,actor_role,activity_type,summary)
  VALUES(project.id,p_actor_id,'admin','project_created',format('Project initialized in status "%s".',project.status));
  INSERT INTO public.admin_audit_logs(actor_user_id,action,target_type,target_id,metadata)
  VALUES(p_actor_id,'project_created','project',project.id,jsonb_build_object(
    'status',project.status,'proposalId',project.proposal_id,'enquiryId',project.enquiry_id));
  INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
  VALUES(project.client_id,'project_created','Project Workspace Created: '||project.title,
    'Current status: '||project.status||'. Track milestones and deliverables in your portal.',
    '/client/projects','project',project.id);
  RETURN to_jsonb(project);
END;
$$;
REVOKE ALL ON FUNCTION public.create_portal_project(uuid,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_portal_project(uuid,jsonb) TO service_role;
COMMIT;
