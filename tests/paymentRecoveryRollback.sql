\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $$
DECLARE
  actor_id uuid := gen_random_uuid();
  invoice_id uuid := gen_random_uuid();
  reservation_id uuid;
  order_ref text := 'order_' || replace(gen_random_uuid()::text,'-','');
  attempt_ref text := 'pay_' || replace(gen_random_uuid()::text,'-','');
  error_message text;
  claim_ref uuid;
BEGIN
  INSERT INTO auth.users(id,email) VALUES(actor_id,actor_id::text || '@example.invalid');
  INSERT INTO public.user_roles(user_id,role) VALUES(actor_id,'admin')
    ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
  INSERT INTO public.invoices(id,invoice_number,client_id,created_by,subtotal_minor,total_minor,due_date)
    VALUES(invoice_id,'FIX-' || invoice_id,actor_id,actor_id,1000,1000,current_date);
  reservation_id := (public.reserve_razorpay_order(invoice_id,actor_id,1000)->'payment'->>'id')::uuid;
  ASSERT reservation_id IS NOT NULL;
  BEGIN
    PERFORM public.recover_razorpay_attempt(reservation_id,order_ref,actor_id,'invalid',1000,'INR','captured','card');
    RAISE EXCEPTION 'Recovery unexpectedly succeeded';
  EXCEPTION WHEN raise_exception THEN
    GET STACKED DIAGNOSTICS error_message = MESSAGE_TEXT;
    IF error_message <> 'Invalid reconciliation input' THEN RAISE; END IF;
  END;
  ASSERT (SELECT p.provider_order_id IS NULL AND p.status='pending' FROM public.payments p WHERE p.id=reservation_id);
  ASSERT (SELECT i.paid_minor=0 FROM public.invoices i WHERE i.id=invoice_id);
  ASSERT NOT EXISTS (SELECT FROM public.payment_email_outbox o WHERE o.payment_id=reservation_id);
  PERFORM public.recover_razorpay_attempt(reservation_id,order_ref,actor_id,attempt_ref,1000,'INR','captured','card');
  PERFORM public.recover_razorpay_attempt(reservation_id,order_ref,actor_id,attempt_ref,1000,'INR','captured','card');
  ASSERT (SELECT i.paid_minor=1000 FROM public.invoices i WHERE i.id=invoice_id);
  ASSERT (SELECT count(*)=1 FROM public.payment_events e WHERE e.payment_id=reservation_id);
  ASSERT (SELECT count(*)=1 FROM public.payment_email_outbox o WHERE o.payment_id=reservation_id);
  SELECT claim_id INTO STRICT claim_ref FROM public.claim_payment_email();
  ASSERT NOT EXISTS (SELECT FROM public.claim_payment_email());
  ASSERT NOT public.finish_payment_email(gen_random_uuid(),'accepted','foreign-claim');
  ASSERT public.finish_payment_email(claim_ref,'retry',NULL);
  ASSERT NOT EXISTS (SELECT FROM public.claim_payment_email());
  UPDATE public.payment_email_outbox SET next_attempt_at=now() WHERE payment_id=reservation_id;
  SELECT claim_id INTO STRICT claim_ref FROM public.claim_payment_email();
  ASSERT public.finish_payment_email(claim_ref,'accepted','fixture-provider-message');
  ASSERT NOT EXISTS (SELECT FROM public.claim_payment_email());
  ASSERT (SELECT o.attempts=2 AND o.delivered_at IS NOT NULL AND o.provider_message_id='fixture-provider-message'
    FROM public.payment_email_outbox o WHERE o.payment_id=reservation_id);
END;
$$;
ROLLBACK;
