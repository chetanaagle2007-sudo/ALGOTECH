# Backup and recovery

**19 December 2026 checkpoint.** No hosted database, Storage, or Production changes were made.

## Verified rollback & recovery points
- **Production (`main`):** `0b191f9741b85388d5ac8b4232ade9176a76ddd6`, deployment `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4` (`https://algotech-website.pages.dev`).
- **Previous Preview (`preview/algotech-platform`):** `bf07a1a67dd4fe23e3b23163fafb3aa5799a5293`, deployment `4ea8576b-3735-463b-9c35-262cb719de03` (CI run `50486041074` green).
- **Local isolated Alpha fixture:** `340c8e45-8929-4042-9f9d-23f3334f0c2e`, `152` bytes, SHA-256 `84681ba6ac0263f039929c0c92df53b77ccc79ae7a61b1d770c6cf6ba12a5850`.
- **Hosted `xmcakbwypqgccwrghjqd` backup procedure (free tier, off-site CLI):** Because Supabase automated backups & leaked-password protection are Pro+, take verified `supabase db dump` schema + data exports (outside Git, with SHA-256 checksums, encrypted at rest) before any approved migration repair or `0027` application. See [28_HOSTED_MIGRATION_RECONCILIATION.md](28_HOSTED_MIGRATION_RECONCILIATION.md).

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

## Future Preview allocation decision

1. Keep the hosted Preview database, protected deployment, dedicated Test Mode Worker, webhook, test invoice and reconciliation records available while Razorpay support is open. Close Gate 4 only after a real refund ID, signed provider refund events and confirmed reconciliation.
2. Before requesting a hosted change, require a fresh verified backup, off-device retrieval and restore evidence, a record of Preview Auth/Storage/Worker configuration, and a local replacement Preview workflow. Preserve the hosted Preview and current Production while this evidence is collected.
3. Confirm via Supabase the actual quota and whether a provider-approved transfer would preserve Preview and free capacity. An organization name change or transfer alone does not establish a spare eligible slot. Require the owner to approve the exact operation, target, effect on access and fallback after Gate 4. Pausing, deletion, reset and repurposing are excluded under the current instructions. If no compliant option exists, allocation remains blocked.
4. Once a spare eligible slot is confirmed and separately approved, provision a fresh empty Production project. Apply the reviewed migrations and confirmed business settings. Use distinct URLs, credentials, Storage, email and payment bindings. Never import Preview records into Production. Validate isolation and protected Preview before any separately approved cutover.

[Supabase billing and Free quota](https://supabase.com/docs/guides/platform/billing-faq) · [Supabase backup scope](https://supabase.com/docs/guides/platform/backups).

## Verified local evidence

- The Gate 1 archive manifest matched all four checksums after reading the UTF-8 byte-order mark correctly. The age drill encrypted and decrypted the actual bundle in temporary storage, matched every recovered file byte-for-byte, and rejected a wrong passphrase and modified ciphertext. The drill used an ephemeral key and removed the temporary ciphertext. Actual off-device placement and retrieval remain pending an approved destination and separately held recovery passphrase.
- Preview snapshot restored into `omega_preview_restore_161437` on the existing local Supabase PostgreSQL 17.11 container. Verified all 37 supported COPY block row counts, 33 forced-RLS public tables and both private buckets. The import included app data, Auth users and identities, and bucket definitions. It excluded Auth sessions, token records, Storage object bytes and provider configuration. The Gate 1 snapshot predates the Razorpay refund ticket and is insufficient as the final archive before any allocation change.
- Separate fresh `omega_production_parity_161437` applied all 27 migrations, with pgcrypto installed in the Supabase extensions schema. Applied ALGOTECH Technologies billing name, blank GST fields, zero tax and the approved support email. Verified zero Auth users, Storage objects and invoices and passed platformPostInstall.sql, paymentPostInstall.sql and linterHardening.sql. This is database parity. The existing local HTTP services still point to their original database.
- Earlier scratch databases were retained. The existing local stack and hosted services were preserved. No hosted operation or paid provisioning was performed.
