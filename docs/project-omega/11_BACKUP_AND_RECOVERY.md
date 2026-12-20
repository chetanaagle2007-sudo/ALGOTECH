# Backup and recovery

**19 December 2026 checkpoint.** No hosted database, Storage, or Production changes were made.

## Verified rollback & recovery points
- **Production (`main`, UNTOUCHED):** `8fc35c554a51aed2b5efe34b21aa2727d985843a`, deployment `aaa7e129-5609-403e-98ff-9b6c93121764` (`https://algotech-website.pages.dev`).
- **Latest Preview (`preview/algotech-platform`):** `9e99d6f4a2b864a491fa60702ab352702d907776`, deployment `459f88bd-da43-4fc7-b6d6-e3ccad2dd5ea` (CI run `50517963207` green, protected `302` → Cloudflare Access).
- **Local isolated Alpha fixture:** `340c8e45-8929-4042-9f9d-23f3334f0c2e`, `152` bytes, SHA-256 `84681ba6ac0263f039929c0c92df53b77ccc79ae7a61b1d770c6cf6ba12a5850`.
- **Hosted `xmcakbwypqgccwrghjqd` backup procedure (free tier, off-site CLI):** Because Supabase automated backups & leaked-password protection are Pro+, take verified `supabase db dump` schema + data exports (outside Git, with SHA-256 checksums, encrypted at rest with `scripts/omegaPreviewBackup.py`) before any approved schema change, synthetic cleanup, or conversion cutover. See [28_HOSTED_MIGRATION_RECONCILIATION.md](28_HOSTED_MIGRATION_RECONCILIATION.md) and [30_XMC_PRODUCTION_CONVERSION_PLAN.md](30_XMC_PRODUCTION_CONVERSION_PLAN.md).

## Recovery principles
A rolled-back SQL transaction cannot recall a sent email, provider payment action, or Storage HTTP object. Hold ambiguous payments for provider reconciliation before retrying or releasing reservations; reconcile outbox attempts with provider logs before manual resend. Leave `ec66910a-d225-4d23-b7aa-ae5538caaf87` paused until its recipient is approved. Production restore drill remains **BLOCKED** pending owner authorization and destination.

## Encrypted off-device copy and recovery drill

Use the approved Preview snapshot directory outside Git. The manifest covers the database data, schema, roles and Storage policy export. Preserve the original files and manifest. A mismatch blocks sealing that snapshot as a verified recovery copy. Obtain an independently verified original copy or fresh read-only Preview export with a new dated manifest. Keep project access read-only for export. Record the verified project ref and timestamp, and separately inventory Storage object bytes and provider configuration. The schema/data exports do not constitute a backup of object bytes, Edge/Worker secrets, DNS, Auth provider settings or external payment state.

Install Python and the pinned age binding in an isolated environment with `python -m pip install pyrage==1.3.0`. Set the three paths below in the local shell. Use an approved removable device or private off-device store under owner control. Enter a strong generated recovery passphrase at the hidden prompt and escrow it separately in an approved password manager. Keep the SHA-256 receipt separately from the archive.

```powershell
python scripts/omegaPreviewBackup.py drill $previewSnapshot
python scripts/omegaPreviewBackup.py encrypt $previewSnapshot $offDeviceArchive
python scripts/omegaPreviewBackup.py verify $retrievedArchive
```

Re-read the archive from the destination under the retrieval account and compare its SHA-256 with the original receipt. The verifier decrypts and checks the file manifest in memory. To restore into a new isolated database, recover the authenticated archive with an age-compatible client into restricted scratch storage, verify the manifest, and use the existing [restore notes](28_HOSTED_MIGRATION_RECONCILIATION.md). Bootstrap the destination with compatible managed Auth and Storage schemas, then restore application schema and the explicitly approved data scope. Avoid importing refresh tokens and sessions into a running Auth stack. Reconcile row counts, RLS, buckets and application grants. Provider configuration and Storage objects need their own checks. Keep all mail delivery, payments and outbound triggers disconnected during the drill.

## Approved zero-cost Production database conversion (`xmcakbwypqgccwrghjqd`)

The owner approved converting the existing hosted Supabase project **`xmcakbwypqgccwrghjqd`** into the future **Production** database at **`$0/mo`** (no new Supabase project, no paid plan, `Notesopedia` `txuyyazekegdiityhcwi` untouched). Follow [30_XMC_PRODUCTION_CONVERSION_PLAN.md](30_XMC_PRODUCTION_CONVERSION_PLAN.md):

1. Keep `xmcakbwypqgccwrghjqd`, the protected Preview deployment, Test Mode Worker, webhook `UDvWQF0J8A6KwC`, test invoice `ALG-G4TEST-100INR`, and reconciliation records untouched while Razorpay Support Ticket `#22458275` is open.
2. After a real `rfnd_...` refund ID, signed refund events, and invoice reconciliation complete, take a fresh **post-refund** backup, encrypt it via `scripts/omegaPreviewBackup.py encrypt`, place it on an approved off-device store with separately escrowed passphrase, and verify retrieval with `scripts/omegaPreviewBackup.py verify`.
3. Only after written owner Approval B, unbind Cloudflare Preview from `xmcakbwypqgccwrghjqd`, retire `algotech-razorpay-webhook-preview` and `UDvWQF0J8A6KwC`, remove Preview Auth redirects, execute the reviewed synthetic cleanup script ([reviewed_synthetic_cleanup_preview_only.sql](../../supabase/scripts/reviewed_synthetic_cleanup_preview_only.sql)), and move all future dev/QA to local Docker Supabase (`supabase_db_algotech-isolated-testing`).
4. Accept Free-tier operational responsibilities on `xmcakbwypqgccwrghjqd`: 7-day auto-pause monitoring, weekly manual encrypted off-device backups (no automated daily backups/PITR), 500 MB DB / 1 GB Storage / 5 GB egress monitoring, and no Supabase HIBP leaked-password protection (mitigated by 8+ char minimum + TOTP MFA).

[Supabase billing and Free quota](https://supabase.com/docs/guides/platform/billing-faq) · [Supabase backup scope](https://supabase.com/docs/guides/platform/backups).

## Verified local evidence

- **Pre-Conversion Snapshot (20 December 2026):** `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441` (`schema.sql` `214239` B, `data.sql` `43472` B, `roles.sql` `358` B, `storage-buckets-and-policies.json` `2403` B, ACL-restricted). Passed `pyrage==1.3.0` age drill (`Age round trip, wrong passphrase, tamper rejection and 4/4 manifest digests passed.`), restored cleanly into ephemeral scratch DB `algotech_preprod_drill_20261219` (`37` COPY blocks, `33/33` forced RLS, `2/2` private buckets, `0` storage objects), passed `linterHardening.sql` (`LINTER_HARDENING_OK`), `platformPostInstall.sql`, `paymentPostInstall.sql`, `pre_production_synthetic_inventory.sql`, and `reviewed_synthetic_cleanup_preview_only.sql` (`CLEANUP_DRY_RUN_ASSERTIONS_OK`, rolled back with counts 100% unchanged). Scratch DB dropped and verified absent via `\l`.
- **Earlier Gate 1 Snapshot:** `hosted-xmcakbwypqgccwrghjqd-gate1-20261219-182018` passed age drill and restored into `omega_preview_restore_161437` (kept as historical baseline; predates Gate 4).
- **Local Production-Parity DB:** `omega_production_parity_161437` applied all 27 migrations cleanly with owner-confirmed `billing_settings`.
- Note: Database dumps cover Postgres schema, data, roles, and Storage bucket/policy definitions. They exclude Auth sessions/tokens, Storage object bytes (currently `0`), Auth SMTP/OAuth config, Cloudflare secrets, DNS, and external Razorpay state. Actual off-device `.tar.gz.age` placement & retrieval after Gate 4 refund closure remain mandatory before synthetic cleanup.


