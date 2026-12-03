BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
ALTER TABLE public.payment_email_outbox
  ADD COLUMN claim_id uuid,
  ADD COLUMN claimed_at timestamptz,
  ADD COLUMN next_attempt_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN review_required boolean NOT NULL DEFAULT false,
  ADD COLUMN provider_message_id text;
CREATE INDEX payment_email_outbox_dispatchable
  ON public.payment_email_outbox(next_attempt_at,payment_id)
  WHERE delivered_at IS NULL AND claim_id IS NULL AND NOT review_required AND attempts < 5;

CREATE FUNCTION public.claim_payment_email()
RETURNS TABLE (payment_id uuid, claim_id uuid, email text, invoice_number text,
  amount_minor bigint, currency text, receipt_number text)
LANGUAGE sql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
  WITH next_job AS (
    SELECT o.payment_id FROM public.payment_email_outbox o
    WHERE o.delivered_at IS NULL AND o.claim_id IS NULL AND NOT o.review_required
      AND o.attempts < 5 AND o.next_attempt_at <= now()
    ORDER BY o.next_attempt_at, o.payment_id LIMIT 1 FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.payment_email_outbox o SET
      claim_id = gen_random_uuid(), claimed_at = now(), attempts = o.attempts + 1
    FROM next_job n WHERE o.payment_id = n.payment_id
    RETURNING o.payment_id, o.claim_id
  )
  SELECT c.payment_id, c.claim_id, u.email, i.invoice_number, p.amount_minor, p.currency::text, p.receipt_number
  FROM claimed c JOIN public.payments p ON p.id = c.payment_id
  JOIN public.invoices i ON i.id = p.invoice_id LEFT JOIN public.profiles u ON u.id = p.client_id;
$$;

CREATE FUNCTION public.finish_payment_email(p_claim_id uuid, p_outcome text, p_message_id text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
BEGIN
  IF p_outcome IS NULL OR p_outcome NOT IN ('accepted', 'retry', 'review')
    OR (p_outcome = 'accepted' AND coalesce(length(p_message_id), 0) NOT BETWEEN 1 AND 250)
  THEN RAISE EXCEPTION 'Invalid email completion'; END IF;
  UPDATE public.payment_email_outbox o SET
    delivered_at = CASE WHEN p_outcome = 'accepted' THEN now() END,
    provider_message_id = CASE WHEN p_outcome = 'accepted' THEN p_message_id END,
    review_required = p_outcome = 'review' OR (p_outcome = 'retry' AND o.attempts >= 5),
    next_attempt_at = now() + make_interval(mins => 15 * o.attempts),
    claim_id = NULL, claimed_at = NULL
  WHERE o.claim_id = p_claim_id AND o.delivered_at IS NULL;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_payment_email(), public.finish_payment_email(uuid,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_payment_email(), public.finish_payment_email(uuid,text,text) TO service_role;
COMMIT;
