-- =============================================================================
-- ALGOTECH TECHNOLOGIES — PRE-PRODUCTION SYNTHETIC RECORD INVENTORY (READ-ONLY)
-- Target project : xmcakbwypqgccwrghjqd (approved zero-cost Production DB)
-- Safety         : 100% read-only SELECT statements. Zero writes or deletes.
-- Usage          : Run in Supabase SQL Editor or psql before and after any
--                  approved conversion step to verify record classification.
-- =============================================================================

-- 1. Migration history check (expected: 27 rows, 0001..0027)
SELECT
  count(*) AS migration_count,
  min(version) AS first_migration,
  max(version) AS last_migration
FROM supabase_migrations.schema_migrations;

-- 2. Forced RLS check across all public tables (expected: 33 / 33)
SELECT
  count(*) AS public_table_count,
  count(*) FILTER (WHERE c.relrowsecurity) AS rls_enabled_count,
  count(*) FILTER (WHERE c.relforcerowsecurity) AS rls_forced_count
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r';

-- 3. Immutability triggers status (expected: 5 rows, all tgenabled = 'O')
SELECT
  c.relname AS table_name,
  t.tgname AS trigger_name,
  t.tgenabled AS trigger_state
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND NOT t.tgisinternal
  AND t.tgname IN (
    'trg_admin_audit_logs_immutable',
    'trg_proposals_protect_accepted',
    'trg_proposal_acceptances_immutable',
    'trg_project_activity_immutable',
    'trg_payment_events_immutable'
  )
ORDER BY c.relname, t.tgname;

-- 4. Private Storage buckets and object count (expected: 2 private, 0 objects)
SELECT
  b.id AS bucket_id,
  b.public AS is_public,
  b.file_size_limit,
  count(o.id) AS object_count
FROM storage.buckets b
LEFT JOIN storage.objects o ON o.bucket_id = b.id
GROUP BY b.id, b.public, b.file_size_limit
ORDER BY b.id;

-- 5. Identity classification (PRESERVE vs SYNTHETIC_QA vs UNEXPECTED_REVIEW)
SELECT
  u.id,
  u.email,
  r.role,
  u.email_confirmed_at IS NOT NULL AS email_confirmed,
  CASE
    WHEN u.id = '363b7ce1-1d7a-42b8-8428-dcaafb9145aa'
      AND lower(u.email) = 'chetanaagle2007@gmail.com'
      THEN 'PRESERVE_OWNER_ADMIN'
    WHEN u.id IN (
      '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
      '63ad5ef8-2571-4777-9072-f103873f1369',
      '4370d0d7-7a80-480f-9289-e860862f12b3'
    )
      AND lower(u.email) LIKE '%@algotech-qa.invalid'
      THEN 'SYNTHETIC_QA_CLEANUP_CANDIDATE'
    ELSE 'UNEXPECTED_MANUAL_REVIEW_REQUIRED'
  END AS disposition
FROM auth.users u
LEFT JOIN public.user_roles r ON r.user_id = u.id
ORDER BY disposition, u.created_at;

-- 6. Public table row counts snapshot (all 33 public tables)
SELECT table_name, row_count
FROM (
  SELECT 'admin_audit_logs' AS table_name, count(*) AS row_count FROM public.admin_audit_logs
  UNION ALL SELECT 'billing_settings', count(*) FROM public.billing_settings
  UNION ALL SELECT 'conversations', count(*) FROM public.conversations
  UNION ALL SELECT 'enquiries', count(*) FROM public.enquiries
  UNION ALL SELECT 'enquiry_client_invitations', count(*) FROM public.enquiry_client_invitations
  UNION ALL SELECT 'enquiry_email_outbox', count(*) FROM public.enquiry_email_outbox
  UNION ALL SELECT 'enquiry_submission_limits', count(*) FROM public.enquiry_submission_limits
  UNION ALL SELECT 'invoice_items', count(*) FROM public.invoice_items
  UNION ALL SELECT 'invoices', count(*) FROM public.invoices
  UNION ALL SELECT 'message_attachments', count(*) FROM public.message_attachments
  UNION ALL SELECT 'messages', count(*) FROM public.messages
  UNION ALL SELECT 'nda_agreements', count(*) FROM public.nda_agreements
  UNION ALL SELECT 'notifications', count(*) FROM public.notifications
  UNION ALL SELECT 'payment_email_outbox', count(*) FROM public.payment_email_outbox
  UNION ALL SELECT 'payment_events', count(*) FROM public.payment_events
  UNION ALL SELECT 'payments', count(*) FROM public.payments
  UNION ALL SELECT 'profiles', count(*) FROM public.profiles
  UNION ALL SELECT 'project_activity', count(*) FROM public.project_activity
  UNION ALL SELECT 'project_document_access', count(*) FROM public.project_document_access
  UNION ALL SELECT 'project_document_activity', count(*) FROM public.project_document_activity
  UNION ALL SELECT 'project_document_folders', count(*) FROM public.project_document_folders
  UNION ALL SELECT 'project_document_versions', count(*) FROM public.project_document_versions
  UNION ALL SELECT 'project_documents', count(*) FROM public.project_documents
  UNION ALL SELECT 'project_feedback', count(*) FROM public.project_feedback
  UNION ALL SELECT 'project_milestones', count(*) FROM public.project_milestones
  UNION ALL SELECT 'project_tasks', count(*) FROM public.project_tasks
  UNION ALL SELECT 'projects', count(*) FROM public.projects
  UNION ALL SELECT 'proposal_acceptances', count(*) FROM public.proposal_acceptances
  UNION ALL SELECT 'proposal_items', count(*) FROM public.proposal_items
  UNION ALL SELECT 'proposal_milestones', count(*) FROM public.proposal_milestones
  UNION ALL SELECT 'proposals', count(*) FROM public.proposals
  UNION ALL SELECT 'refunds', count(*) FROM public.refunds
  UNION ALL SELECT 'user_roles', count(*) FROM public.user_roles
) t
ORDER BY table_name;

-- 7. Record-by-record disposition manifest
SELECT
  'PRESERVE_OWNER_BASELINE' AS bucket,
  'public.billing_settings' AS target_table,
  id::text AS record_id,
  business_display_name || ' (tax_bps=' || default_tax_rate_bps || ', support_email=' || support_email || ')' AS note
FROM public.billing_settings
WHERE id = 'default'
UNION ALL
SELECT
  'PRESERVE_OWNER_BASELINE',
  'public.admin_audit_logs',
  id::text,
  action
FROM public.admin_audit_logs
WHERE id = '220bd978-9847-4bbd-9d0e-d33942f4aff2'
UNION ALL
SELECT
  'OWNER_DEMO_DISPOSITION_REQUIRED',
  'public.enquiries',
  id::text,
  form_type || ' / ' || status || ' / ' || subject_or_title
FROM public.enquiries
WHERE id = 'ec66910a-d225-4d23-b7aa-ae5538caaf87'
UNION ALL
SELECT
  'OWNER_DEMO_DISPOSITION_REQUIRED',
  'public.enquiry_email_outbox',
  enquiry_id::text,
  'attempts=' || attempts || ', accepted_at=' || coalesce(accepted_at::text, 'NULL')
FROM public.enquiry_email_outbox
WHERE enquiry_id = 'ec66910a-d225-4d23-b7aa-ae5538caaf87'
UNION ALL
SELECT
  'OWNER_DEMO_DISPOSITION_REQUIRED',
  'public.notifications',
  id::text,
  type || ' / ' || title
FROM public.notifications
WHERE id = '758d90ca-8178-4511-bf5b-ac2f9be69047'
UNION ALL
SELECT
  'SYNTHETIC_GATE2_GATE4',
  'public.invoices',
  id::text,
  invoice_number || ' / ' || status || ' / total=' || total_minor || ' paid=' || paid_minor || ' refunded=' || refunded_minor
FROM public.invoices
WHERE client_id = '63ad5ef8-2571-4777-9072-f103873f1369'
UNION ALL
SELECT
  'SYNTHETIC_GATE2_GATE4',
  'public.payments',
  id::text,
  coalesce(provider_order_id, '') || ' / ' || coalesce(provider_payment_id, '') || ' / ' || status
FROM public.payments
WHERE client_id = '63ad5ef8-2571-4777-9072-f103873f1369'
UNION ALL
SELECT
  'SYNTHETIC_GATE2_GATE4',
  'public.payment_email_outbox',
  payment_id::text,
  'attempts=' || attempts || ', delivered_at=' || coalesce(delivered_at::text, 'NULL')
FROM public.payment_email_outbox
WHERE payment_id = '48ac684f-0280-414e-bdb1-1a2da9045e04'
UNION ALL
SELECT
  'SYNTHETIC_GATE2_GATE4',
  'public.payment_events',
  id::text,
  event_type || ' / ' || provider_event_id
FROM public.payment_events
WHERE payment_id = '48ac684f-0280-414e-bdb1-1a2da9045e04'
UNION ALL
SELECT
  'SYNTHETIC_GATE2_GATE4',
  'public.refunds',
  id::text,
  coalesce(provider_refund_id, '') || ' / ' || status || ' / ' || amount_minor
FROM public.refunds
WHERE payment_id = '48ac684f-0280-414e-bdb1-1a2da9045e04'
UNION ALL
SELECT
  'SYNTHETIC_GATE2_GATE4',
  'public.admin_audit_logs',
  id::text,
  action
FROM public.admin_audit_logs
WHERE actor_user_id = '176c4a55-9c3e-4fa8-ace1-f7377bed5571'
UNION ALL
SELECT
  'SYNTHETIC_GATE2_GATE4',
  'public.notifications',
  id::text,
  type || ' / user=' || user_id::text
FROM public.notifications
WHERE user_id IN (
  '176c4a55-9c3e-4fa8-ace1-f7377bed5571',
  '63ad5ef8-2571-4777-9072-f103873f1369',
  '4370d0d7-7a80-480f-9289-e860862f12b3'
)
OR id IN (
  '2b375b7e-d7b5-4f00-9181-34accbfec749',
  'cda8d1e0-da97-485f-b42d-8ea51eff5c11'
)
ORDER BY bucket, target_table, record_id;
