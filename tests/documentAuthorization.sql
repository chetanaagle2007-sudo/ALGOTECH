-- Run with psql -v ON_ERROR_STOP=1 against a disposable Supabase database
-- initialized through migration 0006. The fixture and policy tests roll back.
begin;

create function pg_temp.expect(condition boolean, label text)
returns void language plpgsql as $$
begin
  if condition is distinct from true then
    raise exception 'Document authorization regression: %', label;
  end if;
end;
$$;

insert into auth.users (id, email)
select md5('doc-security-' || actor)::uuid, actor || '@document-security.invalid'
from (values ('owner'), ('other'), ('admin')) as actors(actor);

update public.user_roles
set role = 'admin'
where user_id = md5('doc-security-admin')::uuid;

insert into public.projects (id, client_id, title)
values
  (md5('secured-project')::uuid, md5('doc-security-owner')::uuid, 'Document authorization fixture'),
  (md5('other-project')::uuid, md5('doc-security-other')::uuid, 'Other project fixture');

insert into public.project_document_folders (id, project_id, name, slug, client_visible)
values
  (md5('visible-root')::uuid, md5('secured-project')::uuid, 'Visible', 'visible', true),
  (md5('hidden-root')::uuid, md5('secured-project')::uuid, 'Hidden', 'hidden', false),
  (md5('cycle-a')::uuid, md5('secured-project')::uuid, 'Cycle A', 'cycle-a', true),
  (md5('cycle-b')::uuid, md5('secured-project')::uuid, 'Cycle B', 'cycle-b', true),
  (md5('foreign-folder')::uuid, md5('other-project')::uuid, 'Other', 'other', true);

insert into public.project_document_folders (id, project_id, parent_folder_id, name, slug)
values
  (md5('hidden-child')::uuid, md5('secured-project')::uuid, md5('hidden-root')::uuid, 'Child', 'child'),
  (md5('hidden-grandchild')::uuid, md5('secured-project')::uuid, md5('hidden-child')::uuid, 'Grandchild', 'grandchild');

insert into public.project_documents (
  id, project_id, uploaded_by, uploader_role, title, object_path,
  mime_type, size_bytes, folder_id, access_mode, admin_notes
)
select md5(label)::uuid, md5('secured-project')::uuid, md5('doc-security-admin')::uuid,
  'admin', label, 'document-security-fixture/' || label, 'application/pdf', 100,
  md5(folder)::uuid, mode, 'confidential'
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
select d.id, d.project_id, md5('doc-security-owner')::uuid
from public.project_documents d
where d.project_id = md5('secured-project')::uuid and d.access_mode = 'restricted';

update public.project_documents
set access_mode = 'admin_only'
where id = md5('admin-with-grant-doc')::uuid;

insert into public.project_document_versions (
  document_id, project_id, version_number, object_path, mime_type, size_bytes, change_note
)
select id, project_id, 1, object_path || '-history', mime_type, size_bytes, 'internal history'
from public.project_documents where project_id = md5('secured-project')::uuid;

insert into public.project_document_activity (
  document_id, project_id, actor_role, event_type, summary, metadata
)
select id, project_id, 'admin', 'uploaded', title, '{"internal":true}'
from public.project_documents where project_id = md5('secured-project')::uuid;

insert into public.project_activity (project_id, actor_role, activity_type, summary)
values (md5('secured-project')::uuid, 'admin', 'document_uploaded', 'Private legacy title');

-- Metadata rows exercise PostgreSQL's Storage SELECT policy. The Storage
-- service's signed URL and object download endpoints need separate tests.
insert into storage.objects (bucket_id, name)
select 'project-documents', object_path from public.project_documents
where project_id = md5('secured-project')::uuid
union all
select 'project-documents', object_path from public.project_document_versions
where project_id = md5('secured-project')::uuid;

-- Simulate a permissive policy added elsewhere. The restrictive gate must
-- still hide both current and historical objects from browser roles.
create policy document_fixture_overlapping_select on storage.objects
  for select to anon, authenticated using (bucket_id = 'project-documents');

do $$
begin
  begin
    update public.project_documents set folder_id = md5('foreign-folder')::uuid
    where id = md5('visible-doc')::uuid;
    raise exception 'cross-project folder accepted';
  exception when foreign_key_violation or raise_exception then
    if sqlerrm <> 'Document folder must belong to the same project' and sqlstate <> '23503' then raise; end if;
  end;

  begin
    update public.project_documents set folder_id = md5('missing-folder')::uuid
    where id = md5('visible-doc')::uuid;
    raise exception 'missing folder accepted';
  exception when foreign_key_violation or raise_exception then
    if sqlerrm <> 'Document folder must belong to the same project' and sqlstate <> '23503' then raise; end if;
  end;

  begin
    update public.project_document_folders set project_id = md5('other-project')::uuid
    where id = md5('visible-root')::uuid;
    raise exception 'folder reassignment accepted';
  exception when raise_exception then
    if sqlerrm <> 'A folder cannot be reassigned to another project' then raise; end if;
  end;

  begin
    update public.project_document_folders set parent_folder_id = null
    where id = md5('hidden-child')::uuid;
    raise exception 'protected folder moved to root';
  exception when raise_exception then
    if sqlerrm <> 'Moving this folder would remove inherited protection' then raise; end if;
  end;

  begin
    update public.project_documents set folder_id = null
    where id = md5('hidden-grandparent-doc')::uuid;
    raise exception 'protected document moved to root';
  exception when raise_exception then
    if sqlerrm <> 'Moving this document would remove inherited protection' then raise; end if;
  end;

  begin
    delete from public.project_document_folders where id = md5('hidden-root')::uuid;
    raise exception 'hidden subtree deleted with attached documents';
  exception when foreign_key_violation then null;
  end;

  update public.project_document_folders set parent_folder_id = md5('cycle-b')::uuid
  where id = md5('cycle-a')::uuid;
  begin
    update public.project_document_folders set parent_folder_id = md5('cycle-a')::uuid
    where id = md5('cycle-b')::uuid;
    raise exception 'folder cycle accepted';
  exception when raise_exception then
    if sqlerrm <> 'Folder operation would create a circular hierarchy' then raise; end if;
  end;
end;
$$;

-- Emulate a pre-existing cycle without weakening a live database.
alter table public.project_document_folders disable trigger trg_validate_project_document_folder_tree;
update public.project_document_folders set parent_folder_id = md5('cycle-a')::uuid
where id = md5('cycle-b')::uuid;
alter table public.project_document_folders enable trigger trg_validate_project_document_folder_tree;

select pg_temp.expect(not document_security.folder_chain_visible(md5('secured-project')::uuid,
  md5('missing-folder')::uuid), 'a missing folder denies access');
select pg_temp.expect(not document_security.folder_chain_visible(md5('secured-project')::uuid,
  md5('foreign-folder')::uuid), 'a foreign folder denies access');

set local role service_role;
select pg_temp.expect(
  (select array_agg(doc->>'title' order by doc->>'title')
    from jsonb_array_elements(public.list_authorized_project_documents(
      md5('secured-project')::uuid, md5('doc-security-owner')::uuid
    )) doc) = array['folderless-doc', 'visible-doc', 'visible-granted-doc'],
  'API list only returns authorized documents'
);
select pg_temp.expect(
  not exists (select 1 from jsonb_array_elements(public.list_authorized_project_documents(
    md5('secured-project')::uuid, md5('doc-security-owner')::uuid
  )) doc where doc ?| array['object_path', 'admin_notes', 'uploaded_by']),
  'API list excludes restricted fields'
);
select pg_temp.expect(public.authorized_project_document_delivery(md5('secured-project')::uuid,
  md5('hidden-granted-doc')::uuid, md5('doc-security-owner')::uuid) is null, 'hidden grant cannot authorize delivery');
select pg_temp.expect(
  not exists (
    select 1 from unnest(array['hidden-parent-doc', 'hidden-grandparent-doc', 'cycle-doc']) as denied(label)
    where public.authorized_project_document_delivery(md5('secured-project')::uuid,
      md5(denied.label)::uuid, md5('doc-security-owner')::uuid) is not null
  ), 'hidden parents, hidden grandparents and cyclic folders deny delivery'
);
select pg_temp.expect(public.authorized_project_document_delivery(md5('secured-project')::uuid,
  md5('visible-doc')::uuid, md5('doc-security-other')::uuid) is null, 'other client cannot authorize delivery');
select pg_temp.expect(public.authorized_project_document_delivery(md5('secured-project')::uuid,
  md5('hidden-granted-doc')::uuid, md5('doc-security-admin')::uuid) is not null, 'admin retains delivery access');
select pg_temp.expect(
  (select count(id) from storage.objects
    where bucket_id = 'project-documents' and name like 'document-security-fixture/%') = 16,
  'the trusted Storage role retains access to current and historical objects'
);
reset role;

set local role anon;
do $$
begin
  if has_table_privilege(current_user, 'storage.objects', 'select') then
    perform pg_temp.expect(
      not exists (select 1 from storage.objects where bucket_id = 'project-documents'),
      'anonymous users cannot read project document objects'
    );
  end if;
end;
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', md5('doc-security-owner')::uuid::text, true);
select pg_temp.expect(
  (select array_agg(name order by name) from public.project_document_folders
    where project_id = md5('secured-project')::uuid) = array['Visible'],
  'only the visible root is listed'
);
select pg_temp.expect(
  (select array_agg(title order by title) from public.project_documents
    where project_id = md5('secured-project')::uuid) = array['folderless-doc', 'visible-doc', 'visible-granted-doc'],
  'direct document reads match API authorization'
);
select pg_temp.expect(
  (select count(id) from public.project_document_versions where project_id = md5('secured-project')::uuid) = 3
  and (select count(id) from public.project_document_activity where project_id = md5('secured-project')::uuid) = 3
  and (select count(id) from public.project_document_access where project_id = md5('secured-project')::uuid) = 1,
  'versions, activity and grant rows inherit document authorization'
);
select pg_temp.expect(
  (select count(id) from public.project_activity where project_id = md5('secured-project')::uuid) = 0,
  'legacy private document events stay out of the general feed'
);
select pg_temp.expect(
  not exists (select 1 from storage.objects where bucket_id = 'project-documents'),
  'Storage exposes no object rows for direct client download or signing'
);
select pg_temp.expect(
  not has_column_privilege(current_user, 'public.project_documents', 'admin_notes', 'select')
  and not has_column_privilege(current_user, 'public.project_documents', 'object_path', 'select')
  and not has_column_privilege(current_user, 'public.project_document_versions', 'change_note', 'select')
  and not has_column_privilege(current_user, 'public.project_document_access', 'granted_by', 'select')
  and not has_column_privilege(current_user, 'public.project_document_activity', 'metadata', 'select')
  and not has_column_privilege(current_user, 'public.project_document_activity', 'summary', 'select')
  and not has_function_privilege(current_user, 'public.authorized_project_document_delivery(uuid,uuid,uuid)', 'execute')
  and not has_function_privilege(current_user,
    'public.register_project_document(uuid,uuid,text,text,text,text,bigint,boolean)', 'execute'),
  'client permissions exclude private fields and trusted RPCs'
);
select set_config('request.jwt.claim.sub', md5('doc-security-other')::uuid::text, true);
select pg_temp.expect(
  (select count(id) from public.project_documents where project_id = md5('secured-project')::uuid) = 0
  and (select count(id) from storage.objects
    where bucket_id = 'project-documents' and name like 'document-security-fixture/%') = 0,
  'unrelated clients cannot see project documents or objects'
);
select set_config('request.jwt.claim.sub', md5('doc-security-admin')::uuid::text, true);
select pg_temp.expect(
  (select count(id) from public.project_documents where project_id = md5('secured-project')::uuid) = 8
  and (select count(id) from storage.objects
    where bucket_id = 'project-documents' and name like 'document-security-fixture/%') = 0
  and (select count(id) from public.project_activity where project_id = md5('secured-project')::uuid) = 1,
  'admin retains metadata and legacy activity access and uses the backend for file delivery'
);
reset role;

-- A legitimate move into a hidden folder must hide historical metadata too.
update public.project_documents set folder_id = md5('hidden-root')::uuid
where id = md5('visible-doc')::uuid;
set local role authenticated;
select set_config('request.jwt.claim.sub', md5('doc-security-owner')::uuid::text, true);
select pg_temp.expect(
  (select count(id) from public.project_document_activity where document_id = md5('visible-doc')::uuid) = 0
  and (select count(id) from storage.objects
    where name in ('document-security-fixture/visible-doc', 'document-security-fixture/visible-doc-history')) = 0,
  'moving into a hidden folder immediately hides activity and current and historical paths'
);
reset role;

delete from public.project_document_access where document_id = md5('visible-granted-doc')::uuid;
set local role service_role;
select pg_temp.expect(public.authorized_project_document_delivery(md5('secured-project')::uuid,
  md5('visible-granted-doc')::uuid, md5('doc-security-owner')::uuid) is null,
  'the delivery decision denies a revoked grant');
reset role;

-- Exercise the project guard both with and without dependent rows.
insert into public.project_documents (
  id, project_id, uploaded_by, uploader_role, title, object_path, mime_type, size_bytes
) values (
  md5('no-version-doc')::uuid, md5('secured-project')::uuid, md5('doc-security-admin')::uuid,
  'admin', 'No version yet', 'document-security-fixture/no-version-doc', 'application/pdf', 100
);
do $$
declare
  label text;
begin
  foreach label in array array['no-version-doc', 'folderless-doc', 'visible-doc', 'visible-granted-doc',
    'hidden-parent-doc', 'hidden-granted-doc'] loop
    begin
      update public.project_documents set project_id = md5('other-project')::uuid
      where id = md5(label)::uuid;
      raise exception 'cross-project update accepted for %', label;
    exception when check_violation or foreign_key_violation then null;
    when raise_exception then
      if sqlerrm <> 'Document folder must belong to the same project' then raise; end if;
    end;
  end loop;
end;
$$;

-- Force the required activity write to fail after the RPC inserts a document
-- and version. Verify that the failed statement persists neither row.
create schema document_registration_fixture;
create function document_registration_fixture.reject_activity()
returns trigger language plpgsql as $$
begin
  raise exception 'fixture activity failure';
end;
$$;
create trigger document_fixture_reject_activity
  before insert on public.project_document_activity
  for each row execute function document_registration_fixture.reject_activity();

set local role service_role;
do $$
declare
  fixture_path text := md5('doc-security-owner')::uuid::text || '/' ||
    md5('secured-project')::uuid::text || '/activity-failure.pdf';
begin
  begin
    perform public.register_project_document(md5('secured-project')::uuid, md5('doc-security-admin')::uuid,
      'Activity failure', 'deliverable', fixture_path, 'application/pdf', 100, true);
    raise exception 'registration did not fail';
  exception when raise_exception then
    if sqlerrm <> 'fixture activity failure' then raise; end if;
  end;
  perform pg_temp.expect(
    not exists (select 1 from public.project_documents d where d.object_path = fixture_path)
    and not exists (select 1 from public.project_document_versions v where v.object_path = fixture_path),
    'failed activity rolls back the document and version'
  );
end;
$$;
reset role;
drop trigger document_fixture_reject_activity on public.project_document_activity;

set local role service_role;
do $$
declare
  registered_id uuid;
  object_path text := md5('doc-security-owner')::uuid::text || '/' ||
    md5('secured-project')::uuid::text || '/registered.pdf';
begin
  registered_id := (public.register_project_document(md5('secured-project')::uuid,
    md5('doc-security-admin')::uuid, 'Registered', 'deliverable', object_path,
    'application/pdf', 100, false)->>'id')::uuid;
  perform pg_temp.expect(registered_id is not null
    and exists (select 1 from public.project_document_versions where document_id = registered_id and version_number = 1)
    and exists (select 1 from public.project_document_activity where document_id = registered_id and event_type = 'uploaded'),
    'successful registration includes initial version and activity');
end;
$$;
reset role;

rollback;
