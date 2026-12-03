# Hosted document authorization fixture

**Owner approval is required before execution.** This fixture targets the existing
ALGOTECH Supabase project `xmcakbwypqgccwrghjqd` after migrations `0001`–`0006`.
The source has been reviewed locally. Its hosted behavior must be verified when
the owner authorizes a maintenance window.

Use [documentAuthorizationHosted.sql](documentAuthorizationHosted.sql) for the
hosted run. [documentAuthorization.sql](documentAuthorization.sql) remains the
isolated-environment fixture. The hosted variant makes no Storage metadata
writes, changes no Storage policies, and disables no security triggers.

## Before the maintenance window

- Confirm that one migration-compatible application profile and administrator
  exist and the owner can sign in. Preserve that account, its profile, role
  and bootstrap audit record. The fixture creates its own temporary administrator.
- Gate the portal, public write routes, direct browser Data API and Storage
  traffic, Auth signups, scheduled work, and inbound jobs and webhooks that can
  reach the tested tables. Keep the trusted SQL Editor session available.
  Do not put the fixture session in a read-only transaction.
- Inspect Dashboard Auth hooks, Database Webhooks, scheduled jobs, and any
  integrations triggered by changes to Auth users, profiles, roles, projects,
  documents or activity. Review custom triggers using the inventory below.
  The fixture itself sends no email, webhook or outbound HTTP request. Direct
  synthetic Auth inserts run database triggers. If external effects cannot be
  ruled out or isolated, stop. Database rollback cannot recall external effects.
- Use the trusted migration operator in SQL Editor. It needs RLS bypass,
  database schema creation, permission to insert in `auth.users` and the
  application tables, permission to update synthetic role rows, and permission
  to attach a trigger to `public.project_document_activity`. It must be allowed
  to switch to `anon`, `authenticated`, and `service_role`. The service role
  needs effective access to the delivery and registration RPCs and their
  underlying relations. A role-membership result alone does not prove its
  ability to switch roles.

## Read-only pre-test checks

Verify the project reference in the dashboard. Run these queries separately from
the fixture. Save the output privately and compare it after rollback. The
queries expose no personal emails, Auth credentials, webhook arguments or secrets.

```sql
select current_user as editor_role, rolsuper, rolbypassrls,
       has_database_privilege(current_user, current_database(), 'CREATE') as can_create_schema,
       has_table_privilege(current_user, 'auth.users', 'INSERT') as can_seed_auth,
       has_table_privilege(current_user, 'public.project_document_activity', 'TRIGGER') as can_attach_fault_trigger
from pg_roles where rolname = current_user;

select rolname, pg_has_role(current_user, oid, 'MEMBER') as role_membership
from pg_roles where rolname in ('anon', 'authenticated', 'service_role')
order by rolname;

select n.nspname as schema_name, c.relname as table_name, t.tgname, t.tgenabled,
       fn.nspname as function_schema, p.proname as function_name
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
join pg_proc p on p.oid = t.tgfoid
join pg_namespace fn on fn.oid = p.pronamespace
where not t.tgisinternal
  and (
    (n.nspname = 'auth' and c.relname = 'users')
    or (n.nspname = 'public' and c.relname in (
      'profiles', 'user_roles', 'projects', 'project_document_folders',
      'project_documents', 'project_document_access', 'project_document_versions',
      'project_document_activity', 'project_activity'
    ))
  )
order by 1, 2, 3;

select count(*) as synthetic_identity_collisions
from auth.users
where id in (select md5('algotech-hosted-08.2:doc-security-' || actor)::uuid
             from unnest(array['owner','other','admin']) as fixture(actor))
   or lower(email) in ('owner@algotech-hosted-fixture.invalid',
                       'other@algotech-hosted-fixture.invalid',
                       'admin@algotech-hosted-fixture.invalid');

select to_regnamespace('algotech_hosted_authz_fixture') is null as fixture_schema_absent,
       not exists (
         select 1 from pg_trigger
         where tgrelid = 'public.project_document_activity'::regclass
           and tgname = 'algotech_hosted_fixture_reject_activity'
       ) as fixture_trigger_absent;
```

Expect zero identity collisions and both absence checks true. The fixture also
checks the reserved synthetic project, folder and document IDs and the
document/version path namespace before creating any fixture row or catalog
object. Those identifiers are deterministic, so do not reuse them for other tests.

## Baseline and post-rollback verification

Run this block before the fixture and again in a **fresh SQL Editor query**
after it ends. Expect the same results. The supplied checkpoint is one Auth
account, one profile, one administrator role and one bootstrap audit record.
Use the actual baseline for other tables and Storage. Expect 29 application
tables, all with forced RLS.

```sql
select (select count(*) from auth.users) as auth_accounts,
       (select count(*) from public.profiles) as profiles,
       (select count(*) from public.user_roles where role = 'admin') as admins,
       (select count(*) from public.admin_audit_logs
         where action = 'bootstrap_first_admin') as bootstrap_audits,
       (select count(*) from storage.buckets where not public) as private_buckets,
       (select count(*) from storage.objects) as storage_objects;

select md5(u.id::text) as admin_reference, u.xmin::text as auth_row_version,
       p.xmin::text as profile_row_version, r.xmin::text as role_row_version,
       a.xmin::text as bootstrap_audit_row_version
from public.user_roles r
join auth.users u on u.id = r.user_id
left join public.profiles p on p.id = r.user_id
left join public.admin_audit_logs a
  on a.actor_user_id = r.user_id and a.action = 'bootstrap_first_admin'
where r.role = 'admin'
order by admin_reference, bootstrap_audit_row_version;

-- Per-table row counts and tuple fingerprints. Only table names and
-- summaries are returned. Pause concurrent writes and table rewrites.
select n.nspname as schema_name, c.relname as table_name,
       c.relrowsecurity as rls, c.relforcerowsecurity as force_rls,
       query_to_xml(format(
         'select count(*) as row_count,
                 md5(coalesce(string_agg(xmin::text || chr(58) || ctid::text,
                                         chr(44) order by ctid), chr(32))) as tuple_fingerprint
          from %I.%I',
         n.nspname, c.relname
       ), false, true, '') as snapshot
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p')
  and (n.nspname = 'public' or
       (n.nspname = 'storage' and c.relname in ('objects', 'buckets')))
order by 1, 2;

-- Catalog fingerprints cover definitions and enablement without displaying
-- policy expressions or trigger arguments.
select 'policies' as catalog,
       md5(coalesce(string_agg(to_jsonb(p)::text, E'\n'
                              order by p.schemaname, p.tablename, p.policyname), '')) as fingerprint
from pg_policies p
where p.schemaname in ('auth', 'public', 'storage')
union all
select 'triggers',
       md5(coalesce(string_agg(t.tgenabled::text || ':' || pg_get_triggerdef(t.oid),
                              E'\n' order by n.nspname, c.relname, t.tgname), ''))
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal and n.nspname in ('auth', 'public', 'storage');
```

The tuple fingerprints are rollback checks under maintenance isolation,
not portable backups. A concurrent write or table rewrite can change them.
If there is any mismatch, keep traffic gated and investigate. Also rerun the
identity collision and fixture-schema/trigger absence queries from the pre-test
checks. Expect zero synthetic accounts and no fixture schema or trigger.

## SQL Editor execution

1. Obtain explicit owner approval, confirm maintenance isolation and hook review,
   then run the preflight and baseline queries.
2. In one new SQL Editor query, paste the complete hosted fixture from its
   opening `BEGIN` through its final `ROLLBACK`. Submit the entire script once
   as one execution. Do not execute a selection, split it across queries, or
   add a transaction ending of your own. Do not execute the admin bootstrap.
3. Expected success is **ALGOTECH hosted authorization assertions passed;
   rolling back fixture.** The fixture emits this message as a notice and a
   result row immediately before rollback. The editor may show only the final
   command status. Confirm the full query finished without error and run the
   fresh post-test checks. A success message alone does not establish rollback.
4. On an assertion error, permission failure, lock timeout, or disconnected
   editor, retain the first error and stop. Confirm the transaction ended. If
   the same session is still in an aborted transaction, explicitly roll it
   back in that session. Use a fresh query to verify the baseline even when
   the editor outcome is unknown. Do not retry automatically or remove
   security controls to make a failing test pass.

All fixture work is transaction-scoped. The only added trigger deliberately
rejects the fixture's own activity write and is filtered to the synthetic
project and failure object. The outer rollback also removes its schema and
assertion helper. Locks, database or platform logs, and any already delivered
external effects are outside that guarantee. The fixture tests rejection of a
cycle through the enabled trigger. It does not seed an already-corrupt cycle
or attempt deletion of a protected subtree in the hosted project.

## Deferred runtime tests

Use a separately approved test window and disposable identities and files in the
existing hosted environment. Keep the real administrator outside the fixture.
Passing the SQL assertions provides no evidence about the HTTP endpoints or
delivery of actual file bytes.

- Upload actual files through the signed upload flow. Check admin authorization,
  signed-upload scope, object existence, stored size and MIME metadata, and
  cleanup of abandoned or failed registrations. Remove test objects through the
  Storage API under separate approval.
- Test anonymous, owner, unrelated, and administrator browser roles against direct
  Storage download and signing endpoints. Verify current and historical object
  restrictions. The hosted SQL fixture does not insert metadata or add a
  competing permissive policy to test the Storage RLS layer.
- Exercise server-mediated streaming, file headers, and revocation before the
  final authorization check in Pages. Exercise a request revoked after that
  check separately. Verify restricted-grant revocation through the supported
  lifecycle operation, plus behavior of any previously issued URLs and caches.
- Run two-session hierarchy tests for concurrent reparenting and protected moves.
  Verify normal message attachment upload and download remain functional.
