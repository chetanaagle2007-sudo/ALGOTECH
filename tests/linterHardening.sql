-- Read-only verification for migration 0027_linter_hardening_and_rls_initplan.sql
begin read only;

do $$
declare
  v_mutable_funcs integer;
  v_bare_auth_policies integer;
  v_total_tables integer;
  v_forced_rls integer;
  v_is_admin_ok boolean;
begin
  select count(*) into v_mutable_funcs
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and (p.proconfig is null or not exists (
      select 1 from unnest(p.proconfig) c where c like 'search_path=%'
    ));

  if v_mutable_funcs <> 0 then
    raise exception 'Expected 0 public functions without search_path, found %', v_mutable_funcs;
  end if;

  select count(*) into v_bare_auth_policies
  from pg_policies
  where schemaname = 'public'
    and (
      (qual ~ 'auth\.(uid|role|jwt)\(\)' and qual !~ '\( SELECT auth\.(uid|role|jwt)\(\)')
      or
      (with_check ~ 'auth\.(uid|role|jwt)\(\)' and with_check !~ '\( SELECT auth\.(uid|role|jwt)\(\)')
    );

  if v_bare_auth_policies <> 0 then
    raise exception 'Expected 0 public RLS policies with bare auth.uid/role/jwt, found %', v_bare_auth_policies;
  end if;

  select count(*), count(*) filter (where relrowsecurity and relforcerowsecurity)
    into v_total_tables, v_forced_rls
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p');

  if v_total_tables < 33 or v_forced_rls <> v_total_tables then
    raise exception 'Expected all public tables (>=33) to have forced RLS, found %/%', v_forced_rls, v_total_tables;
  end if;

  select (
    p.prosecdef
    and exists (select 1 from unnest(coalesce(p.proconfig,'{}')) c where c like 'search_path=%')
    and has_function_privilege('authenticated', p.oid, 'execute')
  ) into v_is_admin_ok
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'is_admin';

  if not coalesce(v_is_admin_ok, false) then
    raise exception 'public.is_admin security_definer/search_path/authenticated execute invariant failed';
  end if;
end $$;

select 'LINTER_HARDENING_OK' as status;

rollback;
