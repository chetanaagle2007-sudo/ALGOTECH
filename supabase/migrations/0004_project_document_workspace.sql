-- ALGOTECH: Project Document Workspace
-- Migration 0004
-- Adds folders, metadata, version history, access grants and document activity.
-- Preserves the existing project_documents records and private Storage bucket.

begin;

-- ---------------------------------------------------------------------------
-- 1. Project document folders
-- ---------------------------------------------------------------------------

create table public.project_document_folders (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  parent_folder_id uuid,
  name text not null check (length(btrim(name)) between 1 and 80),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  description text not null default '',
  client_visible boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint project_document_folders_id_project_key
    unique (id, project_id),

  constraint project_document_folders_parent_project_fkey
    foreign key (parent_folder_id, project_id)
    references public.project_document_folders(id, project_id)
    on delete cascade,

  constraint project_document_folders_not_own_parent
    check (parent_folder_id is null or parent_folder_id <> id)
);

create unique index project_document_folders_name_unique
  on public.project_document_folders (
    project_id,
    coalesce(parent_folder_id, '00000000-0000-0000-0000-000000000000'::uuid),
    lower(name)
  );

create unique index project_document_folders_slug_unique
  on public.project_document_folders(project_id, slug);

create index idx_project_document_folders_project
  on public.project_document_folders(project_id, parent_folder_id);

drop trigger if exists trg_project_document_folders_updated_at
  on public.project_document_folders;

create trigger trg_project_document_folders_updated_at
  before update on public.project_document_folders
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------------
-- 2. Extend existing document records
-- ---------------------------------------------------------------------------

alter table public.project_documents
  add column description text not null default '',
  add column labels text[] not null default '{}',
  add column admin_notes text not null default '',
  add column folder_id uuid,
  add column access_mode text not null default 'client',
  add column current_version integer not null default 1;

update public.project_documents
set access_mode = case
  when client_visible then 'client'
  else 'admin_only'
end;

alter table public.project_documents
  add constraint project_documents_access_mode_check
  check (access_mode in ('client', 'admin_only', 'restricted'));

alter table public.project_documents
  add constraint project_documents_current_version_check
  check (current_version >= 1);

alter table public.project_documents
  add constraint project_documents_id_project_key
  unique (id, project_id);

alter table public.project_documents
  add constraint project_documents_folder_fkey
  foreign key (folder_id)
  references public.project_document_folders(id)
  on delete set null;

create index idx_project_documents_folder
  on public.project_documents(project_id, folder_id);

create index idx_project_documents_labels
  on public.project_documents using gin(labels);


-- Keep the legacy client_visible field compatible with access_mode.
-- Existing API calls that set client_visible continue to work.
-- Restricted documents are never made generally client-visible.

create or replace function public.sync_project_document_visibility()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if tg_op = 'INSERT' then
    if new.access_mode = 'client' and not new.client_visible then
      new.access_mode := 'admin_only';
    end if;

    new.client_visible := (new.access_mode = 'client');
  elsif new.access_mode is distinct from old.access_mode then
    new.client_visible := (new.access_mode = 'client');
  elsif new.client_visible is distinct from old.client_visible then
    new.access_mode := case
      when new.client_visible then 'client'
      else 'admin_only'
    end;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_project_document_visibility
  on public.project_documents;

create trigger trg_project_document_visibility
  before insert or update
  on public.project_documents
  for each row execute function public.sync_project_document_visibility();


-- Ensure a document cannot be assigned to a folder belonging to another project.

create or replace function public.validate_project_document_folder()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.folder_id is not null and not exists (
    select 1
    from public.project_document_folders f
    where f.id = new.folder_id
      and f.project_id = new.project_id
  ) then
    raise exception 'Document folder must belong to the same project';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_project_document_folder
  on public.project_documents;

create trigger trg_validate_project_document_folder
  before insert or update of folder_id, project_id
  on public.project_documents
  for each row execute function public.validate_project_document_folder();


-- Prevent circular folder hierarchies.
create or replace function public.validate_project_document_folder_tree()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  has_cycle boolean;
begin
  if new.parent_folder_id is null then
    return new;
  end if;

  with recursive ancestor_chain as (
    select f.id, f.parent_folder_id
    from public.project_document_folders f
    where f.id = new.parent_folder_id
      and f.project_id = new.project_id

    union

    select f.id, f.parent_folder_id
    from public.project_document_folders f
    join ancestor_chain a on f.id = a.parent_folder_id
    where f.project_id = new.project_id
  )
  select exists (
    select 1 from ancestor_chain where id = new.id
  ) into has_cycle;

  if has_cycle then
    raise exception 'Folder operation would create a circular hierarchy';
  end if;

  return new;
end;
$$;

create trigger trg_validate_project_document_folder_tree
  before insert or update on public.project_document_folders
  for each row execute function public.validate_project_document_folder_tree();


-- ---------------------------------------------------------------------------
-- 3. Version history
-- ---------------------------------------------------------------------------

create table public.project_document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  project_id uuid not null references public.projects(id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  object_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null
    check (size_bytes > 0 and size_bytes <= 20971520),
  uploaded_by uuid references auth.users(id) on delete set null,
  change_note text not null default '',
  created_at timestamptz not null default now(),

  constraint project_document_versions_document_project_fkey
    foreign key (document_id, project_id)
    references public.project_documents(id, project_id)
    on delete cascade,

  constraint project_document_versions_number_unique
    unique (document_id, version_number)
);

create index idx_project_document_versions_history
  on public.project_document_versions(document_id, version_number desc);

-- Preserve every existing document as its initial version.
insert into public.project_document_versions (
  document_id,
  project_id,
  version_number,
  object_path,
  mime_type,
  size_bytes,
  uploaded_by,
  change_note,
  created_at
)
select
  d.id,
  d.project_id,
  1,
  d.object_path,
  d.mime_type,
  d.size_bytes,
  d.uploaded_by,
  'Initial version migrated from existing document',
  d.created_at
from public.project_documents d
on conflict (document_id, version_number) do nothing;


-- ---------------------------------------------------------------------------
-- 4. Explicit document access grants
-- ---------------------------------------------------------------------------

create table public.project_document_access (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),

  constraint project_document_access_document_project_fkey
    foreign key (document_id, project_id)
    references public.project_documents(id, project_id)
    on delete cascade,

  constraint project_document_access_user_unique
    unique (document_id, user_id)
);

create index idx_project_document_access_user
  on public.project_document_access(user_id, document_id);


-- Grants are valid only for restricted documents and their assigned client.
create or replace function public.validate_project_document_access_user()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if not exists (
    select 1
    from public.projects p
    join public.project_documents d
      on d.project_id = p.id
    where p.id = new.project_id
      and p.client_id = new.user_id
      and d.id = new.document_id
      and d.access_mode = 'restricted'
  ) then
    raise exception 'Document grants require a restricted document and its assigned project client';
  end if;

  return new;
end;
$$;

create trigger trg_validate_project_document_access_user
  before insert or update on public.project_document_access
  for each row execute function public.validate_project_document_access_user();


-- ---------------------------------------------------------------------------
-- 5. Dedicated document activity history
-- ---------------------------------------------------------------------------

create table public.project_document_activity (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.project_documents(id) on delete set null,
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text not null check (actor_role in ('admin', 'client', 'system')),
  event_type text not null check (
    event_type in (
      'uploaded',
      'version_uploaded',
      'downloaded',
      'previewed',
      'renamed',
      'moved',
      'metadata_updated',
      'visibility_changed',
      'access_granted',
      'access_revoked',
      'deleted',
      'restored'
    )
  ),
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Ensure activity cannot associate a document with another project.
create or replace function public.validate_project_document_activity()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  actual_project_id uuid;
begin
  if new.document_id is null then
    return new;
  end if;

  select d.project_id
    into actual_project_id
  from public.project_documents d
  where d.id = new.document_id;

  if actual_project_id is distinct from new.project_id then
    raise exception 'Activity project must match the document project';
  end if;

  return new;
end;
$$;

create trigger trg_validate_project_document_activity
  before insert or update on public.project_document_activity
  for each row execute function public.validate_project_document_activity();


create index idx_project_document_activity_history
  on public.project_document_activity(project_id, created_at desc);

create index idx_project_document_activity_document
  on public.project_document_activity(document_id, created_at desc);


-- ---------------------------------------------------------------------------
-- 6. Seed standard folders for existing projects
-- ---------------------------------------------------------------------------

insert into public.project_document_folders (
  project_id,
  name,
  slug,
  description,
  client_visible
)
select
  p.id,
  f.name,
  f.slug,
  f.description,
  true
from public.projects p
cross join (
  values
    ('Requirements', 'requirements', 'Project requirements and specifications'),
    ('Design', 'design', 'Design files, wireframes and prototypes'),
    ('Development', 'development', 'Development resources and technical files'),
    ('Testing', 'testing', 'Test plans, reports and QA evidence'),
    ('Final Deliverables', 'final-deliverables', 'Approved final project deliverables')
) as f(name, slug, description)
on conflict (project_id, slug) do nothing;


-- ---------------------------------------------------------------------------
-- 7. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.project_document_folders enable row level security;
alter table public.project_document_folders force row level security;

alter table public.project_document_versions enable row level security;
alter table public.project_document_versions force row level security;

alter table public.project_document_access enable row level security;
alter table public.project_document_access force row level security;

alter table public.project_document_activity enable row level security;
alter table public.project_document_activity force row level security;


-- Folders: admins see all; clients see only client-visible folders in their projects.

drop policy if exists project_document_folders_select
  on public.project_document_folders;

create policy project_document_folders_select
  on public.project_document_folders
  for select using (
    public.is_admin()
    or (
      client_visible = true
      and exists (
        select 1 from public.projects p
        where p.id = project_document_folders.project_id
          and p.client_id = auth.uid()
      )
    )
  );


-- Versions inherit visibility from their parent document.

drop policy if exists project_document_versions_select
  on public.project_document_versions;

create policy project_document_versions_select
  on public.project_document_versions
  for select using (
    public.is_admin()
    or exists (
      select 1
      from public.project_documents d
      join public.projects p on p.id = d.project_id
      where d.id = project_document_versions.document_id
        and p.client_id = auth.uid()
        and (
          d.access_mode = 'client'
          or (
            d.access_mode = 'restricted'
            and exists (
              select 1
              from public.project_document_access a
              where a.document_id = d.id
                and a.project_id = d.project_id
                and a.user_id = auth.uid()
            )
          )
        )
    )
  );


-- Users can inspect only their own explicit grants; admins can inspect all.

drop policy if exists project_document_access_select
  on public.project_document_access;

create policy project_document_access_select
  on public.project_document_access
  for select using (
    user_id = auth.uid() or public.is_admin()
  );


-- Activity is visible only to admins or clients authorized for that document.

drop policy if exists project_document_activity_select
  on public.project_document_activity;

create policy project_document_activity_select
  on public.project_document_activity
  for select using (
    public.is_admin()
    or exists (
      select 1
      from public.projects p
      where p.id = project_document_activity.project_id
        and p.client_id = auth.uid()
        and project_document_activity.document_id is not null
        and exists (
          select 1
          from public.project_documents d
          where d.id = project_document_activity.document_id
            and d.project_id = project_document_activity.project_id
            and (
              d.access_mode = 'client'
              or (
                d.access_mode = 'restricted'
                and exists (
                  select 1
                  from public.project_document_access a
                  where a.document_id = d.id
                    and a.project_id = d.project_id
                    and a.user_id = auth.uid()
                )
              )
            )
        )
    )
  );


-- Update the existing document SELECT policy to support explicit restricted access.

drop policy if exists project_documents_select_own_or_admin
  on public.project_documents;

create policy project_documents_select_own_or_admin
  on public.project_documents
  for select using (
    public.is_admin()
    or exists (
      select 1
      from public.projects p
      where p.id = project_documents.project_id
        and p.client_id = auth.uid()
        and (
          project_documents.access_mode = 'client'
          or (
            project_documents.access_mode = 'restricted'
            and exists (
              select 1
              from public.project_document_access a
              where a.document_id = project_documents.id
                and a.project_id = project_documents.project_id
                and a.user_id = auth.uid()
            )
          )
        )
    )
  );


-- ---------------------------------------------------------------------------
-- 8. Least-privilege table grants
-- ---------------------------------------------------------------------------

revoke all on public.project_document_folders from anon, authenticated;
revoke all on public.project_document_versions from anon, authenticated;
revoke all on public.project_document_access from anon, authenticated;
revoke all on public.project_document_activity from anon, authenticated;

grant select on public.project_document_folders to authenticated;
grant select on public.project_document_versions to authenticated;
grant select on public.project_document_access to authenticated;
grant select on public.project_document_activity to authenticated;

-- Remove legacy table-wide document permissions.
revoke all on public.project_documents from public, anon, authenticated;

-- Preserve approved document metadata access, but never expose admin_notes.
grant select (
  id,
  project_id,
  uploaded_by,
  uploader_role,
  category,
  title,
  bucket_id,
  object_path,
  mime_type,
  size_bytes,
  client_visible,
  created_at,
  description,
  labels,
  folder_id,
  access_mode,
  current_version
) on public.project_documents to authenticated;

-- Trusted server APIs manage all document workspace records.
grant all on public.project_documents to service_role;
grant all on public.project_document_folders to service_role;
grant all on public.project_document_versions to service_role;
grant all on public.project_document_access to service_role;
grant all on public.project_document_activity to service_role;

revoke all on public.project_document_folders from public, anon;
revoke all on public.project_document_versions from public, anon;
revoke all on public.project_document_access from public, anon;
revoke all on public.project_document_activity from public, anon;


-- ---------------------------------------------------------------------------
-- 9. Harden direct Storage reads
-- ---------------------------------------------------------------------------

-- A client must not gain access merely by knowing an object path under
-- their UUID/project prefix. The object must belong to a registered,
-- client-visible document or an explicitly shared restricted document.

drop policy if exists storage_project_documents_read
  on storage.objects;

create policy storage_project_documents_read
  on storage.objects
  for select using (
    bucket_id = 'project-documents'
    and (
      public.is_admin()
      or exists (
        select 1
        from public.project_documents d
        join public.projects p on p.id = d.project_id
        where p.client_id = auth.uid()
          and (
            d.object_path = storage.objects.name
            or exists (
              select 1
              from public.project_document_versions v
              where v.document_id = d.id
                and v.project_id = d.project_id
                and v.object_path = storage.objects.name
            )
          )
          and (
            d.access_mode = 'client'
            or (
              d.access_mode = 'restricted'
              and exists (
                select 1
                from public.project_document_access a
                where a.document_id = d.id
                  and a.project_id = d.project_id
                  and a.user_id = auth.uid()
              )
            )
          )
      )
    )
  );

commit;