# Backup & Disaster Recovery Report

**Updated:** 25 December 2026 *(Mission 06 — Complete 9/9 Authentic Supabase-Compatible Restore & Mailpit E2E Passed)*  
**Status:** **`Verified Locally — Final Post-Refund Off-Device `.tar.gz.age` Archive Awaits `order_UG9brVY6zpx2VC` Refund + Approval A`**

## 1. Recovery Assets Verified (25 December 2026)

| Layer | Checkpoint / Location | Status | Evidence |
| --- | --- | --- | --- |
| **Source Code Checkpoint** | Local Git tag `checkpoint-pre-launch-mission-20261225` (`0778ff1`) + `origin/preview/algotech-platform` (`2848c03`) + `origin/main` (`8fc35c5`) | `Verified (25 Dec)` | Instant local/remote revert anchor. |
| **Local DB Snapshot** | `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441` (`schema.sql`, `data.sql`, `roles.sql`, `storage-buckets-and-policies.json`, `SHA256SUMS.txt`, `BACKUP_RECEIPT.txt`) | `Verified (25 Dec)` | All 6 files confirmed on disk. |
| **`pyrage` Age Encryption Drill** | `scripts/omegaPreviewBackup.py drill` (`pyrage==1.3.0`) | **`Passed (25 Dec)`** | `BACKUP_DRILL_EXIT=0`: age round trip, wrong passphrase, tamper rejection, and 4/4 manifest digests passed. |
| **Complete Supabase-Compatible Restore Drill** | Docker `supabase_db_algotech-isolated-testing` (`algotech_m6_complete_20261225`, dropped cleanly) | **`Passed 9/9 (25 Dec)`** | Official `auth`/`storage`/`extensions`/`vault`/`realtime`/`supabase_migrations` + hosted backup (`PROVIDER_RESTORE_EXIT=0`, `SCHEMA_RESTORE_EXIT=0`, `DEFERRED_TRIGGERS_EXIT=0`, `DATA_RESTORE_EXIT=0`, `MIRROR_M4TEST_EXIT=0`); **`MIG0028=0 LINTER=0 PLATFORM=0 PAYMENT=0 CUTOVER=0 ROLLBACK=0 RLS=0 PAYSM=0 MAILPIT=0`**. |
| **Post-Refund Off-Device Archive (`Approval A`)** | Approved off-device encrypted storage + separate password-manager passphrase escrow | **`Blocked (Awaiting Refund + Approval A)`** | Will be generated immediately after `order_UG9brVY6zpx2VC` refund reconciles; zero premature archives generated. |
| **Storage Object Bytes** | `project-documents`, `message-attachments` | `Verified (0 Objects)` | DB dumps cover bucket/policy metadata only; add object export once client uploads exist. |
| **Managed Config & Secrets** | Cloudflare Pages env/secrets, Supabase Auth/OAuth/SMTP, Razorpay webhooks, Brevo | `Inventoried (25 Dec)` | Exact secret names verified via `wrangler pages secret list`; values never exported in plaintext. |

## 2. Explicit Free-Tier Recovery Constraints
- Supabase Free tier (`$0/mo`) provides **no automated daily backups and no PITR**.
- **Ongoing Cadence:** Weekly manual encrypted `.tar.gz.age` off-device backups via `scripts/omegaPreviewBackup.py encrypt`, pre-migration snapshots before every hosted SQL change, and quarterly isolated restore drills.
