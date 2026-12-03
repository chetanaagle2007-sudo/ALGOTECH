-- ALGOTECH: Inherited document authorization and folder integrity
begin;

create schema document_security;
revoke all on schema document_security from public, anon, authenticated;

-- The migration owner must be able to read through FORCE RLS. Using
-- row_security = off makes an owner misconfiguration fail closed.
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_roles
    where rolname = current_user and (rolsuper or rolbypassrls)
  ) then
    raise exception 'Document authorization migration requires a trusted role that can bypass RLS';
  end if;
end;
$$;

create function document_security.folder_chain_visible(p_project_id uuid, p_folder_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
set row_security = off
as $$
  with recursive ancestors as (
    select f.id, f.parent_folder_id, f.client_visible
    from public.project_document_folders f
    where f.project_id = p_project_id and f.id = p_folder_id

    union

    select f.id, f.parent_folder_id, f.client_visible
    from public.project_document_folders f
    join ancestors a on a.parent_folder_id = f.id
    where f.project_id = p_project_id
  )
  select p_folder_id is null
    or coalesce(bool_and(client_visible) and bool_or(parent_folder_id is null), false)
  from ancestors;
$$;

create function document_security.document_visible_to(
  p_project_id uuid, p_document_id uuid, p_actor_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
set row_security = off
as $$
  select exists (
    select 1
    from public.project_documents d
    join public.projects p on p.id = d.project_id
    where d.project_id = p_project_id
      and d.id = p_document_id
      and p.client_id = p_actor_id
      and document_security.folder_chain_visible(d.project_id, d.folder_id)
      and (
        d.access_mode = 'client'
        or (
          d.access_mode = 'restricted'
          and exists (
            select 1 from public.project_document_access a
            where a.project_id = d.project_id
              and a.document_id = d.id
              and a.user_id = p_actor_id
          )
        )
      )
  );
$$;

create function document_security.can_read_folder(p_project_id uuid, p_folder_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
set row_security = off
as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project_id and p.client_id = auth.uid()
  ) and document_security.folder_chain_visible(p_project_id, p_folder_id);
$$;

create function document_security.can_read_document(p_project_id uuid, p_document_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
set row_security = off
as $$
  select document_security.document_visible_to(p_project_id, p_document_id, auth.uid());
$$;

create function document_security.object_visible_to(p_object_path text, p_actor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
set row_security = off
as $$
  with documents_for_object as (
    select d.project_id, d.id as document_id
    from public.project_documents d
    where d.bucket_id = 'project-documents' and d.object_path = p_object_path
    union
    select v.project_id, v.document_id
    from public.project_document_versions v
    where v.object_path = p_object_path
  )
  select coalesce(bool_and(
    document_security.document_visible_to(project_id, document_id, p_actor_id)
  ), false)
  from documents_for_object;
$$;

create function document_security.can_read_object(p_object_path text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
set row_security = off
as $$
  select document_security.object_visible_to(p_object_path, auth.uid());
$$;

create function document_security.actor_is_admin(p_actor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
set row_security = off
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = p_actor_id and r.role = 'admin'
  );
$$;

-- Only trusted handlers can supply an actor ID. Both queries resolve
-- authorization and select the result from the same database snapshot.
create function public.list_authorized_project_documents(p_project_id uuid, p_actor_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select coalesce(jsonb_agg(to_jsonb(visible) order by visible.created_at desc, visible.id), '[]'::jsonb)
  from (
    select d.id, d.project_id, d.title, d.category, d.mime_type, d.size_bytes,
      d.description, d.labels, d.folder_id, d.access_mode, d.current_version, d.created_at
    from public.project_documents d
    where d.project_id = p_project_id
      and (
        document_security.actor_is_admin(p_actor_id)
        or document_security.document_visible_to(d.project_id, d.id, p_actor_id)
      )
    order by d.created_at desc, d.id
    limit 1000
  ) visible;
$$;

create function public.authorized_project_document_path(
  p_project_id uuid, p_document_id uuid, p_actor_id uuid
)
returns text
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select d.object_path
  from public.project_documents d
  where d.project_id = p_project_id and d.id = p_document_id
    and d.bucket_id = 'project-documents'
    and (
      document_security.actor_is_admin(p_actor_id)
      or document_security.object_visible_to(d.object_path, p_actor_id)
    );
$$;

revoke all on function public.list_authorized_project_documents(uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.authorized_project_document_path(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.list_authorized_project_documents(uuid, uuid) to service_role;
grant execute on function public.authorized_project_document_path(uuid, uuid, uuid) to service_role;

-- The composite key prevents folder-side changes or deletion from invalidating
-- document placement. The default NO ACTION also permits whole-project cascades.
alter table public.project_documents
  drop constraint project_documents_folder_fkey,
  add constraint project_documents_folder_project_fkey
    foreign key (folder_id, project_id)
    references public.project_document_folders(id, project_id);

-- Serialize hierarchy writes before acquiring individual row locks. Updating
-- the guard row also forces stale repeatable-read writers to retry.
create table document_security.hierarchy_write_guard (
  singleton boolean primary key check (singleton)
);
insert into document_security.hierarchy_write_guard values (true);
revoke all on document_security.hierarchy_write_guard from public, anon, authenticated, service_role;

create function document_security.serialize_hierarchy_write()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  update document_security.hierarchy_write_guard set singleton = true where singleton;
  return null;
end;
$$;

create trigger serialize_document_folder_writes
  before insert or update or delete on public.project_document_folders
  for each statement execute function document_security.serialize_hierarchy_write();

create trigger serialize_document_location_writes
  before insert or update of folder_id, project_id on public.project_documents
  for each statement execute function document_security.serialize_hierarchy_write();

create function document_security.guard_folder_move()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if new.project_id is distinct from old.project_id then
    raise exception 'A folder cannot be reassigned to another project';
  end if;

  if new.parent_folder_id is distinct from old.parent_folder_id
    and new.client_visible
    and not document_security.folder_chain_visible(old.project_id, old.id)
    and document_security.folder_chain_visible(new.project_id, new.parent_folder_id)
  then
    raise exception 'Moving this folder would remove inherited protection';
  end if;

  return new;
end;
$$;

create trigger guard_project_document_folder_move
  before update on public.project_document_folders
  for each row execute function document_security.guard_folder_move();

create function document_security.guard_document_move()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if (new.folder_id, new.project_id) is distinct from (old.folder_id, old.project_id)
    and not document_security.folder_chain_visible(old.project_id, old.folder_id)
    and document_security.folder_chain_visible(new.project_id, new.folder_id)
  then
    raise exception 'Moving this document would remove inherited protection';
  end if;

  return new;
end;
$$;

create trigger guard_project_document_move
  before update of folder_id, project_id on public.project_documents
  for each row execute function document_security.guard_document_move();

revoke all on all functions in schema document_security from public, anon, authenticated, service_role;
grant usage on schema document_security to service_role;
grant execute on function document_security.actor_is_admin(uuid) to service_role;
grant execute on function document_security.document_visible_to(uuid, uuid, uuid) to service_role;
grant execute on function document_security.object_visible_to(text, uuid) to service_role;
-- Policy expressions bind these functions directly. Browser roles receive
-- execution privileges for evaluation, without access to the private schema.
grant execute on function document_security.can_read_folder(uuid, uuid) to authenticated;
grant execute on function document_security.can_read_document(uuid, uuid) to authenticated;
grant execute on function document_security.can_read_object(text) to authenticated;

drop policy project_document_folders_select on public.project_document_folders;
create policy project_document_folders_select on public.project_document_folders
  for select to authenticated using (
    public.is_admin() or document_security.can_read_folder(project_id, id)
  );

drop policy project_documents_select_own_or_admin on public.project_documents;
create policy project_documents_select_own_or_admin on public.project_documents
  for select to authenticated using (
    public.is_admin() or document_security.can_read_document(project_id, id)
  );

drop policy project_document_versions_select on public.project_document_versions;
create policy project_document_versions_select on public.project_document_versions
  for select to authenticated using (
    public.is_admin() or document_security.can_read_document(project_id, document_id)
  );

drop policy project_document_access_select on public.project_document_access;
create policy project_document_access_select on public.project_document_access
  for select to authenticated using (
    public.is_admin()
    or (user_id = auth.uid() and document_security.can_read_document(project_id, document_id))
  );

drop policy project_document_activity_select on public.project_document_activity;
create policy project_document_activity_select on public.project_document_activity
  for select to authenticated using (
    public.is_admin() or document_security.can_read_document(project_id, document_id)
  );

-- Legacy document events have no document ID. Preserve the records for admins
-- and exclude them from the general client feed, even after a visibility change.
drop policy project_activity_select_own_or_admin on public.project_activity;
create policy project_activity_select_own_or_admin on public.project_activity
  for select to authenticated using (
    public.is_admin()
    or (
      activity_type <> 'document_uploaded'
      and exists (
        select 1 from public.projects p
        where p.id = project_activity.project_id and p.client_id = auth.uid()
      )
    )
  );

-- Older upload notifications copied the title and category into the body.
-- Keep the notification and its read state while removing the document details.
update public.notifications
set body = 'A document was shared in your project workspace.'
where type = 'document_uploaded';

drop policy storage_project_documents_read on storage.objects;
create policy storage_project_documents_read on storage.objects
  for select to authenticated using (
    bucket_id = 'project-documents'
    and (public.is_admin() or document_security.can_read_object(name))
  );

-- 0004 uses column grants on documents. Revoke the unsafe columns explicitly.
revoke select (uploaded_by, uploader_role, bucket_id, object_path, client_visible)
  on public.project_documents from authenticated;

revoke select on public.project_document_folders, public.project_document_versions,
  public.project_document_access, public.project_document_activity from authenticated;
grant select (id, project_id, parent_folder_id, name, slug, description, client_visible, created_at, updated_at)
  on public.project_document_folders to authenticated;
grant select (id, document_id, project_id, version_number, mime_type, size_bytes, created_at)
  on public.project_document_versions to authenticated;
grant select (id, document_id, project_id, user_id, created_at)
  on public.project_document_access to authenticated;
grant select (id, document_id, project_id, event_type, created_at)
  on public.project_document_activity to authenticated;

commit;
