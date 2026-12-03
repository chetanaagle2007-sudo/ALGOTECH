-- ALGOTECH hosted PostgreSQL authorization diagnostics.
-- Source: tests/documentAuthorizationHosted.sql
-- SHA-256: 2D8D2094B10E30BEAEB5F8AF033720BA319BEA5A39BB277FB1C9E9CA817F254D
-- Owner approval, maintenance isolation and the documented baseline are required.
-- Run as one session. Never select individual stages for execution.
-- Original line numbers refer to the source fixture, not this diagnostic copy.

begin;

-- Stage 00: Transaction settings
select '00.01 Set lock timeout (source line 6)' as diagnostic_stage;
set local lock_timeout = '5s';

select '00.02 Set statement timeout (source line 7)' as diagnostic_stage;
set local statement_timeout = '60s';

-- Stage 01: Collision and operator checks
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '01.01 Run the collision guard (source line 10)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
do $$
declare
  prefix constant text := 'algotech-hosted-08.2:';
  owner_id constant uuid := md5(prefix || 'doc-security-owner')::uuid;
  project_id constant uuid := md5(prefix || 'secured-project')::uuid;
  registration_prefix constant text := owner_id::text || '/' || project_id::text || '/algotech-hosted-';
begin
  if not exists (
    select 1 from pg_catalog.pg_roles
    where rolname = current_user and (rolsuper or rolbypassrls)
  ) then
    raise exception 'Hosted fixture requires a trusted SQL Editor role with RLS bypass';
  end if;

  if exists (
    select 1 from auth.users u
    where u.id in (owner_id, md5(prefix || 'doc-security-other')::uuid,
                   md5(prefix || 'doc-security-admin')::uuid)
      or lower(u.email) in ('owner@algotech-hosted-fixture.invalid',
                            'other@algotech-hosted-fixture.invalid',
                            'admin@algotech-hosted-fixture.invalid')
  ) or exists (
    select 1 from public.projects p
    where p.id in (project_id, md5(prefix || 'other-project')::uuid)
  ) or exists (
    select 1 from public.project_document_folders f
    where f.id in (select md5(prefix || label)::uuid from unnest(array[
      'visible-root', 'hidden-root', 'cycle-a', 'cycle-b', 'foreign-folder',
      'hidden-child', 'hidden-grandchild'
    ]) as fixture(label))
  ) or exists (
    select 1 from public.project_documents d
    where d.id in (select md5(prefix || label)::uuid from unnest(array[
      'visible-doc', 'folderless-doc', 'hidden-parent-doc', 'hidden-grandparent-doc',
      'hidden-granted-doc', 'visible-granted-doc', 'admin-with-grant-doc', 'cycle-doc',
      'no-version-doc'
    ]) as fixture(label))
      or starts_with(d.object_path, 'algotech-hosted-fixture/')
      or starts_with(d.object_path, registration_prefix)
  ) or exists (
    select 1 from public.project_document_versions v
    where starts_with(v.object_path, 'algotech-hosted-fixture/')
      or starts_with(v.object_path, registration_prefix)
  ) or to_regnamespace('algotech_hosted_authz_fixture') is not null
    or exists (
      select 1 from pg_catalog.pg_trigger
      where tgrelid = 'public.project_document_activity'::regclass
        and tgname = 'algotech_hosted_fixture_reject_activity'
    )
  then
    raise exception 'Hosted fixture collision detected; no fixture rows were written';
  end if;
end;
$$;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 02: Fixture schema and assertion helper
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '02.01 Create fixture schema (source line 65)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
create schema algotech_hosted_authz_fixture;
$fixture_statement$;

  step := '02.02 Revoke public schema access (source line 66)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
revoke all on schema algotech_hosted_authz_fixture from public;
$fixture_statement$;

  step := '02.03 Grant fixture schema usage (source line 67)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
grant usage on schema algotech_hosted_authz_fixture to anon, authenticated, service_role;
$fixture_statement$;

  step := '02.04 Create fixture assertion helper (source line 69)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
create function algotech_hosted_authz_fixture.expect(condition boolean, label text)
returns void language plpgsql as $$
begin
  if condition is distinct from true then
    raise exception 'Document authorization regression: %', label;
  end if;
end;
$$;
$fixture_statement$;

  step := '02.05 Revoke public assertion execution (source line 78)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
revoke all on function algotech_hosted_authz_fixture.expect(boolean, text) from public;
$fixture_statement$;

  step := '02.06 Grant scoped assertion execution (source line 79)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
grant execute on function algotech_hosted_authz_fixture.expect(boolean, text)
  to anon, authenticated, service_role;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 03: Synthetic Auth users and signup trigger
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '03.01 Insert synthetic Auth users and run profile and role signup trigger (source line 82)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into auth.users (id, email)
select md5('algotech-hosted-08.2:' || 'doc-security-' || actor)::uuid, actor || '@algotech-hosted-fixture.invalid'
from (values ('owner'), ('other'), ('admin')) as actors(actor);
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 04: Synthetic profile and role setup
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '04.01 Promote only the synthetic administrator (source line 86)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
update public.user_roles
set role = 'admin'
where user_id = md5('algotech-hosted-08.2:doc-security-admin')::uuid;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 05: Project creation
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '05.01 Insert synthetic projects (source line 90)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.projects (id, client_id, title)
values
  (md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid, 'Document authorization fixture'),
  (md5('algotech-hosted-08.2:other-project')::uuid, md5('algotech-hosted-08.2:doc-security-other')::uuid, 'Other project fixture');
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 06: Folder creation
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '06.01 Insert root folders (source line 95)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.project_document_folders (id, project_id, name, slug, client_visible)
values
  (md5('algotech-hosted-08.2:visible-root')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, 'Visible', 'visible', true),
  (md5('algotech-hosted-08.2:hidden-root')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, 'Hidden', 'hidden', false),
  (md5('algotech-hosted-08.2:cycle-a')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, 'Cycle A', 'cycle-a', false),
  (md5('algotech-hosted-08.2:cycle-b')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, 'Cycle B', 'cycle-b', false),
  (md5('algotech-hosted-08.2:foreign-folder')::uuid, md5('algotech-hosted-08.2:other-project')::uuid, 'Other', 'other', true);
$fixture_statement$;

  step := '06.02 Insert nested folders (source line 103)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.project_document_folders (id, project_id, parent_folder_id, name, slug)
values
  (md5('algotech-hosted-08.2:hidden-child')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:hidden-root')::uuid, 'Child', 'child'),
  (md5('algotech-hosted-08.2:hidden-grandchild')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:hidden-child')::uuid, 'Grandchild', 'grandchild');
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 07: Document creation
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '07.01 Insert synthetic documents (source line 108)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.project_documents (
  id, project_id, uploaded_by, uploader_role, title, object_path,
  mime_type, size_bytes, folder_id, access_mode, admin_notes
)
select md5('algotech-hosted-08.2:' || label)::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-admin')::uuid,
  'admin', label, 'algotech-hosted-fixture/' || label, 'application/pdf', 100,
  md5('algotech-hosted-08.2:' || folder)::uuid, mode, 'confidential'
from (values
  ('visible-doc', 'visible-root', 'client'),
  ('folderless-doc', null, 'client'),
  ('hidden-parent-doc', 'hidden-root', 'client'),
  ('hidden-grandparent-doc', 'hidden-child', 'client'),
  ('hidden-granted-doc', 'hidden-grandchild', 'restricted'),
  ('visible-granted-doc', 'visible-root', 'restricted'),
  ('admin-with-grant-doc', 'visible-root', 'restricted'),
  ('cycle-doc', 'cycle-a', 'client')
) as fixture(label, folder, mode);
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 08: Access grants
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '08.01 Insert restricted grants (source line 126)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.project_document_access (document_id, project_id, user_id)
select d.id, d.project_id, md5('algotech-hosted-08.2:doc-security-owner')::uuid
from public.project_documents d
where d.project_id = md5('algotech-hosted-08.2:secured-project')::uuid and d.access_mode = 'restricted';
$fixture_statement$;

  step := '08.02 Set the admin-only fixture mode (source line 131)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
update public.project_documents
set access_mode = 'admin_only'
where id = md5('algotech-hosted-08.2:admin-with-grant-doc')::uuid;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 09: Version creation
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '09.01 Insert synthetic version rows (source line 135)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.project_document_versions (
  document_id, project_id, version_number, object_path, mime_type, size_bytes, change_note
)
select id, project_id, 1, object_path || '-history', mime_type, size_bytes, 'internal history'
from public.project_documents where project_id = md5('algotech-hosted-08.2:secured-project')::uuid;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 10: Activity creation
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '10.01 Insert document activity (source line 141)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.project_document_activity (
  document_id, project_id, actor_role, event_type, summary, metadata
)
select id, project_id, 'admin', 'uploaded', title, '{"internal":true}'
from public.project_documents where project_id = md5('algotech-hosted-08.2:secured-project')::uuid;
$fixture_statement$;

  step := '10.02 Insert legacy project activity (source line 147)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.project_activity (project_id, actor_role, activity_type, summary)
values (md5('algotech-hosted-08.2:secured-project')::uuid, 'admin', 'document_uploaded', 'Private legacy title');
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 11: Hierarchy validation
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '11.01 Run guarded hierarchy updates and expected failures (source line 150)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
do $$
begin
  begin
    update public.project_documents set folder_id = md5('algotech-hosted-08.2:foreign-folder')::uuid
    where id = md5('algotech-hosted-08.2:visible-doc')::uuid;
    raise exception 'cross-project folder accepted';
  exception when foreign_key_violation or raise_exception then
    if sqlerrm <> 'Document folder must belong to the same project' and sqlstate <> '23503' then raise; end if;
  end;

  begin
    update public.project_documents set folder_id = md5('algotech-hosted-08.2:missing-folder')::uuid
    where id = md5('algotech-hosted-08.2:visible-doc')::uuid;
    raise exception 'missing folder accepted';
  exception when foreign_key_violation or raise_exception then
    if sqlerrm <> 'Document folder must belong to the same project' and sqlstate <> '23503' then raise; end if;
  end;

  begin
    update public.project_document_folders set project_id = md5('algotech-hosted-08.2:other-project')::uuid
    where id = md5('algotech-hosted-08.2:visible-root')::uuid;
    raise exception 'folder reassignment accepted';
  exception when raise_exception then
    if sqlerrm <> 'A folder cannot be reassigned to another project' then raise; end if;
  end;

  begin
    update public.project_document_folders set parent_folder_id = null
    where id = md5('algotech-hosted-08.2:hidden-child')::uuid;
    raise exception 'protected folder moved to root';
  exception when raise_exception then
    if sqlerrm <> 'Moving this folder would remove inherited protection' then raise; end if;
  end;

  begin
    update public.project_documents set folder_id = null
    where id = md5('algotech-hosted-08.2:hidden-grandparent-doc')::uuid;
    raise exception 'protected document moved to root';
  exception when raise_exception then
    if sqlerrm <> 'Moving this document would remove inherited protection' then raise; end if;
  end;


  update public.project_document_folders set parent_folder_id = md5('algotech-hosted-08.2:cycle-b')::uuid
  where id = md5('algotech-hosted-08.2:cycle-a')::uuid;
  begin
    update public.project_document_folders set parent_folder_id = md5('algotech-hosted-08.2:cycle-a')::uuid
    where id = md5('algotech-hosted-08.2:cycle-b')::uuid;
    raise exception 'folder cycle accepted';
  exception when raise_exception then
    if sqlerrm <> 'Folder operation would create a circular hierarchy' then raise; end if;
  end;
end;
$$;
$fixture_statement$;

  step := '11.02 Check missing folder ancestry (source line 205)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(not document_security.folder_chain_visible(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:missing-folder')::uuid), 'a missing folder denies access');
$fixture_statement$;

  step := '11.03 Check foreign folder ancestry (source line 207)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(not document_security.folder_chain_visible(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:foreign-folder')::uuid), 'a foreign folder denies access');
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 12: Document authorization RPCs
select '12.01 Enter service role (source line 210)' as diagnostic_stage;
set local role service_role;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '12.02 List authorized documents (source line 211)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (select array_agg(doc->>'title' order by doc->>'title')
    from jsonb_array_elements(public.list_authorized_project_documents(
      md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid
    )) doc) = array['folderless-doc', 'visible-doc', 'visible-granted-doc'],
  'API list only returns authorized documents'
);
$fixture_statement$;

  step := '12.03 Check private API metadata (source line 218)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  not exists (select 1 from jsonb_array_elements(public.list_authorized_project_documents(
    md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid
  )) doc where doc ?| array['object_path', 'admin_notes', 'uploaded_by']),
  'API list excludes restricted fields'
);
$fixture_statement$;

  step := '12.04 Authorize visible restricted document (source line 224)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
    md5('algotech-hosted-08.2:visible-granted-doc')::uuid,
    md5('algotech-hosted-08.2:doc-security-owner')::uuid)->>'object_path') =
      'algotech-hosted-fixture/visible-granted-doc',
  'authorized client can obtain the restricted document delivery decision'
);
$fixture_statement$;

  step := '12.05 Deny hidden restricted document (source line 231)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:hidden-granted-doc')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid) is null, 'hidden grant cannot authorize delivery');
$fixture_statement$;

  step := '12.06 Deny hidden parent and grandparent (source line 233)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  not exists (
    select 1 from unnest(array['hidden-parent-doc', 'hidden-grandparent-doc']) as denied(label)
    where public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
      md5('algotech-hosted-08.2:' || denied.label)::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid) is not null
  ), 'hidden parents and hidden grandparents deny delivery'
);
$fixture_statement$;

  step := '12.07 Deny unrelated client delivery (source line 240)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:visible-doc')::uuid, md5('algotech-hosted-08.2:doc-security-other')::uuid) is null, 'other client cannot authorize delivery');
$fixture_statement$;

  step := '12.08 Authorize administrator delivery (source line 242)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:hidden-granted-doc')::uuid, md5('algotech-hosted-08.2:doc-security-admin')::uuid) is not null, 'admin retains delivery access');
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '12.09 Restore editor role (source line 244)' as diagnostic_stage;
reset role;

-- Stage 13: Anonymous role assertions
select '13.01 Enter anonymous role (source line 246)' as diagnostic_stage;
set local role anon;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '13.02 Clear JWT subject (source line 247)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select set_config('request.jwt.claim.sub', '', true) is not null as fixture_claim_reset;
$fixture_statement$;

  step := '13.03 Clear JWT claims (source line 248)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select set_config('request.jwt.claims', '{}', true) is not null as fixture_claims_reset;
$fixture_statement$;

  step := '13.04 Deny anonymous document reads (source line 249)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
do $$
begin
  if has_column_privilege(current_user, 'public.project_documents', 'id', 'select') then
    perform algotech_hosted_authz_fixture.expect(
      not exists (select 1 from public.project_documents
        where id = md5('algotech-hosted-08.2:visible-doc')::uuid),
      'anonymous cannot read a client-visible application document'
    );
  else
    begin
      perform id from public.project_documents limit 1;
      raise exception 'anonymous document projection was executable';
    exception when insufficient_privilege then null;
    end;
  end if;
end;
$$;
$fixture_statement$;

  step := '13.05 Deny anonymous delivery RPC execution (source line 266)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  not has_function_privilege(current_user, 'public.authorized_project_document_delivery(uuid,uuid,uuid)', 'execute'),
  'anonymous cannot execute delivery RPC'
);
$fixture_statement$;

  step := '13.06 Deny anonymous registration RPC execution (source line 270)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  not has_function_privilege(current_user,
    'public.register_project_document(uuid,uuid,text,text,text,text,bigint,boolean)', 'execute'),
  'anonymous cannot execute registration RPC'
);
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '13.07 Restore editor role (source line 275)' as diagnostic_stage;
reset role;

-- Stage 14: Authenticated client assertions
select '14.01 Enter authenticated role (source line 277)' as diagnostic_stage;
set local role authenticated;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '14.02 Set owning client subject (source line 278)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select set_config('request.jwt.claim.sub', md5('algotech-hosted-08.2:doc-security-owner')::uuid::text, true);
$fixture_statement$;

  step := '14.03 Read visible folders (source line 279)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (select array_agg(name order by name) from public.project_document_folders
    where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = array['Visible'],
  'only the visible root is listed'
);
$fixture_statement$;

  step := '14.04 Read authorized documents (source line 284)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (select array_agg(title order by title) from public.project_documents
    where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = array['folderless-doc', 'visible-doc', 'visible-granted-doc'],
  'direct document reads match API authorization'
);
$fixture_statement$;

  step := '14.05 Check versions activity and grants (source line 289)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_document_versions where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 3
  and (select count(id) from public.project_document_activity where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 3
  and (select count(id) from public.project_document_access where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 1,
  'versions, activity and grant rows inherit document authorization'
);
$fixture_statement$;

  step := '14.06 Hide legacy activity (source line 295)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_activity where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 0,
  'legacy private document events stay out of the general feed'
);
$fixture_statement$;

  step := '14.07 Check client column permissions (source line 299)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  not has_column_privilege(current_user, 'public.project_documents', 'admin_notes', 'select')
  and not has_column_privilege(current_user, 'public.project_documents', 'object_path', 'select')
  and not has_column_privilege(current_user, 'public.project_document_versions', 'change_note', 'select')
  and not has_column_privilege(current_user, 'public.project_document_access', 'granted_by', 'select')
  and not has_column_privilege(current_user, 'public.project_document_activity', 'metadata', 'select')
  and not has_column_privilege(current_user, 'public.project_document_activity', 'summary', 'select'),
  'client permissions exclude private fields'
);
$fixture_statement$;

  step := '14.08 Deny browser delivery RPC execution (source line 308)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  not has_function_privilege(current_user, 'public.authorized_project_document_delivery(uuid,uuid,uuid)', 'execute'),
  'authenticated browser cannot execute delivery RPC'
);
$fixture_statement$;

  step := '14.09 Deny browser registration RPC execution (source line 312)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  not has_function_privilege(current_user,
    'public.register_project_document(uuid,uuid,text,text,text,text,bigint,boolean)', 'execute'),
  'authenticated browser cannot execute registration RPC'
);
$fixture_statement$;

  step := '14.10 Set unrelated client subject (source line 317)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select set_config('request.jwt.claim.sub', md5('algotech-hosted-08.2:doc-security-other')::uuid::text, true);
$fixture_statement$;

  step := '14.11 Deny unrelated client reads (source line 318)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_documents where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 0,
  'unrelated clients cannot see project documents'
);
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 15: Administrator assertions
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '15.01 Set synthetic administrator subject (source line 322)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select set_config('request.jwt.claim.sub', md5('algotech-hosted-08.2:doc-security-admin')::uuid::text, true);
$fixture_statement$;

  step := '15.02 Check administrator metadata and activity (source line 323)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_documents where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 8
  and (select count(id) from public.project_activity where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 1,
  'admin retains metadata and legacy activity access'
);
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '15.03 Restore editor role (source line 328)' as diagnostic_stage;
reset role;

-- Stage 16: Visibility changes and grant override
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '16.01 Move document into hidden folder (source line 331)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
update public.project_documents set folder_id = md5('algotech-hosted-08.2:hidden-root')::uuid
where id = md5('algotech-hosted-08.2:visible-doc')::uuid;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '16.02 Enter authenticated role (source line 333)' as diagnostic_stage;
set local role authenticated;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '16.03 Set owning client subject (source line 334)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select set_config('request.jwt.claim.sub', md5('algotech-hosted-08.2:doc-security-owner')::uuid::text, true);
$fixture_statement$;

  step := '16.04 Check activity after hiding (source line 335)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_document_activity where document_id = md5('algotech-hosted-08.2:visible-doc')::uuid) = 0,
  'moving into a hidden folder hides historical activity'
);
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '16.05 Restore editor role (source line 339)' as diagnostic_stage;
reset role;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '16.06 Set previously granted document to admin-only (source line 342)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
update public.project_documents set access_mode = 'admin_only'
where id = md5('algotech-hosted-08.2:visible-granted-doc')::uuid;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '16.07 Enter service role (source line 344)' as diagnostic_stage;
set local role service_role;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '16.08 Deny delivery despite retained grant (source line 345)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
select algotech_hosted_authz_fixture.expect(public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:visible-granted-doc')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid) is null,
  'a prior grant cannot authorize delivery after the document becomes admin-only');
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '16.09 Restore editor role (source line 348)' as diagnostic_stage;
reset role;

-- Stage 17: Document ownership protection
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '17.01 Insert folderless document without version (source line 351)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
insert into public.project_documents (
  id, project_id, uploaded_by, uploader_role, title, object_path, mime_type, size_bytes
) values (
  md5('algotech-hosted-08.2:no-version-doc')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-admin')::uuid,
  'admin', 'No version yet', 'algotech-hosted-fixture/no-version-doc', 'application/pdf', 100
);
$fixture_statement$;

  step := '17.02 Reject cross-project document updates (source line 357)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
do $$
declare
  label text;
begin
  foreach label in array array['no-version-doc', 'folderless-doc', 'visible-doc', 'visible-granted-doc',
    'hidden-parent-doc', 'hidden-granted-doc'] loop
    begin
      update public.project_documents set project_id = md5('algotech-hosted-08.2:other-project')::uuid
      where id = md5('algotech-hosted-08.2:' || label)::uuid;
      raise exception 'cross-project update accepted for %', label;
    exception when check_violation or foreign_key_violation then null;
    when raise_exception then
      if sqlerrm <> 'Document folder must belong to the same project' then raise; end if;
    end;
  end loop;
end;
$$;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

-- Stage 18: Registration RPC non-admin rejection
select '18.01 Enter service role (source line 375)' as diagnostic_stage;
set local role service_role;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '18.02 Reject registration by non-admin and verify no writes (source line 376)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
do $$
declare
  fixture_path text := md5('algotech-hosted-08.2:doc-security-owner')::uuid::text || '/' ||
    md5('algotech-hosted-08.2:secured-project')::uuid::text || '/algotech-hosted-rejected.pdf';
begin
  begin
    perform public.register_project_document(md5('algotech-hosted-08.2:secured-project')::uuid,
      md5('algotech-hosted-08.2:doc-security-owner')::uuid,
      'Rejected registration', 'deliverable', fixture_path, 'application/pdf', 100, true);
    raise exception 'non-admin registration succeeded';
  exception when insufficient_privilege then
    if sqlerrm <> 'Document registration requires an administrator' then raise; end if;
  end;
  perform algotech_hosted_authz_fixture.expect(
    not exists (select 1 from public.project_documents d where d.object_path = fixture_path)
    and not exists (select 1 from public.project_document_versions v where v.object_path = fixture_path)
    and not exists (
      select 1 from public.project_document_activity a
      where a.project_id = md5('algotech-hosted-08.2:secured-project')::uuid
        and a.actor_id = md5('algotech-hosted-08.2:doc-security-owner')::uuid
    ),
    'rejected non-admin registration leaves no document, version, or actor activity'
  );
end;
$$;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '18.03 Restore editor role (source line 401)' as diagnostic_stage;
reset role;

-- Stage 19: Atomic registration rollback
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '19.01 Create scoped fixture fault function (source line 405)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
create function algotech_hosted_authz_fixture.reject_activity()
returns trigger language plpgsql as $$
begin
  if exists (
    select 1 from public.project_documents d
    where d.id = new.document_id and d.project_id = new.project_id
      and split_part(d.object_path, '/', 3) = 'algotech-hosted-activity-failure.pdf'
  ) then
    raise exception 'fixture activity failure';
  end if;
  return new;
end;
$$;
$fixture_statement$;

  step := '19.02 Revoke public execution of fault function (source line 418)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
revoke all on function algotech_hosted_authz_fixture.reject_activity() from public;
$fixture_statement$;

  step := '19.03 Attach fixture-only fault trigger (source line 420)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
create trigger algotech_hosted_fixture_reject_activity
  before insert on public.project_document_activity
  for each row when (new.project_id = md5('algotech-hosted-08.2:secured-project')::uuid)
  execute function algotech_hosted_authz_fixture.reject_activity();
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '19.04 Enter service role (source line 425)' as diagnostic_stage;
set local role service_role;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '19.05 Force activity failure and verify atomic rollback (source line 426)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
do $$
declare
  fixture_path text := md5('algotech-hosted-08.2:doc-security-owner')::uuid::text || '/' ||
    md5('algotech-hosted-08.2:secured-project')::uuid::text || '/algotech-hosted-activity-failure.pdf';
  activity_before bigint;
begin
  select count(*) into activity_before
  from public.project_document_activity
  where project_id = md5('algotech-hosted-08.2:secured-project')::uuid;

  begin
    perform public.register_project_document(md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-admin')::uuid,
      'Activity failure', 'deliverable', fixture_path, 'application/pdf', 100, true);
    raise exception 'registration did not fail';
  exception when raise_exception then
    if sqlerrm <> 'fixture activity failure' then raise; end if;
  end;
  perform algotech_hosted_authz_fixture.expect(
    not exists (select 1 from public.project_documents d where d.object_path = fixture_path)
    and not exists (select 1 from public.project_document_versions v where v.object_path = fixture_path)
    and (select count(*) from public.project_document_activity
         where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = activity_before,
    'failed activity rolls back the document and version and leaves activity unchanged'
  );
end;
$$;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '19.06 Restore editor role (source line 452)' as diagnostic_stage;
reset role;

-- Stage 20: Successful registration RPC
select '20.01 Enter service role (source line 454)' as diagnostic_stage;
set local role service_role;

do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '20.02 Register and check initial version and activity (source line 455)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
do $$
declare
  registered_id uuid;
  object_path text := md5('algotech-hosted-08.2:doc-security-owner')::uuid::text || '/' ||
    md5('algotech-hosted-08.2:secured-project')::uuid::text || '/algotech-hosted-registered.pdf';
begin
  registered_id := (public.register_project_document(md5('algotech-hosted-08.2:secured-project')::uuid,
    md5('algotech-hosted-08.2:doc-security-admin')::uuid, 'Registered', 'deliverable', object_path,
    'application/pdf', 100, false)->>'id')::uuid;
  perform algotech_hosted_authz_fixture.expect(registered_id is not null
    and exists (select 1 from public.project_document_versions where document_id = registered_id and version_number = 1)
    and exists (select 1 from public.project_document_activity where document_id = registered_id and event_type = 'uploaded'),
    'successful registration includes initial version and activity');
end;
$$;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '20.03 Restore editor role (source line 470)' as diagnostic_stage;
reset role;

-- Stage 21: Completion and rollback
do $diagnostic$
declare
  step text;
  error_state text;
  error_message text;
  error_detail text;
  error_hint text;
  error_context text;
  error_table text;
  error_schema text;
begin
  step := '21.01 Emit original success notice (source line 472)';
  raise notice 'ALGOTECH diagnostic %', step;
  execute $fixture_statement$
do $$
begin
  raise notice 'ALGOTECH hosted authorization assertions passed; rolling back fixture.';
end;
$$;
$fixture_statement$;
exception when others then
  get stacked diagnostics
    error_state = returned_sqlstate,
    error_message = message_text,
    error_detail = pg_exception_detail,
    error_hint = pg_exception_hint,
    error_context = pg_exception_context,
    error_table = table_name,
    error_schema = schema_name;
  raise exception using
    errcode = error_state,
    message = format('ALGOTECH diagnostic %s: %s', step, jsonb_build_object(
      'returned_sqlstate', error_state, 'message_text', error_message,
      'pg_exception_detail', error_detail, 'pg_exception_hint', error_hint,
      'pg_exception_context', error_context, 'table_name', error_table,
      'schema_name', error_schema
    ));
end;
$diagnostic$;

select '21.02 Return original success row (source line 477)' as diagnostic_stage;
select 'ALGOTECH hosted authorization assertions passed; rolling back fixture.' as result;

select '21.03 Roll back transaction (source line 478)' as diagnostic_stage;
rollback;
