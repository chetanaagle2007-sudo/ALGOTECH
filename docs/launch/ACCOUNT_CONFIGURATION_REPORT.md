# Account & Infrastructure Configuration Report

**Updated:** 25 December 2026 *(Mission 03 Final Configuration & Verification)*  
**Isolation Posture:** `cloudflare_cloudflare` MCP, `supabase_mcp`, and both `VS Designs` client browser dashboards remain **HARD-BLOCKED** and untouched. All verified operations used authorized ALGOTECH CLI / Razorpay `TVphy662FfnKUH` channels exclusively.

---

## 1. Account & Channel Isolation Matrix (Verified 25 Dec 2026)

| Service / Channel | Identity | Target / ID | Status |
| --- | --- | --- | --- |
| **GitHub CLI (`gh`)** | `chetanaagle2007-sudo` | `chetanaagle2007-sudo/ALGOTECH` (`public`) | **AUTHORIZED — CONFIGURED** |
| **Cloudflare CLI (`wrangler`)** | `chetanaagle2007@gmail.com` | `b830451d217b6b03cfb214db75b8606e` → Pages **`algotech-website`** | **AUTHORIZED — READ-ONLY** |
| **Supabase CLI (`npx supabase`)** | ALGOTECH session | Org **`ALGOTECH`** (`pipbxaxsdpbhuhdfesdd`) → **`xmcakbwypqgccwrghjqd`** | **AUTHORIZED — READ-ONLY** |
| **Local Env Files** | `chetanaagle2007@gmail.com` | `xmcakbwypqgccwrghjqd.supabase.co`, `rzp_test_*`, outbound paused | **AUTHORIZED** |
| **Razorpay Browser** | `Chetan Aagle` (`Chetan Namdeo Agale`) | Merchant **`TVphy662FfnKUH`** (`acc_TVphy662FfnKUH`) | **AUTHORIZED — READ-ONLY** |
| **Cloudflare / Supabase MCPs** | `vsdesigns.classes@gmail.com` | `VS Designs` client account / org `jberqdvzygdbknhdnebd` | **HARD-BLOCKED — UNTOUCHED** |
| **Cloudflare / Supabase Browsers** | `vsdesigns.classes@gmail.com` | `92ab2137b9789286d229c0bf735da483` / `jberqdvzygdbknhdnebd` | **HARD-BLOCKED — UNTOUCHED** |

*(Protected projects untouched: `VS Intelligence`, `VS Designs`, `Notesopedia` `txuyyazekegdiityhcwi`, `Aarya Messenger`.)*

---

## 2. Mission 03 Completed Configurations & Resolved Findings

### GitHub Security (`chetanaagle2007-sudo/ALGOTECH`, `$0/mo` — `Configured & Verified`)
- **Vulnerability alerts:** **`Enabled`** (`PUT /vulnerability-alerts` → `204`, verified `204`).
- **Dependabot automated security fixes:** **`Enabled`** (`PUT /automated-security-fixes` → `204`).
- **Dependabot config:** Added [`.github/dependabot.yml`](../../.github/dependabot.yml) (weekly `npm` & `github-actions` updates, `Asia/Kolkata`, grouped minor/patch).
- **Secret scanning & push protection:** **`Enabled`**.
- **`main` branch protection:** **`Enabled`** (`strict: true`, required check **`Typecheck, Lint, Test & Build`**, `allow_force_pushes: false`, `allow_deletions: false`, `enforce_admins: false` preserving sole-founder release/recovery access).
- *Note:* Free/public-repo plan supports all controls above; `secret_scanning_validity_checks` & `secret_scanning_non_provider_patterns` remain `disabled` (optional/plan-dependent — no paid upgrade required).

### Brevo Email (`$0/mo` Free Tier — **`403` Root Cause RESOLVED**)
- **Verified 25 Dec 2026 (zero emails sent):**
  - `GET /v3/smtp/statistics/aggregatedReport` → **`HTTP 200 OK`** (`requests: 8, delivered: 8, hardBounces: 0, softBounces: 0, spamReports: 0, blocked: 0, error: 0`, range `2026-09-26|2026-12-25`).
  - `GET /v3/smtp/statistics/events?limit=3` → **`HTTP 200 OK`** (latest event `2026-12-19T23:30:26+05:30`, `"Reset Your ALGOTECH Password"`, `from: chetanaagle2007@12984566.brevosend.com`).
  - `/v3/account`, `/v3/senders`, and `/v3/transactionalSMS` return `403 permission_denied` because the `.dev.vars` key is **least-privilege scoped to transactional email only** (expected & healthy — **NOT a broken key**).
- *Pending before Production un-pause:* Confirm sender display in Brevo Dashboard (`*.brevosend.com` envelope caveat on `@gmail.com`) and do NOT release historical queued rows (`ec66910a`, `48ac684f`).

### Razorpay Website Approval Form (`TVphy662FfnKUH`, Live Mode — `Inspected Read-Only, Not Submitted`)
- **Review Timeline:** **`24–48 hours`**. **Required Category:** `"It And Software"`.
- **Form Fields (`Submit details for verification`):**
  1. `Where do you want to accept payments?` → `Website` (default) / `App`
  2. `Add your website link` → `https://algotech-website.pages.dev`
  3. `Does your website require users to login to complete a payment?` → `Yes` / `No` *(if `Yes`, requires test reviewer username/email + password)*
  4. **No dropdowns, no declaration checkboxes, and no separate policy URL inputs** — Razorpay reviews policy pages directly on the submitted URL.
- **Two Critical Pre-Submission Checks Flagged for Founder:**
  1. **Business Name vs. Display Name (Verified Read-Only 25 Dec 2026):**
     - **Account Details `Display Name`** (`--`) has an independent `Edit` button, **but** is **internal to the Razorpay dashboard only**.
     - **Business Details `Business Name` (Legal)** = **`Chetan Namdeo Agale`** (locked PAN/KYC).
     - **Business Details `Brand Name` (Customer-Facing)** = **`Chetan Namdeo Agale`** (locked on Business details; styling via **Checkout Styling → Brand Name and Logo**).
     - Therefore, keep KYC untouched and add the accurate proprietor legal-name disclosure (`Chetan Namdeo Agale`, trade name `ALGOTECH Technologies`, publicly styled `Chetan Aagle`) across site policies & footer before submitting.
  2. **Login-Required Checkout Mismatch:** Commercial portal requires login (`/client/login` → `/client/invoices`), whereas live `8fc35c5` currently returns `404` for `/client/login`. Use **Recommended Option 3 (Limited Staged Production Review with Live keys unset `503` + 1 restricted `client` reviewer account)** upon separate approval.

### Cloudflare Pages `algotech-website` Secret Inventory *(Verified via `wrangler pages secret list`, Names Only, 25 Dec 2026)*
- **Production Secrets Currently Present:** `CONTACT_RECIPIENT_EMAIL`, `CONTACT_SENDER_EMAIL`, `ENQUIRY_RATE_LIMIT_SECRET`, **`RESEND_API_KEY` (legacy!)**.
- **Production Secrets Missing (Must Set at Cutover):** `BREVO_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` *(plus plaintext vars `VITE_SUPABASE_*`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `PUBLIC_PORTAL_URL`, `VITE_PUBLIC_CONTACT_EMAIL`, `VITE_PUBLIC_CONTACT_EMAIL_APPROVED`, outbound pause flags, `RAZORPAY_LIVE_RECOVERY_ENABLED=false`)*.
- **Preview Secrets Currently Present:** `BREVO_API_KEY`, `ENQUIRY_RATE_LIMIT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` *(unbind at `Approval B`)*.

### Docker & Local Database (`Recovered & Verified 25 Dec 2026`)
- Docker Desktop **started automatically** (`SERVER=29.10.1` in `3s`). `supabase_db_algotech-isolated-testing` (`PG_READY_AT=4s`) and `supabase_inbucket_algotech-isolated-testing` (**`MAILPIT_HTTP=200`**) are **UP & healthy**. Unrelated `vsi-*` containers preserved untouched.
- Fresh isolated scratch restore (`algotech_m5_drill_20261225`, dropped cleanly): `SCHEMA_RESTORE_EXIT=0`, `DATA_RESTORE_EXIT=0`, **`MIG_0028_EXIT=0`**, `PLATFORM_EXIT=0`, `PAYMENT_EXIT=0`, **`34/34 forced_rls`**. *(Note: `linterHardening.sql` & `cutover` dry-run require `roles.sql` + `auth` schema rows loaded into bare scratch DB — 20 Dec full-dump drill remains valid evidence.)*

### Cloudflare Preview Worker (`algotech-razorpay-webhook-preview`)
- Verified via `curl.exe` on 25 Dec: unsigned `POST /api/webhooks/razorpay` → **`HTTP 401`** (earlier Python `urllib` `403` was default User-Agent bot filter).
