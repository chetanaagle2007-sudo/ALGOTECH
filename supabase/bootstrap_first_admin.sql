-- ALGOTECH Owner-Only First-Administrator Bootstrap Script
-- Run manually in the Supabase Dashboard SQL Editor ONLY by the project owner.
-- Replace '<OWNER_AUTH_USER_EMAIL>' with the registered Supabase Auth user email of the owner.
-- NEVER expose an HTTP endpoint that grants admin privileges.

do $$
declare
  v_target_user_id uuid;
  v_admin_count integer;
begin
  select count(*) into v_admin_count from public.user_roles where role = 'admin';
  if v_admin_count > 0 then
    raise exception 'Bootstrap aborted: % administrator account(s) already exist.', v_admin_count;
  end if;

  select id into v_target_user_id
  from auth.users
  where lower(email) = lower('<OWNER_AUTH_USER_EMAIL>');

  if v_target_user_id is null then
    raise exception 'User not found in auth.users. Sign up first via Supabase Auth before running bootstrap.';
  end if;

  insert into public.profiles (id, email, full_name)
  values (v_target_user_id, lower('<OWNER_AUTH_USER_EMAIL>'), 'ALGOTECH Administrator')
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role, assigned_by)
  values (v_target_user_id, 'admin', v_target_user_id)
  on conflict (user_id) do update
    set role = 'admin',
        assigned_by = v_target_user_id,
        assigned_at = timezone('utc', now());

  insert into public.admin_audit_logs (actor_user_id, action, target_type, target_id, metadata)
  values (
    v_target_user_id,
    'bootstrap_first_admin',
    'user_roles',
    v_target_user_id,
    jsonb_build_object('source', 'manual_owner_sql')
  );
end;
$$;
