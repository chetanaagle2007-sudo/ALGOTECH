\set ON_ERROR_STOP on
BEGIN;
CREATE SCHEMA payment_business_fixture;
CREATE FUNCTION payment_business_fixture.reject_fixture_notification() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.body='Fixture failure' OR NEW.title='Project Workspace Created: Fixture failure' THEN
    RAISE EXCEPTION 'Fixture notification failure' USING ERRCODE='P0420';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER fixture_reject_notification BEFORE INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION payment_business_fixture.reject_fixture_notification();
DO $$
DECLARE
  actor uuid := gen_random_uuid();
  title text := 'Fixture ' || gen_random_uuid();
  payload jsonb;
  items jsonb := '[{"sort_order":0,"title":"Item","description":"","quantity":1,"unit_amount_minor":100,"line_total_minor":100}]';
  milestone jsonb := '[{"sort_order":0,"title":"Milestone","description":"","deliverable":"","amount_minor":100}]';
  proposal uuid;
  project uuid;
  invoice uuid;
  project_payload jsonb;
  invoice_payload jsonb;
  invoice_items jsonb := '[{"sort_order":0,"description":"Item","quantity":1,"unit_amount_minor":100,"line_total_minor":100}]';
BEGIN
  INSERT INTO auth.users(id,email) VALUES(actor,actor::text||'@example.invalid');
  UPDATE public.user_roles SET role='admin' WHERE user_id=actor;
  payload := jsonb_build_object('client_id',actor,'title',title,'status','sent','overview','Fixture overview',
    'scope_of_work','Fixture scope','deliverables','[]'::jsonb,'technologies','[]'::jsonb,
    'currency','INR','subtotal_minor',100,'discount_minor',0,'tax_rate_bps',0,'tax_minor',0,
    'total_minor',100,'advance_amount_minor',0,'payment_terms','Fixture','estimated_delivery','Fixture','conditions','');
  BEGIN
    PERFORM public.create_portal_proposal(actor,payload,items,jsonb_set(milestone,'{0,amount_minor}','-1'),'Fixture');
    RAISE EXCEPTION 'Invalid milestone was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  ASSERT NOT EXISTS (SELECT FROM public.proposals p WHERE p.client_id=actor);
  ASSERT NOT EXISTS (SELECT FROM public.notifications n WHERE n.user_id=actor);
  ASSERT NOT EXISTS (SELECT FROM public.admin_audit_logs l WHERE l.actor_user_id=actor);
  proposal := (public.create_portal_proposal(actor,payload,items,milestone,'Fixture')->>'id')::uuid;
  ASSERT (SELECT count(*)=1 FROM public.proposal_items WHERE proposal_id=proposal);
  ASSERT (SELECT count(*)=1 FROM public.proposal_milestones WHERE proposal_id=proposal);
  ASSERT (SELECT count(*)=1 FROM public.notifications WHERE entity_id=proposal);
  ASSERT (SELECT count(*)=1 FROM public.admin_audit_logs WHERE target_id=proposal);
  project_payload := jsonb_build_object('client_id',actor,'proposal_id',proposal,'title','Fixture failure',
    'overview','','description','','service_type','Fixture','status','Enquiry Received');
  BEGIN
    PERFORM public.create_portal_project(actor,project_payload);
    RAISE EXCEPTION 'Expected project failure';
  EXCEPTION WHEN SQLSTATE 'P0420' THEN NULL;
  END;
  ASSERT NOT EXISTS (SELECT FROM public.projects WHERE client_id=actor);
  ASSERT NOT EXISTS (SELECT FROM public.admin_audit_logs WHERE actor_user_id=actor AND target_type='project');
  project := (public.create_portal_project(actor,jsonb_set(project_payload,'{title}','"Fixture success"'))->>'id')::uuid;
  ASSERT (SELECT count(*)=1 FROM public.project_milestones WHERE project_id=project);
  ASSERT (SELECT count(*)=1 FROM public.project_activity WHERE project_id=project);
  invoice_payload := jsonb_build_object('invoice_number','FIX-'||actor,'client_id',actor,'project_id',project,
    'proposal_id',proposal,'invoice_kind','full','currency','INR','subtotal_minor',100,'tax_rate_bps',0,
    'tax_minor',0,'total_minor',100,'payment_terms','Fixture','notes','','tax_label','','due_date',current_date);
  BEGIN
    PERFORM public.create_portal_invoice(actor,invoice_payload,invoice_items,'Fixture failure');
    RAISE EXCEPTION 'Expected invoice failure';
  EXCEPTION WHEN SQLSTATE 'P0420' THEN NULL;
  END;
  ASSERT NOT EXISTS (SELECT FROM public.invoices WHERE client_id=actor);
  ASSERT NOT EXISTS (SELECT FROM public.admin_audit_logs WHERE actor_user_id=actor AND target_type='invoice');
  invoice := (public.create_portal_invoice(actor,invoice_payload,invoice_items,'Fixture success')->>'id')::uuid;
  ASSERT (SELECT count(*)=1 FROM public.invoice_items WHERE invoice_id=invoice);
  ASSERT (SELECT count(*)=1 FROM public.notifications WHERE entity_id=invoice);
END;
$$;
ROLLBACK;
