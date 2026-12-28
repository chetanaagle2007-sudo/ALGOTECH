# Rollback & Incident Recovery Plan

**Date:** 25 December 2026  
**Verified Production Rollback Anchor:** `8fc35c554a51aed2b5efe34b21aa2727d985843a` (Cloudflare Pages deploy `aaa7e129-5609-403e-98ff-9b6c93121764` — public-only release)  
**Pre-Mission Source Checkpoint Tag:** `checkpoint-pre-launch-mission-20261225` (`0778ff1e2ff31e90e786f8e0a0494c69984d192d`)  
**Status:** `Verified (Anchors Confirmed)`

## 1. Frontend / Edge Rollback (< 2 Minutes)
If a critical defect appears after promoting to `main`:
1. **Instant Cloudflare Pages Rollback (Fastest):** Cloudflare Dashboard → Pages → `algotech-website` → **Deployments** → select deploy **`aaa7e129-5609-403e-98ff-9b6c93121764`** (`8fc35c5`) → **Rollback to this deployment**.
2. **Git Revert (Permanent):** Never force-push `main`. Revert the release merge commit (`git revert -m 1 <MERGE_SHA>`) and push so CI rebuilds cleanly.
3. **Kill Switch Without Redeploy (If Issue Is Email / Payments Only):**
   - Set `OUTBOUND_COMMUNICATIONS_PAUSED=true` in Cloudflare Pages Production env vars to immediately halt all outbound emails/invitations.
   - Keep `RAZORPAY_LIVE_RECOVERY_ENABLED=false` to block manual Live payment recovery.
   - Pause/disable the Live webhook in Razorpay Dashboard if reconciliation behaves unexpectedly.

## 2. Database Rollback Strategy (`xmcakbwypqgccwrghjqd`)
- **Migration `0028` is strictly forward-only and non-destructive:** it disables zero immutability triggers and deletes zero financial/audit records. If a bug appears in `0028` functions, ship a corrective forward-only migration (`0029_*`) rather than dropping tables containing live records.
- **Full Restore Drill Only:** Restore the verified `.tar.gz.age` snapshot (`scripts/omegaPreviewBackup.py`) into an **ephemeral local Docker Postgres** container first to confirm integrity and extract affected rows safely — never blind-overwrite live Production records.

## 3. Trigger Thresholds for Immediate Rollback
- Any `5xx` outage affecting `/`, `/contact`, `/quote`, or client/admin authentication.
- Any confirmed cross-tenant data exposure, broken RLS, or unauthorized admin access (`200` where `403` is expected).
- Any payment amount mismatch, double-capture, double-refund, or unsigned webhook acceptance.
- Exposed secret or sensitive PII in browser bundles, logs, or responses.

## 4. Post-Rollback Actions
- Preserve logs, correlation IDs, and `public.payment_events` / `public.admin_audit_logs` evidence intact.
- Document root cause, fix on `preview/algotech-platform`, re-run the full automated + browser suite, and re-seek founder approval before retrying Production cutover.
