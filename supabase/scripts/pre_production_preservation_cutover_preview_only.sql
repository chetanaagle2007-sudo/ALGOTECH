-- =============================================================================
-- ALGOTECH TECHNOLOGIES — PRESERVATION-FIRST CONVERSION CUTOVER (DRY-RUN ONLY!)
-- =============================================================================
-- RECOMMENDED APPROACH (requires migration 0028_production_test_data_segregation.sql):
--   - Preserves 100% of immutable financial records (invoices, payments,
--     payment_events, refunds) and admin_audit_logs intact as verifiable
--     historical evidence.
--   - Disables ZERO immutability triggers (all 5 stay tgenabled = 'O').
--   - Registers all preserved Gate 2 & Gate 4 test entities in
--     public.production_segregated_entities so they CANNOT contaminate real
--     revenue totals, outstanding balances, live invoices, client dashboards,
--     admin counters, notifications, or transactional email outboxes.
--   - Locks out the 3 synthetic @algotech-qa.invalid accounts permanently
--     (banned_until = 'infinity') and removes their active sessions/tokens.
--   - Removes ONLY queued outbound test email intent rows so enabling
--     PAYMENT_EMAIL_DISPATCH_ENABLED never emails synthetic test accounts.
--
-- !! DO NOT COMMIT TO HOSTED xmcakbwypqgccwrghjqd UNTIL:
--    1. Razorpay Ticket #22458275 refund closes and reconciles.
--    2. Final post-refund off-device .tar.gz.age backup is verified.
--    3. Migration 0028 is approved and applied.
--    4. Owner grants explicit written Approval B.
-- =============================================================================

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

-- 0. Pre-flight safety guards
DO $$
DECLARE
  v_owner_ok boolean;
  v_unexpected_users integer;
  v_triggers_ok integer;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    JOIN public.user_roles r ON r.user_id = u.id
    WHERE u.id = '363b7ce1-1d7a-42b8-8428-dcaafb9145aa'
      AND lower(u.email) = 'chetanaagle2007@gmail.com'
      AND r.role = 'admin'
  ) INTO v_owner_ok;

  IF NOT v_owner_ok THEN
    RAISE EXCEPTION 'SAFETY ABORT: Owner admin 363b7ce1-1d7a-42b8-8428-dcaafb9145aa missing.';
  END IF;

  SELECT count(*) INTO v_unexpected_users
  FROM auth.users u
  WHERE u.id <> '363b7ce1-1d7a-42b8-8428-dcaafb9145aa'
    AND NOT (
      u.id IN (
        '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
        '63ad5ef8-2571-4777-9072-f103873f1369',
        '4370d0d7-7a80-480f-9289-e860862f12b3'
      )
      AND lower(u.email) LIKE '%@algotech-qa.invalid'
    );

  IF v_unexpected_users > 0 THEN
    RAISE EXCEPTION 'SAFETY ABORT: Found % unexpected auth.users row(s).', v_unexpected_users;
  END IF;

  SELECT count(*) INTO v_triggers_ok
  FROM pg_trigger t
  JOIN pg_class c ON c.oid = t.tgrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND NOT t.tgisinternal
    AND t.tgenabled = 'O'
    AND t.tgname IN (
      'trg_payment_events_immutable',
      'trg_project_activity_immutable',
      'trg_proposal_acceptances_immutable',
      'trg_proposals_protect_accepted',
      'trg_admin_audit_logs_immutable'
    );

  IF v_triggers_ok <> 5 THEN
    RAISE EXCEPTION 'SAFETY ABORT: Expected 5/5 enabled immutability triggers, got %.', v_triggers_ok;
  END IF;
END;
$$;

-- 1. Permanently lock out the 3 synthetic QA accounts & clear their sessions
UPDATE auth.users
SET banned_until = 'infinity'
WHERE id IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
)
AND lower(email) LIKE '%@algotech-qa.invalid';

DELETE FROM auth.refresh_tokens
WHERE user_id::text IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

DELETE FROM auth.sessions
WHERE user_id IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

-- 2. Register ALL preserved Gate 2 & Gate 4 test entities as segregated
--    (Zero deletions from immutable financial/audit tables!)
INSERT INTO public.production_segregated_entities (entity_type, entity_id, reason)
VALUES
  ('user', '176c4a55-9c3e-4fa8-ace1-f7377bed5571', 'gate2_synthetic_qa_admin'),
  ('user', '63ad5ef8-2571-4777-9072-f103873f1369', 'gate2_synthetic_qa_client_a'),
  ('user', '4370d0d7-7a80-480f-9289-e860862f12b3', 'gate2_synthetic_qa_client_b'),
  ('proposal', '2b191d17-11e8-4267-b6aa-0028d6569e18', 'gate2_synthetic_proposal'),
  ('project', '258d4ca9-3825-4231-8e80-ea65935ce8a3', 'gate2_synthetic_project'),
  ('conversation', 'd11f75b2-8f4e-4ecf-a19e-d6ee726e2536', 'gate2_synthetic_conversation'),
  ('invoice', 'c7c7d2e8-83ed-495f-aa85-674d5e3fc75e', 'gate2_draft_test_invoice'),
  ('invoice', '3fd0f86b-9e90-4c1b-9ec0-8461cf37134b', 'gate2_issued_test_invoice'),
  ('invoice', '9da4a2f0-366b-4a9c-8d21-17f7876c4f84', 'gate4_testmode_100inr_invoice'),
  ('payment', '48ac684f-0280-414e-bdb1-1a2da9045e04', 'gate4_testmode_pay_UDwYEpkohXXvNC'),
  ('invoice', '1000dbc1-7cfb-48bc-8e3c-58f06d24d5d7', 'mission04_testmode_1000inr_invoice'),
  ('payment', '6bd58e27-189e-42e3-a13e-ac5dc65c9a65', 'mission04_testmode_order_UG9brVY6zpx2VC')
ON CONFLICT (entity_type, entity_id) DO NOTHING;

INSERT INTO public.production_segregated_entities (entity_type, entity_id, reason)
SELECT 'payment_event', id, 'gate4_mission04_testmode_payment_event'
FROM public.payment_events
WHERE payment_id IN (
  '48ac684f-0280-414e-bdb1-1a2da9045e04',
  '6bd58e27-189e-42e3-a13e-ac5dc65c9a65'
)
ON CONFLICT (entity_type, entity_id) DO NOTHING;

INSERT INTO public.production_segregated_entities (entity_type, entity_id, reason)
SELECT 'refund', id, 'gate4_mission04_testmode_refund_event'
FROM public.refunds
WHERE payment_id IN (
  '48ac684f-0280-414e-bdb1-1a2da9045e04',
  '6bd58e27-189e-42e3-a13e-ac5dc65c9a65'
)
ON CONFLICT (entity_type, entity_id) DO NOTHING;

INSERT INTO public.production_segregated_entities (entity_type, entity_id, reason)
SELECT 'audit_log', id, 'gate2_gate4_synthetic_admin_audit'
FROM public.admin_audit_logs
WHERE actor_user_id = '176c4a55-9c3e-4fa8-ace1-f7377bed5571'
  AND id <> '220bd978-9847-4bbd-9d0e-d33942f4aff2'
ON CONFLICT (entity_type, entity_id) DO NOTHING;

INSERT INTO public.production_segregated_entities (entity_type, entity_id, reason)
SELECT 'notification', id, 'gate2_gate4_synthetic_notification'
FROM public.notifications
WHERE user_id IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
)
OR id IN (
  '2b375b7e-d7b5-4f00-9181-34accbfec749', -- QA proposal_accepted fan-out on owner
  'cda8d1e0-da97-485f-b42d-8ea51eff5c11'  -- QA new_message fan-out on owner
)
ON CONFLICT (entity_type, entity_id) DO NOTHING;

-- 3. Prevent synthetic test payment receipt emails from ever dispatching on un-pause
DELETE FROM public.payment_email_outbox
WHERE payment_id IN (
  '48ac684f-0280-414e-bdb1-1a2da9045e04',
  '6bd58e27-189e-42e3-a13e-ac5dc65c9a65'
);

-- 4. Founder-confirmed disposition: preserve and segregate demo enquiry ec66910a
--    (Zero deletions of customer, financial, or audit records; clears ONLY unsent outbox row)
INSERT INTO public.production_segregated_entities (entity_type, entity_id, reason)
VALUES
  ('enquiry', 'ec66910a-d225-4d23-b7aa-ae5538caaf87', 'owner_prelaunch_demo_enquiry'),
  ('notification', '758d90ca-8178-4511-bf5b-ac2f9be69047', 'owner_prelaunch_demo_notification')
ON CONFLICT (entity_type, entity_id) DO NOTHING;

DELETE FROM public.enquiry_email_outbox
WHERE enquiry_id = 'ec66910a-d225-4d23-b7aa-ae5538caaf87';

-- 5. Post-cutover preservation & segregation assertions (ALL immutable rows intact!)
DO $$
DECLARE
  v_banned_qa integer;
  v_qa_sessions integer;
  v_triggers_ok integer;
  v_total_tables integer;
  v_forced_rls integer;
  v_overview jsonb;
  v_metrics jsonb;
BEGIN
  SELECT count(*) INTO v_banned_qa
  FROM auth.users
  WHERE id IN (
    '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
  AND banned_until = 'infinity';

  IF v_banned_qa <> 3 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Expected 3 banned synthetic QA users, got %.', v_banned_qa;
  END IF;

  SELECT count(*) INTO v_qa_sessions
  FROM auth.sessions
  WHERE user_id IN (
    '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  );

  IF v_qa_sessions <> 0 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Found % remaining synthetic QA sessions.', v_qa_sessions;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.payments WHERE id = '48ac684f-0280-414e-bdb1-1a2da9045e04')
    OR (SELECT count(*) FROM public.payment_events WHERE payment_id = '48ac684f-0280-414e-bdb1-1a2da9045e04') < 5
    OR NOT EXISTS (SELECT 1 FROM public.admin_audit_logs WHERE id = '220bd978-9847-4bbd-9d0e-d33942f4aff2')
    OR (SELECT count(*) FROM public.admin_audit_logs) < 6
  THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Immutable financial or audit history was unexpectedly altered.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.payment_email_outbox WHERE payment_id = '48ac684f-0280-414e-bdb1-1a2da9045e04') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Synthetic payment email outbox row was not cleared.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.enquiries WHERE id = 'ec66910a-d225-4d23-b7aa-ae5538caaf87') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Preserved demo enquiry ec66910a was unexpectedly deleted.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.enquiry_email_outbox WHERE enquiry_id = 'ec66910a-d225-4d23-b7aa-ae5538caaf87') THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Queued demo enquiry email outbox row was not cleared.';
  END IF;

  v_overview := public.admin_operational_overview();
  v_metrics := v_overview->'metrics';
  IF (v_metrics->>'totalEnquiries')::int <> 0
    OR (v_metrics->>'newEnquiries')::int <> 0
    OR (v_metrics->>'registeredClients')::int <> 0
    OR (v_metrics->>'activeProjects')::int <> 0
    OR (v_metrics->>'acceptedProposals')::int <> 0
    OR (v_metrics->>'pendingInvoices')::int <> 0
    OR (v_metrics->>'confirmedPaymentCount')::int <> 0
    OR (v_metrics->>'activeConversations')::int <> 0
    OR (v_metrics->>'unreadClientMessages')::int <> 0
    OR (v_metrics->>'pendingMilestones')::int <> 0
    OR (v_metrics->'confirmedByCurrency') <> '{}'::jsonb
    OR (v_metrics->'outstandingByCurrency') <> '{}'::jsonb
  THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Overview still contaminated by test records: %', v_metrics;
  END IF;

  SELECT count(*) INTO v_triggers_ok
  FROM pg_trigger t
  JOIN pg_class c ON c.oid = t.tgrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND NOT t.tgisinternal
    AND t.tgenabled = 'O'
    AND t.tgname IN (
      'trg_payment_events_immutable',
      'trg_project_activity_immutable',
      'trg_proposal_acceptances_immutable',
      'trg_proposals_protect_accepted',
      'trg_admin_audit_logs_immutable'
    );

  SELECT count(*), count(*) FILTER (WHERE c.relforcerowsecurity)
  INTO v_total_tables, v_forced_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r';

  IF v_triggers_ok <> 5 OR v_total_tables < 34 OR v_forced_rls <> v_total_tables THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Triggers=%/5, ForcedRLS=%/%.', v_triggers_ok, v_forced_rls, v_total_tables;
  END IF;

  RAISE NOTICE 'PRESERVATION_SEGREGATION_DRY_RUN_OK: 0 contamination in overview, 3/3 QA accounts banned, 0 QA sessions, ALL immutable financial/audit records preserved, 5/5 triggers active, %/% forced RLS.', v_forced_rls, v_total_tables;
END;
$$;

-- ALWAYS keep ROLLBACK; in version control!
ROLLBACK;
