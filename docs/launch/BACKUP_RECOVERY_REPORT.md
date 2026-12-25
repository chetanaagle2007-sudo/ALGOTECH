# Backup & Disaster Recovery Report

**Date:** 25 December 2026  
**Scope:** Source code, database, storage, configuration, secrets, and recovery drills  
**Status:** `Partial — Local Backup & Restore Verified / Post-Refund Off-Device Archive Pending (Approval A)`

## 1. Recovery Assets Verified (25 December 2026)

| Layer | Checkpoint / Location | Status | Notes |
| --- | --- | --- | --- |
| **Source Code Checkpoint** | Local Git tag **`checkpoint-pre-launch-mission-20261225`** → `0778ff1` (plus remote `origin/preview/algotech-platform` & `origin/main` `8fc35c5`) | `Verified (25 Dec)` | Instant local/remote revert anchor. |
| **Pre-Conversion Local DB Snapshot** | `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441` (`schema.sql` 214,239 B, `data.sql` 43,472 B, `roles.sql` 358 B, `storage-buckets-and-policies.json` 2,403 B, `SHA256SUMS.txt`, `BACKUP_RECEIPT.txt`) | `Verified On Disk (25 Dec)` | `pyrage==1.3.0` age drill & scratch restore (`algotech_preprod_drill_20261219`) passed 20 Dec. |
| **Off-Device Post-Refund `.tar.gz.age` Archive** | Owner-selected off-device store | **`Blocked (Approval A)`** | Must be captured after Gate 4 refund closes (`#22458275`) and verified via `scripts/omegaPreviewBackup.py verify`. |
| **Storage Object Bytes** | `project-documents`, `message-attachments` | `Verified (0 Objects)` | DB dumps store bucket/policy metadata only — not file bytes. Add periodic object sync once real client uploads exist. |
| **Managed Config & Secrets** | Cloudflare Pages env vars, Supabase Auth/SMTP/OAuth, Razorpay webhooks, Brevo | `Not Included in DB Dump` | Maintain redacted inventory in password manager / secure vault. |

## 2. Explicit Free-Tier Recovery Constraints
- Supabase Free tier (`$0/mo`) provides **no automated daily backups and no PITR**.
- **Target Operational Cadence:** Weekly manual encrypted off-device export via `scripts/omegaPreviewBackup.py encrypt`, pre-migration snapshots before every hosted SQL change, and quarterly isolated restore drills.
- **Golden Rule:** Never restore directly over Production `xmcakbwypqgccwrghjqd` — always verify checksums and schema parity in an ephemeral local Docker Postgres container first.

## 3. Incident Response & Credential Rotation
- Suspected secret leak → rotate immediately in Supabase / Cloudflare Pages / Brevo / Razorpay, invalidate compromised sessions, redeploy, and audit `public.admin_audit_logs` + Cloudflare logs.
- Payment discrepancy → check `public.payment_events` immutable trail, keep `RAZORPAY_LIVE_RECOVERY_ENABLED=false`, reconcile against Razorpay Dashboard before any manual adjustment.
