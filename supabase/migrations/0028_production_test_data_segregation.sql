-- =============================================================================
-- Migration 0028: Production Test-Data Segregation (Forward-Only, Zero Deletion)
-- =============================================================================
-- Purpose:
--   Allows preserved pre-launch Test Mode invoices, payments, payment_events,
--   refunds, audit logs, enquiries, notifications, and synthetic QA accounts
--   to remain permanently intact in hosted Production (xmcakbwypqgccwrghjqd)
--   WITHOUT contaminating:
--     - real revenue totals (confirmedByCurrency / confirmedPaymentCount)
--     - outstanding invoice balances (outstandingByCurrency / pendingInvoices)
--     - admin operational counters & recent audit logs
--     - transactional email outbox claiming (claim_payment_email / claim_enquiry_email)
--     - admin fan-out notifications (submit_portal_enquiry / submit_project_feedback)
--
-- Safety:
--   - Disables ZERO immutability triggers.
--   - Deletes ZERO financial, payment, refund, or audit rows.
--   - New table public.production_segregated_entities has FORCE ROW LEVEL SECURITY
--     and service_role-only grants (zero anon/authenticated access).
-- =============================================================================

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE TABLE IF NOT EXISTS public.production_segregated_entities (
  entity_type text NOT NULL CHECK (entity_type IN (
    'user',
    'enquiry',
    'proposal',
    'project',
    'conversation',
    'invoice',
    'payment',
    'payment_event',
    'refund',
    'audit_log',
    'notification'
  )),
  entity_id uuid NOT NULL,
  reason text NOT NULL DEFAULT 'preserved_prelaunch_test_evidence',
  segregated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (entity_type, entity_id)
);

ALTER TABLE public.production_segregated_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_segregated_entities FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.production_segregated_entities FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.production_segregated_entities TO service_role;

CREATE OR REPLACE FUNCTION public.is_segregated_test_user(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  SELECT p_user_id IS NOT NULL AND (
    EXISTS (
      SELECT 1
      FROM public.production_segregated_entities s
      WHERE s.entity_type = 'user'
        AND s.entity_id = p_user_id
    )
    OR EXISTS (
      SELECT 1
      FROM public.profiles pr
      WHERE pr.id = p_user_id
        AND (
          lower(pr.email) LIKE '%@algotech-qa.invalid'
          OR lower(pr.email) LIKE '%.invalid'
        )
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_segregated_test_record(p_entity_type text, p_entity_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  SELECT p_entity_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.production_segregated_entities s
    WHERE s.entity_type = p_entity_type
      AND s.entity_id = p_entity_id
  );
$$;

REVOKE ALL ON FUNCTION public.is_segregated_test_user(uuid), public.is_segregated_test_record(text, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_segregated_test_user(uuid), public.is_segregated_test_record(text, uuid)
  TO service_role;

-- ---------------------------------------------------------------------------
-- Operational overview: exclude segregated test records from EVERY metric
-- and financial aggregate while retaining all immutable rows intact.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_operational_overview()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  SELECT jsonb_build_object(
    'metrics', jsonb_build_object(
      'totalEnquiries', (
        SELECT count(*)
        FROM public.enquiries e
        WHERE NOT public.is_segregated_test_record('enquiry', e.id)
          AND NOT public.is_segregated_test_user(e.client_id)
          AND lower(e.email) NOT LIKE '%.invalid'
      ),
      'newEnquiries', (
        SELECT count(*)
        FROM public.enquiries e
        WHERE e.status = 'new'
          AND NOT public.is_segregated_test_record('enquiry', e.id)
          AND NOT public.is_segregated_test_user(e.client_id)
          AND lower(e.email) NOT LIKE '%.invalid'
      ),
      'registeredClients', (
        SELECT count(*)
        FROM public.user_roles r
        WHERE r.role = 'client'
          AND NOT public.is_segregated_test_user(r.user_id)
      ),
      'activeConversations', (
        SELECT count(*)
        FROM public.conversations c
        WHERE c.status = 'open'
          AND NOT public.is_segregated_test_record('conversation', c.id)
          AND NOT public.is_segregated_test_user(c.client_id)
      ),
      'unreadClientMessages', (
        SELECT count(*)
        FROM public.messages m
        JOIN public.conversations c ON c.id = m.conversation_id
        WHERE m.sender_role = 'client'
          AND m.read_at IS NULL
          AND NOT public.is_segregated_test_record('conversation', c.id)
          AND NOT public.is_segregated_test_user(c.client_id)
          AND NOT public.is_segregated_test_user(m.sender_id)
      ),
      'pendingProposals', (
        SELECT count(*)
        FROM public.proposals p
        WHERE p.status IN ('sent', 'viewed', 'changes_requested')
          AND NOT public.is_segregated_test_record('proposal', p.id)
          AND NOT public.is_segregated_test_user(p.client_id)
      ),
      'acceptedProposals', (
        SELECT count(*)
        FROM public.proposals p
        WHERE p.status = 'accepted'
          AND NOT public.is_segregated_test_record('proposal', p.id)
          AND NOT public.is_segregated_test_user(p.client_id)
      ),
      'activeProjects', (
        SELECT count(*)
        FROM public.projects pr
        WHERE pr.status NOT IN ('Completed', 'Delivered', 'Cancelled')
          AND NOT public.is_segregated_test_record('project', pr.id)
          AND NOT public.is_segregated_test_user(pr.client_id)
      ),
      'completedProjects', (
        SELECT count(*)
        FROM public.projects pr
        WHERE pr.status IN ('Completed', 'Delivered')
          AND NOT public.is_segregated_test_record('project', pr.id)
          AND NOT public.is_segregated_test_user(pr.client_id)
      ),
      'pendingMilestones', (
        SELECT count(*)
        FROM public.project_milestones pm
        JOIN public.projects pr ON pr.id = pm.project_id
        WHERE pm.status <> 'completed'
          AND NOT public.is_segregated_test_record('project', pr.id)
          AND NOT public.is_segregated_test_user(pr.client_id)
      ),
      'pendingInvoices', (
        SELECT count(*)
        FROM public.invoices i
        WHERE i.status IN ('issued', 'partially_paid', 'overdue')
          AND NOT public.is_segregated_test_record('invoice', i.id)
          AND NOT public.is_segregated_test_user(i.client_id)
      ),
      'confirmedPaymentCount', (
        SELECT count(*)
        FROM public.payments pay
        WHERE pay.status IN ('captured', 'partially_refunded', 'refunded')
          AND NOT public.is_segregated_test_record('payment', pay.id)
          AND NOT public.is_segregated_test_record('invoice', pay.invoice_id)
          AND NOT public.is_segregated_test_user(pay.client_id)
      ),
      'confirmedByCurrency', (
        SELECT coalesce(jsonb_object_agg(currency, total), '{}'::jsonb)
        FROM (
          SELECT pay.currency, sum(pay.amount_minor) AS total
          FROM public.payments pay
          WHERE pay.status IN ('captured', 'partially_refunded', 'refunded')
            AND NOT public.is_segregated_test_record('payment', pay.id)
            AND NOT public.is_segregated_test_record('invoice', pay.invoice_id)
            AND NOT public.is_segregated_test_user(pay.client_id)
          GROUP BY pay.currency
        ) gross
      ),
      'outstandingByCurrency', (
        SELECT coalesce(jsonb_object_agg(currency, total), '{}'::jsonb)
        FROM (
          SELECT i.currency, sum(i.total_minor - i.paid_minor) AS total
          FROM public.invoices i
          WHERE i.status IN ('issued', 'partially_paid', 'overdue')
            AND i.total_minor > i.paid_minor
            AND NOT public.is_segregated_test_record('invoice', i.id)
            AND NOT public.is_segregated_test_user(i.client_id)
          GROUP BY i.currency
        ) outstanding
      )
    ),
    'recentAuditLogs', (
      SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY created_at DESC, id DESC), '[]'::jsonb)
      FROM (
        SELECT l.id, l.action, l.target_type, l.created_at
        FROM public.admin_audit_logs l
        WHERE NOT public.is_segregated_test_record('audit_log', l.id)
          AND NOT public.is_segregated_test_user(l.actor_user_id)
        ORDER BY l.created_at DESC, l.id DESC
        LIMIT 8
      ) a
    )
  );
$$;

REVOKE ALL ON FUNCTION public.admin_operational_overview() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_operational_overview() TO service_role;

-- ---------------------------------------------------------------------------
-- Outbox claimers: NEVER claim emails for segregated or .invalid recipients
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_payment_email()
RETURNS TABLE (
  payment_id uuid,
  claim_id uuid,
  email text,
  invoice_number text,
  amount_minor bigint,
  currency text,
  receipt_number text
)
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  WITH next_job AS (
    SELECT o.payment_id
    FROM public.payment_email_outbox o
    JOIN public.payments p ON p.id = o.payment_id
    JOIN public.invoices i ON i.id = p.invoice_id
    LEFT JOIN public.profiles u ON u.id = p.client_id
    WHERE o.delivered_at IS NULL
      AND o.claim_id IS NULL
      AND NOT o.review_required
      AND o.attempts < 5
      AND o.next_attempt_at <= now()
      AND NOT public.is_segregated_test_record('payment', p.id)
      AND NOT public.is_segregated_test_record('invoice', i.id)
      AND NOT public.is_segregated_test_user(p.client_id)
      AND lower(coalesce(u.email, '')) NOT LIKE '%.invalid'
    ORDER BY o.next_attempt_at, o.payment_id
    LIMIT 1
    FOR UPDATE OF o SKIP LOCKED
  ), claimed AS (
    UPDATE public.payment_email_outbox o SET
      claim_id = gen_random_uuid(),
      claimed_at = now(),
      attempts = o.attempts + 1
    FROM next_job n
    WHERE o.payment_id = n.payment_id
    RETURNING o.payment_id, o.claim_id
  )
  SELECT c.payment_id, c.claim_id, u.email, i.invoice_number, p.amount_minor, p.currency::text, p.receipt_number
  FROM claimed c
  JOIN public.payments p ON p.id = c.payment_id
  JOIN public.invoices i ON i.id = p.invoice_id
  LEFT JOIN public.profiles u ON u.id = p.client_id;
$$;

CREATE OR REPLACE FUNCTION public.claim_enquiry_email()
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
  WITH next_job AS (
    SELECT o.enquiry_id
    FROM public.enquiry_email_outbox o
    JOIN public.enquiries e ON e.id = o.enquiry_id
    WHERE o.claim_id IS NULL
      AND o.accepted_at IS NULL
      AND NOT o.review_required
      AND o.attempts < 5
      AND o.next_attempt_at <= now()
      AND NOT public.is_segregated_test_record('enquiry', e.id)
      AND NOT public.is_segregated_test_user(e.client_id)
      AND lower(e.email) NOT LIKE '%.invalid'
    ORDER BY o.next_attempt_at, o.enquiry_id
    LIMIT 1
    FOR UPDATE OF o SKIP LOCKED
  ), claimed AS (
    UPDATE public.enquiry_email_outbox o SET
      claim_id = gen_random_uuid(),
      claimed_at = now(),
      attempts = o.attempts + 1
    FROM next_job n
    WHERE o.enquiry_id = n.enquiry_id
    RETURNING o.enquiry_id, o.claim_id
  )
  SELECT jsonb_build_object('claimId', c.claim_id, 'enquiry', to_jsonb(e))
  FROM claimed c
  JOIN public.enquiries e ON e.id = c.enquiry_id;
$$;

REVOKE ALL ON FUNCTION public.claim_payment_email(), public.claim_enquiry_email()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_payment_email(), public.claim_enquiry_email()
  TO service_role;

-- ---------------------------------------------------------------------------
-- Admin fan-out notifications: exclude segregated/archived QA admin accounts
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_portal_enquiry(
  p_actor_id uuid,
  p_scope_key text,
  p_enquiry jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  input public.enquiries%ROWTYPE;
  enquiry public.enquiries%ROWTYPE;
  request_count integer;
  observed_time timestamptz := clock_timestamp();
BEGIN
  input := jsonb_populate_record(NULL::public.enquiries, p_enquiry);
  IF p_scope_key IS NULL OR p_scope_key !~ '^[a-f0-9]{64}$'
    OR lower(coalesce(input.email, '')) !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    OR length(input.email) > 180
    OR coalesce(length(input.full_name), 0) NOT BETWEEN 2 AND 120
    OR coalesce(length(input.subject_or_title), 0) NOT BETWEEN 3 AND 180
    OR coalesce(length(input.details), 0) NOT BETWEEN 15 AND 5000
  THEN
    RAISE EXCEPTION 'Invalid enquiry input';
  END IF;

  INSERT INTO public.enquiry_submission_limits AS limits(scope_key, window_started_at, requests)
    VALUES (p_scope_key, observed_time, 1)
  ON CONFLICT (scope_key) DO UPDATE SET
    requests = CASE
      WHEN limits.window_started_at <= excluded.window_started_at - interval '1 minute' THEN 1
      ELSE least(limits.requests + 1, 6)
    END,
    window_started_at = CASE
      WHEN limits.window_started_at <= excluded.window_started_at - interval '1 minute'
      THEN excluded.window_started_at
      ELSE limits.window_started_at
    END
  RETURNING requests INTO request_count;

  IF request_count > 5 THEN
    RETURN jsonb_build_object('code', 'RATE_LIMITED');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(lower(input.email) || ':' || input.form_type, 143));

  SELECT * INTO enquiry
  FROM public.enquiries e
  WHERE e.client_id IS NOT DISTINCT FROM p_actor_id
    AND lower(e.email) = lower(input.email)
    AND e.form_type = input.form_type
    AND e.created_at >= observed_time - interval '2 minutes'
    AND (
      e.full_name, e.company_name, e.country, e.service_required,
      e.subject_or_title, e.details, e.currency, e.budget_range,
      e.expected_timeline, e.additional_requirements
    ) IS NOT DISTINCT FROM (
      input.full_name, input.company_name, input.country, input.service_required,
      input.subject_or_title, input.details, input.currency, input.budget_range,
      input.expected_timeline, input.additional_requirements
    )
  ORDER BY e.created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('code', 'DUPLICATE');
  END IF;

  INSERT INTO public.enquiries(
    client_id, form_type, full_name, email, company_name, country,
    service_required, subject_or_title, details, currency, budget_range,
    expected_timeline, additional_requirements, correlation_id
  )
  VALUES (
    p_actor_id, input.form_type, input.full_name, lower(input.email), input.company_name,
    input.country, input.service_required, input.subject_or_title, input.details,
    input.currency, input.budget_range, input.expected_timeline,
    input.additional_requirements, input.correlation_id
  )
  RETURNING * INTO enquiry;

  INSERT INTO public.enquiry_email_outbox(enquiry_id) VALUES (enquiry.id);

  INSERT INTO public.notifications(user_id, type, title, body, link_path, entity_type, entity_id)
  SELECT
    r.user_id,
    'new_enquiry',
    'New ' || enquiry.form_type || ' enquiry: ' || enquiry.subject_or_title,
    enquiry.full_name || ' submitted a ' || enquiry.form_type || ' enquiry.',
    '/admin/enquiries',
    'enquiry',
    enquiry.id
  FROM public.user_roles r
  WHERE r.role = 'admin'
    AND NOT public.is_segregated_test_user(r.user_id);

  RETURN jsonb_build_object('code', 'RECORDED');
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_project_feedback(
  p_project_id uuid,
  p_actor_id uuid,
  p_comment text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  p public.projects%ROWTYPE;
  f public.project_feedback%ROWTYPE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_actor_id AND role = 'client' FOR SHARE) THEN
    RETURN NULL;
  END IF;

  SELECT * INTO p
  FROM public.projects
  WHERE id = p_project_id AND client_id = p_actor_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF coalesce(length(btrim(p_comment)), 0) NOT BETWEEN 3 AND 3000 THEN
    RAISE EXCEPTION 'Invalid feedback';
  END IF;

  SELECT * INTO f
  FROM public.project_feedback
  WHERE project_id = p.id
    AND client_id = p_actor_id
    AND comment = p_comment
    AND created_at >= now() - interval '2 minutes'
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN to_jsonb(f);
  END IF;

  IF (
    SELECT count(*)
    FROM public.project_feedback
    WHERE client_id = p_actor_id
      AND project_id = p.id
      AND created_at >= now() - interval '1 hour'
  ) >= 10 THEN
    RAISE EXCEPTION 'Feedback rate limit reached' USING ERRCODE = 'P0429';
  END IF;

  INSERT INTO public.project_feedback(project_id, client_id, comment)
    VALUES (p.id, p_actor_id, p_comment)
  RETURNING * INTO f;

  INSERT INTO public.project_activity(project_id, actor_id, actor_role, activity_type, summary)
    VALUES (p.id, p_actor_id, 'client', 'client_feedback', 'Client feedback posted.');

  INSERT INTO public.notifications(user_id, type, title, body, link_path, entity_type, entity_id)
  SELECT
    user_id,
    'project_feedback',
    'Client feedback on ' || p.title,
    left(p_comment, 140),
    '/admin/projects?project=' || p.id,
    'project',
    p.id
  FROM public.user_roles
  WHERE role = 'admin'
    AND NOT public.is_segregated_test_user(user_id);

  RETURN to_jsonb(f);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_portal_enquiry(uuid, text, jsonb), public.submit_project_feedback(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_portal_enquiry(uuid, text, jsonb), public.submit_project_feedback(uuid, uuid, text)
  TO service_role;

COMMIT;
