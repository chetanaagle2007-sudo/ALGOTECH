begin;

-- ALGOTECH Client-Service Platform — Row Level Security, Grants & Private Storage Policies
-- Enforces strict multi-tenant client isolation and server-verified administrator access.

-- ---------------------------------------------------------------------------
-- 1. Role Verification Helper
-- ---------------------------------------------------------------------------

create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = check_user_id
      and ur.role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. Enable & Force RLS on All Business Tables
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

alter table public.user_roles enable row level security;
alter table public.user_roles force row level security;

alter table public.admin_audit_logs enable row level security;
alter table public.admin_audit_logs force row level security;

alter table public.enquiries enable row level security;
alter table public.enquiries force row level security;

alter table public.proposals enable row level security;
alter table public.proposals force row level security;

alter table public.proposal_items enable row level security;
alter table public.proposal_items force row level security;

alter table public.proposal_milestones enable row level security;
alter table public.proposal_milestones force row level security;

alter table public.proposal_acceptances enable row level security;
alter table public.proposal_acceptances force row level security;

alter table public.projects enable row level security;
alter table public.projects force row level security;

alter table public.project_milestones enable row level security;
alter table public.project_milestones force row level security;

alter table public.project_tasks enable row level security;
alter table public.project_tasks force row level security;

alter table public.project_activity enable row level security;
alter table public.project_activity force row level security;

alter table public.project_documents enable row level security;
alter table public.project_documents force row level security;

alter table public.project_feedback enable row level security;
alter table public.project_feedback force row level security;

alter table public.nda_agreements enable row level security;
alter table public.nda_agreements force row level security;

alter table public.conversations enable row level security;
alter table public.conversations force row level security;

alter table public.messages enable row level security;
alter table public.messages force row level security;

alter table public.message_attachments enable row level security;
alter table public.message_attachments force row level security;

alter table public.notifications enable row level security;
alter table public.notifications force row level security;

alter table public.billing_settings enable row level security;
alter table public.billing_settings force row level security;

alter table public.invoices enable row level security;
alter table public.invoices force row level security;

alter table public.invoice_items enable row level security;
alter table public.invoice_items force row level security;

alter table public.payments enable row level security;
alter table public.payments force row level security;

alter table public.payment_events enable row level security;
alter table public.payment_events force row level security;

alter table public.refunds enable row level security;
alter table public.refunds force row level security;

-- ---------------------------------------------------------------------------
-- 3. Restrict Default Table Grants (Least Privilege)
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;

-- Authenticated clients get strictly scoped table privileges guarded by RLS
grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert on public.enquiries to authenticated;
grant select on public.proposals, public.proposal_items, public.proposal_milestones, public.proposal_acceptances to authenticated;
grant select on public.projects, public.project_milestones, public.project_tasks, public.project_activity, public.project_documents to authenticated;
grant select, insert on public.project_feedback to authenticated;
grant select, update on public.nda_agreements to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert, update on public.messages to authenticated;
grant select, insert on public.message_attachments to authenticated;
grant select, update on public.notifications to authenticated;
grant select on public.invoices, public.invoice_items, public.payments, public.refunds to authenticated;
revoke select on public.billing_settings from anon, authenticated;

-- Prevent clients from escalating roles or tampering with financial/audit records directly
revoke insert, update, delete on public.user_roles from authenticated, anon;
revoke insert, update, delete on public.admin_audit_logs from authenticated, anon;
revoke insert, update, delete on public.invoices, public.invoice_items, public.payments, public.payment_events, public.refunds from authenticated, anon;
revoke execute on function public.respond_to_proposal_version(uuid, uuid, integer, text, text) from anon;

-- ---------------------------------------------------------------------------
-- 4. RLS Policies
-- ---------------------------------------------------------------------------

-- Profiles
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- User roles (clients can inspect only their own role; only service_role/admin tools manage roles)
drop policy if exists user_roles_select_own_or_admin on public.user_roles;
create policy user_roles_select_own_or_admin on public.user_roles
  for select using (user_id = auth.uid() or public.is_admin());

-- Admin audit logs (admin read only; writes via service_role)
drop policy if exists admin_audit_logs_admin_select on public.admin_audit_logs;
create policy admin_audit_logs_admin_select on public.admin_audit_logs
  for select using (public.is_admin());

-- Enquiries
drop policy if exists enquiries_select_own_or_admin on public.enquiries;
create policy enquiries_select_own_or_admin on public.enquiries
  for select using (client_id = auth.uid() or public.is_admin());
drop policy if exists enquiries_insert_own on public.enquiries;
create policy enquiries_insert_own on public.enquiries
  for insert with check (client_id = auth.uid() or public.is_admin());

-- Proposals & child tables
drop policy if exists proposals_select_own_or_admin on public.proposals;
create policy proposals_select_own_or_admin on public.proposals
  for select using (
    public.is_admin()
    or (client_id = auth.uid() and status <> 'draft')
  );
drop policy if exists proposal_items_select_own_or_admin on public.proposal_items;
create policy proposal_items_select_own_or_admin on public.proposal_items
  for select using (
    exists (
      select 1 from public.proposals p
      where p.id = proposal_items.proposal_id
        and (public.is_admin() or (p.client_id = auth.uid() and p.status <> 'draft'))
    )
  );
drop policy if exists proposal_milestones_select_own_or_admin on public.proposal_milestones;
create policy proposal_milestones_select_own_or_admin on public.proposal_milestones
  for select using (
    exists (
      select 1 from public.proposals p
      where p.id = proposal_milestones.proposal_id
        and (public.is_admin() or (p.client_id = auth.uid() and p.status <> 'draft'))
    )
  );
drop policy if exists proposal_acceptances_select_own_or_admin on public.proposal_acceptances;
create policy proposal_acceptances_select_own_or_admin on public.proposal_acceptances
  for select using (client_id = auth.uid() or public.is_admin());

-- Projects & child tables
drop policy if exists projects_select_own_or_admin on public.projects;
create policy projects_select_own_or_admin on public.projects
  for select using (client_id = auth.uid() or public.is_admin());
drop policy if exists project_milestones_select_own_or_admin on public.project_milestones;
create policy project_milestones_select_own_or_admin on public.project_milestones
  for select using (
    exists (
      select 1 from public.projects p
      where p.id = project_milestones.project_id
        and (p.client_id = auth.uid() or public.is_admin())
    )
  );
drop policy if exists project_tasks_select_own_or_admin on public.project_tasks;
create policy project_tasks_select_own_or_admin on public.project_tasks
  for select using (
    exists (
      select 1 from public.projects p
      where p.id = project_tasks.project_id
        and (public.is_admin() or (p.client_id = auth.uid() and project_tasks.client_visible = true))
    )
  );
drop policy if exists project_activity_select_own_or_admin on public.project_activity;
create policy project_activity_select_own_or_admin on public.project_activity
  for select using (
    exists (
      select 1 from public.projects p
      where p.id = project_activity.project_id
        and (p.client_id = auth.uid() or public.is_admin())
    )
  );
drop policy if exists project_documents_select_own_or_admin on public.project_documents;
create policy project_documents_select_own_or_admin on public.project_documents
  for select using (
    exists (
      select 1 from public.projects p
      where p.id = project_documents.project_id
        and (public.is_admin() or (p.client_id = auth.uid() and project_documents.client_visible = true))
    )
  );
drop policy if exists project_feedback_select_own_or_admin on public.project_feedback;
create policy project_feedback_select_own_or_admin on public.project_feedback
  for select using (client_id = auth.uid() or public.is_admin());
drop policy if exists project_feedback_insert_own on public.project_feedback;
create policy project_feedback_insert_own on public.project_feedback
  for insert with check (
    client_id = auth.uid()
    and exists (select 1 from public.projects p where p.id = project_feedback.project_id and p.client_id = auth.uid())
  );

-- NDA agreements
drop policy if exists nda_select_own_or_admin on public.nda_agreements;
create policy nda_select_own_or_admin on public.nda_agreements
  for select using (client_id = auth.uid() or public.is_admin());
drop policy if exists nda_update_own on public.nda_agreements;
create policy nda_update_own on public.nda_agreements
  for update using (client_id = auth.uid())
  with check (client_id = auth.uid());

-- Conversations & messages
drop policy if exists conversations_select_own_or_admin on public.conversations;
create policy conversations_select_own_or_admin on public.conversations
  for select using (client_id = auth.uid() or public.is_admin());
drop policy if exists conversations_insert_own_or_admin on public.conversations;
create policy conversations_insert_own_or_admin on public.conversations
  for insert with check (client_id = auth.uid() or public.is_admin());

drop policy if exists messages_select_own_or_admin on public.messages;
create policy messages_select_own_or_admin on public.messages
  for select using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.client_id = auth.uid() or public.is_admin())
    )
  );
drop policy if exists messages_insert_own_or_admin on public.messages;
create policy messages_insert_own_or_admin on public.messages
  for insert with check (
    sender_id = auth.uid()
    and (
      (sender_role = 'client' and exists (
        select 1 from public.conversations c where c.id = messages.conversation_id and c.client_id = auth.uid()
      ))
      or (sender_role = 'admin' and public.is_admin())
    )
  );
drop policy if exists messages_update_read_state on public.messages;
create policy messages_update_read_state on public.messages
  for update using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.client_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists message_attachments_select_own_or_admin on public.message_attachments;
create policy message_attachments_select_own_or_admin on public.message_attachments
  for select using (
    exists (
      select 1 from public.conversations c
      where c.id = message_attachments.conversation_id
        and (c.client_id = auth.uid() or public.is_admin())
    )
  );
drop policy if exists message_attachments_insert_own_or_admin on public.message_attachments;
create policy message_attachments_insert_own_or_admin on public.message_attachments
  for insert with check (
    uploader_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = message_attachments.conversation_id
        and (c.client_id = auth.uid() or public.is_admin())
    )
  );

-- Notifications
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Billing & Financial records (read-only for owning clients, full via admin/service_role)
drop policy if exists invoices_select_own_or_admin on public.invoices;
create policy invoices_select_own_or_admin on public.invoices
  for select using (client_id = auth.uid() or public.is_admin());
drop policy if exists invoice_items_select_own_or_admin on public.invoice_items;
create policy invoice_items_select_own_or_admin on public.invoice_items
  for select using (
    exists (
      select 1 from public.invoices i
      where i.id = invoice_items.invoice_id
        and (i.client_id = auth.uid() or public.is_admin())
    )
  );
drop policy if exists payments_select_own_or_admin on public.payments;
create policy payments_select_own_or_admin on public.payments
  for select using (client_id = auth.uid() or public.is_admin());
drop policy if exists payment_events_admin_only on public.payment_events;
create policy payment_events_admin_only on public.payment_events
  for select using (public.is_admin());
drop policy if exists refunds_select_own_or_admin on public.refunds;
create policy refunds_select_own_or_admin on public.refunds
  for select using (
    public.is_admin()
    or exists (select 1 from public.invoices i where i.id = refunds.invoice_id and i.client_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- 5. Private Supabase Storage Buckets & Object Policies
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'message-attachments',
    'message-attachments',
    false,
    10485760,
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'text/markdown', 'application/zip']
  ),
  (
    'project-documents',
    'project-documents',
    false,
    20971520,
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'text/markdown', 'application/zip']
  )
on conflict (id) do update
set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Object keys must follow `<owner_or_client_uuid>/<entity_uuid>/<filename>`
drop policy if exists storage_message_attachments_read on storage.objects;
create policy storage_message_attachments_read on storage.objects
  for select using (
    bucket_id = 'message-attachments'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists storage_message_attachments_upload on storage.objects;
create policy storage_message_attachments_upload on storage.objects
  for insert with check (
    bucket_id = 'message-attachments'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists storage_project_documents_read on storage.objects;
create policy storage_project_documents_read on storage.objects
  for select using (
    bucket_id = 'project-documents'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists storage_project_documents_admin_write on storage.objects;
create policy storage_project_documents_admin_write on storage.objects
  for insert with check (
    bucket_id = 'project-documents'
    and public.is_admin()
  );

commit;
