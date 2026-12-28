BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE FUNCTION public.save_project_milestone(p_project_id uuid,p_actor_id uuid,p_milestone_id uuid,
  p_title text,p_description text,p_deliverable text,p_status text,p_due_date date)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  p public.projects%ROWTYPE;
  m public.project_milestones%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE='42501'; END IF;
  SELECT * INTO p FROM public.projects WHERE id=p_project_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF p_milestone_id IS NOT NULL THEN
    UPDATE public.project_milestones SET title=p_title,description=p_description,deliverable=p_deliverable,
      status=p_status,due_date=p_due_date,completed_at=CASE WHEN p_status='completed' THEN coalesce(completed_at,now()) END
    WHERE id=p_milestone_id AND project_id=p.id RETURNING * INTO m;
    IF NOT FOUND THEN RETURN NULL; END IF;
  ELSE
    INSERT INTO public.project_milestones(project_id,title,description,deliverable,status,due_date,completed_at,sort_order)
      SELECT p.id,p_title,p_description,p_deliverable,p_status,p_due_date,
        CASE WHEN p_status='completed' THEN now() END,coalesce(max(sort_order)+1,0)
      FROM public.project_milestones WHERE project_id=p.id RETURNING * INTO m;
  END IF;
  INSERT INTO public.project_activity(project_id,actor_id,actor_role,activity_type,summary)
    VALUES(p.id,p_actor_id,'admin',CASE WHEN m.status='completed' THEN 'milestone_completed' ELSE 'milestone_updated' END,
      'Milestone "'||m.title||'" marked '||replace(m.status,'_',' ')||'.');
  INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
    VALUES(p.client_id,'milestone_updated',p.title||': Milestone update',
      '"'||m.title||'" is now '||replace(m.status,'_',' ')||'.','/client/projects','project',p.id);
  RETURN to_jsonb(m);
END;
$$;

CREATE FUNCTION public.submit_project_feedback(p_project_id uuid,p_actor_id uuid,p_comment text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  p public.projects%ROWTYPE;
  f public.project_feedback%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='client' FOR SHARE)
  THEN RETURN NULL; END IF;
  SELECT * INTO p FROM public.projects WHERE id=p_project_id AND client_id=p_actor_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF coalesce(length(btrim(p_comment)),0) NOT BETWEEN 3 AND 3000 THEN RAISE EXCEPTION 'Invalid feedback'; END IF;
  SELECT * INTO f FROM public.project_feedback WHERE project_id=p.id AND client_id=p_actor_id AND comment=p_comment
    AND created_at>=now()-interval '2 minutes' ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN RETURN to_jsonb(f); END IF;
  IF (SELECT count(*) FROM public.project_feedback WHERE client_id=p_actor_id AND project_id=p.id AND created_at>=now()-interval '1 hour') >= 10
  THEN RAISE EXCEPTION 'Feedback rate limit reached' USING ERRCODE='P0429'; END IF;
  INSERT INTO public.project_feedback(project_id,client_id,comment) VALUES(p.id,p_actor_id,p_comment) RETURNING * INTO f;
  INSERT INTO public.project_activity(project_id,actor_id,actor_role,activity_type,summary)
    VALUES(p.id,p_actor_id,'client','client_feedback','Client feedback posted.');
  INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
    SELECT user_id,'project_feedback','Client feedback on '||p.title,left(p_comment,140),
      '/admin/projects?project='||p.id,'project',p.id FROM public.user_roles WHERE role='admin';
  RETURN to_jsonb(f);
END;
$$;
REVOKE INSERT ON public.project_feedback FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.save_project_milestone(uuid,uuid,uuid,text,text,text,text,date),
  public.submit_project_feedback(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_project_milestone(uuid,uuid,uuid,text,text,text,text,date),
  public.submit_project_feedback(uuid,uuid,text) TO service_role;

CREATE FUNCTION public.admin_operational_overview() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = pg_catalog AS $$
  SELECT jsonb_build_object('metrics',jsonb_build_object(
    'totalEnquiries',(SELECT count(*) FROM public.enquiries),
    'newEnquiries',(SELECT count(*) FROM public.enquiries WHERE status='new'),
    'registeredClients',(SELECT count(*) FROM public.user_roles WHERE role='client'),
    'activeConversations',(SELECT count(*) FROM public.conversations WHERE status='open'),
    'unreadClientMessages',(SELECT count(*) FROM public.messages WHERE sender_role='client' AND read_at IS NULL),
    'pendingProposals',(SELECT count(*) FROM public.proposals WHERE status IN ('sent','viewed','changes_requested')),
    'acceptedProposals',(SELECT count(*) FROM public.proposals WHERE status='accepted'),
    'activeProjects',(SELECT count(*) FROM public.projects WHERE status NOT IN ('Completed','Delivered','Cancelled')),
    'completedProjects',(SELECT count(*) FROM public.projects WHERE status IN ('Completed','Delivered')),
    'pendingMilestones',(SELECT count(*) FROM public.project_milestones WHERE status<>'completed'),
    'pendingInvoices',(SELECT count(*) FROM public.invoices WHERE status IN ('issued','partially_paid','overdue')),
    'confirmedPaymentCount',(SELECT count(*) FROM public.payments WHERE status IN ('captured','partially_refunded','refunded')),
    'confirmedByCurrency',(SELECT coalesce(jsonb_object_agg(currency,total),'{}'::jsonb) FROM (
      SELECT currency,sum(amount_minor) total FROM public.payments
      WHERE status IN ('captured','partially_refunded','refunded') GROUP BY currency) gross),
    'outstandingByCurrency',(SELECT coalesce(jsonb_object_agg(currency,total),'{}'::jsonb) FROM (
      SELECT currency,sum(total_minor-paid_minor) total FROM public.invoices
      WHERE status IN ('issued','partially_paid','overdue') AND total_minor>paid_minor GROUP BY currency) outstanding)),
    'recentAuditLogs',(SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY created_at DESC,id DESC),'[]'::jsonb)
      FROM (SELECT id,action,target_type,created_at FROM public.admin_audit_logs ORDER BY created_at DESC,id DESC LIMIT 8) a));
$$;
REVOKE ALL ON FUNCTION public.admin_operational_overview() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_operational_overview() TO service_role;
COMMIT;
