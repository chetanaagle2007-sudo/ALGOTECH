# ALGOTECH development status

## Task 10.4C payment recovery

The administrator Payments screen now lists unresolved Razorpay reservations separately. Locate the order by receipt `A-<paymentId>` in the test-mode Razorpay dashboard. An unused order can be linked with `paymentId` and `orderId`. For a confirmed authorized or captured attempt, also provide `providerPaymentId`. The server checks both provider records, then migration 0011 links and reconciles in one transaction with the invoice locked first. Failed-only, ambiguous or inconsistent attempts remain held. Recovery creates no provider order.

Changed the admin payments endpoint and added `functions/_lib/paymentOrderRecovery.ts` and `tests/paymentOrderRecovery.test.ts`. Migrations 0001–0010 were preserved. The two new tests cover exact lookup and rejection of mismatched, attempted or unverifiable provider orders. They use synthetic responses.

Migration 0012 and the admin dispatch action durably claim one capture email at a time. Leave `PAYMENT_EMAIL_DISPATCH_ENABLED` unset until explicitly approved. Then an authorized admin can invoke `POST /api/admin/payments?action=dispatch-email`. A provider acceptance records a message ID and acceptance timestamp. An explicit HTTP 429 schedules backoff, capped at five attempts. Unknown outcomes and interrupted claims require manual provider review. Do not clear a claim solely because it is old. Provider acceptance does not establish inbox delivery. No periodic production invocation is configured.

Use the admin-only `GET /api/admin/payments?view=email-outbox` to inspect queued, claimed, accepted and review-required rows. Cross-check ambiguous outcomes against Brevo transactional logs before any recovery. Keep scheduled dispatch and real delivery disabled until owner approval.

Added `tests/paymentRecoveryRollback.sql`, `tests/paymentLocalConcurrency.ps1`, `tests/paymentPreflight.sql` and `tests/paymentPostInstall.sql`. The PowerShell harness creates a new native PostgreSQL cluster bound to loopback and uses synthetic Auth and Storage tables. It checks rollback and competing reservations. Its results do not establish hosted behavior.

Local verification passed with 51 automated tests, typecheck, build and diff checks. ESLint retained the existing Fast Refresh warning. Native PostgreSQL 18 applied migrations 0001–0013 in the disposable cluster, ran payment and message rollback fixtures, and returned `RESERVED` and `BUSY` across two concurrent sessions with one durable reservation. No hosted test or real provider request was made.

### Initial read-only migration preflight

After separate approval, isolate checkout, verification, webhooks and manual invoice writes. Run `tests/paymentPreflight.sql` against the owner-confirmed project. Any duplicate invoice blocks the partial unique index in 0009. Migration 0010 independently blocks **any** existing payments, events, refunds or invoice balances. Treat either finding as a stop for reviewed ledger migration. Preserve a recoverable baseline and confirm the service role bypasses forced RLS while browser roles cannot execute payment functions. Provider-side operations are outside database rollback.

Apply 0009 and 0010 in order as complete transactions while all financial writers remain isolated. For the new recovery and dispatch code, then apply 0011 and 0012, and run `tests/paymentPostInstall.sql`. Require the expected predicates and validated FKs, forced outbox RLS, service-role-only RPC execution and read-only verification against the baseline. On failure retain isolation, record the failed migration and verify rolled-back catalog state before retrying. If a migration already committed, review a forward correction. Re-enable writers only after separately approved test-mode verification. Keep production email dispatch disabled until the owner approves it.

```sql
begin read only;
select invoice_id, count(*) as unresolved_orders
from public.payments
where provider = 'razorpay'
  and status in ('created', 'pending', 'authorized', 'failed')
group by invoice_id
having count(*) > 1;

select status, count(*) as unresolved_reservations
from public.payments
where provider = 'razorpay'
  and provider_order_id is null
  and status in ('created', 'pending', 'authorized', 'failed')
group by status;
rollback;
```

## Task 10.5 atomic business transactions

Migrations 0013–0016 and their updated API handlers make conversation and message creation, attachment registration, proposal and milestone creation, invoice and item creation, project and copied milestones, activity, audit and in-app notifications transactional. Storage uploads and optional emails remain outside those transactions. The PostgreSQL fixtures exercised attachment, milestone and late notification failures, then verified successful controls. Install 0013–0016 in order before deploying the updated routes. Review remaining update flows for multi-write operations and retry behavior.

## Task 10.6 public enquiry intake

Migrations 0017–0018 persist contact and quote submissions, notification records and email jobs in one transaction. Both built-in routes use the durable path. The default frontend endpoint changed to `/api/enquiries`; custom Vite endpoint overrides remain supported and require separate compatibility review. The server bounds request bodies before allocation grows, applies honeypot and submission-time checks, stores HMAC-derived requester scopes, limits each scope, and deduplicates the same payload for two minutes. The deployment needs a server-only random `ENQUIRY_RATE_LIMIT_SECRET` of at least 32 characters and trusted Cloudflare ingress for `CF-Connecting-IP`. Review retention for expired limiter rows and enquiry records.

The admin queue can convert an enquiry by linking an existing client account with the same email. It does not provision a new Auth account. Onboarding an unregistered contact remains part of the advanced workflow. Enquiry email is queued, independently claimed, and tracks accepted, retry and review outcomes. For an approved test environment, `POST /api/admin/enquiries?action=dispatch-email` processes one job when `ENQUIRY_EMAIL_DISPATCH_ENABLED=true` and Brevo sender, recipient and credentials are configured. `GET /api/admin/enquiries?view=email-outbox` shows delivery records. Leave real dispatch disabled until approved.

## Task 10.7 and Phase 13 work started

Migration 0019 hides draft invoices and their line items from owning clients through direct database access. The PostgreSQL fixture authenticated as the owner and administrator to check both access paths. The Node typecheck now includes Pages Functions and automated tests. The Storage runner now treats acceptance of a missing object, mismatched size or mismatched MIME as a regression against the current document registration route. Storage HTTP, the in-flight revocation race, and actual Pages streaming remain unverified.

The disposable PostgreSQL harness passed through migration 0019, including payment, outbox, message, proposal, invoice, project, enquiry and draft invoice checks. The database was local and used minimal Auth and Storage service stand-ins. It did not execute provider or Storage HTTP operations.

The latest automated suite has 52 passing tests, including a streamed request cancellation check. Existing staged contents remain at fingerprint `eed2a839a2ed2ff1892e1b6fa3b750256a85ca53`. The historical migrations 0001–0010 and unrelated backups and diagnostic artifacts were preserved.

## Subsequent tasks

Continue the security and reliability review with historical document access, upload integrity and orphan recovery. Finish client onboarding and the remaining Phase 11 workflows before the responsive redesign. Full launch verification and Phase 14 materials remain open. Hosted integration and deployment require separate owner approval.

## Phase 10–11 continuation

- Migrations 0020–0021 add service-only metadata history, authorized version streaming and atomic version append. History returns the most recent 50 records. The streaming route rechecks the requested version and current document authorization after opening Storage, validates the project and owner components of the object path, and enforces the recorded byte length for requested versions. The administrator upload compares server-read bytes with the selected file SHA-256. Existing initial registrations without a digest retain metadata-only compatibility. A digest is mandatory for new-version registration. There is no stored digest attestation for preexisting objects or every download.
- Migration 0022 reserves a Supabase invitation once per enquiry and email, holds ambiguous Auth outcomes for review, and restricts conversion to a verified, matching client Auth account. Invitations are disabled unless `CLIENT_INVITATIONS_ENABLED=true` and a valid HTTPS `PUBLIC_PORTAL_URL` is configured. Use the Auth provider's redirect allowlist and confirm the reset-password link with an isolated account before enabling. Review stuck invitations in Auth before any approved retry. API Auth rejects anonymous and unconfirmed accounts and missing roles. The browser context discards profile and notification responses from stale sessions.
- Migration 0023 adds default folders for newly created projects assigned to an administrator. Administrators can create nested folders and save document placement, visibility and assigned-client grants in one transaction. Existing inherited protection still prevents moving a protected document into a weaker folder. Existing projects receive no default-folder backfill.
- `tests/storageOrphanInventory.sql` is read-only. Cleanup requires an authorized maintenance window, an exact-key reference recheck and a supported Storage API deletion. Automated deletion remains open because an unreferenced object can still be part of a pending registration or an active upload capability.
- The dependency registry audit reported zero advisories without dependency changes. Native PostgreSQL 18 applied 0001–0023 and passed the disposable fixture suite, including invitation reservation, verified conversion, default folders, restricted grants, inherited protection, historical access and concurrent checkout. PostgreSQL 17.12 was not available locally. The harness accepts an explicit PostgreSQL 17 bin directory and rejects a version mismatch. Hosted PostgreSQL, Storage, Razorpay, Brevo and Auth invitations remain unverified.
- `ALGOTECH_RELEASE_RUNBOOK.md` lists the reviewed migration order, isolation, verification and recovery steps. `ALGOTECH_LAUNCH_PLAYBOOK.md` contains positioning, drafts and lead workflows for owner review. Nothing was sent or published.

The continuation's automated suite passed 56 tests. Frontend and backend typecheck, build and Git diff checks passed, with the existing Fast Refresh lint warning. The staged fingerprint remains `eed2a839a2ed2ff1892e1b6fa3b750256a85ca53`. No application deployment or hosted migration was executed.

The next implementation work is controlled orphan deletion, remaining cross-client and multi-write update review, advanced proposal/support/analytics flows, and the site-wide redesign with rendered browser testing. Production release remains blocked on owner approval and runtime verification.

## Essential workflows and responsive design

- Migration 0024 moves administrator business metrics into PostgreSQL aggregates so reporting does not stop at the API row limit. It also makes milestone changes and client feedback atomic with activity and notifications, checks tenant ownership, prevents direct browser feedback inserts, deduplicates recent feedback, and rate-limits repeated posts. The admin work plan now exposes milestone and task creation and editing plus client feedback. Client dashboard labels distinguish recent records from totals and display a load warning when a request fails.
- Migration 0025 makes announcements, project updates and billing settings atomic with their database activity, notifications or audit records. Project updates check the expected status under a row lock. Settings enforce valid tax-rate and support-email fields and log field names. The administrator can follow converted enquiries into linked proposals, accepted proposals into linked projects, and projects into linked invoices. Proposal composition defaults to draft and financial amounts are entered explicitly.
- The home page, common section and card design, public navigation and portal shell use the revised visual system. The native portal drawer supports Escape and focus return, and administrators have their own notification center. Added canonical URLs on the configured public origin and a 1200×630 social preview. Per-page redesign of remaining screens and signed-in responsive interaction tests remain open.
- The release runbook now covers migrations 0009–0025, hosted verification gates and explicit file recommendations. Production CSP and provider behavior remain gates. PostgreSQL 17 runtime verification is pending, as the local harness has only PostgreSQL 18 binaries available. No hosted operation was performed.

Verification passed with 56 automated tests, TypeScript checks, production build and Git diff checks. ESLint retained the existing Fast Refresh warning. The PostgreSQL 18 loopback harness applied migrations 0001–0025 and verified project work plan isolation, duplicate feedback, stale status rejection, settings audit and earlier payment/document fixtures. Chrome and Edge each rendered 15 public and authentication routes across 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px with zero measured overflow findings. Chrome home screenshots were inspected at 320 and 1440 px. Escape restored focus after opening mobile navigation in both browsers. Authenticated portal rendering, other browser engines, performance budgets and actual Pages response headers remain open.

## Release candidate interface and security review

- Finished the public route introductions, legal navigation, not-found and authentication layouts. Across the portals, refreshed the responsive shell, dashboard groups, focusable scrolling tables, document rows and payment recovery form. Native dialogs now hold and restore focus. The shared palette, headings and form controls preserve the established visual identity.
- The signed-in fixture covers 19 client and administrator route entries in Chrome and Edge. The public matrix covers 15 entries. All nine requested widths passed the measured render and overflow checks. The handover contains mobile, tablet and desktop screenshots and lists the exercised interactions. All fixture requests stayed on loopback.
- Portal fetches restrict bearer requests to same-origin API paths and reject redirects. The portal requires a server-verified role before rendering protected views. The Fast Refresh warning was removed by separating the hook from the provider. Migration 0026 guards NDA acknowledgement against cross-client use and records the first signature and its notification together. The interface waits for confirmed terms before allowing acknowledgement.
- The final local suite has 56 passing tests. Build, typecheck, ESLint and both diff checks passed. Dependency audit reported zero vulnerabilities. PostgreSQL 18 applied 0001–0026 and passed concurrency, rollback, tenant isolation and signature preservation checks. PostgreSQL 17.12 runtime testing and actual Pages, Supabase Auth/Storage, Razorpay and Brevo verification remain approval gates. Hosted migrations were not applied.
- See `ALGOTECH_RELEASE_HANDOVER.md` for the owner checklist, screenshots, staging review and post-launch backlog.

## Project Omega local release pass

- Baseline is `preview/algotech-platform` at `a46c52b`. Existing role-aware routing, client/admin workspaces, migrations, backups and local evidence were preserved. The staged diff was empty at entry and remains empty.
- The build now emits nine rendered public pages with route metadata and a generated sitemap, 25 private noindex entry documents and a custom 404. Existing live React forms replace inert static markup. The local Chrome public check served the actual generated files and passed 15 routes at nine widths, including keyboard focus and portfolio dialog checks.
- The public browser build blocks unexpected `VITE_` variables and privileged Supabase key formats. Private shell cache/noindex settings cover the two workspace entry points. Password sign-in now handles provider outages, throttling and failed credentials with user-facing messages. Direct provider behavior remains unverified.
- 58 automated tests, build, TypeScript, ESLint, static output checks and npm audit passed. PostgreSQL 18.4 applied migrations 0001–0026 on loopback and passed the existing rollback and concurrent reservation suite and its SQL regression fixtures.
- The signed-in Chrome fixture passed 19 entries at nine widths with no render, overflow or unexpected mock API findings. The recorded interactions cover keyboard focus, document history, proposal version submission, messaging, milestone editing, payment recovery, notifications, NDA acknowledgement, API error handling and client denial at the admin shell. This used local synthetic sessions and does not verify hosted Auth.
- Production remains NO-GO. The current brief reports a hosted 0026 checkpoint and the older handover reports 0008. No hosted observation in this pass resolved that difference. Confirm the actual catalog and installation receipts before proposing a migration. PostgreSQL 17 runtime, Cloudflare behavior, real Auth and Storage, Brevo and Razorpay Test Mode, the full commercial lifecycle and owner launch approval remain open.
- See [Project Omega audit](docs/project-omega/01_MASTER_AUDIT.md) and [release file manifest](docs/project-omega/16_RELEASE_FILE_MANIFEST.md) for evidence and owner-controlled release steps.

## Project Omega Phase II

- II-A and II-B. Decomposed the feature inventory into route/action, API, storage and authorization dependencies. Public forms now guard identical in-flight submissions, report uncertain receipt separately from failure, and reject outbound redirects and off-origin destinations. Failed or malformed profile verification clears the previous role. The 59-test suite passed, including the ambiguous-enquiry retry regression.
- II-C. Reworked the homepage workflow figure, added project scoping FAQs and introduced nine dedicated, prerendered service pages with service-specific quote links. The portfolio dialogs now present the engineering problem, approach and related capability.
- II-D and II-E. Client dashboard summaries can recover from an API error. The administrator enquiry view pages through the full result count, retains stable ordering and exposes actionable retry states. The existing enquiry outbox endpoint now has a read-only admin panel.
- II-F and II-G. TypeScript, lint, build, static and Git checks passed. Chrome verified 24 public entries and 19 signed-in mock entries at nine widths. Screenshot review and caveats about browser performance and accessibility are in the Omega documents.
- II-H. The owner confirms PostgreSQL 17.12, a passing 17.12 harness, migrations 0001–0026 installed with matching checksums, admin authentication/navigation/switching and configured Auth redirects and SMTP. This supersedes the older checkpoint above. No Phase II SQL change. Actual Auth email delivery, tenant isolation, hosted Storage, Razorpay Test Mode, Brevo inbox delivery and approval remain launch gates. See [Phase II owner handover](docs/project-omega/20_MANUAL_EXECUTION_HANDOVER.md).

## Project Omega Phase III

- Redesigned the shared public introduction, navigation, footer, form and workspace surfaces. Individual changes cover the homepage workflow and timeline, service catalogue and details, portfolio, engineering pages, contact/quote, authentication, legal and 404 pages.
- Grouped workspace navigation, added client dashboard next actions, reworked admin overview hierarchy and made the conversation composer easier to identify. Phone-width invoices expose PDF and eligible checkout actions without horizontal scrolling.
- Preserved the Phase I and II work, staged baseline and migrations 0001–0026. See the [visual transformation report](docs/project-omega/21_PHASE_III_VISUAL_TRANSFORMATION.md) for comparisons and inspection scope.

## Project Omega Phase IV

- Administrative workflow changes cover mobile client records, collapsed create forms, actionable retries, duplicate-invoice submission protection, payment ledger refresh after recovery and failed-read protection for billing settings.
- Added current-password input to the signed-in profile, a Pages-only outbound pause and tests for the three dispatch flags. Supabase Auth and external hooks remain separate.
- Owner-controlled hosted checks remain pending. See the [engineering notes](docs/project-omega/22_PHASE_IV_FINAL_ENGINEERING.md) and [authentication compatibility](docs/project-omega/24_AUTHENTICATION_COMPATIBILITY.md).
