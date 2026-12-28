-- =============================================================================
-- ALGOTECH TECHNOLOGIES — REVIEWED SYNTHETIC QA CLEANUP (DRY-RUN ONLY!)
-- =============================================================================
-- !! WARNING — DO NOT COMMIT THIS SCRIPT TO HOSTED xmcakbwypqgccwrghjqd UNTIL:
--    1. Razorpay Support Ticket #22458275 is resolved and the full INR 100.00
--       Test Mode refund on pay_UDwYEpkohXXvNC is reconciled end-to-end.
--    2. A FRESH post-refund off-device age-encrypted backup (.tar.gz.age) has
--       been created via scripts/omegaPreviewBackup.py, retrieved, verified,
--       and restored into an isolated scratch DB.
--    3. The owner has issued explicit written approval naming the cleanup
--       scope (including disposition of Owner Demo Enquiry ec66910a).
--
-- !! DEFAULT SAFETY POSTURE: This script ALWAYS ends with ROLLBACK; so running
--    it as-is validates every FK order, trigger toggle, and assertion without
--    persisting any change. Only an authorized operator may swap ROLLBACK ->
--    COMMIT in a private session AFTER prerequisites 1–3 above are complete.
--
-- !! NEVER run this script against any database containing real client users
--    (the guard block below aborts immediately if any unexpected user exists).
-- =============================================================================

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

-- ---------------------------------------------------------------------------
-- 0. Pre-flight safety guards (abort immediately if environment is unexpected)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_owner_ok boolean;
  v_unexpected_users integer;
  v_storage_objects integer;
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
    RAISE EXCEPTION 'SAFETY ABORT: Expected owner admin 363b7ce1-1d7a-42b8-8428-dcaafb9145aa (chetanaagle2007@gmail.com) is missing.';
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
    RAISE EXCEPTION 'SAFETY ABORT: Found % unexpected auth.users row(s) outside owner + synthetic QA allowlist.', v_unexpected_users;
  END IF;

  SELECT count(*) INTO v_storage_objects FROM storage.objects;
  IF v_storage_objects > 0 THEN
    RAISE EXCEPTION 'SAFETY ABORT: Found % object(s) in storage.objects; verify and archive Storage bytes first.', v_storage_objects;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. Temporarily disable ONLY the 5 named immutability triggers inside TX
--    (PostgreSQL rolls back trigger DDL automatically on error or ROLLBACK.)
-- ---------------------------------------------------------------------------
ALTER TABLE public.payment_events DISABLE TRIGGER trg_payment_events_immutable;
ALTER TABLE public.project_activity DISABLE TRIGGER trg_project_activity_immutable;
ALTER TABLE public.proposal_acceptances DISABLE TRIGGER trg_proposal_acceptances_immutable;
ALTER TABLE public.proposals DISABLE TRIGGER trg_proposals_protect_accepted;
ALTER TABLE public.admin_audit_logs DISABLE TRIGGER trg_admin_audit_logs_immutable;

-- ---------------------------------------------------------------------------
-- 2. Delete Gate 2 & Gate 4 synthetic records in strict FK child->parent order
--    (Scoped strictly to verified synthetic UUIDs / @algotech-qa.invalid.)
-- ---------------------------------------------------------------------------

-- 2a. Financial ledger & payment outbox (preserves archived evidence in .age backup)
DELETE FROM public.payment_email_outbox
WHERE payment_id IN (
  SELECT id FROM public.payments
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.payment_events
WHERE invoice_id IN (
  SELECT id FROM public.invoices
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.refunds
WHERE payment_id IN (
  SELECT id FROM public.payments
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.payments
WHERE client_id IN (
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

DELETE FROM public.invoice_items
WHERE invoice_id IN (
  SELECT id FROM public.invoices
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.invoices
WHERE client_id IN (
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

-- 2b. Notifications for synthetic users + 2 QA fan-out alerts on owner account
DELETE FROM public.notifications
WHERE user_id IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
)
OR id IN (
  '2b375b7e-d7b5-4f00-9181-34accbfec749', -- QA proposal_accepted fan-out
  'cda8d1e0-da97-485f-b42d-8ea51eff5c11'  -- QA new_message fan-out
);

-- 2c. Messaging
DELETE FROM public.message_attachments
WHERE message_id IN (
  SELECT m.id
  FROM public.messages m
  JOIN public.conversations c ON c.id = m.conversation_id
  WHERE c.client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.messages
WHERE conversation_id IN (
  SELECT id FROM public.conversations
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.conversations
WHERE client_id IN (
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

-- 2d. Project documents workspace
DELETE FROM public.project_document_activity
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.project_document_access
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.project_document_versions
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.project_documents
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.project_document_folders
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

-- 2e. Projects & delivery artifacts
DELETE FROM public.project_activity
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.project_feedback
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.project_tasks
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.project_milestones
WHERE project_id IN (
  SELECT id FROM public.projects
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.projects
WHERE client_id IN (
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

-- 2f. Proposals
DELETE FROM public.proposal_acceptances
WHERE client_id IN (
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

DELETE FROM public.proposal_items
WHERE proposal_id IN (
  SELECT id FROM public.proposals
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.proposal_milestones
WHERE proposal_id IN (
  SELECT id FROM public.proposals
  WHERE client_id IN (
    '63ad5ef8-2571-4777-9072-f103873f1369',
    '4370d0d7-7a80-480f-9289-e860862f12b3'
  )
);

DELETE FROM public.proposals
WHERE client_id IN (
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

-- 2g. Agreements & invitations referencing synthetic users (if any)
DELETE FROM public.nda_agreements
WHERE client_id IN (
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

DELETE FROM public.enquiry_client_invitations
WHERE requested_by = '176c4a55-9c3e-4fa8-ace1-f7377bed5571'
   OR invited_user_id IN (
     '63ad5ef8-2571-4777-9072-f103873f1369',
     '4370d0d7-7a80-480f-9289-e860862f12b3'
   );

-- 2h. Synthetic admin audit logs (PRESERVES owner bootstrap row 220bd978)
DELETE FROM public.admin_audit_logs
WHERE actor_user_id = '176c4a55-9c3e-4fa8-ace1-f7377bed5571'
  AND id <> '220bd978-9847-4bbd-9d0e-d33942f4aff2';

-- 2i. Synthetic QA roles, profiles, and Auth users (PRESERVES owner 363b7ce1)
DELETE FROM public.user_roles
WHERE user_id IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

DELETE FROM public.profiles
WHERE id IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
);

DELETE FROM auth.users
WHERE id IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
)
AND lower(email) LIKE '%@algotech-qa.invalid';

-- ---------------------------------------------------------------------------
-- 3. OPTIONAL — Owner Demo Enquiry ec66910a-d225-4d23-b7aa-ae5538caaf87
--    Owner must explicitly choose ONE option before enabling
--    ENQUIRY_EMAIL_DISPATCH_ENABLED in Production:
--      (A) Uncomment the block below to remove the demo enquiry, its queued
--          outbox row, submission limit counter, and owner alert; OR
--      (B) Keep the enquiry row and manually suppress/clear its outbox row so
--          un-pausing outbound email does NOT dispatch the old "demo" test.
-- ---------------------------------------------------------------------------
/*
DELETE FROM public.enquiry_email_outbox
WHERE enquiry_id = 'ec66910a-d225-4d23-b7aa-ae5538caaf87';

DELETE FROM public.notifications
WHERE id = '758d90ca-8178-4511-bf5b-ac2f9be69047';

DELETE FROM public.enquiry_submission_limits
WHERE requests = 1 AND window_started_at BETWEEN '2026-12-19T12:20:00Z' AND '2026-12-19T12:25:00Z';

DELETE FROM public.enquiries
WHERE id = 'ec66910a-d225-4d23-b7aa-ae5538caaf87'
  AND subject_or_title = 'demo'
  AND lower(email) = 'chetanaagle2007@gmail.com';
*/

-- ---------------------------------------------------------------------------
-- 4. Immediately re-enable ALL 5 immutability triggers
-- ---------------------------------------------------------------------------
ALTER TABLE public.payment_events ENABLE TRIGGER trg_payment_events_immutable;
ALTER TABLE public.project_activity ENABLE TRIGGER trg_project_activity_immutable;
ALTER TABLE public.proposal_acceptances ENABLE TRIGGER trg_proposal_acceptances_immutable;
ALTER TABLE public.proposals ENABLE TRIGGER trg_proposals_protect_accepted;
ALTER TABLE public.admin_audit_logs ENABLE TRIGGER trg_admin_audit_logs_immutable;

-- ---------------------------------------------------------------------------
-- 5. Post-cleanup in-transaction assertions
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_triggers_ok integer;
  v_forced_rls integer;
  v_public_tables integer;
BEGIN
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
    RAISE EXCEPTION 'ASSERTION FAILED: Expected 5 enabled immutability triggers, got %', v_triggers_ok;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM auth.users u
    JOIN public.profiles p ON p.id = u.id
    JOIN public.user_roles r ON r.user_id = u.id
    WHERE u.id = '363b7ce1-1d7a-42b8-8428-dcaafb9145aa'
      AND r.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Owner admin baseline missing after cleanup.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.admin_audit_logs
    WHERE id = '220bd978-9847-4bbd-9d0e-d33942f4aff2'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Owner bootstrap_first_admin audit row missing.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.billing_settings WHERE id = 'default'
  ) THEN
    RAISE EXCEPTION 'ASSERTION FAILED: billing_settings default row missing.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.payments)
    OR EXISTS (SELECT 1 FROM public.payment_events)
    OR EXISTS (SELECT 1 FROM public.refunds)
    OR EXISTS (SELECT 1 FROM public.payment_email_outbox)
    OR EXISTS (SELECT 1 FROM public.invoices)
    OR EXISTS (SELECT 1 FROM public.projects)
    OR EXISTS (SELECT 1 FROM public.proposals)
    OR EXISTS (SELECT 1 FROM public.conversations)
    OR EXISTS (SELECT 1 FROM public.messages)
    OR EXISTS (SELECT 1 FROM auth.users WHERE lower(email) LIKE '%@algotech-qa.invalid')
  THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Synthetic QA rows still remain after cleanup.';
  END IF;

  SELECT count(*), count(*) FILTER (WHERE c.relforcerowsecurity)
  INTO v_public_tables, v_forced_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r';

  IF v_public_tables <> 33 OR v_forced_rls <> 33 THEN
    RAISE EXCEPTION 'ASSERTION FAILED: Expected 33/33 forced RLS tables, got %/%', v_forced_rls, v_public_tables;
  END IF;

  RAISE NOTICE 'CLEANUP_DRY_RUN_ASSERTIONS_OK: Owner baseline intact, 5/5 immutability triggers enabled, 33/33 forced RLS, 0 synthetic rows remaining.';
END;
$$;

-- ALWAYS keep ROLLBACK; in version control!
ROLLBACK;
