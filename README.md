# ALGOTECH — Software Engineering Website & Two-Way Client Platform

Production React 19 + TypeScript + Vite 8 + Tailwind CSS v4 website and two-way client-service management platform for **ALGOTECH** (*"Turning Ideas Into Intelligent Software."*), powered by **Cloudflare Pages Functions**, **Supabase** (Auth, PostgreSQL, Row Level Security, Storage, Realtime), **Brevo** (Transactional Email API v3), and **Razorpay** (order/signature/webhook billing architecture).

> **Brand Working Name Notice:** `ALGOTECH` is used as the selected working brand name. No claim is made that it is legally registered, trademark-cleared, or globally exclusive.

---

## Architecture Overview

- **Public Website (`/`, `/about`, `/services`, `/projects`, `/technology`, `/contact`, `/quote`, legal routes):** Prerendered public pages, responsive UI, and durable Contact/Quote intake via `/api/enquiries`.
- **Client Portal (`/client/*`):** Authenticated registration, email verification, password reset, workspace overview, profile management, two-way messaging with private attachments, versioned proposals + PDF download + acceptance/rejection/change requests, 15-stage project tracking with milestone-derived progress and deliverables, itemized invoices + downloadable PDFs + verified Razorpay checkout, notifications, and mutual NDA/trust workflow.
- **Administrator Workspace (`/admin/*`):** Protected, server-verified admin workspace for enquiries queue, client directory, conversations, proposals creation/versioning, projects/milestones/deliverables management, invoice issuance, verified payments/webhook monitoring, configurable commercial/tax settings, TOTP MFA enrollment, and immutable audit logs.

---

## 1. Local Installation & Commands

```bash
npm install
npm run dev
```

Verification commands (`package.json`):

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
```

---

## 2. Environment Variables (Frontend vs. Server)

Never prefix server secrets with `VITE_`, never place secrets inside `.env.example` or `.env.local`, and never commit `.dev.vars`.

### Frontend Public Variables (`.env.example` -> `.env.local` / Cloudflare Build Env)

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `VITE_SITE_URL` | Optional | Default site origin for client configuration. Public canonicals and sitemap use `PUBLIC_ORIGIN` in `src/data/publicRoutes.ts`. |
| `VITE_SUPABASE_URL` | Yes for Portal/Admin UI | Supabase project HTTPS URL |
| `VITE_SUPABASE_ANON_KEY` | Yes for Portal/Admin UI | Public Supabase `anon` key (protected by RLS) |
| `VITE_CONTACT_ENDPOINT` / `VITE_QUOTE_ENDPOINT` | Optional | Override `/api/enquiries` with an operator-approved same-origin `/api/` path. Public form requests reject redirects. |
| `VITE_PUBLIC_CONTACT_EMAIL` / `VITE_PUBLIC_CONTACT_EMAIL_APPROVED` | Optional | Publish a business mailbox only after owner approval and setting the approval flag to `true`. |
| `VITE_SOCIAL_*` | Optional | Approved public social links |

### Server-Side Variables (`.dev.vars.example` -> `.dev.vars` locally / Cloudflare Pages Server Secrets)

| Variable | Required For | Purpose |
| :--- | :--- | :--- |
| `BREVO_API_KEY` | P0 Email | Brevo v3 REST transactional API key (`xkeysib-...`) |
| `OUTBOUND_COMMUNICATIONS_PAUSED` | Server-only isolation | Set to `true` to pause Pages invitations, transactional email, outbox claims and legacy webhook delivery during verification. Supabase Auth email requires separate isolation. |
| `CONTACT_SENDER_EMAIL` | P0 Email | Verified Brevo sender (plain email or `Display Name <email>`) |
| `CONTACT_RECIPIENT_EMAIL` | P0 Email | Destination inbox for Contact & Quote form enquiries |
| `CONTACT_WEBHOOK_URL` / `CONTACT_WEBHOOK_SECRET` | Optional fallback | Generic webhook delivery when Brevo is unset |
| `SUPABASE_URL` | P1–P7 Backend | Supabase project URL |
| `SUPABASE_ANON_KEY` | P1–P7 Backend | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | P1–P7 Backend | Server-only privileged key (NEVER expose to browser) |
| `PUBLIC_PORTAL_URL` | Notification links | Portal base URL (`https://algotech-website.pages.dev`) |
| `RAZORPAY_KEY_ID` | P5 Checkout | Razorpay Key ID (sandbox/test or live when authorized) |
| `RAZORPAY_KEY_SECRET` | P5 Checkout & Verify | Razorpay server secret for Orders + HMAC signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | P5 Webhooks | Razorpay webhook HMAC-SHA256 verification secret |

---

## 3. Brevo Email Setup (P0)

1. Sign up on Brevo Free plan and generate a v3 transactional API key (`xkeysib-...`) under **SMTP & API -> API Keys**.
2. Verify your sender email under **Senders, Domains & Dedicated IPs -> Senders**.
3. *Freemail Limitation Note:* Using a freemail address (such as Gmail) allows sandbox/starter transactional sending on Brevo, but Brevo warns that DMARC/SPF domain authentication is not controlled on third-party freemail domains. For branded deliverability at scale, add and verify a custom domain once purchased.
4. Automated tests use mocked HTTP responses; confirm live delivery with one owner-authorized test submission against your configured `BREVO_API_KEY`.

---

## 4. Supabase Database, Migrations, RLS & Storage (P1)

1. Create a **Free-plan** Supabase project in your Supabase organization (do not select paid compute add-ons).
2. Execute the versioned SQL migrations in order using the Supabase SQL Editor or `supabase db push` (never run unreviewed against production):
   1. `supabase/migrations/0001_initial_schema.sql` — Identity, enquiries, messaging, notifications, versioned proposals (`respond_to_proposal_version` RPC), 15-status projects, milestones/tasks/activity/documents/NDA, billing settings, invoices, payments, immutable `payment_events`, refunds, triggers.
   2. `supabase/migrations/0002_rls_and_grants.sql` — Enables `FORCE ROW LEVEL SECURITY` across all business tables, `public.is_admin()`, strict least-privilege grants, and private Storage buckets (`message-attachments`, `project-documents`) + object policies.
   3. `supabase/migrations/0003_security_hardening.sql` — Restricts privileged functions and direct browser writes.
   4. `supabase/migrations/0004_project_document_workspace.sql` — Adds folders, version history, grants, and document activity.
   5. `supabase/migrations/0005_document_authorization_hardening.sql` — Enforces inherited folder visibility and client-safe metadata.
   6. `supabase/migrations/0006_document_delivery_and_registration.sql` — Requires server-mediated downloads, makes registration transactional, and prevents document project reassignment.
3. Configure Supabase Auth URL settings (**Authentication -> URL Configuration**):
   - **Site URL:** `https://algotech-website.pages.dev`
   - **Redirect URLs:** `https://algotech-website.pages.dev/**` (plus `http://localhost:5173/**` for local dev).
4. **Supabase Auth Email Note:** Supabase Auth uses its built-in email service or custom SMTP settings configured in **Authentication -> SMTP Settings**. Do not assume a Brevo REST `xkeysib-...` API key works directly as an SMTP password unless using Brevo's dedicated SMTP relay credentials.

### Document release and recovery

- Use `0006` as a forward upgrade. Check each environment's migration history and test both a clean install of `0001`–`0006` and an upgrade from a representative `0005` database in disposable Supabase. Run `tests/documentAuthorization.sql` there with `psql -v ON_ERROR_STOP=1` as the trusted migration owner.
- Gate document delivery and registration before applying `0006`. Eliminate old Pages workers and frontend assets from the document traffic path, apply the migration, and release the matching backend and frontend. Reopen the routes only after preview checks succeed. The older client expects a signed URL, the older backend expects the retired signing RPC, and the new backend requires the new delivery and registration RPCs.
- Test owner, unrelated client, anonymous, and admin access using actual Storage files. Include current and historical direct reads and signing attempts, signed uploads, unaffected message attachments, registration rollback, and a request paused while visibility or a grant changes. The SQL fixture checks database behavior but does not exercise the Storage HTTP service or its cache.
- If release verification fails, keep document traffic gated and correct forward. Restoring the old signing RPC or permissive bucket read policy restores the previous exposure. Keep a recovery snapshot before applying database changes.
- Changing RLS blocks new browser Storage reads and signing. Previously issued URLs and cached responses can remain usable. Check the environment's signing keys and cache controls and use an approved revocation and cache invalidation plan when required. The backend rechecks access after opening Storage and before returning its stream. Changes after that final decision do not recall an in-flight response or copies already delivered.

---

## 5. Owner-Only First-Administrator Provisioning

Public administrator registration does not exist, and clients cannot modify `user_roles`.
1. Register your owner account normally via `/client/register` (or Supabase Dashboard -> Users) and verify the email address.
2. Open **Supabase SQL Editor** and run `supabase/bootstrap_first_admin.sql` after replacing `<OWNER_AUTH_USER_EMAIL>` with your registered owner email.
3. Log in at `/admin/login`, open `/admin/settings`, and enroll TOTP MFA.

---

## 6. Messaging, Proposals, Projects & Trust (P2–P4, P6)

- **Messaging (`/client/messages`, `/admin/messages`):** Participant-checked API endpoints (`/api/messages`, `/api/messages/attachments`, `/api/messages/:id/read`) backed by selective Supabase Realtime subscriptions and signed URLs on private `message-attachments`.
- **Proposals (`/client/proposals`, `/admin/proposals`):** Versioned scope/milestones/items, pure-TypeScript `%PDF-1.4` download (`/api/proposals/:id/pdf`), atomic acceptance via `respond_to_proposal_version`, and trigger/server locks preventing edits to accepted proposals.
- **Projects (`/client/projects`, `/admin/projects`):** Enforces valid state transitions across all 15 lifecycle statuses (`Enquiry Received` through `Delivered` / `On Hold` / `Cancelled`) in `shared/platform.ts`, genuine milestone/task progress calculations, immutable `project_activity`, private deliverables (`project-documents`), and client feedback.
- **Trust & NDA (`/client/trust`):** Configurable cancellation, refund, IP ownership, confidentiality policies (`billing_settings`) and timestamped mutual NDA acknowledgement (`/api/client/nda`).

---

## 7. Invoices, Razorpay Sandbox & International Payments (P5)

- Invoices support `INR`, `USD`, `EUR`, and `GBP` using integer minor units (`*_minor`), configurable optional tax fields (zero fabricated GST claims), and PDF invoice/receipt generation (`/api/invoices/:id/pdf`).
- **Razorpay Workflow:**
  1. Server creates order (`POST /api/payments/create-order`) using `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET`.
  2. Client opens Razorpay Checkout (`https://checkout.razorpay.com/v1/checkout.js`).
  3. Server verifies HMAC-SHA256 `razorpay_order_id|razorpay_payment_id` and fetches authoritative status (`POST /api/payments/verify`).
  4. Webhook endpoint (`POST /api/webhooks/razorpay`) verifies raw request body against `RAZORPAY_WEBHOOK_SECRET`, deduplicates events in `payment_events`, blocks out-of-order status regressions, and reconciles `invoices.paid_minor`.
- **When Razorpay credentials are missing:** Online checkout stays disabled (`503 PAYMENT_NOT_CONFIGURED`) while invoices and PDF downloads continue working cleanly.
- **International Payment Eligibility:** Do not assume Stripe India availability without verified merchant onboarding; keep international card checkout disabled until an eligible international processor is approved and configured.

---

## 8. Free-Tier Limitations & Production Acceptance Checklist

- **Free-Tier Limits:** Supabase Free pauses inactive projects after 7 days of zero activity and caps DB/storage bandwidth; Brevo Free enforces daily transactional send caps and warns on unauthenticated freemail senders; Cloudflare Pages Functions enforce request/CPU limits.
- **Before Production Cutover:**
  - [ ] Verify the complete `0001`–`0006` chain and document release checks in disposable Supabase before enabling document traffic.
  - [ ] Run `supabase/bootstrap_first_admin.sql` for owner admin account and enable MFA.
  - [ ] Configure `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` in Cloudflare build settings and server secrets (`BREVO_API_KEY`, `CONTACT_SENDER_EMAIL`, `CONTACT_RECIPIENT_EMAIL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, etc.) in Cloudflare Pages environment variables.
  - [ ] After deployment approval, verify `/api/enquiries` and separately verify authorized outbox delivery through Brevo. Check `/client/login` and `/admin/login`, then verify Razorpay Test Mode before considering live credentials.
