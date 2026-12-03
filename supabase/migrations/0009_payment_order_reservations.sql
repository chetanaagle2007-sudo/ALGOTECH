-- H06 foundation. Install only with payment writers isolated; H05 must follow before enabling checkout.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- A failed attempt is not proof that the provider order cannot later capture.
CREATE UNIQUE INDEX payments_one_unresolved_razorpay_order
ON public.payments(invoice_id)
WHERE provider = 'razorpay' AND status IN ('created','pending','authorized','failed');

CREATE FUNCTION public.reserve_razorpay_order(p_invoice_id uuid, p_actor_id uuid, p_amount_minor bigint DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  i public.invoices%ROWTYPE;
  p public.payments%ROWTYPE;
  remaining bigint;
  requested bigint;
  result_code text;
BEGIN
  SELECT * INTO i FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('code','NOT_FOUND'); END IF;
  IF p_actor_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.user_roles r WHERE r.user_id = p_actor_id
    AND (r.role = 'admin' OR (r.role = 'client' AND i.client_id = p_actor_id))
  ) THEN RETURN jsonb_build_object('code','FORBIDDEN'); END IF;
  IF i.status NOT IN ('issued','partially_paid','overdue') OR i.paid_minor >= i.total_minor
    THEN RETURN jsonb_build_object('code','NOT_PAYABLE'); END IF;
  remaining := i.total_minor - i.paid_minor;
  requested := coalesce(p_amount_minor, remaining);
  IF requested <= 0 OR requested > remaining OR requested > 9007199254740991
    THEN RETURN jsonb_build_object('code','INVALID_AMOUNT'); END IF;
  SELECT * INTO p FROM public.payments WHERE invoice_id = i.id AND provider = 'razorpay'
    AND status IN ('created','pending','authorized','failed') FOR UPDATE;
  IF FOUND THEN
    IF p.client_id = i.client_id AND p.currency = i.currency AND p.amount_minor = requested
      AND p.provider_order_id IS NOT NULL AND p.status IN ('created','failed') THEN
      result_code := 'REUSE';
    ELSE
      RETURN jsonb_build_object('code','BUSY');
    END IF;
  ELSE
    INSERT INTO public.payments(invoice_id,client_id,provider,currency,amount_minor,status)
      VALUES(i.id,i.client_id,'razorpay',i.currency,requested,'pending') RETURNING * INTO p;
    result_code := 'RESERVED';
  END IF;
  RETURN jsonb_build_object('code',result_code,'payment',jsonb_build_object(
    'id',p.id,'invoice_id',p.invoice_id,'client_id',p.client_id,'provider_order_id',p.provider_order_id,
    'currency',p.currency,'amount_minor',p.amount_minor,'status',p.status));
END;
$$;

CREATE FUNCTION public.finalize_razorpay_order(p_payment_id uuid, p_order_id text, p_amount_minor bigint, p_currency text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  i public.invoices%ROWTYPE;
  p public.payments%ROWTYPE;
BEGIN
  -- Always acquire the invoice lock before the payment lock, including future H05 writers.
  SELECT i0.* INTO i FROM public.invoices i0 JOIN public.payments p0 ON p0.invoice_id = i0.id
    WHERE p0.id = p_payment_id FOR UPDATE OF i0;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reservation not found'; END IF;
  SELECT * INTO p FROM public.payments WHERE id = p_payment_id AND invoice_id = i.id FOR UPDATE;
  IF NOT FOUND OR p.provider <> 'razorpay' OR p.client_id <> i.client_id OR p.currency <> i.currency
    OR p_amount_minor IS DISTINCT FROM p.amount_minor OR p_currency IS DISTINCT FROM p.currency::text
    OR p_order_id IS NULL OR p_order_id !~ '^order_[A-Za-z0-9_]+$' OR length(p_order_id) > 120
    OR i.status NOT IN ('issued','partially_paid','overdue') OR i.total_minor - i.paid_minor < p.amount_minor
    THEN RAISE EXCEPTION 'Invalid reservation finalization'; END IF;
  IF p.status = 'pending' AND p.provider_order_id IS NULL THEN
    UPDATE public.payments SET provider_order_id = p_order_id, status = 'created'
      WHERE id = p.id RETURNING * INTO p;
  ELSIF p.status <> 'created' OR p.provider_order_id IS DISTINCT FROM p_order_id THEN
    RAISE EXCEPTION 'Reservation already linked or not pending';
  END IF;
  RETURN jsonb_build_object('id',p.id,'invoice_id',p.invoice_id,'client_id',p.client_id,
    'provider_order_id',p.provider_order_id,'currency',p.currency,'amount_minor',p.amount_minor,'status',p.status);
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_razorpay_order(uuid,uuid,bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finalize_razorpay_order(uuid,text,bigint,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_razorpay_order(uuid,uuid,bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.finalize_razorpay_order(uuid,text,bigint,text) TO service_role;
COMMIT;
