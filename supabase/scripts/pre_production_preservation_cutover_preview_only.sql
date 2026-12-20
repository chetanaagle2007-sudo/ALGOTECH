-- =============================================================================
-- ALGOTECH TECHNOLOGIES — PRESERVATION-FIRST CONVERSION CUTOVER (DRY-RUN ONLY!)
-- =============================================================================
-- RECOMMENDED APPROACH (per owner directive):
--   - Preserves 100% of immutable financial records (invoices, payments,
--     payment_events, refunds) and admin_audit_logs intact as verifiable
--     historical evidence.
--   - Disables ZERO immutability triggers (all 5 stay tgenabled = 'O').
--   - Locks out the 3 synthetic @algotech-qa.invalid accounts permanently
--     (banned_until = 'infinity') and removes their active sessions/tokens.
--   - Removes ONLY queued outbound test email intent rows so enabling
--     PAYMENT_EMAIL_DISPATCH_ENABLED never emails synthetic test accounts.
--
-- !! DO NOT COMMIT TO HOSTED xmcakbwypqgccwrghjqd UNTIL:
--    1. Razorpay Ticket #22458275 refund closes and reconciles.
--    2. Final post-refund off-device .tar.gz.age backup is verified.
--    3. Owner grants explicit written Approval B.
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

-- 2. Prevent synthetic test payment receipt email from ever dispatching on un-pause
DELETE FROM public.payment_email_outbox
WHERE payment_id = '48ac684f-0280-414e-bdb1-1a2da9045e04';

-- 3. OPTIONAL: Mark owner demo enquiry ec66910a outbox suppressed (uncomment after owner choice)
/*
DELETE FROM public.enquiry_email_outbox
WHERE enquiry_id = 'ec66910a-d225-4d23-b7aa-ae5538caaf87';
*/

-- 4. Post-cutover preservation & security assertions (ALL immutable rows intact!)
DO $$
DECLARE
  v_banned_qa integer;
  v_qa_sessions integer;
  v_triggers_ok integer;
  v_forced_rls integer;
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

  SELECT count(*) INTO v_forced_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relforcerowsecurity;

  IF v_triggers_ok <> 5 OR v_forced_rls <> 33 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Triggers=%/5, ForcedRLS=%/33.', v_triggers_ok, v_forced_rls;
  END IF;

  RAISE NOTICE 'PRESERVATION_CUTOVER_DRY_RUN_OK: 3/3 QA accounts banned, 0 QA sessions, payment_email_outbox cleared, ALL immutable financial/audit records preserved, 5/5 triggers active, 33/33 forced RLS.';
END;
$$;

-- ALWAYS keep ROLLBACK; in version control!
ROLLBACK;
