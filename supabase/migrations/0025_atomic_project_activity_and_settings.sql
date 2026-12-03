BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE FUNCTION public.update_portal_project(
  p_project_id uuid,p_actor_id uuid,p_expected_status text,p_changes jsonb,p_note text,p_announcement boolean
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  p public.projects%ROWTYPE;
  before_status text;
  kind text;
  summary_text text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE='42501'; END IF;
  SELECT * INTO p FROM public.projects WHERE id=p_project_id FOR UPDATE;
  IF NOT FOUND OR p.status IS DISTINCT FROM p_expected_status THEN RETURN NULL; END IF;
  before_status:=p.status;
  IF p_announcement THEN
    IF coalesce(length(btrim(p_note)),0) NOT BETWEEN 3 AND 2000 THEN RAISE EXCEPTION 'Invalid announcement'; END IF;
    kind:='admin_update';
    summary_text:=p_note;
  ELSE
    UPDATE public.projects SET
      status=coalesce(p_changes->>'status',status),
      overview=coalesce(p_changes->>'overview',overview),
      description=coalesce(p_changes->>'description',description),
      target_end_date=coalesce((p_changes->>'target_end_date')::date,target_end_date),
      completed_at=CASE WHEN p_changes->>'status'='Completed' THEN coalesce(completed_at,now()) ELSE completed_at END,
      delivered_at=CASE WHEN p_changes->>'status'='Delivered' THEN coalesce(delivered_at,now()) ELSE delivered_at END
    WHERE id=p.id RETURNING * INTO p;
    kind:=CASE WHEN p.status<>before_status THEN 'status_changed' ELSE 'project_updated' END;
    summary_text:=CASE WHEN kind='status_changed' THEN
      'Status changed from "'||before_status||'" to "'||p.status||'".'||CASE WHEN p_note<>'' THEN ' '||p_note ELSE '' END
      ELSE coalesce(nullif(p_note,''),'Project details updated by administrator.') END;
    INSERT INTO public.admin_audit_logs(actor_user_id,action,target_type,target_id,metadata)
      VALUES(p_actor_id,CASE WHEN kind='status_changed' THEN 'project_status_changed' ELSE 'project_updated' END,
        'project',p.id,jsonb_build_object('from',before_status,'to',p.status));
  END IF;
  INSERT INTO public.project_activity(project_id,actor_id,actor_role,activity_type,summary,metadata)
    VALUES(p.id,p_actor_id,'admin',kind,summary_text,
      CASE WHEN kind='status_changed' THEN jsonb_build_object('from',before_status,'to',p.status) ELSE '{}'::jsonb END);
  IF kind IN ('admin_update','status_changed') THEN
    INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
      VALUES(p.client_id,CASE WHEN kind='status_changed' THEN 'project_status_changed' ELSE 'project_update' END,
        CASE WHEN kind='status_changed' THEN p.title||' → '||p.status ELSE 'Update on '||p.title END,
        CASE WHEN kind='status_changed' THEN summary_text ELSE left(summary_text,140) END,'/client/projects','project',p.id);
  END IF;
  RETURN to_jsonb(p);
END;
$$;

CREATE FUNCTION public.update_billing_settings(p_actor_id uuid,p_changes jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  saved public.billing_settings%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE='42501'; END IF;
  IF jsonb_typeof(p_changes) IS DISTINCT FROM 'object' OR p_changes='{}'::jsonb OR EXISTS (
    SELECT FROM jsonb_object_keys(p_changes) AS k
    WHERE k NOT IN ('business_display_name','tax_registration_label','tax_registration_id','default_tax_rate_bps',
      'default_payment_terms','cancellation_policy','refund_policy','ip_ownership_terms','confidentiality_terms','support_email')
  ) THEN RAISE EXCEPTION 'Invalid settings fields'; END IF;
  INSERT INTO public.billing_settings(id) VALUES('default') ON CONFLICT DO NOTHING;
  UPDATE public.billing_settings SET
    business_display_name=coalesce(p_changes->>'business_display_name',business_display_name),
    tax_registration_label=coalesce(p_changes->>'tax_registration_label',tax_registration_label),
    tax_registration_id=coalesce(p_changes->>'tax_registration_id',tax_registration_id),
    default_tax_rate_bps=coalesce((p_changes->>'default_tax_rate_bps')::integer,default_tax_rate_bps),
    default_payment_terms=coalesce(p_changes->>'default_payment_terms',default_payment_terms),
    cancellation_policy=coalesce(p_changes->>'cancellation_policy',cancellation_policy),
    refund_policy=coalesce(p_changes->>'refund_policy',refund_policy),
    ip_ownership_terms=coalesce(p_changes->>'ip_ownership_terms',ip_ownership_terms),
    confidentiality_terms=coalesce(p_changes->>'confidentiality_terms',confidentiality_terms),
    support_email=coalesce(p_changes->>'support_email',support_email)
  WHERE id='default' RETURNING * INTO saved;
  INSERT INTO public.admin_audit_logs(actor_user_id,action,target_type,metadata)
    VALUES(p_actor_id,'billing_settings_updated','billing_settings',
      jsonb_build_object('fields',(SELECT jsonb_agg(key ORDER BY key) FROM jsonb_object_keys(p_changes) AS key)));
  RETURN to_jsonb(saved);
END;
$$;
REVOKE ALL ON FUNCTION public.update_portal_project(uuid,uuid,text,jsonb,text,boolean),
  public.update_billing_settings(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.update_portal_project(uuid,uuid,text,jsonb,text,boolean),
  public.update_billing_settings(uuid,jsonb) TO service_role;
COMMIT;
