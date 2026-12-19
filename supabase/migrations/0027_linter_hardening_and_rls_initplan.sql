-- 0027_linter_hardening_and_rls_initplan.sql
-- Forward-only, transactional Supabase Security & Performance linter hardening.
-- Addresses:
--   1. lint 0011_function_search_path_mutable: pins search_path = pg_catalog, public
--      on the 3 ordinary trigger functions (guard_accepted_proposal_immutable,
--      prevent_immutable_mutation, set_updated_at).
--   2. lint 0003_auth_rls_initplan: wraps bare auth.uid() calls in (select auth.uid())
--      across all 27 affected public RLS policies while preserving every predicate verbatim.
-- Note: public.is_admin(uuid) is intentionally left executable by authenticated users
-- because RLS and Storage policies depend on it; its definition already sets
-- search_path = pg_catalog, public and ignores the supplied parameter in favor of auth.uid().
--
-- Rollback guidance (only if ever required):
--   ALTER FUNCTION ... RESET search_path;
--   ALTER POLICY ... replacing (select auth.uid()) with auth.uid().

begin;

-- 1. Pin search_path on ordinary trigger functions (lint 0011)
alter function public.guard_accepted_proposal_immutable() set search_path = pg_catalog, public;
alter function public.prevent_immutable_mutation() set search_path = pg_catalog, public;
alter function public.set_updated_at() set search_path = pg_catalog, public;

-- 2. Wrap auth.uid() in (select auth.uid()) across all 27 public RLS policies (lint 0003)
alter policy conversations_select_own_or_admin on public.conversations
  using ((client_id = (select auth.uid())) or is_admin());

alter policy enquiries_insert_own on public.enquiries
  with check ((client_id = (select auth.uid())) or is_admin());

alter policy enquiries_select_own_or_admin on public.enquiries
  using ((client_id = (select auth.uid())) or is_admin());

alter policy invoice_items_select_own_or_admin on public.invoice_items
  using (exists (
    select 1 from public.invoices i
    where i.id = invoice_items.invoice_id
      and (((i.client_id = (select auth.uid())) and (i.status <> 'draft'::text)) or is_admin())
  ));

alter policy invoices_select_own_or_admin on public.invoices
  using (((client_id = (select auth.uid())) and (status <> 'draft'::text)) or is_admin());

alter policy message_attachments_select_own_or_admin on public.message_attachments
  using (exists (
    select 1 from public.conversations c
    where c.id = message_attachments.conversation_id
      and ((c.client_id = (select auth.uid())) or is_admin())
  ));

alter policy messages_select_own_or_admin on public.messages
  using (exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id
      and ((c.client_id = (select auth.uid())) or is_admin())
  ));

alter policy nda_select_own_or_admin on public.nda_agreements
  using ((client_id = (select auth.uid())) or is_admin());

alter policy nda_update_own on public.nda_agreements
  using (client_id = (select auth.uid()))
  with check (client_id = (select auth.uid()));

alter policy notifications_select_own on public.notifications
  using ((user_id = (select auth.uid())) or is_admin());

alter policy notifications_update_own on public.notifications
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

alter policy payments_select_own_or_admin on public.payments
  using ((client_id = (select auth.uid())) or is_admin());

alter policy profiles_select_own_or_admin on public.profiles
  using ((id = (select auth.uid())) or is_admin());

alter policy profiles_update_own_or_admin on public.profiles
  using ((id = (select auth.uid())) or is_admin())
  with check ((id = (select auth.uid())) or is_admin());

alter policy project_activity_select_own_or_admin on public.project_activity
  using (is_admin() or (
    (activity_type <> 'document_uploaded'::text)
    and exists (
      select 1 from public.projects p
      where p.id = project_activity.project_id
        and p.client_id = (select auth.uid())
    )
  ));

alter policy project_document_access_select on public.project_document_access
  using (is_admin() or (
    (user_id = (select auth.uid()))
    and document_security.can_read_document(project_id, document_id)
  ));

alter policy project_feedback_insert_own on public.project_feedback
  with check (
    (client_id = (select auth.uid()))
    and exists (
      select 1 from public.projects p
      where p.id = project_feedback.project_id
        and p.client_id = (select auth.uid())
    )
  );

alter policy project_feedback_select_own_or_admin on public.project_feedback
  using ((client_id = (select auth.uid())) or is_admin());

alter policy project_milestones_select_own_or_admin on public.project_milestones
  using (exists (
    select 1 from public.projects p
    where p.id = project_milestones.project_id
      and ((p.client_id = (select auth.uid())) or is_admin())
  ));

alter policy project_tasks_select_own_or_admin on public.project_tasks
  using (exists (
    select 1 from public.projects p
    where p.id = project_tasks.project_id
      and (is_admin() or ((p.client_id = (select auth.uid())) and (project_tasks.client_visible = true)))
  ));

alter policy projects_select_own_or_admin on public.projects
  using ((client_id = (select auth.uid())) or is_admin());

alter policy proposal_acceptances_select_own_or_admin on public.proposal_acceptances
  using ((client_id = (select auth.uid())) or is_admin());

alter policy proposal_items_select_own_or_admin on public.proposal_items
  using (exists (
    select 1 from public.proposals p
    where p.id = proposal_items.proposal_id
      and (is_admin() or ((p.client_id = (select auth.uid())) and (p.status <> 'draft'::text)))
  ));

alter policy proposal_milestones_select_own_or_admin on public.proposal_milestones
  using (exists (
    select 1 from public.proposals p
    where p.id = proposal_milestones.proposal_id
      and (is_admin() or ((p.client_id = (select auth.uid())) and (p.status <> 'draft'::text)))
  ));

alter policy proposals_select_own_or_admin on public.proposals
  using (is_admin() or ((client_id = (select auth.uid())) and (status <> 'draft'::text)));

alter policy refunds_select_own_or_admin on public.refunds
  using (is_admin() or exists (
    select 1 from public.invoices i
    where i.id = refunds.invoice_id
      and i.client_id = (select auth.uid())
  ));

alter policy user_roles_select_own_or_admin on public.user_roles
  using ((user_id = (select auth.uid())) or is_admin());

commit;
