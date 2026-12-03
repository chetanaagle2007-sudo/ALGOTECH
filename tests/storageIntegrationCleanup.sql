\set ON_ERROR_STOP on

-- Inspect references before Storage API removal. Apply only after signed
-- upload expiry and a second exact-key absence check. No Auth/Storage writes.
begin;
set local search_path = pg_catalog, public;
set local lock_timeout = '5s';
set local statement_timeout = '45s';
select set_config('algotech.cleanup_manifest', :'fixture_manifest', true) is not null as manifest_loaded,
       set_config('algotech.cleanup_phase', :'phase', true) is not null as phase_loaded,
       set_config('algotech.cleanup_approved', :'owner_approved', true) is not null as gate_loaded,
       set_config('algotech.cleanup_maintenance', :'maintenance_confirmed', true) is not null as isolation_loaded;

-- psql callers may omit the apply-only attestation during inspection.
\if :{?storage_verified_absent}
select set_config('algotech.cleanup_storage_absent', :'storage_verified_absent', true) is not null as evidence_loaded;
\endif

create temporary table fixture_cleanup_objects (
  kind text not null,
  bucket text not null,
  object_key text not null,
  issued_at timestamptz not null,
  expires_at timestamptz not null,
  state text not null,
  primary key (bucket, object_key)
) on commit drop;

create temporary table fixture_cleanup_types (
  relation regclass primary key,
  id_column name not null,
  delete_order integer
) on commit drop;

create temporary table fixture_cleanup_rows (
  relation regclass not null references fixture_cleanup_types(relation),
  id uuid not null,
  primary key (relation, id)
) on commit drop;

do $cleanup$
declare
  m jsonb := current_setting('algotech.cleanup_manifest')::jsonb;
  cleanup_phase text := current_setting('algotech.cleanup_phase');
  run_id text := m->>'runId';
  admin_id uuid := (m->>'adminId')::uuid;
  owner_id uuid := (m->>'ownerId')::uuid;
  other_id uuid := (m->>'otherId')::uuid;
  primary_project uuid := (m->>'projectId')::uuid;
  secondary_project uuid := (m->>'otherProjectId')::uuid;
  visible_folder uuid := (m->>'visibleFolderId')::uuid;
  hidden_folder uuid := (m->>'hiddenFolderId')::uuid;
  hidden_child uuid := (m->>'hiddenChildFolderId')::uuid;
  fixture_conversation uuid := (m->>'conversationId')::uuid;
  grant_id uuid := (m->>'grantId')::uuid;
  hidden_grant uuid := (m->>'hiddenGrantId')::uuid;
  history_version uuid := (m->>'historyVersionId')::uuid;
  fixture_message uuid := nullif(m->>'messageId', '')::uuid;
  history_key text := m->>'historyObjectKey';
  user_ids uuid[] := array[admin_id, owner_id, other_id];
  project_ids uuid[] := array[primary_project, secondary_project];
  folder_ids uuid[] := array[visible_folder, hidden_folder, hidden_child];
  fixed_ids uuid[] := user_ids || project_ids || folder_ids ||
    array[fixture_conversation, grant_id, hidden_grant, history_version];
  project_prefix text := owner_id::text || '/' || primary_project::text || '/';
  attachment_prefix text := owner_id::text || '/' || fixture_conversation::text || '/';
  row_data record;
  constraint_data record;
  child_id name;
  parent_id name;
  extra_reference boolean;
  affected bigint;
  expected_count bigint;
begin
  if current_setting('algotech.cleanup_approved') <> 'on'
    or current_setting('algotech.cleanup_maintenance') <> 'on'
    or m->>'projectRef' is distinct from 'xmcakbwypqgccwrghjqd'
    or run_id is null or run_id !~ '^algotech-t09-[0-9a-f]{32}$'
    or cleanup_phase not in ('inspect', 'apply')
    or (select count(distinct id) from unnest(fixed_ids) as ids(id)) <> cardinality(fixed_ids)
    or (fixture_message is not null and fixture_message = any(fixed_ids))
    or jsonb_typeof(m->'objects') is distinct from 'array'
    or jsonb_typeof(m->'documents') is distinct from 'array'
    or not exists (
      select 1 from pg_catalog.pg_roles where rolname = current_user and (rolsuper or rolbypassrls)
    )
  then
    raise exception 'Cleanup target, gate, phase, manifest IDs or operator privileges are invalid';
  end if;

  -- Guard against accidental cleanup of the owner or any non-synthetic user.
  -- No Auth records are deleted by this script.
  if (
    select count(*) from (values (admin_id, 'admin'), (owner_id, 'owner'), (other_id, 'other')) as expected(id, suffix)
    join auth.users u on u.id = expected.id
    join public.profiles p on p.id = u.id
    join public.user_roles r on r.user_id = u.id
    where lower(u.email) = run_id || '-' || expected.suffix || '@example.invalid'
      and lower(p.email) = lower(u.email)
      and ((r.role = 'client' and r.assigned_by is null) or
           (expected.suffix = 'admin' and r.role = 'admin' and r.assigned_by = admin_id))
  ) <> 3 or exists (select 1 from public.admin_audit_logs
    where actor_user_id = any(user_ids) or target_id = any(fixed_ids))
  then
    raise exception 'Synthetic identity, role or immutable audit provenance is invalid';
  end if;

  insert into fixture_cleanup_objects (kind, bucket, object_key, issued_at, expires_at, state)
  select o.kind, o.bucket, o.key, o."issuedAt", o."expiresAt", o.state
  from jsonb_to_recordset(m->'objects') as o(
    kind text, bucket text, key text, "issuedAt" timestamptz, "expiresAt" timestamptz, state text
  );

  if exists (select 1 from fixture_cleanup_objects o where
    o.state not in ('issued','uploaded','deleted')
    or o.expires_at < o.issued_at + interval '2 hours 5 minutes'
    or o.kind not in ('visible','hidden','ancestor','restricted','admin-only','history','orphan',
                       'attachment','boundary','oversize','mime-rejected','metadata-gap')
    or (o.kind = 'attachment' and
         (o.bucket <> 'message-attachments' or not starts_with(o.object_key, attachment_prefix)))
    or (o.kind <> 'attachment' and
         (o.bucket <> 'project-documents' or not starts_with(o.object_key, project_prefix)))
    or length(o.object_key) - length(replace(o.object_key, '/', '')) <> 2
    or split_part(o.object_key, '/', 3) !~ '^[A-Za-z0-9._-]{1,160}$'
    or strpos(split_part(o.object_key, '/', 3), run_id) = 0
  ) then
    raise exception 'Object ledger contains an unknown or out-of-scope key';
  end if;

  if exists (select 1 from storage.objects s
    where ((s.bucket_id = 'project-documents' and starts_with(s.name, project_prefix))
        or (s.bucket_id = 'message-attachments' and starts_with(s.name, attachment_prefix)))
      and not exists (select 1 from fixture_cleanup_objects o where o.bucket = s.bucket_id and o.object_key = s.name))
  then
    raise exception 'An unrecorded object exists under a synthetic fixture scope; reconcile the exact key first';
  end if;

  if cleanup_phase = 'apply' and (
    current_setting('algotech.cleanup_storage_absent', true) is distinct from 'on'
    or nullif(m->>'pendingIssue', '') is not null
    or exists (select 1 from fixture_cleanup_objects
      where state <> 'deleted' or expires_at > clock_timestamp())
    or exists (select 1 from storage.objects s join fixture_cleanup_objects o
      on o.bucket = s.bucket_id and o.object_key = s.name)
  ) then
    raise exception 'Apply requires all recorded uploads expired and verified absent through the Storage API';
  end if;

  insert into fixture_cleanup_types values
    ('public.notifications', 'id', 1), ('public.message_attachments', 'id', 2), ('public.messages', 'id', 3),
    ('public.conversations', 'id', 4), ('public.project_document_activity', 'id', 5),
    ('public.project_document_access', 'id', 6), ('public.project_document_versions', 'id', 7),
    ('public.project_documents', 'id', 8), ('public.project_document_folders', 'id', 9),
    ('public.projects', 'id', 11),
    -- These are included only for reference checks. The Auth Admin API is
    -- the separate final action and its intended profile/role cascades are not overridden.
    ('public.user_roles', 'user_id', null), ('public.profiles', 'id', null), ('auth.users', 'id', null);

  if cleanup_phase = 'apply' then
    -- Recheck reference safety in this transaction. Maintenance must remain
    -- in place between this check and the separate Auth deletion phase.
    for row_data in
      select t.relation from fixture_cleanup_types t
      where t.delete_order is not null
      union
      select fk.conrelid::regclass
      from pg_constraint fk join fixture_cleanup_types p on p.relation = fk.confrelid
      join pg_class child on child.oid = fk.conrelid
      where fk.contype = 'f'
        and not (child.relnamespace = 'auth'::regnamespace and fk.confrelid = 'auth.users'::regclass)
      order by 1
    loop
      execute format('lock table %s in share row exclusive mode', row_data.relation);
    end loop;
  end if;

  if exists (select 1 from public.projects p where p.id = any(project_ids) and not (
      (p.id = primary_project and p.client_id = owner_id and p.title = run_id || ' primary')
      or (p.id = secondary_project and p.client_id = other_id and p.title = run_id || ' unrelated')))
    or exists (select 1 from public.conversations c where c.id = fixture_conversation and (
      c.client_id <> owner_id or c.project_id is distinct from primary_project or c.created_by <> admin_id
      or c.subject <> run_id || ' attachment'))
    or exists (select 1 from public.project_document_folders f where f.id = any(folder_ids) and (
      f.project_id <> primary_project or f.created_by is distinct from admin_id
      or (f.id = visible_folder and (f.slug <> 'test-visible' or f.parent_folder_id is not null))
      or (f.id = hidden_folder and (f.slug <> 'test-hidden' or f.parent_folder_id is not null))
      or (f.id = hidden_child and (f.slug <> 'test-descendant' or f.parent_folder_id is distinct from hidden_folder))))
  then
    raise exception 'A recorded project, folder or conversation is not owned by this fixture';
  end if;

  insert into fixture_cleanup_rows
  select 'auth.users'::regclass, id from unnest(user_ids) as u(id)
  union all select 'public.profiles'::regclass, id from unnest(user_ids) as u(id)
  union all select 'public.user_roles'::regclass, id from unnest(user_ids) as u(id)
  union all select 'public.projects'::regclass, id from public.projects where id = any(project_ids)
  union all select 'public.project_document_folders'::regclass, id from public.project_document_folders where id = any(folder_ids)
  union all select 'public.conversations'::regclass, id from public.conversations where id = fixture_conversation;

  -- Interrupted HTTP responses may not return IDs. Discover only exact
  -- manifested keys, with matching synthetic owner, uploader and run title.
  insert into fixture_cleanup_rows
  select 'public.project_documents', d.id
  from public.project_documents d
  join fixture_cleanup_objects o on o.bucket = d.bucket_id and o.object_key = d.object_path
  where d.project_id = primary_project and d.uploaded_by = admin_id and d.uploader_role = 'admin'
    and starts_with(d.title, run_id)
    and exists (select 1 from fixture_cleanup_rows p where p.relation = 'public.projects'::regclass and p.id = d.project_id);

  if exists (
    select 1 from jsonb_to_recordset(m->'documents') as expected(id uuid, "objectKey" text, "sizeBytes" bigint)
    join public.project_documents d on d.id = expected.id
    where d.object_path is distinct from expected."objectKey"
      or d.size_bytes is distinct from expected."sizeBytes"
      or not exists (select 1 from fixture_cleanup_rows r
        where r.relation = 'public.project_documents'::regclass and r.id = expected.id)
  ) or exists (select 1 from public.project_documents d
      join fixture_cleanup_objects o on o.bucket = d.bucket_id and o.object_key = d.object_path
      where not exists (select 1 from fixture_cleanup_rows r
        where r.relation = 'public.project_documents'::regclass and r.id = d.id))
  then
    raise exception 'A document ID or object key references a non-fixture document';
  end if;

  insert into fixture_cleanup_rows
  select 'public.project_document_versions', v.id
  from public.project_document_versions v
  join fixture_cleanup_rows d on d.relation = 'public.project_documents'::regclass and d.id = v.document_id
  join fixture_cleanup_objects o on o.bucket = 'project-documents' and o.object_key = v.object_path
  where v.project_id = primary_project and v.uploaded_by = admin_id
    and ((o.kind = 'history' and v.id = history_version and v.object_path = history_key)
      or o.kind <> 'history');

  if exists (select 1 from public.project_document_versions v
      join fixture_cleanup_objects o on o.bucket = 'project-documents' and o.object_key = v.object_path
      where not exists (select 1 from fixture_cleanup_rows r
        where r.relation = 'public.project_document_versions'::regclass and r.id = v.id))
    or exists (select 1 from public.project_document_versions v where v.id = history_version
      and not exists (select 1 from fixture_cleanup_rows r
        where r.relation = 'public.project_document_versions'::regclass and r.id = v.id))
  then
    raise exception 'A recorded key or history ID references a non-fixture version';
  end if;

  insert into fixture_cleanup_rows
  select 'public.project_document_access'::regclass, g.id
  from public.project_document_access g
  join fixture_cleanup_rows d on d.relation = 'public.project_documents'::regclass and d.id = g.document_id
  where g.id = any(array[grant_id, hidden_grant]) and g.project_id = primary_project
    and g.user_id = owner_id and g.granted_by = admin_id
  union all
  select 'public.project_document_activity'::regclass, a.id
  from public.project_document_activity a
  join fixture_cleanup_rows d on d.relation = 'public.project_documents'::regclass and d.id = a.document_id
  where a.project_id = primary_project and a.actor_id = admin_id and a.actor_role = 'admin'
    and a.event_type = 'uploaded' and a.summary = 'Document uploaded.';

  -- The normal message handler may have persisted a row before the
  -- attachment or HTTP response failed. Discover that row only when unique.
  if (select count(*) from public.messages msg where msg.conversation_id = fixture_conversation
      and msg.sender_id = admin_id and msg.sender_role = 'admin' and msg.body = run_id || ' attachment') > 1
  then
    raise exception 'Multiple matched attachment messages; reconcile without retrying writes';
  end if;

  insert into fixture_cleanup_rows
  select 'public.messages', msg.id
  from public.messages msg
  where msg.conversation_id = fixture_conversation and msg.sender_id = admin_id and msg.sender_role = 'admin'
    and msg.body = run_id || ' attachment' and (fixture_message is null or msg.id = fixture_message)
    and (msg.read_by is null or msg.read_by = owner_id);

  if fixture_message is not null and exists (select 1 from public.messages msg where msg.id = fixture_message)
    and not exists (select 1 from fixture_cleanup_rows r
      where r.relation = 'public.messages'::regclass and r.id = fixture_message)
  then
    raise exception 'Recorded message ID does not identify the fixture message';
  end if;

  insert into fixture_cleanup_rows
  select 'public.message_attachments', a.id
  from public.message_attachments a
  join fixture_cleanup_rows msg on msg.relation = 'public.messages'::regclass and msg.id = a.message_id
  join fixture_cleanup_objects o on o.kind = 'attachment' and o.bucket = a.bucket_id and o.object_key = a.object_path
  where a.conversation_id = fixture_conversation and a.uploader_id = admin_id;

  if exists (select 1 from public.message_attachments a
      join fixture_cleanup_objects o on o.bucket = a.bucket_id and o.object_key = a.object_path
      where not exists (select 1 from fixture_cleanup_rows r
        where r.relation = 'public.message_attachments'::regclass and r.id = a.id))
  then
    raise exception 'An attachment key has a non-fixture reference';
  end if;

  insert into fixture_cleanup_rows
  select 'public.notifications', n.id from public.notifications n
  where n.user_id = owner_id and
    ((n.entity_type = 'project' and n.entity_id = primary_project and n.type = 'document_uploaded'
        and n.title = 'New document on ' || run_id || ' primary'
        and n.body = 'A document was shared in your project workspace.')
      or (n.entity_type = 'conversation' and n.entity_id = fixture_conversation and n.type = 'new_message'
        and n.title = 'New message from ALGOTECH' and n.body = run_id || ' attachment'));

  if exists (select 1 from public.notifications n
      where ((n.entity_type = 'project' and n.entity_id = any(project_ids))
           or (n.entity_type = 'conversation' and n.entity_id = fixture_conversation))
        and not exists (select 1 from fixture_cleanup_rows r where r.relation = 'public.notifications'::regclass and r.id = n.id))
    or exists (select 1 from public.admin_audit_logs a where a.target_id in (select id from fixture_cleanup_rows))
  then
    raise exception 'Unexpected notification or immutable audit reference; stop for operator review';
  end if;

  -- Check inbound FKs to fixture rows across schemas, including SET NULL and
  -- CASCADE. Refuse unknown dependents. References internal to managed Auth
  -- on auth.users are handled by the separate Auth Admin API operation.
  for constraint_data in
    select fk.conname, fk.conrelid::regclass as child, fk.confrelid::regclass as parent,
      string_agg(format('dependent.%I = referenced.%I', ca.attname, pa.attname), ' and ' order by cols.ord) as predicate
    from pg_constraint fk
    join fixture_cleanup_types owned on owned.relation = fk.confrelid
    join pg_class cc on cc.oid = fk.conrelid
    cross join lateral unnest(fk.conkey, fk.confkey) with ordinality as cols(cnum, pnum, ord)
    join pg_attribute ca on ca.attrelid = fk.conrelid and ca.attnum = cols.cnum
    join pg_attribute pa on pa.attrelid = fk.confrelid and pa.attnum = cols.pnum
    where fk.contype = 'f'
      and not (cc.relnamespace = 'auth'::regnamespace and fk.confrelid = 'auth.users'::regclass)
    group by fk.oid, fk.conname, fk.conrelid, fk.confrelid
  loop
    select id_column into parent_id from fixture_cleanup_types where relation = constraint_data.parent;
    select id_column into child_id from fixture_cleanup_types where relation = constraint_data.child;
    execute format(
      'select exists (select 1 from %s dependent join %s referenced on %s
       join pg_temp.fixture_cleanup_rows scope on scope.relation = %L::regclass and scope.id = referenced.%I
       where %s)',
       constraint_data.child, constraint_data.parent, constraint_data.predicate,
       constraint_data.parent, parent_id,
       case when child_id is null then 'true' else format(
         'not exists (select 1 from pg_temp.fixture_cleanup_rows allowed where allowed.relation = %L::regclass and allowed.id = dependent.%I)',
         constraint_data.child, child_id) end
    ) into extra_reference;
    if extra_reference then
      raise exception 'Unexpected dependent row on %.%: cleanup refused', constraint_data.child, constraint_data.conname;
    end if;
  end loop;

  if cleanup_phase = 'inspect' then return; end if;

  -- Delete only rows materialized and reviewed above. Child folder first
  -- avoids using the parent relationship cascade for fixture descendants.
  for row_data in
    select r.relation, t.id_column, r.id
    from fixture_cleanup_rows r join fixture_cleanup_types t on t.relation = r.relation
    where t.delete_order is not null
    order by t.delete_order, case when r.id = hidden_child then 0 else 1 end, r.id
  loop
    execute format('delete from %s where %I = $1', row_data.relation, row_data.id_column) using row_data.id;
    get diagnostics affected = row_count;
    if affected <> 1 then
      raise exception 'Fixture delete did not affect exactly one expected row';
    end if;
  end loop;

  for row_data in
    select t.relation, t.id_column from fixture_cleanup_types t where t.delete_order is not null
  loop
    execute format(
      'select count(*) from %s target join pg_temp.fixture_cleanup_rows expected
       on expected.relation = %L::regclass and target.%I = expected.id',
      row_data.relation, row_data.relation, row_data.id_column
    ) into expected_count;
    if expected_count <> 0 then raise exception 'Residual fixture application rows remain'; end if;
  end loop;

  update public.user_roles r set role = 'client', assigned_by = null, assigned_at = now()
  where r.user_id = admin_id and r.role = 'admin' and r.assigned_by = admin_id;
end;
$cleanup$;

select relation::text, count(*) as exact_candidate_rows
from fixture_cleanup_rows group by relation order by relation::text;
commit;
select case :'phase' when 'inspect' then 'Reference inspection passed; this did not delete fixtures'
  else 'Application fixture cleanup committed; exact Auth API deletion and verification remain' end as result;
