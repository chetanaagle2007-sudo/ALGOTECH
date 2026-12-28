begin;

-- ALGOTECH Client-Service Platform — Initial PostgreSQL Schema
-- P1–P6 Core Tables, Constraints, Indexes, Triggers, and Transactional RPCs
-- Execute via Supabase CLI or Supabase SQL Editor (do NOT run automatically without owner review).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Shared Trigger Functions
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.prevent_immutable_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Immutable record in table % cannot be modified or deleted', tg_table_name;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Identity & Access Control
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  company_name text not null default '',
  phone text not null default '',
  country text not null default '',
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on public.profiles (lower(email));

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'client' check (role in ('client', 'admin')),
  assigned_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz not null default now()
);

create index if not exists idx_user_roles_role on public.user_roles (role);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_actor_created
  on public.admin_audit_logs (actor_user_id, created_at desc);
create index if not exists idx_admin_audit_logs_target
  on public.admin_audit_logs (target_type, target_id);

drop trigger if exists trg_admin_audit_logs_immutable on public.admin_audit_logs;
create trigger trg_admin_audit_logs_immutable
  before update or delete on public.admin_audit_logs
  for each row execute function public.prevent_immutable_mutation();

-- ---------------------------------------------------------------------------
-- 3. Enquiries
-- ---------------------------------------------------------------------------

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles(id) on delete set null,
  form_type text not null check (form_type in ('contact', 'quote')),
  full_name text not null,
  email text not null,
  company_name text not null default '',
  country text not null default '',
  service_required text not null default '',
  subject_or_title text not null,
  details text not null,
  currency char(3),
  budget_range text not null default '',
  expected_timeline text not null default '',
  additional_requirements text not null default '',
  status text not null default 'new' check (status in ('new', 'under_review', 'converted', 'archived')),
  correlation_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_client_created on public.enquiries (client_id, created_at desc);
create index if not exists idx_enquiries_email on public.enquiries (lower(email));
create index if not exists idx_enquiries_status on public.enquiries (status, created_at desc);

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Proposals
-- ---------------------------------------------------------------------------

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete restrict,
  enquiry_id uuid references public.enquiries(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  current_version integer not null default 1 check (current_version >= 1),
  title text not null,
  overview text not null,
  scope_of_work text not null,
  deliverables text[] not null default '{}'::text[],
  technologies text[] not null default '{}'::text[],
  currency char(3) not null default 'INR' check (char_length(currency) = 3),
  subtotal_minor bigint not null default 0 check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  tax_rate_bps integer not null default 0 check (tax_rate_bps >= 0 and tax_rate_bps <= 5000),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  total_minor bigint not null default 0 check (total_minor >= 0),
  advance_amount_minor bigint not null default 0 check (advance_amount_minor >= 0 and advance_amount_minor <= total_minor),
  payment_terms text not null default 'Advance payment upon proposal acceptance; balance upon delivery.',
  estimated_delivery text not null,
  conditions text not null default '',
  expires_at timestamptz,
  status text not null default 'draft' check (
    status in ('draft', 'sent', 'viewed', 'changes_requested', 'accepted', 'rejected', 'expired')
  ),
  accepted_version integer,
  accepted_at timestamptz,
  client_feedback text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_proposals_client_status on public.proposals (client_id, status, updated_at desc);

drop trigger if exists trg_proposals_updated_at on public.proposals;
create trigger trg_proposals_updated_at
  before update on public.proposals
  for each row execute function public.set_updated_at();

create or replace function public.guard_accepted_proposal_immutable()
returns trigger
language plpgsql
as $$
begin
  if old.status = 'accepted' and (
    new.title is distinct from old.title or
    new.overview is distinct from old.overview or
    new.scope_of_work is distinct from old.scope_of_work or
    new.deliverables is distinct from old.deliverables or
    new.currency is distinct from old.currency or
    new.total_minor is distinct from old.total_minor or
    new.advance_amount_minor is distinct from old.advance_amount_minor or
    new.payment_terms is distinct from old.payment_terms or
    new.current_version is distinct from old.current_version or
    new.accepted_version is distinct from old.accepted_version
  ) then
    raise exception 'Accepted proposal terms cannot be silently overwritten (proposal_id=%)', old.id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_proposals_protect_accepted on public.proposals;
create trigger trg_proposals_protect_accepted
  before update on public.proposals
  for each row execute function public.guard_accepted_proposal_immutable();

create table if not exists public.proposal_items (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  version integer not null default 1 check (version >= 1),
  sort_order integer not null default 0,
  title text not null,
  description text not null default '',
  quantity integer not null default 1 check (quantity > 0),
  unit_amount_minor bigint not null check (unit_amount_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0)
);

create index if not exists idx_proposal_items_proposal_ver on public.proposal_items (proposal_id, version, sort_order);

create table if not exists public.proposal_milestones (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  version integer not null default 1 check (version >= 1),
  sort_order integer not null default 0,
  title text not null,
  description text not null default '',
  deliverable text not null default '',
  due_offset_days integer check (due_offset_days is null or due_offset_days >= 0),
  amount_minor bigint not null default 0 check (amount_minor >= 0)
);

create index if not exists idx_proposal_milestones_proposal_ver on public.proposal_milestones (proposal_id, version, sort_order);

create table if not exists public.proposal_acceptances (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  proposal_version integer not null check (proposal_version >= 1),
  client_id uuid not null references public.profiles(id) on delete restrict,
  decision text not null check (decision in ('accepted', 'rejected', 'changes_requested')),
  note text not null default '',
  snapshot jsonb not null,
  decided_at timestamptz not null default now()
);

create index if not exists idx_proposal_acceptances_proposal on public.proposal_acceptances (proposal_id, decided_at desc);

drop trigger if exists trg_proposal_acceptances_immutable on public.proposal_acceptances;
create trigger trg_proposal_acceptances_immutable
  before update or delete on public.proposal_acceptances
  for each row execute function public.prevent_immutable_mutation();

-- ---------------------------------------------------------------------------
-- 5. Projects, Milestones, Tasks, Activity & Documents
-- ---------------------------------------------------------------------------

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete restrict,
  constraint projects_id_client_id_key unique (id, client_id),
  enquiry_id uuid references public.enquiries(id) on delete set null,
  proposal_id uuid references public.proposals(id) on delete set null,
  assigned_admin_id uuid references auth.users(id) on delete set null,
  title text not null,
  overview text not null default '',
  description text not null default '',
  service_type text not null default 'Custom Software',
  status text not null default 'Enquiry Received' check (
    status in (
      'Enquiry Received',
      'Under Review',
      'Proposal Sent',
      'Awaiting Approval',
      'Approved',
      'Advance Payment Pending',
      'In Progress',
      'Development',
      'Testing & QA',
      'Client Review',
      'Final Payment Pending',
      'Completed',
      'Delivered',
      'On Hold',
      'Cancelled'
    )
  ),
  target_start_date date,
  target_end_date date,
  completed_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_client_status on public.projects (client_id, status, updated_at desc);
create index if not exists idx_projects_proposal on public.projects (proposal_id);

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  constraint project_milestones_id_project_id_key unique (id, project_id),
  sort_order integer not null default 0,
  title text not null,
  description text not null default '',
  deliverable text not null default '',
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'in_review', 'completed')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_project_milestones_project on public.project_milestones (project_id, sort_order);

drop trigger if exists trg_project_milestones_updated_at on public.project_milestones;
create trigger trg_project_milestones_updated_at
  before update on public.project_milestones
  for each row execute function public.set_updated_at();

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  milestone_id uuid,
  title text not null,
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'blocked', 'done')),
  client_visible boolean not null default true,
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_tasks_milestone_project_fkey
    foreign key (milestone_id, project_id)
    references public.project_milestones(id, project_id)
    on delete set null (milestone_id)
);

create index if not exists idx_project_tasks_project on public.project_tasks (project_id, status);

drop trigger if exists trg_project_tasks_updated_at on public.project_tasks;
create trigger trg_project_tasks_updated_at
  before update on public.project_tasks
  for each row execute function public.set_updated_at();

create table if not exists public.project_activity (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text not null check (actor_role in ('client', 'admin', 'system')),
  activity_type text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_project_activity_project_created on public.project_activity (project_id, created_at desc);

drop trigger if exists trg_project_activity_immutable on public.project_activity;
create trigger trg_project_activity_immutable
  before update or delete on public.project_activity
  for each row execute function public.prevent_immutable_mutation();

create table if not exists public.project_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  uploader_role text not null check (uploader_role in ('client', 'admin')),
  category text not null default 'deliverable' check (
    category in ('deliverable', 'specification', 'contract', 'nda', 'receipt', 'other')
  ),
  title text not null,
  bucket_id text not null default 'project-documents',
  object_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 20971520),
  client_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_project_documents_project on public.project_documents (project_id, created_at desc);



create table if not exists public.project_feedback (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  client_id uuid not null references public.profiles(id) on delete cascade,
  comment text not null,
  created_at timestamptz not null default now(),
  constraint project_feedback_project_client_fkey
    foreign key (project_id, client_id)
    references public.projects(id, client_id)
    on delete cascade
);
create index if not exists idx_project_feedback_project on public.project_feedback (project_id, created_at desc);

create table if not exists public.nda_agreements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  terms_version text not null,
  signed_by_name text not null default '',
  status text not null default 'pending' check (status in ('pending', 'acknowledged')),
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_nda_agreements_client on public.nda_agreements (client_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 6. Two-Way Messaging & Notifications
-- ---------------------------------------------------------------------------

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  subject text not null,
  status text not null default 'open' check (status in ('open', 'closed', 'archived')),
  last_message_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_client_last on public.conversations (client_id, last_message_at desc);
create index if not exists idx_conversations_project on public.conversations (project_id);

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();



create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete restrict,
  sender_role text not null check (sender_role in ('client', 'admin')),
  body text not null,
  read_at timestamptz,
  read_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint messages_id_conversation_id_key unique (id, conversation_id)
);
create index if not exists idx_messages_conversation_created on public.messages (conversation_id, created_at asc);



create table if not exists public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  uploader_id uuid not null references auth.users(id) on delete restrict,
  bucket_id text not null default 'message-attachments',
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  created_at timestamptz not null default now(),
  constraint message_attachments_message_conversation_fkey
    foreign key (message_id, conversation_id)
    references public.messages(id, conversation_id)
    on delete cascade
);
create index if not exists idx_message_attachments_msg on public.message_attachments (message_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  link_path text not null default '/client/notifications',
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_unread on public.notifications (user_id, read_at, created_at desc);

-- ---------------------------------------------------------------------------
-- 7. Billing Settings, Invoices, Payments, Events & Refunds
-- ---------------------------------------------------------------------------

create table if not exists public.billing_settings (
  id text primary key default 'default',
  business_display_name text not null default 'ALGOTECH',
  tax_registration_label text not null default '',
  tax_registration_id text not null default '',
  default_tax_rate_bps integer not null default 0 check (default_tax_rate_bps >= 0 and default_tax_rate_bps <= 5000),
  default_payment_terms text not null default 'Payment due within 7 calendar days of issue.',
  cancellation_policy text not null default 'Work completed prior to written cancellation notice is billed proportionally based on approved milestones.',
  refund_policy text not null default 'Verified duplicate or unallocated payments may be refunded via the original payment method per documented review.',
  ip_ownership_terms text not null default 'Client receives agreed intellectual property rights upon full and final invoice settlement, excluding pre-existing open-source libraries.',
  confidentiality_terms text not null default 'Both parties keep non-public business, source code, and project specifications confidential.',
  support_email text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.billing_settings (id) values ('default') on conflict (id) do nothing;

drop trigger if exists trg_billing_settings_updated_at on public.billing_settings;
create trigger trg_billing_settings_updated_at
  before update on public.billing_settings
  for each row execute function public.set_updated_at();

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  client_id uuid not null references public.profiles(id) on delete restrict,
  project_id uuid references public.projects(id) on delete set null,
  proposal_id uuid references public.proposals(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  invoice_kind text not null default 'advance' check (invoice_kind in ('advance', 'milestone', 'balance', 'full')),
  currency char(3) not null default 'INR' check (char_length(currency) = 3),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  tax_rate_bps integer not null default 0 check (tax_rate_bps >= 0 and tax_rate_bps <= 5000),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  paid_minor bigint not null default 0 check (paid_minor >= 0),
  refunded_minor bigint not null default 0 check (refunded_minor >= 0),
  payment_terms text not null default '',
  notes text not null default '',
  tax_label text not null default '',
  due_date date not null,
  status text not null default 'issued' check (
    status in ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'void', 'refunded')
  ),
  issued_at timestamptz default now(),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invoices_client_status on public.invoices (client_id, status, due_date);
create index if not exists idx_invoices_project on public.invoices (project_id);

drop trigger if exists trg_invoices_updated_at on public.invoices;
create trigger trg_invoices_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  sort_order integer not null default 0,
  description text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_amount_minor bigint not null check (unit_amount_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0)
);

create index if not exists idx_invoice_items_invoice on public.invoice_items (invoice_id, sort_order);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  client_id uuid not null references public.profiles(id) on delete restrict,
  provider text not null default 'razorpay' check (provider in ('razorpay', 'manual_bank')),
  provider_order_id text unique,
  provider_payment_id text unique,
  currency char(3) not null check (char_length(currency) = 3),
  amount_minor bigint not null check (amount_minor > 0),
  status text not null default 'created' check (
    status in ('created', 'pending', 'authorized', 'captured', 'failed', 'refunded', 'partially_refunded')
  ),
  method text not null default '',
  receipt_number text unique,
  verified_at timestamptz,
  failure_reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_invoice on public.payments (invoice_id, created_at desc);
create index if not exists idx_payments_client on public.payments (client_id, created_at desc);

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null unique,
  event_type text not null,
  provider_order_id text,
  provider_payment_id text,
  payment_id uuid references public.payments(id) on delete set null,
  invoice_id uuid references public.invoices(id) on delete set null,
  signature_verified boolean not null default false,
  payload jsonb not null,
  processed_at timestamptz not null default now()
);

create index if not exists idx_payment_events_payment on public.payment_events (payment_id, processed_at desc);

drop trigger if exists trg_payment_events_immutable on public.payment_events;
create trigger trg_payment_events_immutable
  before update or delete on public.payment_events
  for each row execute function public.prevent_immutable_mutation();

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  provider_refund_id text unique,
  currency char(3) not null check (char_length(currency) = 3),
  amount_minor bigint not null check (amount_minor > 0),
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  initiated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_refunds_payment on public.refunds (payment_id);

drop trigger if exists trg_refunds_updated_at on public.refunds;
create trigger trg_refunds_updated_at
  before update on public.refunds
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. Auth Signup Sync Trigger & Transactional Proposal Acceptance RPC
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do update
    set email = excluded.email;

  insert into public.user_roles (user_id, role)
  values (new.id, 'client')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.respond_to_proposal_version(
  p_proposal_id uuid,
  p_client_id uuid,
  p_expected_version integer,
  p_decision text,
  p_note text default ''
)
returns public.proposals
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_proposal public.proposals;
  v_next_status text;
  v_snapshot jsonb;
begin
  if p_decision not in ('accepted', 'rejected', 'changes_requested') then
    raise exception 'Unsupported proposal decision: %', p_decision;
  end if;

  select * into v_proposal
  from public.proposals
  where id = p_proposal_id
    and client_id = p_client_id
  for update;

  if not found then
    raise exception 'Proposal not found or unauthorized';
  end if;

  if v_proposal.status not in ('sent', 'viewed', 'changes_requested') then
    raise exception 'Proposal in status % cannot be acted upon', v_proposal.status;
  end if;

  if v_proposal.current_version <> p_expected_version then
    raise exception 'Proposal version mismatch: expected %, found %', p_expected_version, v_proposal.current_version;
  end if;

  if v_proposal.expires_at is not null and v_proposal.expires_at < now() and p_decision = 'accepted' then
    raise exception 'Proposal has expired and cannot be accepted';
  end if;

  v_next_status := p_decision;
  v_snapshot := to_jsonb(v_proposal);

  insert into public.proposal_acceptances (
    proposal_id,
    proposal_version,
    client_id,
    decision,
    note,
    snapshot
  ) values (
    v_proposal.id,
    v_proposal.current_version,
    p_client_id,
    p_decision,
    coalesce(p_note, ''),
    v_snapshot
  );

  update public.proposals
  set
    status = v_next_status,
    accepted_version = case when p_decision = 'accepted' then v_proposal.current_version else accepted_version end,
    accepted_at = case when p_decision = 'accepted' then now() else accepted_at end,
    client_feedback = coalesce(nullif(p_note, ''), client_feedback)
  where id = v_proposal.id
  returning * into v_proposal;

  return v_proposal;
end;
$$;

commit;
