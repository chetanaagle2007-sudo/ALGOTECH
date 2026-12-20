# Zero-Cost Production Database Conversion Plan (`xmcakbwypqgccwrghjqd`)

**Date:** 20 December 2026  
**Approved Strategy:** Convert existing hosted ALGOTECH Supabase project **`xmcakbwypqgccwrghjqd`** (`ap-northeast-1`, PG `17.12`, Free tier `$0/mo`) from hosted Preview QA to **Production** in place.  
**Hard Guardrails:** Do **NOT** create another Supabase project. Do **NOT** purchase a paid plan. Do **NOT** touch, pause, repurpose, or delete **`Notesopedia`** (`txuyyazekegdiityhcwi`). Do **NOT** delete synthetic records, unbind Preview, or promote `main` before **Razorpay refund closure + post-refund encrypted backup verification + explicit owner approval**.

---

## Executive Status

- **Current Live Public Production (`main`, UNTOUCHED):** `8fc35c554a51aed2b5efe34b21aa2727d985843a` (Cloudflare Pages deploy `aaa7e129-5609-403e-98ff-9b6c93121764` — public-only release)
- **Current Commercial Preview (`preview/algotech-platform`, Protected):** `9e99d6f4a2b864a491fa60702ab352702d907776` (CI `50517963207`, deploy `459f88bd-da43-4fc7-b6d6-e3ccad2dd5ea`, `302` → Cloudflare Access)
- **Commercial Launch Decision:** **`NO-GO`** *(Gate 4 refund blocked under Razorpay Ticket `#22458275`; final post-refund off-device `.age` backup, cleanup approval, Preview isolation cutover, and Gate 5 owner config remain open)*

---

## 12-Step Safe Conversion Sequence

### 1. Complete & Reconcile Razorpay Test Mode Refund *(External Provider Gate)*
- **Current state:** `order_UDw38IFbcLBhY0` (`paid`, `10000` paise), `pay_UDwYEpkohXXvNC` (`captured`, `amount_refunded: 0`), `GET /v1/payments/pay_UDwYEpkohXXvNC/refunds` returns `{"count":0,"items":[]}`.
- **Action:** Await Razorpay Support Ticket **`#22458275`** (expected response: 22 December 2026, 1:28 PM IST). Do **NOT** repeatedly retry rejected `HTTP 400` refund requests.
- **Closure criteria:** Execute exactly **one** full `INR 100.00` Test Mode refund on `pay_UDwYEpkohXXvNC` → verify real `rfnd_...` ID → verify live signed `refund.created` and `refund.processed` webhook delivery to `algotech-razorpay-webhook-preview` (`UDvWQF0J8A6KwC`) → verify `public.invoices` (`ALG-G4TEST-100INR`) reaches `status = 'refunded'`, `paid_minor = 0`, `refunded_minor = 10000`.

### 2. Fresh Encrypted Backup & Verified Restore Drill
- **Completed Pre-Conversion Snapshot (read-only, outside Git):**
  - Directory: `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441` (NTFS ACL restricted to owner user).
  - Manifest digests (`SHA256SUMS.txt`):
    - `data.sql` (`43472` B): `cf7d5da857f055bb4053503ea5027b5d7d530b6953fea769f13b9e19cb02ae6a`
    - `roles.sql` (`358` B): `4350a72b5ec109888e740c17f3eb4da2fcd95ab73af26499538ed0bf615db543`
    - `schema.sql` (`214239` B): `81c59ec8d7e6e592bb7e930bd46e2355508c28aab2c5c013f9e79701df57443d`
    - `storage-buckets-and-policies.json` (`2403` B): `7d62b20077387832dcc4f67309cf564a1871a5f29ecc5cbaa478e5e6bd89f1ca`
  - **`age` Encryption Drill (`scripts/omegaPreviewBackup.py drill`, `pyrage==1.3.0`):** **PASS** (`Age round trip, wrong passphrase, tamper rejection and 4/4 manifest digests passed.`).
  - **Isolated Scratch Restore Drill (`algotech_preprod_drill_20261219` on local Docker PG `17.11`, dropped cleanly after drill):** **PASS** (`SCHEMA_RESTORE_EXIT=0`, `APP_DATA_RESTORE_EXIT=0`, `37` COPY blocks, `33/33` forced RLS, `2/2` private buckets, `0` storage objects, `linterHardening.sql` = `LINTER_HARDENING_OK`, `platformPostInstall.sql` = PASS, `paymentPostInstall.sql` = PASS).
  - *Note:* Original PG `17.12` dump files were never altered; `348` `SET (pg_attver=...)` lines were stripped only in a temporary scratch copy for local PG `17.11` compatibility.
- **Mandatory Post-Refund Off-Device Archive (before Step 4):** After Step 1 closes, take one fresh post-refund dump, encrypt it with an owner-held strong passphrase using `scripts/omegaPreviewBackup.py encrypt <dir> <offDeviceArchive.tar.gz.age>`, escrow the passphrase separately in a password manager, copy to an approved off-device location, and run `scripts/omegaPreviewBackup.py verify <retrievedArchive>` comparing SHA-256 against the receipt.
- **Explicit Backup Scope:** Database dumps include Postgres schema, data, roles, and Storage bucket/policy definitions. They do **NOT** include Storage object bytes (currently `0`), Auth SMTP/OAuth provider configuration, Cloudflare env vars/secrets, DNS, or external Razorpay provider state.

### 3. Synthetic Test Record & Audit Evidence Manifest
Verified read-only via [pre_production_synthetic_inventory.sql](../../supabase/scripts/pre_production_synthetic_inventory.sql):

| Bucket | Table(s) / Record(s) | Count | Disposition |
| --- | --- | --- | --- |
| **PRESERVE (Owner Baseline)** | `auth.users` / `profiles` / `user_roles`: `363b7ce1-1d7a-42b8-8428-dcaafb9145aa` (`chetanaagle2007@gmail.com`, `admin`) | `1` | **Keep permanently** |
| **PRESERVE (Owner Baseline)** | `public.admin_audit_logs`: `220bd978-9847-4bbd-9d0e-d33942f4aff2` (`bootstrap_first_admin`) | `1` | **Keep permanently** |
| **PRESERVE (Owner Baseline)** | `public.billing_settings`: `id = 'default'` | `1` | **Keep & update (Step 10)** |
| **OWNER DEMO (Disposition Needed)** | `public.enquiries` `ec66910a-d225-4d23-b7aa-ae5538caaf87` (`"demo"`), `enquiry_email_outbox` (`ec66910a`), `enquiry_submission_limits` (`1`), owner notification `758d90ca-8178-4511-bf5b-ac2f9be69047` | `4` rows across 4 tables | **Owner chooses:** delete OR suppress outbox before enabling `ENQUIRY_EMAIL_DISPATCH_ENABLED` |
| **SYNTHETIC QA (Gate 2 & 4)** | `auth.users` / `profiles` / `user_roles`: 3 `@algotech-qa.invalid` users (`176c4a55`, `63ad5ef8`, `4370d0d7`) | `3` each | **Remove at Step 4** *(after Steps 1, 2 & 12)* |
| **SYNTHETIC QA (Gate 2 & 4)** | `proposals` (`2b191d17`), `proposal_items`, `proposal_milestones`, `proposal_acceptances` | `1` each | **Remove at Step 4** |
| **SYNTHETIC QA (Gate 2 & 4)** | `projects` (`258d4ca9`), `project_milestones` (`1`), `project_tasks` (`2`), `project_activity` (`1`), `project_document_folders` (`3`), `project_documents` (`1`), `project_document_versions` (`1`), `project_document_activity` (`1`) | `11` rows | **Remove at Step 4** |
| **SYNTHETIC QA (Gate 2 & 4)** | `conversations` (`d11f75b2`), `messages` (`2`) | `3` rows | **Remove at Step 4** |
| **SYNTHETIC QA (Gate 2 & 4)** | `invoices` (`ALG-DRAFT-5D071E`, `ALG-2026-B2BC37`, `ALG-G4TEST-100INR`), `invoice_items` (`2`), `payments` (`48ac684f`), `payment_events` (`5` + future refund events), `refunds` (`0` + future test refund), `payment_email_outbox` (`1`) | `11+` rows | **Remove at Step 4** *(must clear `payment_email_outbox` before enabling `PAYMENT_EMAIL_DISPATCH_ENABLED`!)* |
| **SYNTHETIC QA (Gate 2 & 4)** | `notifications` (`9` on QA users + `2` admin fan-out rows `2b375b7e`, `cda8d1e0` on owner) | `11` rows | **Remove at Step 4** |
| **SYNTHETIC QA (Gate 2 & 4)** | `admin_audit_logs` where `actor_user_id = '176c4a55-9c3e-4fa8-ace1-f7377bed5571'` | `5` rows | **Remove at Step 4** *(preserves `220bd978`)* |

*(All `payment_events` / refund audit records remain permanently preserved inside the verified off-device `.tar.gz.age` pre-conversion archive.)*

### 4. Reviewed Conversion Cutover Procedure *(Preservation-First Recommended)*
Per owner direction, **do NOT permanently delete immutable financial or audit records merely to obtain an empty Production database**:
- **Option 1 — Preservation-First Cutover (RECOMMENDED):** Apply reviewed forward-only migration [0028_production_test_data_segregation.sql](../../supabase/migrations/0028_production_test_data_segregation.sql) (`public.production_segregated_entities` + `admin_operational_overview()` / `claim_*_email()` / admin fan-out guards) and then run [pre_production_preservation_cutover_preview_only.sql](../../supabase/scripts/pre_production_preservation_cutover_preview_only.sql) (defaults strictly to `ROLLBACK;`, dry-run proven `PRESERVATION_SEGREGATION_DRY_RUN_OK`).
  - **Zero immutability triggers disabled** (`5/5` stay `tgenabled = 'O'` continuously).
  - **Preserves** all `invoices`, `payments`, `payment_events`, `refunds`, and `admin_audit_logs` intact as permanent auditable history while **segregating** them from live revenue, outstanding balances, admin counters, notifications, and email outboxes.
  - Permanently **bans** the 3 synthetic `@algotech-qa.invalid` accounts (`banned_until = 'infinity'`) and clears their active sessions/refresh tokens.
  - Removes only queued synthetic `payment_email_outbox` (`48ac684f`) (plus optional demo enquiry `ec66910a` outbox after owner choice) so enabling outbound dispatch never emails test recipients.
  - Backend APIs filter segregated entities by default; verified admins can inspect archived evidence explicitly via `?includeArchivedTest=true` (clients never see archived records).
  - **Consolidated Owner Checklist:** [ALGOTECH_FINAL_OWNER_CHECKLIST.md](../../ALGOTECH_FINAL_OWNER_CHECKLIST.md).
- **Option 2 — Full Archive + Synthetic Cleanup (Alternative):** [reviewed_synthetic_cleanup_preview_only.sql](../../supabase/scripts/reviewed_synthetic_cleanup_preview_only.sql) (defaults strictly to `ROLLBACK;`, dry-run verified `CLEANUP_DRY_RUN_ASSERTIONS_OK`). Use **only** if owner explicitly authorizes deleting synthetic records after verifying a permanent off-device `.tar.gz.age` archive containing all historical rows.
- **Execution rule:** Execute against hosted `xmcakbwypqgccwrghjqd` **only** after Steps 1, 2 (off-device `.age` copy verified), and explicit written owner Approval B. Immediately re-run `pre_production_synthetic_inventory.sql` and `tests/linterHardening.sql`.

### 5. Move Future Development & Testing to Isolated Local Supabase
- All future feature dev, schema migrations, Playwright/Chrome QA, and payment regression tests run exclusively against local Docker Supabase (`supabase_db_algotech-isolated-testing`, `supabase start` / `supabase db reset`, local `.dev.vars` keys).
- Never point local development scripts, CI workflows, or synthetic QA runners at `xmcakbwypqgccwrghjqd` once converted.

### 6. Strict Preview-to-Production Isolation Cutover *(Execute Immediately Before Conversion)*
Prevent any Preview deployment from ever reading or writing Production `xmcakbwypqgccwrghjqd`:
1. **Cloudflare Pages → `algotech-website` → Settings → Variables and Secrets → Preview:** Clear/unbind `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`. Preview APIs fail closed (`503`) while static UI previews stay behind Cloudflare Access (`302`).
2. **Decommission Test Webhook Ingress:** Disable/delete Cloudflare Worker **`algotech-razorpay-webhook-preview`** and deactivate/delete Razorpay Test Mode webhook **`UDvWQF0J8A6KwC`** (only *after* Step 1 refund webhooks have reconciled).
3. **Auth Redirect Hygiene:** In `xmcakbwypqgccwrghjqd` **Authentication → URL Configuration**, remove `https://preview-algotech-platform.algotech-website.pages.dev/**` entries.
4. **Rotate Shared Secrets:** Generate brand-new Production-only `ENQUIRY_RATE_LIMIT_SECRET` and Production `RAZORPAY_WEBHOOK_SECRET` (never reuse Preview secrets).
5. **Confirm `Notesopedia` (`txuyyazekegdiityhcwi`) untouched.**

### 7. Preserve Migrations, RLS, Private Storage & Auth Hardening
After Step 4 & Step 6, confirm on `xmcakbwypqgccwrghjqd`:
- `27/27` migrations synced (`0001–0027`, zero replay).
- `33/33` public tables with `FORCE ROW LEVEL SECURITY`.
- `2/2` private Storage buckets (`project-documents` 20 MiB, `message-attachments` 10 MiB, `0` objects).
- Auth policy preserved: `min_password_length = 8`, `mailer_autoconfirm = false`, TOTP MFA enabled.
- Re-run `tests/linterHardening.sql`, `tests/platformPostInstall.sql`, `tests/paymentPostInstall.sql`, and Supabase Advisors (`0` errors).

### 8. Configure Google OAuth & Password Recovery for Production
In **`xmcakbwypqgccwrghjqd` → Authentication** and **Google Cloud Console**:
- **Site URL:** `https://algotech-website.pages.dev`
- **Exact Redirect Allowlist (no wildcards, no Preview URLs):**
  - `https://algotech-website.pages.dev/client/dashboard`
  - `https://algotech-website.pages.dev/client/reset-password`
  - `https://algotech-website.pages.dev/workspace`
- **Google OAuth (4 steps):**
  1. Google Cloud Console → OAuth consent screen (`ALGOTECH`, support email `chetanaagle2007@gmail.com`).
  2. Create OAuth 2.0 Web Client with Authorized redirect URI: `https://xmcakbwypqgccwrghjqd.supabase.co/auth/v1/callback`.
  3. Supabase Dashboard (`xmcakbwypqgccwrghjqd`) → **Authentication → Providers → Google** → Enable and paste Client ID & Secret (never commit secrets).
  4. Verify `GET https://xmcakbwypqgccwrghjqd.supabase.co/auth/v1/settings` returns `external.google: true`; verify a client OAuth sign-in never grants `admin` role.
- Verify password recovery email link points to `https://algotech-website.pages.dev/client/reset-password`.

### 9. Configure Authorized Production Email (Brevo) & Razorpay Live Mode
- **Brevo Email (`$0/mo` Free tier, 300 emails/day):** Retain `algotech-website.pages.dev` (zero domain purchase required). Verify a provider-supported no-cost transactional/SMTP sender aligned with `chetanaagle2007@gmail.com` via controlled inbox test before un-pausing. Keep `OUTBOUND_COMMUNICATIONS_PAUSED=true`, `CLIENT_INVITATIONS_ENABLED=false`, `PAYMENT_EMAIL_DISPATCH_ENABLED=false`, and `ENQUIRY_EMAIL_DISPATCH_ENABLED=false` during initial cutover.
- **Razorpay Live Mode (only after provider clearance & Gate 4 closure):** Populate `rzp_live_*` keys strictly in Cloudflare Pages **Production** env vars (never Preview). Register **one** Live webhook (`POST /api/webhooks/razorpay` on dedicated Production Worker `algotech-razorpay-webhook-production` or direct Pages route, 7 events) with a fresh Production-only `RAZORPAY_WEBHOOK_SECRET`. Keep **`RAZORPAY_LIVE_RECOVERY_ENABLED=false`** by default.

### 10. Verify `billing_settings` & Real Customer Onboarding
- Apply owner-confirmed invoice configuration via **Admin → Settings** (writes `public.billing_settings` row `default`):
  - `businessDisplayName`: `"ALGOTECH Technologies"`
  - `taxRegistrationLabel`: `""`
  - `taxRegistrationId`: `""`
  - `defaultTaxRateBps`: `0`
  - `supportEmail`: `"chetanaagle2007@gmail.com"`
- Verify a draft invoice PDF displays `ALGOTECH Technologies`, zero tax, and no GST number.
- After cutover, verify one controlled real customer onboarding/invite flow (confirming `auth.users` → `user_roles = 'client'` → isolated client workspace).

### 11. Complete Production Security & End-to-End Verification
- Run `node scripts/omegaReleaseSmoke.mjs production`.
- Verify HTTPS `200`, `Strict-Transport-Security`, strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and private route `X-Robots-Tag: noindex, nofollow` + `Cache-Control: private, no-store`.
- Verify fail-closed API guards (`401` unauthenticated `/api/payments/create-order`, `405` `GET /api/webhooks/razorpay`, `401` invalid signature / `503` unset secret).
- Verify owner admin login + TOTP MFA, zero synthetic records remaining, cross-tenant denial, and clean staged outbound activation.

### 12. Explicit Multi-Stage Owner Approval Gates & Free-Tier Commitments
| Gate | Required Owner Approval | Prerequisite |
| --- | --- | --- |
| **Approval A** | Confirm post-refund encrypted off-device `.tar.gz.age` backup retrieved & verified | Step 1 closed (`rfnd_...` reconciled) + Step 2 off-device verify |
| **Approval B** | Authorize Preview unbinding, Worker/webhook retirement & **Preservation-First cutover** (plus choice delete vs suppress outbox for `ec66910a`) | Approval A complete |
| **Approval C (GO)** | Authorize `preview/algotech-platform` → `main` Production deployment & staged outbound/Live Mode enablement | Approvals A & B + Steps 7–10 owner config complete |

### Exact Production & Local Isolation Configuration Matrix
| Layer | Local Dev & QA (`supabase_db_algotech-isolated-testing`) | Cloudflare Preview (After Conversion) | Cloudflare Production (`algotech-website.pages.dev`) |
| --- | --- | --- | --- |
| **Supabase URL** | `http://127.0.0.1:54321` (`.dev.vars` local only) | **UNSET** (`503` fail-closed) | `https://xmcakbwypqgccwrghjqd.supabase.co` |
| **Google OAuth Callback** | Disabled locally (email/password + Mailpit `:54324`) | **Removed** from hosted Auth redirects | `https://xmcakbwypqgccwrghjqd.supabase.co/auth/v1/callback` + `/workspace`, `/client/dashboard`, `/client/reset-password` |
| **Recovery Email Template** | Local Mailpit verification | N/A | Hosted `xmcakbwypqgccwrghjqd` updated from [recovery.html](../../supabase/templates/recovery.html) (`subject: "Reset Your ALGOTECH Password"`) |
| **Brevo SMTP / API** | Disabled (Mailpit captures mail) | `OUTBOUND_COMMUNICATIONS_PAUSED=true` | `smtp-relay.brevo.com:587` (`ALGOTECH`, `chetanaagle2007@gmail.com`), paused initially |
| **Razorpay Keys** | Local unit/mock tests only | **UNSET** (retire `algotech-razorpay-webhook-preview` & `UDvWQF0J8A6KwC`) | `rzp_live_*` only after approval; fresh `RAZORPAY_WEBHOOK_SECRET`; `RAZORPAY_LIVE_RECOVERY_ENABLED=false` |

**Free-Tier Operational Caveats Accepted on `xmcakbwypqgccwrghjqd` (`$0/mo`):**
- **7-day inactivity auto-pause:** Monitor/keep periodic legitimate health checks or owner logins so the project does not auto-pause.
- **No automated daily backups / PITR:** Run weekly manual encrypted off-device exports via `scripts/omegaPreviewBackup.py` + pre-migration snapshots.
- **Quota limits:** 500 MB database, 1 GB Storage, 5 GB egress/month — review usage monthly.
- **No Supabase Auth leaked-password protection (Pro+ feature):** Enforce 8+ char minimum, strong passwords, and TOTP MFA for admins.
