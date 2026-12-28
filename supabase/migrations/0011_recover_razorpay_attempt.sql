BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE FUNCTION public.recover_razorpay_attempt(
  p_payment_id uuid, p_order_id text, p_actor_id uuid, p_provider_payment_id text,
  p_amount_minor bigint, p_currency text, p_status text, p_method text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
DECLARE
  invoice_id_to_lock uuid;
  reservation public.payments%ROWTYPE;
BEGIN
  IF p_status IS NULL OR p_status NOT IN ('authorized', 'captured')
    OR NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_actor_id AND role = 'admin')
  THEN RAISE EXCEPTION 'Invalid recovery actor or status' USING ERRCODE = '42501'; END IF;

  SELECT invoice_id INTO STRICT invoice_id_to_lock FROM public.payments WHERE id = p_payment_id;
  PERFORM 1 FROM public.invoices WHERE id = invoice_id_to_lock FOR UPDATE;
  SELECT * INTO STRICT reservation FROM public.payments
    WHERE id = p_payment_id AND invoice_id = invoice_id_to_lock AND provider = 'razorpay' FOR UPDATE;
  IF reservation.provider_order_id IS NULL THEN
    PERFORM public.finalize_razorpay_order(p_payment_id, p_order_id, p_amount_minor, p_currency);
  ELSIF reservation.provider_order_id IS DISTINCT FROM p_order_id THEN
    RAISE EXCEPTION 'Reservation already linked to a different order';
  END IF;

  RETURN public.reconcile_razorpay_event(
    'recovery:v1:' || p_provider_payment_id || ':' || p_status, 'client_verify.' || p_status,
    p_actor_id, p_order_id, p_provider_payment_id, p_amount_minor, p_currency, p_status, NULL, p_method
  );
END;
$$;
REVOKE ALL ON FUNCTION public.recover_razorpay_attempt(uuid,text,uuid,text,bigint,text,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recover_razorpay_attempt(uuid,text,uuid,text,bigint,text,text,text) TO service_role;
COMMIT;
