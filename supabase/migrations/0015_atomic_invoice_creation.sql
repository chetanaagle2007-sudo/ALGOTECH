BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
CREATE FUNCTION public.create_portal_invoice(p_actor_id uuid,p_invoice jsonb,p_items jsonb,p_notification_body text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  input public.invoices%ROWTYPE;
  invoice public.invoices%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin' FOR SHARE)
  THEN RAISE EXCEPTION 'Invoice creation requires an administrator' USING ERRCODE='42501'; END IF;
  input := jsonb_populate_record(NULL::public.invoices,p_invoice);
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR coalesce(length(p_notification_body),0) NOT BETWEEN 1 AND 400
  THEN RAISE EXCEPTION 'Invalid invoice payload'; END IF;
  IF jsonb_array_length(p_items) NOT BETWEEN 1 AND 50 OR
    input.total_minor IS DISTINCT FROM input.subtotal_minor+input.tax_minor OR
    input.tax_minor IS DISTINCT FROM round(input.subtotal_minor::numeric*input.tax_rate_bps/10000)
  THEN RAISE EXCEPTION 'Invalid invoice totals'; END IF;
  IF (input.project_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.projects WHERE id=input.project_id AND client_id=input.client_id FOR SHARE
  )) OR (input.proposal_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.proposals WHERE id=input.proposal_id AND client_id=input.client_id FOR SHARE
  )) THEN RAISE EXCEPTION 'Invoice record is outside the client scope' USING ERRCODE='42501'; END IF;
  INSERT INTO public.invoices(invoice_number,client_id,project_id,proposal_id,created_by,invoice_kind,
    currency,subtotal_minor,tax_rate_bps,tax_minor,total_minor,payment_terms,notes,tax_label,due_date,status)
  VALUES(input.invoice_number,input.client_id,input.project_id,input.proposal_id,p_actor_id,input.invoice_kind,
    input.currency,input.subtotal_minor,input.tax_rate_bps,input.tax_minor,input.total_minor,input.payment_terms,
    input.notes,input.tax_label,input.due_date,'issued') RETURNING * INTO invoice;
  INSERT INTO public.invoice_items(invoice_id,sort_order,description,quantity,unit_amount_minor,line_total_minor)
  SELECT invoice.id,i.sort_order,i.description,i.quantity,i.unit_amount_minor,i.line_total_minor
  FROM jsonb_populate_recordset(NULL::public.invoice_items,p_items) i;
  IF EXISTS (SELECT FROM public.invoice_items i WHERE i.invoice_id=invoice.id
    AND i.line_total_minor<>i.quantity::numeric*i.unit_amount_minor)
    OR invoice.subtotal_minor IS DISTINCT FROM (
      SELECT sum(i.line_total_minor) FROM public.invoice_items i WHERE i.invoice_id=invoice.id
    ) THEN RAISE EXCEPTION 'Invoice line totals do not match'; END IF;
  INSERT INTO public.admin_audit_logs(actor_user_id,action,target_type,target_id,metadata)
  VALUES(p_actor_id,'invoice_issued','invoice',invoice.id,jsonb_build_object(
    'invoiceNumber',invoice.invoice_number,'totalMinor',invoice.total_minor,'currency',invoice.currency));
  INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
  VALUES(invoice.client_id,'invoice_issued','New Invoice '||invoice.invoice_number,p_notification_body,
    '/client/invoices','invoice',invoice.id);
  RETURN to_jsonb(invoice);
END;
$$;
REVOKE ALL ON FUNCTION public.create_portal_invoice(uuid,jsonb,jsonb,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_portal_invoice(uuid,jsonb,jsonb,text) TO service_role;
COMMIT;
