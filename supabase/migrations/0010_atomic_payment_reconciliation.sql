-- H05: service-only atomic financial reconciliation. Requires 0009.
-- Install only while all financial writers are isolated. No external calls.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- This prelaunch migration does not reinterpret historical financial events.
-- Existing financial rows require an explicit reviewed upgrade plan.
LOCK TABLE public.invoices, public.payments, public.payment_events, public.refunds IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.payments) OR EXISTS (SELECT 1 FROM public.payment_events)
    OR EXISTS (SELECT 1 FROM public.refunds) OR EXISTS (SELECT 1 FROM public.invoices WHERE paid_minor<>0 OR refunded_minor<>0)
  THEN RAISE EXCEPTION 'Existing financial ledger requires a reviewed upgrade; no migration applied'; END IF;
END; $$;
-- Provider-originated refunds do not identify an application actor.
ALTER TABLE public.refunds ALTER COLUMN initiated_by DROP NOT NULL;

-- Durable capture-email intent. Worker delivery and retries are a separate task.
CREATE TABLE public.payment_email_outbox (
  payment_id uuid PRIMARY KEY REFERENCES public.payments(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0)
);
ALTER TABLE public.payment_email_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_email_outbox FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_email_outbox FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.payment_email_outbox TO service_role;

-- Keep payment/refund tenant, invoice and currency references consistent.
ALTER TABLE public.invoices ADD CONSTRAINT invoices_id_client_currency_key UNIQUE (id, client_id, currency);
ALTER TABLE public.payments ADD CONSTRAINT payments_id_invoice_currency_key UNIQUE (id, invoice_id, currency);
ALTER TABLE public.payments DROP CONSTRAINT payments_invoice_id_fkey,
  ADD CONSTRAINT payments_invoice_id_fkey FOREIGN KEY (invoice_id, client_id, currency)
  REFERENCES public.invoices(id, client_id, currency) ON DELETE RESTRICT;
ALTER TABLE public.refunds DROP CONSTRAINT refunds_payment_id_fkey,
  ADD CONSTRAINT refunds_payment_id_fkey FOREIGN KEY (payment_id, invoice_id, currency)
  REFERENCES public.payments(id, invoice_id, currency) ON DELETE RESTRICT;

CREATE FUNCTION public.reconcile_razorpay_event(
  p_event_id text, p_event_type text, p_actor_id uuid,
  p_order_id text, p_provider_payment_id text, p_amount_minor bigint,
  p_currency text, p_status text, p_refund_id text, p_method text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public AS $$
DECLARE
  i public.invoices%ROWTYPE;
  p public.payments%ROWTYPE;
  r public.refunds%ROWTYPE;
  e public.payment_events%ROWTYPE;
  matched_id uuid;
  matched_invoice uuid;
  normalized jsonb;
  duplicate boolean := false;
  first_capture boolean := false;
  refund_total bigint;
  gross bigint;
  refunded bigint;
  net bigint;
  next_invoice_status text;
BEGIN
  IF p_event_id IS NULL OR length(p_event_id) NOT BETWEEN 1 AND 250
    OR p_event_type IS NULL OR length(p_event_type) > 80
    OR p_provider_payment_id IS NULL OR p_provider_payment_id !~ '^pay_[A-Za-z0-9_]+$'
    OR length(p_provider_payment_id) > 120
    OR p_amount_minor IS NULL OR p_amount_minor NOT BETWEEN 1 AND 9007199254740991
    OR p_currency IS NULL OR p_currency !~ '^[A-Z]{3}$' OR p_status IS NULL
  THEN RAISE EXCEPTION 'Invalid reconciliation input'; END IF;

  IF p_refund_id IS NULL THEN
    IF p_order_id IS NULL OR p_order_id !~ '^order_[A-Za-z0-9_]+$' OR length(p_order_id) > 120
      OR p_status NOT IN ('created','pending','failed','authorized','captured')
      OR (p_actor_id IS NOT NULL AND p_event_type <> 'client_verify.' || p_status)
      OR (p_actor_id IS NULL AND NOT (
        (p_event_type = 'payment.failed' AND p_status = 'failed') OR
        (p_event_type = 'payment.authorized' AND p_status IN ('authorized','captured')) OR
        (p_event_type IN ('payment.captured','order.paid') AND p_status = 'captured')
      ))
    THEN RAISE EXCEPTION 'Invalid payment event'; END IF;
    SELECT id, invoice_id INTO matched_id, matched_invoice FROM public.payments
      WHERE provider = 'razorpay' AND provider_order_id = p_order_id;
  ELSE
    IF p_actor_id IS NOT NULL OR p_order_id IS NOT NULL
      OR p_refund_id !~ '^rfnd_[A-Za-z0-9_]+$' OR length(p_refund_id) > 120
      OR p_status NOT IN ('pending','processed','failed')
      OR NOT ((p_event_type = 'refund.created') OR
              (p_event_type = 'refund.processed' AND p_status = 'processed') OR
              (p_event_type = 'refund.failed' AND p_status = 'failed'))
    THEN RAISE EXCEPTION 'Invalid refund event'; END IF;
    SELECT id, invoice_id INTO matched_id, matched_invoice FROM public.payments
      WHERE provider = 'razorpay' AND provider_payment_id = p_provider_payment_id;
  END IF;
  IF matched_id IS NULL THEN RAISE EXCEPTION 'Unmatched provider event; retry or reconcile manually'; END IF;

  -- Same lock order as reserve/finalize. No financial writer may bypass this boundary.
  SELECT * INTO i FROM public.invoices WHERE id = matched_invoice FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Missing invoice'; END IF;
  SELECT * INTO p FROM public.payments WHERE id = matched_id AND invoice_id = i.id FOR UPDATE;
  IF NOT FOUND OR p.provider <> 'razorpay' OR p.client_id <> i.client_id OR p.currency <> i.currency
    OR p_currency IS DISTINCT FROM p.currency::text OR p.provider_order_id IS NULL
    OR (p_refund_id IS NULL AND (p.provider_order_id IS DISTINCT FROM p_order_id OR p.amount_minor <> p_amount_minor))
    OR (p_refund_id IS NOT NULL AND (p.provider_payment_id IS DISTINCT FROM p_provider_payment_id OR p_amount_minor > p.amount_minor))
  THEN RAISE EXCEPTION 'Payment relationship or amount mismatch'; END IF;
  IF p_actor_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.user_roles u WHERE u.user_id = p_actor_id
      AND (u.role = 'admin' OR (u.role = 'client' AND i.client_id = p_actor_id))
  ) THEN RAISE EXCEPTION 'Unauthorized payment actor' USING ERRCODE = '42501'; END IF;

  -- Store only necessary reconciliation fields, not raw provider PII.
  normalized := jsonb_build_object('order_id',p_order_id,'payment_id',p_provider_payment_id,
    'amount_minor',p_amount_minor,'currency',p_currency,'status',p_status,'refund_id',p_refund_id);
  SELECT * INTO e FROM public.payment_events WHERE provider_event_id = p_event_id;
  IF FOUND THEN
    IF e.provider <> 'razorpay' OR e.event_type IS DISTINCT FROM p_event_type
      OR e.payment_id IS DISTINCT FROM p.id OR e.invoice_id IS DISTINCT FROM i.id
      OR NOT e.signature_verified OR e.payload IS DISTINCT FROM normalized
    THEN RAISE EXCEPTION 'Conflicting duplicate payment event'; END IF;
    duplicate := true;
  ELSE
    IF p_refund_id IS NULL THEN
      IF p.status IN ('captured','partially_refunded','refunded') THEN
        -- An order can have multiple attempts, but only one successful capture.
        IF p_status = 'captured' AND p.provider_payment_id IS DISTINCT FROM p_provider_payment_id
        THEN RAISE EXCEPTION 'Conflicting capture; manual reconciliation required'; END IF;
      ELSIF p_status = 'captured' THEN
        first_capture := true;
        UPDATE public.payments SET status='captured', provider_payment_id=p_provider_payment_id,
          method=left(coalesce(p_method,''),60), failure_reason='',
          receipt_number=coalesce(receipt_number,'RCPT-' || p.id::text),
          verified_at=coalesce(verified_at,now()) WHERE id=p.id RETURNING * INTO p;
      ELSIF p_status = 'authorized' AND p.status <> 'authorized' THEN
        UPDATE public.payments SET status='authorized', provider_payment_id=p_provider_payment_id,
          method=left(coalesce(p_method,''),60), failure_reason='' WHERE id=p.id RETURNING * INTO p;
      ELSIF p_status = 'failed' AND p.status IN ('created','pending','failed') THEN
        -- Never bind the order permanently to an unsuccessful attempt.
        UPDATE public.payments SET status='failed', failure_reason='Provider reported a failed attempt'
          WHERE id=p.id RETURNING * INTO p;
      END IF;
    ELSE
      IF p.status NOT IN ('captured','partially_refunded','refunded') THEN
        RAISE EXCEPTION 'Refund arrived before capture; retry after capture reconciliation';
      END IF;
      SELECT * INTO r FROM public.refunds WHERE provider_refund_id=p_refund_id FOR UPDATE;
      IF FOUND THEN
        IF r.payment_id <> p.id OR r.invoice_id <> i.id OR r.currency <> p.currency OR r.amount_minor <> p_amount_minor
        THEN RAISE EXCEPTION 'Conflicting refund identity or amount'; END IF;
        IF r.status <> 'processed' AND (p_status='processed' OR (r.status='pending' AND p_status='failed')) THEN
          UPDATE public.refunds SET status=p_status WHERE id=r.id;
        END IF;
      ELSE
        INSERT INTO public.refunds(payment_id,invoice_id,provider_refund_id,currency,amount_minor,status,initiated_by,reason)
          VALUES(p.id,i.id,p_refund_id,p.currency,p_amount_minor,p_status,NULL,'Provider refund event; initiator not supplied by provider');
      END IF;
      SELECT coalesce(sum(amount_minor),0) INTO refund_total FROM public.refunds WHERE payment_id=p.id AND status='processed';
      IF refund_total > p.amount_minor THEN RAISE EXCEPTION 'Processed refunds exceed captured amount'; END IF;
      IF refund_total > 0 THEN
        UPDATE public.payments SET status=CASE WHEN refund_total=p.amount_minor THEN 'refunded' ELSE 'partially_refunded' END
          WHERE id=p.id RETURNING * INTO p;
      END IF;
    END IF;

    -- The immutable unique event row and all preceding changes commit together.
    INSERT INTO public.payment_events(provider,provider_event_id,event_type,provider_order_id,provider_payment_id,
      payment_id,invoice_id,signature_verified,payload)
      VALUES('razorpay',p_event_id,p_event_type,p.provider_order_id,p_provider_payment_id,p.id,i.id,true,normalized);

    SELECT coalesce(sum(amount_minor),0) INTO gross FROM public.payments
      WHERE invoice_id=i.id AND status IN ('captured','partially_refunded','refunded');
    SELECT coalesce(sum(amount_minor),0) INTO refunded FROM public.refunds WHERE invoice_id=i.id AND status='processed';
    IF refunded > gross THEN RAISE EXCEPTION 'Inconsistent invoice refund ledger'; END IF;
    net := gross-refunded;
    next_invoice_status := CASE
      WHEN i.status IN ('void','draft') THEN i.status
      WHEN gross>0 AND refunded>0 AND net=0 THEN 'refunded'
      WHEN i.total_minor>0 AND net>=i.total_minor THEN 'paid'
      WHEN net>0 THEN 'partially_paid'
      WHEN i.status='overdue' THEN 'overdue'
      ELSE 'issued' END;
    UPDATE public.invoices SET paid_minor=net, refunded_minor=refunded, status=next_invoice_status,
      paid_at=CASE WHEN next_invoice_status='paid' THEN coalesce(paid_at,now()) ELSE NULL END
      WHERE id=i.id RETURNING * INTO i;
    IF first_capture THEN
      INSERT INTO public.notifications(user_id,type,title,body,link_path,entity_type,entity_id)
        VALUES(i.client_id,'payment_verified','Payment confirmed for ' || i.invoice_number,
          'A verified payment has been recorded. Receipt: ' || p.receipt_number,
          '/client/invoices','invoice',i.id);
      INSERT INTO public.payment_email_outbox(payment_id) VALUES(p.id);
    END IF;
  END IF;
  RETURN jsonb_build_object('deduplicated',duplicate,'paymentStatus',p.status,'receiptNumber',p.receipt_number,
    'invoiceStatus',i.status,'firstCapture',first_capture,
    'requiresReview',i.paid_minor>i.total_minor OR i.status IN ('void','draft'));
END;
$$;
REVOKE ALL ON FUNCTION public.reconcile_razorpay_event(text,text,uuid,text,text,bigint,text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_razorpay_event(text,text,uuid,text,text,bigint,text,text,text,text) TO service_role;
COMMIT;
