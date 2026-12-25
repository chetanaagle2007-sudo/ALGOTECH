# Backup & Disaster Recovery Report

**Updated:** 25 December 2026 *(Mission 05 Fresh Drills Passed)*  
**Status:** **`Verified Locally — Post-Refund Off-Device `.tar.gz.age` Archive Ready After Sandbox Refund (Approval A)`**

## 1. Recovery Assets Verified (25 December 2026)

| Layer | Checkpoint / Location | Status | Evidence |
| --- | --- | --- | --- |
| **Source Code Checkpoint** | Local Git tag `checkpoint-pre-launch-mission-20261225` (`0778ff1`) + `origin/preview/algotech-platform` (`adaaad6`) + `origin/main` (`8fc35c5`) | `Verified (25 Dec)` | Instant local/remote revert anchor. |
| **Local DB Snapshot** | `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441` (`schema.sql` 214,239 B, `data.sql` 43,472 B, `roles.sql` 358 B, `storage-buckets-and-policies.json` 2,403 B, `SHA256SUMS.txt`, `BACKUP_RECEIPT.txt`) | `Verified (25 Dec)` | All 6 files confirmed on disk. |
| **`pyrage` Age Encryption Drill** | `scripts/omegaPreviewBackup.py drill` (`pyrage==1.3.0`) | **`Passed (25 Dec)`** | `BACKUP_DRILL_EXIT=0`: *"Age round trip, wrong passphrase, tamper rejection and 4/4 manifest digests passed."* |
| **Isolated PG Scratch Restore** | Docker `supabase_db_algotech-isolated-testing` (`algotech_m5_drill_20261225`, dropped cleanly) | **`Passed (25 Dec)`** | `SCHEMA_RESTORE_EXIT=0`, `DATA_RESTORE_EXIT=0`, **`MIG_0028_EXIT=0`**, `PLATFORM_EXIT=0`, `PAYMENT_EXIT=0`, **`34/34 forced_rls`**, `MAILPIT_HTTP=200`. |
| **Post-Refund Off-Device Archive (`Approval A`)** | Approved off-device encrypted storage + separate password-manager passphrase escrow | **`Blocked (Awaiting Refund + Approval A)`** | Must be generated after `order_UG9brVY6zpx2VC` refund closes; never commit passphrases or upload to unapproved destinations. |
| **Storage Object Bytes** | `project-documents`, `message-attachments` | `Verified (0 Objects)` | DB dumps cover bucket/policy metadata only; add object export once client uploads exist. |
| **Managed Config & Secrets** | Cloudflare Pages env/secrets, Supabase Auth/OAuth/SMTP, Razorpay webhooks, Brevo | `Inventoried (25 Dec)` | Exact secret names verified via `wrangler pages secret list`; values never exported in plaintext. |

## 2. Explicit Free-Tier Recovery Constraints
- Supabase Free tier (`$0/mo`) provides **no automated daily backups and no PITR**.
- **Ongoing Cadence:** Weekly manual encrypted `.tar.gz.age` off-device backups via `scripts/omegaPreviewBackup.py encrypt`, pre-migration snapshots before every hosted SQL change, and quarterly isolated restore drills.
