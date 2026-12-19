# Phase II owner handover

**6 December 2026 update.** Engineering owns fixture replay when the local services are available. The owner actions are limited to access, business decisions, provider configuration and release approval. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

**Production NO-GO.** The owner reports PostgreSQL 17.12, the successful 17.12 harness and hosted installation/checksums through migration 0026. Phase II has no schema changes. Keep the recorded migration receipts and leave the historical migrations in place.

After owner authorization, verify the protected Preview build and its extensionless nested service routes, response cache and robots headers, canonical production origin and genuine HTTP 404. Confirm provider traffic remains isolated and account-level Preview protections cover the verification URL. Record the deployed commit before starting. [Cloudflare Pages serving](https://developers.cloudflare.com/pages/configuration/serving-pages/) · [Cloudflare Preview access](https://developers.cloudflare.com/pages/configuration/preview-deployments/)

Supabase SMTP and redirect settings are owner-reported configured. With a controlled inbox and disposable actor, verify invitation, email confirmation, recovery, exact redirects, expiry and clean logout. Record transport acceptance and actual inbox receipt separately. Brevo enquiry/payment outbox runs use a separate authorized test and require acceptance, inbox proof and a review step for an ambiguous attempt. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

Verify real tenant isolation with two disposable clients and one approved administrator role, then private Storage upload, revocation, versioned streaming and exact cleanup using the existing Storage guide. Test Razorpay Test Mode only after authorization. Require duplicate-event reconciliation and continued reservation of unresolved orders. Obtain legal/logo/portfolio approval and monitor actual deployed headers, application health and accessibility before approving production.

The [release manifest](16_RELEASE_FILE_MANIFEST.md) contains proposed Git commands. No staging, commit or deployment occurred in this execution.
