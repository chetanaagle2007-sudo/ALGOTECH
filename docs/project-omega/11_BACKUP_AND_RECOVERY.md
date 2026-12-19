# Backup and recovery

**19 December 2026 checkpoint.** No hosted database, Storage, or Production changes were made.

## Verified rollback & recovery points
- **Production (`main`):** `0b191f9741b85388d5ac8b4232ade9176a76ddd6`, deployment `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4` (`https://algotech-website.pages.dev`).
- **Previous Preview (`preview/algotech-platform`):** `bf07a1a67dd4fe23e3b23163fafb3aa5799a5293`, deployment `4ea8576b-3735-463b-9c35-262cb719de03` (CI run `50486041074` green).
- **Local isolated Alpha fixture:** `340c8e45-8929-4042-9f9d-23f3334f0c2e`, `152` bytes, SHA-256 `84681ba6ac0263f039929c0c92df53b77ccc79ae7a61b1d770c6cf6ba12a5850`.
- **Hosted `xmcakbwypqgccwrghjqd` backup procedure (free tier, off-site CLI):** Because Supabase automated backups & leaked-password protection are Pro+, take verified `supabase db dump` schema + data exports (outside Git, with SHA-256 checksums, encrypted at rest) before any approved migration repair or `0027` application. See [28_HOSTED_MIGRATION_RECONCILIATION.md](28_HOSTED_MIGRATION_RECONCILIATION.md).

## Recovery principles
A rolled-back SQL transaction cannot recall a sent email, provider payment action, or Storage HTTP object. Hold ambiguous payments for provider reconciliation before retrying or releasing reservations; reconcile outbox attempts with provider logs before manual resend. Leave `ec66910a-d225-4d23-b7aa-ae5538caaf87` paused until its recipient is approved. Production restore drill remains **BLOCKED** pending owner authorization and destination.
