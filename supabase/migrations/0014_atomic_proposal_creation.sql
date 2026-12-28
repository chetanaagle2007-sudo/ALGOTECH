BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
CREATE FUNCTION public.create_portal_proposal(
  p_actor_id uuid, p_proposal jsonb, p_items jsonb, p_milestones jsonb, p_notification_body text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  input public.proposals%ROWTYPE;
  proposal public.proposals%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Proposal creation requires an administrator' USING ERRCODE='42501'; END IF;
  input := jsonb_populate_record(NULL::public.proposals,p_proposal);
  IF coalesce(input.status,'') NOT IN ('draft','sent')
    OR jsonb_typeof(p_items) IS DISTINCT FROM 'array'
    OR jsonb_typeof(p_milestones) IS DISTINCT FROM 'array'
  THEN RAISE EXCEPTION 'Invalid proposal payload'; END IF;
  IF jsonb_array_length(p_items) NOT BETWEEN 1 AND 50 OR jsonb_array_length(p_milestones)>30
    OR input.total_minor IS DISTINCT FROM input.subtotal_minor-input.discount_minor+input.tax_minor
    OR input.discount_minor>input.subtotal_minor
    OR (input.status='sent' AND coalesce(length(p_notification_body),0) NOT BETWEEN 1 AND 400)
  THEN RAISE EXCEPTION 'Invalid proposal totals or details'; END IF;
  IF input.enquiry_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.enquiries WHERE id=input.enquiry_id AND client_id=input.client_id FOR SHARE
  ) THEN RAISE EXCEPTION 'Enquiry is outside the client scope' USING ERRCODE='42501'; END IF;

  INSERT INTO public.proposals (client_id,enquiry_id,created_by,title,overview,scope_of_work,
    deliverables,technologies,currency,subtotal_minor,discount_minor,tax_rate_bps,tax_minor,total_minor,
    advance_amount_minor,payment_terms,estimated_delivery,conditions,expires_at,status)
  VALUES (input.client_id,input.enquiry_id,p_actor_id,input.title,input.overview,input.scope_of_work,
    input.deliverables,input.technologies,input.currency,input.subtotal_minor,input.discount_minor,
    input.tax_rate_bps,input.tax_minor,input.total_minor,input.advance_amount_minor,input.payment_terms,
    input.estimated_delivery,input.conditions,input.expires_at,input.status) RETURNING * INTO proposal;
  INSERT INTO public.proposal_items(proposal_id,sort_order,title,description,quantity,unit_amount_minor,line_total_minor)
  SELECT proposal.id,i.sort_order,i.title,i.description,i.quantity,i.unit_amount_minor,i.line_total_minor
  FROM jsonb_populate_recordset(NULL::public.proposal_items,p_items) i;
  IF EXISTS (SELECT FROM public.proposal_items i WHERE i.proposal_id=proposal.id
    AND i.line_total_minor<>i.quantity::numeric*i.unit_amount_minor)
    OR proposal.subtotal_minor IS DISTINCT FROM
      (SELECT sum(i.line_total_minor) FROM public.proposal_items i WHERE i.proposal_id=proposal.id)
  THEN RAISE EXCEPTION 'Proposal line totals do not match'; END IF;
  INSERT INTO public.proposal_milestones(proposal_id,sort_order,title,description,deliverable,due_offset_days,amount_minor)
  SELECT proposal.id,m.sort_order,m.title,m.description,m.deliverable,m.due_offset_days,m.amount_minor
  FROM jsonb_populate_recordset(NULL::public.proposal_milestones,p_milestones) m;
  INSERT INTO public.admin_audit_logs(actor_user_id,action,target_type,target_id,metadata)
  VALUES(p_actor_id,CASE WHEN proposal.status='sent' THEN 'proposal_created_and_sent' ELSE 'proposal_draft_created' END,
    'proposal',proposal.id,jsonb_build_object('version',1,'totalMinor',proposal.total_minor,'currency',proposal.currency));
  IF proposal.status='sent' THEN
    INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
    VALUES(proposal.client_id,'proposal_received','New Proposal Received: '||proposal.title,p_notification_body,
      '/client/proposals','proposal',proposal.id);
  END IF;
  RETURN to_jsonb(proposal);
END;
$$;
REVOKE ALL ON FUNCTION public.create_portal_proposal(uuid,jsonb,jsonb,jsonb,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_portal_proposal(uuid,jsonb,jsonb,jsonb,text) TO service_role;
COMMIT;
