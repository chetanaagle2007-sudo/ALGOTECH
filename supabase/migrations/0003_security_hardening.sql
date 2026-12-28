-- ALGOTECH: Security hardening
-- Migration 0003
-- Restricts privileged functions and unnecessary client table updates.

begin;

-- 1. Admin verification must always use the authenticated identity.
-- Keep the existing function signature for compatibility with RLS policies.

create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = 'admin'
  );
$$;

revoke all on function public.is_admin(uuid) from public, anon;
grant execute on function public.is_admin(uuid) to authenticated, service_role;


-- 2. Restrict proposal response RPC to the trusted backend.

revoke all on function public.respond_to_proposal_version(
  uuid, uuid, integer, text, text
) from public, anon, authenticated;

grant execute on function public.respond_to_proposal_version(
  uuid, uuid, integer, text, text
) to service_role;


-- 3. Clients must use authenticated backend endpoints for message updates.

revoke update on public.messages from anon, authenticated;


-- 4. NDA operations are handled through the server-side backend.

revoke update on public.nda_agreements from anon, authenticated;


-- 5. Protect the signup trigger function from direct invocation.

revoke all on function public.handle_new_user() from public, anon, authenticated;



-- 6. Profile changes must go through the validated backend endpoint.

revoke update on public.profiles from anon, authenticated;


-- 7. Notification read updates must go through the backend endpoint.

revoke update on public.notifications from anon, authenticated;


-- 8. Billing settings are accessed through authenticated server APIs only.
-- Prevent direct browser access to sensitive business and tax information.

revoke select on public.billing_settings from anon, authenticated;

drop policy if exists billing_settings_read_authenticated
  on public.billing_settings;

commit;
