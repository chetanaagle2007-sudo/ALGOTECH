\set ON_ERROR_STOP on

-- Run only after separate approval. Auth identities are pre-created using the
-- supported Auth Admin API; Storage bytes are handled through the Storage API.
begin;
set local search_path = pg_catalog, public;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
select set_config('algotech.fixture_manifest', :'fixture_manifest', true) is not null as manifest_loaded,
       set_config('algotech.fixture_phase', :'phase', true) is not null as phase_loaded,
       set_config('algotech.fixture_approved', :'owner_approved', true) is not null as gate_loaded,
       set_config('algotech.fixture_maintenance', :'maintenance_confirmed', true) is not null as isolation_loaded;

do $fixture$
declare
  m jsonb := current_setting('algotech.fixture_manifest')::jsonb;
  fixture_phase text := current_setting('algotech.fixture_phase');
  run_id text := m->>'runId';
  admin_id uuid := (m->>'adminId')::uuid;
  owner_id uuid := (m->>'ownerId')::uuid;
  other_id uuid := (m->>'otherId')::uuid;
  primary_project uuid := (m->>'projectId')::uuid;
  secondary_project uuid := (m->>'otherProjectId')::uuid;
  visible_folder uuid := (m->>'visibleFolderId')::uuid;
  hidden_folder uuid := (m->>'hiddenFolderId')::uuid;
  hidden_child uuid := (m->>'hiddenChildFolderId')::uuid;
  conversation_id uuid := (m->>'conversationId')::uuid;
  grant_id uuid := (m->>'grantId')::uuid;
  hidden_grant uuid := (m->>'hiddenGrantId')::uuid;
  history_version uuid := (m->>'historyVersionId')::uuid;
  history_key text := m->>'historyObjectKey';
  history_size bigint := (m->>'historySizeBytes')::bigint;
  object_prefix text := owner_id::text || '/' || primary_project::text || '/';
  fixture_ids uuid[] := array[admin_id, owner_id, other_id, primary_project, secondary_project,
    visible_folder, hidden_folder, hidden_child, conversation_id, grant_id, hidden_grant, history_version];
  doc record;
  changed bigint;
begin
  if current_setting('algotech.fixture_approved') <> 'on'
    or current_setting('algotech.fixture_maintenance') <> 'on'
    or m->>'projectRef' is distinct from 'xmcakbwypqgccwrghjqd'
    or run_id is null or run_id !~ '^algotech-t09-[0-9a-f]{32}$'
    or fixture_phase not in ('seed', 'layout', 'grant', 'revoke')
    or (select count(distinct id) from unnest(fixture_ids) as ids(id)) <> cardinality(fixture_ids)
    or not exists (
      select 1 from pg_catalog.pg_roles where rolname = current_user and (rolsuper or rolbypassrls)
    )
  then
    raise exception 'Fixture target, gate, phase, IDs or operator privileges are invalid';
  end if;

  -- UUIDs and addresses identify newly created disposable users. This never
  -- updates Auth or accepts a preexisting administrator as a seed input.
  if (select count(*) from (values
        (admin_id, 'admin'), (owner_id, 'owner'), (other_id, 'other')
      ) as expected(id, suffix)
      join auth.users u on u.id = expected.id
      join public.profiles p on p.id = u.id
      join public.user_roles r on r.user_id = u.id
      where lower(u.email) = run_id || '-' || expected.suffix || '@example.invalid'
        and lower(p.email) = lower(u.email)
        and r.role = (case when expected.suffix = 'admin' and fixture_phase <> 'seed' then 'admin' else 'client' end)
        and (expected.suffix <> 'admin' or fixture_phase = 'seed' or r.assigned_by = admin_id)) <> 3
    or exists (select 1 from public.admin_audit_logs where actor_user_id = any(array[admin_id, owner_id, other_id])
      or target_id = any(fixture_ids))
  then
    raise exception 'Fixture identities or audit baseline do not match';
  end if;

  if fixture_phase = 'seed' then
    if exists (select 1 from public.projects where id = any(array[primary_project, secondary_project])
        or client_id = any(array[admin_id, owner_id, other_id]))
      or exists (select 1 from public.project_document_folders where id = any(array[visible_folder, hidden_folder, hidden_child]))
      or exists (select 1 from public.conversations where id = conversation_id
        or client_id = any(array[admin_id, owner_id, other_id]))
      or exists (select 1 from public.project_document_access where id = any(array[grant_id, hidden_grant]))
      or exists (select 1 from public.project_document_versions where id = history_version)
    then
      raise exception 'Fixture seed collision or synthetic accounts already in use';
    end if;

    insert into public.projects (id, client_id, title)
    values (primary_project, owner_id, run_id || ' primary'),
           (secondary_project, other_id, run_id || ' unrelated');

    insert into public.project_document_folders (id, project_id, name, slug, client_visible, created_by)
    values (visible_folder, primary_project, 'Test visible', 'test-visible', true, admin_id),
           (hidden_folder, primary_project, 'Test hidden', 'test-hidden', false, admin_id);
    insert into public.project_document_folders
      (id, project_id, parent_folder_id, name, slug, client_visible, created_by)
    values (hidden_child, primary_project, hidden_folder, 'Test descendant', 'test-descendant', true, admin_id);

    insert into public.conversations (id, client_id, project_id, subject, created_by)
    values (conversation_id, owner_id, primary_project, run_id || ' attachment', admin_id);

    update public.user_roles r set role = 'admin', assigned_by = admin_id, assigned_at = now()
    where r.user_id = admin_id and role = 'client';
    get diagnostics changed = row_count;
    if changed <> 1 then raise exception 'Synthetic role promotion did not match one row'; end if;
    return;
  end if;

  if not exists (select 1 from public.projects
          where id = primary_project and client_id = owner_id and title = run_id || ' primary')
    or not exists (select 1 from public.projects
          where id = secondary_project and client_id = other_id and title = run_id || ' unrelated')
    or not exists (select 1 from public.conversations c
          where c.id = conversation_id and c.client_id = owner_id and c.project_id = primary_project
            and c.created_by = admin_id and c.subject = run_id || ' attachment')
    or (select count(*) from (values
          (visible_folder, null::uuid, true, 'test-visible'),
          (hidden_folder, null::uuid, false, 'test-hidden'),
          (hidden_child, hidden_folder, true, 'test-descendant')
        ) as expected(id, parent_id, visible, slug)
        join public.project_document_folders f on f.id = expected.id
          and f.project_id = primary_project and f.created_by = admin_id
          and f.parent_folder_id is not distinct from expected.parent_id
          and f.client_visible = expected.visible and f.slug = expected.slug) <> 3
    or jsonb_typeof(m->'documents') is distinct from 'array'
  then
    raise exception 'Application fixture ownership, folders or manifest do not match';
  end if;

  if jsonb_array_length(m->'documents') <> 5
    or (select count(distinct d.variant) from jsonb_to_recordset(m->'documents') as d(variant text)
        where d.variant in ('visible','hidden','ancestor','restricted','admin-only')) <> 5
    or (select count(distinct d.id) from jsonb_to_recordset(m->'documents') as d(id uuid)
        where d.id <> all(fixture_ids)) <> 5
  then
    raise exception 'Document manifest must contain five distinct expected variants and IDs';
  end if;

  for doc in select * from jsonb_to_recordset(m->'documents')
    as d(variant text, id uuid, "objectKey" text, "sizeBytes" bigint)
  loop
    if doc."objectKey" is null or not starts_with(doc."objectKey", object_prefix)
      or split_part(doc."objectKey", '/', 3) !~ '^[A-Za-z0-9._-]{1,160}$'
      or strpos(split_part(doc."objectKey", '/', 3), run_id) = 0
      or length(doc."objectKey") - length(replace(doc."objectKey", '/', '')) <> 2
      or not exists (select 1 from public.project_documents d
        where d.id = doc.id and d.project_id = primary_project and d.uploaded_by = admin_id
          and d.uploader_role = 'admin' and d.bucket_id = 'project-documents'
          and d.object_path = doc."objectKey" and d.size_bytes = doc."sizeBytes"
          and d.mime_type = 'text/plain' and starts_with(d.title, run_id))
    then
      raise exception 'A registered document does not match the run-owned manifest';
    end if;

    if fixture_phase = 'layout' then
      update public.project_documents d set
        folder_id = case doc.variant when 'hidden' then hidden_folder when 'ancestor' then hidden_child else visible_folder end,
        access_mode = case doc.variant when 'ancestor' then 'restricted' when 'restricted' then 'restricted'
          when 'admin-only' then 'admin_only' else 'client' end,
        current_version = case doc.variant when 'visible' then 2 else 1 end
      where d.id = doc.id and d.project_id = primary_project and d.folder_id is null and d.current_version = 1;
      get diagnostics changed = row_count;
      if changed <> 1 then raise exception 'Document layout was already applied or registration is incomplete'; end if;

      if doc.variant = 'ancestor' then
        insert into public.project_document_access (id, document_id, project_id, user_id, granted_by)
        values (hidden_grant, doc.id, primary_project, owner_id, admin_id);
      elsif doc.variant = 'visible' then
        if history_size is null or history_size not between 1 and 20971520
          or history_key is null or not starts_with(history_key, object_prefix)
          or split_part(history_key, '/', 3) !~ '^[A-Za-z0-9._-]{1,160}$'
          or strpos(split_part(history_key, '/', 3), run_id) = 0
          or length(history_key) - length(replace(history_key, '/', '')) <> 2
          or not exists (select 1 from jsonb_array_elements(m->'objects') o
            where o->>'bucket' = 'project-documents' and o->>'key' = history_key)
          or exists (select 1 from public.project_documents where object_path = history_key)
        then
          raise exception 'Historical path is invalid or already used by a current document';
        end if;

        update public.project_document_versions v set version_number = 2
        where v.document_id = doc.id and v.project_id = primary_project
          and v.object_path = doc."objectKey" and v.version_number = 1 and v.uploaded_by = admin_id;
        get diagnostics changed = row_count;
        if changed <> 1 then raise exception 'Expected one uploader-owned current version'; end if;
        insert into public.project_document_versions
          (id, document_id, project_id, version_number, object_path, mime_type, size_bytes, uploaded_by)
        values (history_version, doc.id, primary_project, 1, history_key, 'text/plain', history_size, admin_id);
      end if;
    elsif doc.variant = 'restricted' then
      if not exists (select 1 from public.project_documents d
        where d.id = doc.id and d.folder_id = visible_folder and d.access_mode = 'restricted')
      then
        raise exception 'Expected the restricted document in the visible folder';
      end if;
      if fixture_phase = 'grant' then
        insert into public.project_document_access (id, document_id, project_id, user_id, granted_by)
        values (grant_id, doc.id, primary_project, owner_id, admin_id);
      else
        delete from public.project_document_access g
        where g.id = grant_id and g.document_id = doc.id and g.project_id = primary_project
          and g.user_id = owner_id and g.granted_by = admin_id;
        get diagnostics changed = row_count;
        if changed <> 1 then raise exception 'Expected one exact synthetic grant to revoke'; end if;
      end if;
    end if;
  end loop;
end;
$fixture$;

commit;
select 'Fixture phase committed' as result;
