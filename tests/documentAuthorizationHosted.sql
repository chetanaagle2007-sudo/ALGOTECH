-- ALGOTECH hosted PostgreSQL authorization fixture. Owner approval and
-- maintenance isolation are required. See documentAuthorizationHosted.md.
-- Run the full script as one SQL Editor query. All fixtures are rolled back.
begin;

set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- Collision checks precede all fixture row and catalog writes.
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

create schema algotech_hosted_authz_fixture;
revoke all on schema algotech_hosted_authz_fixture from public;
grant usage on schema algotech_hosted_authz_fixture to anon, authenticated, service_role;

create function algotech_hosted_authz_fixture.expect(condition boolean, label text)
returns void language plpgsql as $$
begin
  if condition is distinct from true then
    raise exception 'Document authorization regression: %', label;
  end if;
end;
$$;

revoke all on function algotech_hosted_authz_fixture.expect(boolean, text) from public;
grant execute on function algotech_hosted_authz_fixture.expect(boolean, text)
  to anon, authenticated, service_role;

insert into auth.users (id, email)
select md5('algotech-hosted-08.2:' || 'doc-security-' || actor)::uuid, actor || '@algotech-hosted-fixture.invalid'
from (values ('owner'), ('other'), ('admin')) as actors(actor);

update public.user_roles
set role = 'admin'
where user_id = md5('algotech-hosted-08.2:doc-security-admin')::uuid;

insert into public.projects (id, client_id, title)
values
  (md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid, 'Document authorization fixture'),
  (md5('algotech-hosted-08.2:other-project')::uuid, md5('algotech-hosted-08.2:doc-security-other')::uuid, 'Other project fixture');

insert into public.project_document_folders (id, project_id, name, slug, client_visible)
values
  (md5('algotech-hosted-08.2:visible-root')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, 'Visible', 'visible', true),
  (md5('algotech-hosted-08.2:hidden-root')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, 'Hidden', 'hidden', false),
  (md5('algotech-hosted-08.2:cycle-a')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, 'Cycle A', 'cycle-a', false),
  (md5('algotech-hosted-08.2:cycle-b')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, 'Cycle B', 'cycle-b', false),
  (md5('algotech-hosted-08.2:foreign-folder')::uuid, md5('algotech-hosted-08.2:other-project')::uuid, 'Other', 'other', true);

insert into public.project_document_folders (id, project_id, parent_folder_id, name, slug)
values
  (md5('algotech-hosted-08.2:hidden-child')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:hidden-root')::uuid, 'Child', 'child'),
  (md5('algotech-hosted-08.2:hidden-grandchild')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:hidden-child')::uuid, 'Grandchild', 'grandchild');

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

insert into public.project_document_access (document_id, project_id, user_id)
select d.id, d.project_id, md5('algotech-hosted-08.2:doc-security-owner')::uuid
from public.project_documents d
where d.project_id = md5('algotech-hosted-08.2:secured-project')::uuid and d.access_mode = 'restricted';

update public.project_documents
set access_mode = 'admin_only'
where id = md5('algotech-hosted-08.2:admin-with-grant-doc')::uuid;

insert into public.project_document_versions (
  document_id, project_id, version_number, object_path, mime_type, size_bytes, change_note
)
select id, project_id, 1, object_path || '-history', mime_type, size_bytes, 'internal history'
from public.project_documents where project_id = md5('algotech-hosted-08.2:secured-project')::uuid;

insert into public.project_document_activity (
  document_id, project_id, actor_role, event_type, summary, metadata
)
select id, project_id, 'admin', 'uploaded', title, '{"internal":true}'
from public.project_documents where project_id = md5('algotech-hosted-08.2:secured-project')::uuid;

insert into public.project_activity (project_id, actor_role, activity_type, summary)
values (md5('algotech-hosted-08.2:secured-project')::uuid, 'admin', 'document_uploaded', 'Private legacy title');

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

select algotech_hosted_authz_fixture.expect(not document_security.folder_chain_visible(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:missing-folder')::uuid), 'a missing folder denies access');
select algotech_hosted_authz_fixture.expect(not document_security.folder_chain_visible(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:foreign-folder')::uuid), 'a foreign folder denies access');

set local role service_role;
select algotech_hosted_authz_fixture.expect(
  (select array_agg(doc->>'title' order by doc->>'title')
    from jsonb_array_elements(public.list_authorized_project_documents(
      md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid
    )) doc) = array['folderless-doc', 'visible-doc', 'visible-granted-doc'],
  'API list only returns authorized documents'
);
select algotech_hosted_authz_fixture.expect(
  not exists (select 1 from jsonb_array_elements(public.list_authorized_project_documents(
    md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid
  )) doc where doc ?| array['object_path', 'admin_notes', 'uploaded_by']),
  'API list excludes restricted fields'
);
select algotech_hosted_authz_fixture.expect(
  (public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
    md5('algotech-hosted-08.2:visible-granted-doc')::uuid,
    md5('algotech-hosted-08.2:doc-security-owner')::uuid)->>'object_path') =
      'algotech-hosted-fixture/visible-granted-doc',
  'authorized client can obtain the restricted document delivery decision'
);
select algotech_hosted_authz_fixture.expect(public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:hidden-granted-doc')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid) is null, 'hidden grant cannot authorize delivery');
select algotech_hosted_authz_fixture.expect(
  not exists (
    select 1 from unnest(array['hidden-parent-doc', 'hidden-grandparent-doc']) as denied(label)
    where public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
      md5('algotech-hosted-08.2:' || denied.label)::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid) is not null
  ), 'hidden parents and hidden grandparents deny delivery'
);
select algotech_hosted_authz_fixture.expect(public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:visible-doc')::uuid, md5('algotech-hosted-08.2:doc-security-other')::uuid) is null, 'other client cannot authorize delivery');
select algotech_hosted_authz_fixture.expect(public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:hidden-granted-doc')::uuid, md5('algotech-hosted-08.2:doc-security-admin')::uuid) is not null, 'admin retains delivery access');
reset role;

set local role anon;
select set_config('request.jwt.claim.sub', '', true) is not null as fixture_claim_reset;
select set_config('request.jwt.claims', '{}', true) is not null as fixture_claims_reset;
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
select algotech_hosted_authz_fixture.expect(
  not has_function_privilege(current_user, 'public.authorized_project_document_delivery(uuid,uuid,uuid)', 'execute'),
  'anonymous cannot execute delivery RPC'
);
select algotech_hosted_authz_fixture.expect(
  not has_function_privilege(current_user,
    'public.register_project_document(uuid,uuid,text,text,text,text,bigint,boolean)', 'execute'),
  'anonymous cannot execute registration RPC'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', md5('algotech-hosted-08.2:doc-security-owner')::uuid::text, true);
select algotech_hosted_authz_fixture.expect(
  (select array_agg(name order by name) from public.project_document_folders
    where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = array['Visible'],
  'only the visible root is listed'
);
select algotech_hosted_authz_fixture.expect(
  (select array_agg(title order by title) from public.project_documents
    where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = array['folderless-doc', 'visible-doc', 'visible-granted-doc'],
  'direct document reads match API authorization'
);
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_document_versions where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 3
  and (select count(id) from public.project_document_activity where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 3
  and (select count(id) from public.project_document_access where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 1,
  'versions, activity and grant rows inherit document authorization'
);
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_activity where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 0,
  'legacy private document events stay out of the general feed'
);
select algotech_hosted_authz_fixture.expect(
  not has_column_privilege(current_user, 'public.project_documents', 'admin_notes', 'select')
  and not has_column_privilege(current_user, 'public.project_documents', 'object_path', 'select')
  and not has_column_privilege(current_user, 'public.project_document_versions', 'change_note', 'select')
  and not has_column_privilege(current_user, 'public.project_document_access', 'granted_by', 'select')
  and not has_column_privilege(current_user, 'public.project_document_activity', 'metadata', 'select')
  and not has_column_privilege(current_user, 'public.project_document_activity', 'summary', 'select'),
  'client permissions exclude private fields'
);
select algotech_hosted_authz_fixture.expect(
  not has_function_privilege(current_user, 'public.authorized_project_document_delivery(uuid,uuid,uuid)', 'execute'),
  'authenticated browser cannot execute delivery RPC'
);
select algotech_hosted_authz_fixture.expect(
  not has_function_privilege(current_user,
    'public.register_project_document(uuid,uuid,text,text,text,text,bigint,boolean)', 'execute'),
  'authenticated browser cannot execute registration RPC'
);
select set_config('request.jwt.claim.sub', md5('algotech-hosted-08.2:doc-security-other')::uuid::text, true);
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_documents where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 0,
  'unrelated clients cannot see project documents'
);
select set_config('request.jwt.claim.sub', md5('algotech-hosted-08.2:doc-security-admin')::uuid::text, true);
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_documents where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 8
  and (select count(id) from public.project_activity where project_id = md5('algotech-hosted-08.2:secured-project')::uuid) = 1,
  'admin retains metadata and legacy activity access'
);
reset role;

-- A legitimate move into a hidden folder must hide historical metadata too.
update public.project_documents set folder_id = md5('algotech-hosted-08.2:hidden-root')::uuid
where id = md5('algotech-hosted-08.2:visible-doc')::uuid;
set local role authenticated;
select set_config('request.jwt.claim.sub', md5('algotech-hosted-08.2:doc-security-owner')::uuid::text, true);
select algotech_hosted_authz_fixture.expect(
  (select count(id) from public.project_document_activity where document_id = md5('algotech-hosted-08.2:visible-doc')::uuid) = 0,
  'moving into a hidden folder hides historical activity'
);
reset role;

-- Keeping the explicit grant while changing the mode must still deny delivery.
update public.project_documents set access_mode = 'admin_only'
where id = md5('algotech-hosted-08.2:visible-granted-doc')::uuid;
set local role service_role;
select algotech_hosted_authz_fixture.expect(public.authorized_project_document_delivery(md5('algotech-hosted-08.2:secured-project')::uuid,
  md5('algotech-hosted-08.2:visible-granted-doc')::uuid, md5('algotech-hosted-08.2:doc-security-owner')::uuid) is null,
  'a prior grant cannot authorize delivery after the document becomes admin-only');
reset role;

-- Exercise the project guard both with and without dependent rows.
insert into public.project_documents (
  id, project_id, uploaded_by, uploader_role, title, object_path, mime_type, size_bytes
) values (
  md5('algotech-hosted-08.2:no-version-doc')::uuid, md5('algotech-hosted-08.2:secured-project')::uuid, md5('algotech-hosted-08.2:doc-security-admin')::uuid,
  'admin', 'No version yet', 'algotech-hosted-fixture/no-version-doc', 'application/pdf', 100
);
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

set local role service_role;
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
reset role;

-- Force the required activity write to fail after the RPC inserts a document
-- and version. Verify that the failed statement persists neither row.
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
revoke all on function algotech_hosted_authz_fixture.reject_activity() from public;

create trigger algotech_hosted_fixture_reject_activity
  before insert on public.project_document_activity
  for each row when (new.project_id = md5('algotech-hosted-08.2:secured-project')::uuid)
  execute function algotech_hosted_authz_fixture.reject_activity();

set local role service_role;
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
reset role;

set local role service_role;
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
reset role;

do $$
begin
  raise notice 'ALGOTECH hosted authorization assertions passed; rolling back fixture.';
end;
$$;
select 'ALGOTECH hosted authorization assertions passed; rolling back fixture.' as result;
rollback;
