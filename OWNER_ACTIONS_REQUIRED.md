# ALGOTECH Technologies — Founder / Owner Actions Required

**Updated:** 25 December 2026  
**Founder & Sole Owner:** Chetan Aagle (`chetanaagle2007@gmail.com`)  
**Scope:** Strictly the manual actions, provider logins, approvals, and business/legal confirmations engineering cannot perform autonomously.  
**Guardrails:** Zero new Supabase projects, zero paid upgrades without approval, **`Notesopedia` (`txuyyazekegdiityhcwi`) untouched**, zero live payments/refunds without explicit approval.

---

### Action 1 — Razorpay Login, Ticket `#22458275` & Test-Mode Refund *(P0 — Gate 4)*
- **Account / Service:** Razorpay (Test Mode)
- **Exact Dashboard Location:** `https://dashboard.razorpay.com` → **Support → Ticket `#22458275`** *(25 Dec browser check stopped at `accounts.razorpay.com/auth/` `LOGIN_REQUIRED`)*
- **Reason Required:** Manual login/2FA required; automated refund blocked (`refunds: 0`); **new 25 Dec finding:** auto-settlement `setl_UF0nm40q1oL0nv` (`INR 98.00`, `2026-12-22 13:05:25 IST`) swept Test balance to `INR 0.00`.
- **Exact Action:** Sign in, check Ticket `#22458275` reply (share `setl_UF0nm40q1oL0nv` & `balance: 0` if unresolved), and **only after Razorpay clears the block** authorize **1** full `INR 100.00` Test refund on `pay_UDwYEpkohXXvNC`.
- **Money / Legal / Security:** `$0` (Test Mode) · No legal commitment · Never share passwords/OTPs.
- **Expected Result & Verification:** Real `rfnd_...` ID + live signed `refund.created` / `refund.processed` webhooks reconciled on `ALG-G4TEST-100INR` (`status = 'refunded'`).

### Action 2 — GitHub Security Settings *(P1 — Account Hardening)*
- **Account / Service:** GitHub (`chetanaagle2007-sudo/ALGOTECH`)
- **Exact Dashboard Location:** **Settings → Branches** & **Settings → Code security**
- **Reason Required:** 25 Dec API check found **`main` branch protection = `404` (unprotected)** and **Dependabot alerts = `403` (disabled)**.
- **Exact Action:** Enable branch protection on `main` (require `CI` status check, block force-push/deletion) and enable **Dependabot alerts** + **Secret scanning** (free on public repos / GitHub settings).
- **Money / Legal / Security:** `$0` · Prevents accidental overwrites or leaked secrets.
- **Expected Result & Verification:** `gh api .../branches/main/protection` returns `200`; Dependabot alerts enabled.

### Action 3 — Brevo Key Scope & Sender Verification *(P0 — Gate 5)*
- **Account / Service:** Brevo
- **Exact Dashboard Location:** **Brevo Dashboard → Senders & IPs** and **SMTP & API**
- **Reason Required:** 25 Dec API check of `.dev.vars` `BREVO_API_KEY` returned **`403 Forbidden`** on `/v3/account` & `/v3/senders` (confirm key scope/IP allowlist and active sender).
- **Exact Action:** Confirm active no-cost sender (`chetanaagle2007@gmail.com` / `*.brevosend.com` note) and approve 1 controlled inbox test for Production alignment.
- **Money / Legal / Security:** `$0/mo` Free tier (`300/day`) · No secret pasted in chat.
- **Expected Result & Verification:** 1 test email arrives cleanly with aligned sender info.

### Action 4 — Approval A: Post-Refund Off-Device Encrypted Backup *(P0 — Gate 7)*
- **Account / Service:** Off-device private cloud / encrypted drive + password manager
- **Exact Action:** After Action 1 closes, escrow passphrase separately, upload the fresh encrypted `.tar.gz.age` snapshot of `xmcakbwypqgccwrghjqd`, download back once, verify SHA-256 via `scripts/omegaPreviewBackup.py verify`, and record written **`Approval A`**.
- **Money / Legal / Security:** `$0` · Protects against Free-tier lack of automated daily backups.

### Action 5 — Approval B: Preservation-First DB Cutover & Preview Isolation *(P0 — Gate 5)*
- **Account / Service:** Supabase (`xmcakbwypqgccwrghjqd`), Cloudflare Pages (`Preview`), Worker `algotech-razorpay-webhook-preview`, Razorpay Test webhook `UDvWQF0J8A6KwC`
- **Exact Action:** Issue written **`Approval B`** to: (a) apply `0028_production_test_data_segregation.sql`, (b) run `pre_production_preservation_cutover_preview_only.sql` (`ROLLBACK;` → `COMMIT;`, zero financial/audit deletions), (c) choose **segregate vs. delete** for demo enquiry `ec66910a`, (d) unbind ALL `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` env vars from **Cloudflare Pages Preview**, (e) retire Test Worker & webhook `UDvWQF0J8A6KwC`, and (f) remove Preview URLs from `xmcakbwypqgccwrghjqd` Auth redirects.
- **Money / Legal / Security:** `$0/mo` · **`Notesopedia` untouched** · Guarantees Preview cannot access Production data.

### Action 6 — Production Env Vars, Razorpay Live Mode, `billing_settings` & Legal Sign-Off *(P0 — Gate 5)*
- **Locations:**
  - **Razorpay Live Mode:** Confirm website approval for `https://algotech-website.pages.dev`, generate `rzp_live_` keys, register **1** Live webhook (`POST https://algotech-website.pages.dev/api/webhooks/razorpay`, 7 events, fresh secret).
  - **Cloudflare Pages → `algotech-website` → Variables & Secrets → Production:** Populate `VITE_SITE_URL`, `VITE_SUPABASE_*`, `VITE_PUBLIC_CONTACT_EMAIL=chetanaagle2007@gmail.com`, `VITE_PUBLIC_CONTACT_EMAIL_APPROVED=true`, `SUPABASE_*`, `PUBLIC_PORTAL_URL`, `BREVO_API_KEY`, `CONTACT_*`, `RAZORPAY_KEY_ID`/`_SECRET` (`rzp_live_*`), fresh `ENQUIRY_RATE_LIMIT_SECRET`, fresh `RAZORPAY_WEBHOOK_SECRET`, `OUTBOUND_COMMUNICATIONS_PAUSED=true`, 3 dispatch flags `false`, `RAZORPAY_LIVE_RECOVERY_ENABLED=false`.
  - **Admin → Settings:** Save `business_display_name = "ALGOTECH Technologies"`, `support_email = "chetanaagle2007@gmail.com"`, blank GST fields, `0` tax.
  - **Non-Admin Google Spot-Check:** Attempt sign-in on `/admin/login` with a non-admin Google account → confirm `403`.
  - **Legal/Tax Sign-Off:** Approve [docs/project-omega/26_COMMERCIAL_LEGAL_OWNER_REVIEW.md](docs/project-omega/26_COMMERCIAL_LEGAL_OWNER_REVIEW.md) & `AI_AUTOMATION_OWNER_DRAFT.md` (address, grievance contact, effective dates, GST posture).
  - **Free-Tier Continuity:** Calendar reminder to keep `xmcakbwypqgccwrghjqd` active (<7-day gap) & take weekly manual encrypted backups.
- **Money / Legal / Security:** `$0/mo` fixed (Razorpay ~`2% + GST` only on live client payments; **no live smoke transaction without separate approval** of `INR 10.00` plan in [RAZORPAY_PAYMENT_VERIFICATION.md](docs/launch/RAZORPAY_PAYMENT_VERIFICATION.md)).

### Action 7 — Approval C (`GO`) & Public Launch *(P0 — Gate 8/9/10)*
- **Exact Action:** Approve the exact `preview/algotech-platform` SHA for non-destructive merge to `main` (see [PRODUCTION_DEPLOYMENT_PLAN.md](docs/launch/PRODUCTION_DEPLOYMENT_PLAN.md)), authorize staged outbound un-pause after smoke checks pass, and approve final Production screenshots & LinkedIn announcement ([LINKEDIN_LAUNCH_PACKAGE.md](LINKEDIN_LAUNCH_PACKAGE.md)).
- **Optional Non-Blocking Hygiene:** Remove obsolete Cloudflare Zero Trust Bypass app; archive/delete untracked workspace `.bak`/audit text files.
