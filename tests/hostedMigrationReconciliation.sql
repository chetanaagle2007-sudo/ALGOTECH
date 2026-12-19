-- Read-only hosted migration reconciliation check (0001-0026)
-- Run in Supabase SQL Editor or psql against target DB BEFORE approving
-- any supabase_migrations.schema_migrations ledger repair.
-- Safe: wrapped in BEGIN READ ONLY ... ROLLBACK (makes zero changes).

begin read only;

select current_database() as database_name,
       current_setting('server_version') as postgres_version,
       to_regclass('supabase_migrations.schema_migrations') as migration_ledger_table;

with checks(version, migration_file, verified_present, evidence) as (
  values
    ('0001', '0001_initial_schema.sql',
      (to_regclass('public.profiles') is not null
        and to_regclass('public.user_roles') is not null
        and to_regclass('public.enquiries') is not null
        and to_regclass('public.proposals') is not null
        and to_regclass('public.projects') is not null
        and to_regclass('public.invoices') is not null
        and to_regclass('public.payments') is not null
        and to_regclass('public.refunds') is not null
        and to_regclass('public.nda_agreements') is not null
        and to_regclass('public.notifications') is not null
        and to_regclass('public.admin_audit_logs') is not null
        and to_regclass('public.billing_settings') is not null
        and to_regprocedure('public.set_updated_at()') is not null),
      'Core agency tables and set_updated_at() trigger function'),
    ('0002', '0002_rls_and_grants.sql',
      (select count(*) = 2 and bool_and(not public) from storage.buckets where id in ('project-documents','message-attachments'))
      and to_regprocedure('public.is_admin(uuid)') is not null
      and exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles_select_own_or_admin'),
      'Private buckets, is_admin(uuid), and baseline RLS policies'),
    ('0003', '0003_security_hardening.sql',
      exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'is_admin' and p.prosecdef
                and exists (select 1 from unnest(coalesce(p.proconfig,'{}')) c where c like 'search_path=%'))
      and to_regprocedure('public.guard_accepted_proposal_immutable()') is not null,
      'Hardened is_admin search_path and proposal immutability guard'),
    ('0004', '0004_project_document_workspace.sql',
      to_regclass('public.project_document_folders') is not null
      and to_regclass('public.project_document_access') is not null
      and to_regclass('public.project_document_activity') is not null
      and exists (select 1 from information_schema.columns where table_schema='public' and table_name='project_documents' and column_name='access_mode'),
      'Document workspace tables and access_mode column'),
    ('0005', '0005_document_authorization_hardening.sql',
      to_regprocedure('public.list_authorized_project_documents(uuid,uuid)') is not null
      and to_regprocedure('public.authorized_project_document_delivery(uuid,uuid,uuid)') is not null,
      'Document authorization RPCs'),
    ('0006', '0006_document_delivery_and_registration.sql',
      to_regprocedure('public.register_project_document(uuid,uuid,text,text,text,text,bigint,boolean)') is not null,
      'Document registration RPC'),
    ('0007', '0007_client_reference_integrity.sql',
      exists (select 1 from pg_constraint where conname = 'projects_client_id_fkey' or conname like '%client_id%' and conrelid = 'public.invoices'::regclass),
      'Cross-table client reference constraints'),
    ('0008', '0008_messaging_api_boundary.sql',
      to_regclass('public.conversations') is not null
      and to_regclass('public.messages') is not null
      and to_regclass('public.message_attachments') is not null
      and exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname like '%message%' and permissive='RESTRICTIVE'),
      'Messaging tables and RESTRICTIVE storage policy'),
    ('0009', '0009_payment_order_reservations.sql',
      to_regclass('public.payments_one_unresolved_razorpay_order') is not null
      and to_regprocedure('public.reserve_razorpay_order(uuid,uuid,bigint)') is not null
      and to_regprocedure('public.finalize_razorpay_order(uuid,text,bigint,text)') is not null,
      'Unresolved Razorpay partial unique index & reserve/finalize RPCs'),
    ('0010', '0010_atomic_payment_reconciliation.sql',
      to_regprocedure('public.reconcile_razorpay_event(text,text,uuid,text,text,bigint,text,text,text,text)') is not null
      and to_regclass('public.payment_email_outbox') is not null
      and exists (select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='payment_email_outbox' and c.relrowsecurity and c.relforcerowsecurity),
      'reconcile_razorpay_event RPC and forced RLS payment_email_outbox'),
    ('0011', '0011_recover_razorpay_attempt.sql',
      to_regprocedure('public.recover_razorpay_attempt(uuid,text,uuid,text,bigint,text,text,text)') is not null,
      'recover_razorpay_attempt RPC'),
    ('0012', '0012_payment_email_dispatch.sql',
      to_regprocedure('public.claim_payment_email()') is not null
      and to_regprocedure('public.finish_payment_email(uuid,text,text)') is not null,
      'claim_payment_email & finish_payment_email RPCs'),
    ('0013', '0013_atomic_message_delivery.sql',
      to_regprocedure('public.deliver_portal_message(uuid,uuid,uuid,uuid,text,text,jsonb)') is not null,
      'deliver_portal_message RPC'),
    ('0014', '0014_atomic_proposal_creation.sql',
      to_regprocedure('public.create_portal_proposal(uuid,jsonb,jsonb,jsonb,text)') is not null,
      'create_portal_proposal RPC'),
    ('0015', '0015_atomic_invoice_creation.sql',
      to_regprocedure('public.create_portal_invoice(uuid,jsonb,jsonb,text)') is not null,
      'create_portal_invoice RPC'),
    ('0016', '0016_atomic_project_creation.sql',
      to_regprocedure('public.create_portal_project(uuid,jsonb)') is not null,
      'create_portal_project RPC'),
    ('0017', '0017_durable_public_enquiries.sql',
      to_regclass('public.enquiry_email_outbox') is not null
      and to_regclass('public.enquiry_submission_limits') is not null
      and to_regprocedure('public.submit_portal_enquiry(uuid,text,jsonb)') is not null
      and to_regprocedure('public.claim_enquiry_email()') is not null
      and to_regprocedure('public.finish_enquiry_email(uuid,text,text)') is not null,
      'Enquiry outbox/limits tables and submit/claim/finish RPCs'),
    ('0018', '0018_enquiry_client_conversion.sql',
      to_regprocedure('public.update_portal_enquiry(uuid,uuid,text,uuid)') is not null,
      'update_portal_enquiry RPC'),
    ('0019', '0019_hide_draft_invoices.sql',
      exists (select 1 from pg_policies where schemaname='public' and tablename='invoices' and policyname='invoices_select_own_or_admin' and qual like '%draft%'),
      'Draft invoice exclusion RLS policy'),
    ('0020', '0020_document_version_delivery.sql',
      to_regclass('public.project_document_versions') is not null
      and to_regprocedure('public.list_authorized_document_versions(uuid,uuid,uuid)') is not null
      and to_regprocedure('public.authorized_document_version_delivery(uuid,uuid,uuid,integer)') is not null,
      'Document versions table and version delivery RPCs'),
    ('0021', '0021_document_version_registration.sql',
      to_regprocedure('public.append_project_document_version(uuid,uuid,uuid,integer,text,text,bigint)') is not null,
      'append_project_document_version RPC'),
    ('0022', '0022_client_onboarding_invites.sql',
      to_regclass('public.enquiry_client_invitations') is not null
      and to_regprocedure('public.reserve_enquiry_client_invite(uuid,uuid)') is not null
      and exists (select 1 from pg_trigger where tgname='check_enquiry_conversion_identity'),
      'Invitation table, reserve RPC, and identity trigger'),
    ('0023', '0023_document_workspace_management.sql',
      to_regprocedure('public.create_document_folder(uuid,uuid,uuid,text,boolean)') is not null
      and to_regprocedure('public.set_document_workspace_access(uuid,uuid,uuid,uuid,text,boolean)') is not null
      and exists (select 1 from pg_trigger where tgname='seed_default_document_folders'),
      'Folder/access RPCs and default folder trigger'),
    ('0024', '0024_project_updates_and_reporting.sql',
      to_regprocedure('public.submit_project_feedback(uuid,uuid,text)') is not null
      and to_regprocedure('public.save_project_milestone(uuid,uuid,uuid,text,text,text,text,date)') is not null
      and to_regprocedure('public.admin_operational_overview()') is not null,
      'Feedback, milestone, and overview RPCs'),
    ('0025', '0025_atomic_project_activity_and_settings.sql',
      to_regprocedure('public.update_portal_project(uuid,uuid,text,jsonb,text,boolean)') is not null
      and to_regprocedure('public.update_billing_settings(uuid,jsonb)') is not null,
      'update_portal_project and update_billing_settings RPCs'),
    ('0026', '0026_record_nda_acknowledgements_once.sql',
      to_regprocedure('public.acknowledge_portal_nda(uuid,uuid,uuid,text)') is not null,
      'acknowledge_portal_nda RPC')
)
select version, migration_file, verified_present, evidence
from checks
order by version;

select count(*) as public_base_tables,
       count(*) filter (where relrowsecurity and relforcerowsecurity) as forced_rls_tables
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p');

select id, public, file_size_limit from storage.buckets order by id;

rollback;
