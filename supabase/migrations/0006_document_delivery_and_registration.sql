-- ALGOTECH: Server-mediated document delivery and atomic registration.
begin;

-- Retire the RPC used by the old browser-visible signing handler.
drop function public.authorized_project_document_path(uuid, uuid, uuid);

create function public.authorized_project_document_delivery(
  p_project_id uuid, p_document_id uuid, p_actor_id uuid
)
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select jsonb_build_object(
    'object_path', d.object_path,
    'mime_type', d.mime_type,
    'current_version', d.current_version
  )
  from public.project_documents d
  where d.project_id = p_project_id and d.id = p_document_id
    and d.bucket_id = 'project-documents'
    and (
      document_security.actor_is_admin(p_actor_id)
      or document_security.object_visible_to(d.object_path, p_actor_id)
    );
$$;

revoke all on function public.authorized_project_document_delivery(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.authorized_project_document_delivery(uuid, uuid, uuid)
  to service_role;

-- Service-role server retrieval bypasses RLS. The restrictive policy also
-- blocks browser access if another permissive SELECT policy exists.
drop policy storage_project_documents_read on storage.objects;
create policy storage_project_documents_server_reads on storage.objects
  as restrictive for select to anon, authenticated
  using (bucket_id <> 'project-documents');

create function document_security.guard_document_project()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'A document cannot be reassigned to another project'
    using errcode = '23514';
end;
$$;

revoke all on function document_security.guard_document_project()
  from public, anon, authenticated, service_role;

-- Check the final updated row, including changes made by BEFORE triggers.
create trigger guard_document_project
  after update on public.project_documents
  for each row when (old.project_id is distinct from new.project_id)
  execute function document_security.guard_document_project();

create function public.register_project_document(
  p_project_id uuid,
  p_actor_id uuid,
  p_title text,
  p_category text,
  p_object_path text,
  p_mime_type text,
  p_size_bytes bigint,
  p_client_visible boolean
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog
as $$
declare
  document_row public.project_documents%rowtype;
begin
  if not document_security.actor_is_admin(p_actor_id) then
    raise exception 'Document registration requires an administrator' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and split_part(p_object_path, '/', 1) = p.client_id::text
      and split_part(p_object_path, '/', 2) = p.id::text
      and split_part(p_object_path, '/', 3) ~ '^[A-Za-z0-9._-]{1,160}$'
      and split_part(p_object_path, '/', 3) not in ('.', '..')
      and length(p_object_path) - length(replace(p_object_path, '/', '')) = 2
    for share
  ) then
    raise exception 'Invalid document path' using errcode = '23514';
  end if;

  insert into public.project_documents (
    project_id, uploaded_by, uploader_role, title, category,
    object_path, mime_type, size_bytes, client_visible
  ) values (
    p_project_id, p_actor_id, 'admin', p_title, p_category,
    p_object_path, p_mime_type, p_size_bytes, p_client_visible
  ) returning * into document_row;

  insert into public.project_document_versions (
    document_id, project_id, version_number, object_path, mime_type, size_bytes, uploaded_by
  ) values (
    document_row.id, document_row.project_id, document_row.current_version,
    document_row.object_path, document_row.mime_type, document_row.size_bytes, document_row.uploaded_by
  );

  insert into public.project_document_activity (
    document_id, project_id, actor_id, actor_role, event_type, summary
  ) values (
    document_row.id, document_row.project_id, document_row.uploaded_by,
    'admin', 'uploaded', 'Document uploaded.'
  );

  return to_jsonb(document_row);
end;
$$;

revoke all on function public.register_project_document(uuid, uuid, text, text, text, text, bigint, boolean)
  from public, anon, authenticated;
grant execute on function public.register_project_document(uuid, uuid, text, text, text, text, bigint, boolean)
  to service_role;

commit;
