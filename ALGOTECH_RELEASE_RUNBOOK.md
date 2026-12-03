# ALGOTECH release and recovery

## Approval and preflight

Hosted migrations were last reported at 0008. Confirm the project, maintenance window and approved target with the owner. Keep checkout, payment verification, Razorpay webhooks, manual invoice writes and new portal writes isolated during the cutover. Confirm Auth test email and webhook destinations are isolated before exercising synthetic invitations, document uploads or payments.

1. Record the deployment ID and commit, hosted `server_version`, applied migrations, grants, table and object counts, existing administrator and audit fingerprints, and current provider modes. Obtain authorized exports and confirm the restore path and available recovery point before writing. Auth, Storage objects and provider records need separate recovery consideration.
2. Run the read-only `tests/paymentPreflight.sql`. Resolve duplicate unresolved Razorpay orders before 0009. Any payments, payment events, refunds or nonzero paid/refunded invoice balances block 0010 pending a reviewed historical ledger upgrade. Do not delete or release reservations to meet this check.
3. Run the native harness on PostgreSQL 17 when available. Use `powershell.exe -NoProfile -File tests/paymentLocalConcurrency.ps1 -PostgresBin '<PostgreSQL 17 bin folder>' -ExpectedMajor 17`. The harness starts a new loopback cluster and never uses a hosted DSN.

Source review found the added invoker functions and row locking use constructs documented for PostgreSQL 17. That review and the PostgreSQL 18 test run do not establish PostgreSQL 17.12 or hosted Supabase runtime compatibility. [PostgreSQL 17 function definitions](https://www.postgresql.org/docs/17/sql-createfunction.html) · [PostgreSQL 17 row locking](https://www.postgresql.org/docs/17/explicit-locking.html)

## Installation order

Apply each complete file in order, one transaction per migration. Capture the outcome before starting the next. Keep database and application files from this release paired.

| Order | Migration | Post-install evidence |
| --- | --- | --- |
| 0009 | `0009_payment_order_reservations.sql` | Partial unique index and service-only reserve/finalize RPCs |
| 0010 | `0010_atomic_payment_reconciliation.sql` | Ledger RPC, validated invoice/refund references, forced outbox RLS |
| 0011 | `0011_recover_razorpay_attempt.sql` | Service-only recovery RPC |
| 0012 | `0012_payment_email_dispatch.sql` | Claim and completion RPCs and claim/outcome columns |
| 0013 | `0013_atomic_message_delivery.sql` | Service-only transactional delivery RPC |
| 0014 | `0014_atomic_proposal_creation.sql` | Service-only proposal and milestone creation RPC |
| 0015 | `0015_atomic_invoice_creation.sql` | Service-only invoice and line-item creation RPC |
| 0016 | `0016_atomic_project_creation.sql` | Service-only project and milestone creation RPC |
| 0017 | `0017_durable_public_enquiries.sql` | Forced RLS, service-only submission and outbox RPCs, revoked browser writes |
| 0018 | `0018_enquiry_client_conversion.sql` | Service-only conversion RPC |
| 0019 | `0019_hide_draft_invoices.sql` | Draft invoice and line-item policies |
| 0020 | `0020_document_version_delivery.sql` | Service-only history and version-delivery RPCs |
| 0021 | `0021_document_version_registration.sql` | Service-only version append RPC with expected-version check |
| 0022 | `0022_client_onboarding_invites.sql` | Forced invitation RLS, invitation reservation RPC and verified identity trigger |
| 0023 | `0023_document_workspace_management.sql` | Default folder trigger and service-only folder/access RPCs |
| 0024 | `0024_project_updates_and_reporting.sql` | Service-only feedback, milestone and overview RPCs. Browser feedback insert is revoked. |
| 0025 | `0025_atomic_project_activity_and_settings.sql` | Service-only project update and billing settings RPCs. |
| 0026 | `0026_record_nda_acknowledgements_once.sql` | Service-only acknowledgement RPC. Existing signatures are reused and new acknowledgement notifications are transactional. |

For payment checks use `tests/paymentPostInstall.sql`. For the new application migrations use `tests/platformPostInstall.sql`. Require expected functions and policies, minimal execution grants and forced RLS where listed. Catalog results establish installation, while functional checks establish behavior.

## Runtime and traffic

- Set the browser Supabase URL and public key for the approved project. Set server Supabase URL and service-role credentials through private Cloudflare configuration. Never expose privileged credentials as build-time browser variables.
- Use the owner's HTTPS origin as `PUBLIC_PORTAL_URL`. Allow the exact `/client/reset-password` destination in Supabase Auth and verify Auth confirmation, signup and recovery settings. Use trusted Cloudflare ingress for `CF-Connecting-IP` and a server-only random `ENQUIRY_RATE_LIMIT_SECRET` of at least 32 characters.
- Leave `CLIENT_INVITATIONS_ENABLED`, `PAYMENT_EMAIL_DISPATCH_ENABLED` and `ENQUIRY_EMAIL_DISPATCH_ENABLED` unset until the owner authorizes delivery in an isolated environment. Verify the Brevo sender and inbox and keep dispatch operator-driven until an approved scheduler is installed. For an ambiguous delivery or stuck claim, compare the record with provider logs before any manually approved resend.
- Use test-mode Razorpay credentials only in the protected test runtime. Compare authenticated order, attempt, receipt, amount and currency, then verify an existing reservation can recover, duplicate events do not duplicate ledger or outbox rows, and an unresolved attempt prevents replacement checkout.
- On an actual approved Pages runtime, verify CSP and download headers, session confirmation, logout and token expiry, upload SHA-256 checking, streaming and hidden ancestor/grant revocation. Use a disposable fixture and exact cleanup from `tests/storageIntegration.md`. Exercise direct URL denial for current and historical document objects under browser credentials. Keep the Storage rollback and object deletion phases separate.
- Check static and API responses separately. Cloudflare applies `_headers` to static responses. Pages Functions set their own response headers. Verify no-store and noindex on the private shells, and no-store, nosniff, frame denial and referrer suppression on API JSON. [Cloudflare Pages header behavior](https://developers.cloudflare.com/pages/configuration/headers/)

## Failure and recovery

Stop on the first failed migration or verification, retain traffic isolation and capture the SQLSTATE and affected object. Each migration is transactional. Confirm the failed migration rolled back and record the last successful boundary. Use a reviewed forward correction for committed changes. Use the recorded recovery procedure only after the owner approves the scope and expected data loss. Verify the current functions and schema are compatible before reverting a Pages deployment.

If uploads were performed, use `tests/storageOrphanInventory.sql` to inventory candidates, then verify exact keys and wait out all associated upload capabilities. Stop writers and recheck current documents, historical versions and attachments immediately before any approved deletion. Use the supported Storage API for exact keys, then recheck absence. Candidate age alone cannot demonstrate that all capabilities expired. Preserve the original administrator, ledger and audit records during recovery.

## Release acceptance

Review exact file candidates and exclusions in [Release staging review](ALGOTECH_RELEASE_FILES.md). Preserve the staged checkpoint until the owner decides which changes to include.

- On the owner-approved Pages runtime, confirm the route shell and asset build, semantic headings and keyboard focus, canonical URLs, sitemap links and social preview image. Check CSP in the browser console with fonts, Razorpay checkout, Supabase Auth and Storage exercised in an isolated environment. The static host browser probe does not evaluate Pages-specific response behavior.
- Run `node tests/browserResponsive.mjs '<Chrome or Edge executable>'` after building. Use the screenshot and overflow evidence as a public and sign-in smoke test. Independently test signed-in client and admin pages at the same widths and verify actual browser actions against synthetic data.
- Add `--portal` for the isolated signed-in browser fixture build. It creates temporary signed-in UI state and mock APIs on loopback. Use the report for interface QA and reserve a separate approved run for hosted authentication, storage, payment and email behavior.
- Verify enquiry conversion, linked proposal, accepted proposal to project, milestone and task management, client feedback, project-linked invoice, test payment and email delivery. Prove tenant isolation by testing the same operations with a different client and a draft invoice.
- Confirm the finance reservation and outbox review queue is empty of unexplained records. Test sender acceptance and inbox delivery separately. Keep optional send/invite toggles disabled until approved.
- Require the migration gate, browser QA, test-mode payment reconciliation, real Storage cleanup and owner sign-off before enabling traffic or making launch claims.
