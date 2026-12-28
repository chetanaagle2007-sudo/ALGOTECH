# ALGOTECH Technologies — Production Blockers Register

**Date:** 25 December 2026  
**Candidate:** `preview/algotech-platform` @ `0778ff1e2ff31e90e786f8e0a0494c69984d192d`  
**Decision:** **`NO-GO`** (`8` hard P0 blockers + `1` P1 operational continuity risk)

---

## Hard Launch Blockers (`B1`–`B9`)

### `B1` — Razorpay Test-Mode Refund Unverified *(P0 · External Provider / Owner)*
- **25 Dec 2026 Verified Evidence:**
  - `order_UDw38IFbcLBhY0`: `status: "paid"`, `amount: 10000`, `amount_paid: 10000`, `amount_due: 0`.
  - `pay_UDwYEpkohXXvNC`: `status: "captured"`, `captured: true`, `amount: 10000`, `amount_refunded: 0`, `fee: 200`, `tax: 0`.
  - **`GET /v1/payments/pay_UDwYEpkohXXvNC/refunds`:** **`count: 0`, `items: []`**.
  - **NEW 25 Dec Finding — Settlement & Zero Balance:** `GET /v1/settlements` now returns **`count: 1`** (`setl_UF0nm40q1oL0nv`, `amount: 9800`, `status: "processed"`, `created_at: 1797924925` = **`2026-12-22T07:35:25Z` / `13:05:25 IST`**). `GET /v1/balance` returns **`balance: 0`** (`credits: 0`, `refund_credits: 0`, `locked_balance: 0`).
  - Support Ticket **`#22458275`** (expected response: 22 Dec 2026, 13:28 IST) remains unclosed in platform evidence. Prior API & Dashboard refund attempts returned `HTTP 400 BAD_REQUEST_ERROR: "invalid request sent"`.
- **Risk if Bypassed:** Live customers could face failed/unreconciled refunds with no real provider-signed `refund.created` / `refund.processed` webhook validation.
- **Exact Resolution Criteria:** Inspect Razorpay's response to Ticket `#22458275`; once provider clears the refund restriction (and explains handling for settled Test balance `0`), execute **one** full `INR 100.00` refund, confirm real `rfnd_...` ID + live signed webhooks reconciled to `ALG-G4TEST-100INR` (`status = 'refunded'`, `paid_minor = 0`, `refunded_minor = 10000`). Do **not** blindly retry rejected refunds.

### `B2` — Post-Refund Off-Device Encrypted Backup Missing (`Approval A`) *(P0 · Owner)*
- **25 Dec 2026 Verified Evidence:** Local snapshot `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441` exists on disk (all 6 files verified; `pyrage==1.3.0` drill & scratch restore passed 20 Dec). **No post-refund `.tar.gz.age` off-device archive** has been generated or verified yet.
- **Risk if Bypassed:** Free-tier Supabase provides **no automated daily backups or PITR**; executing Production conversion without an escrowed off-device copy leaves single-device loss exposure.
- **Exact Resolution Criteria:** After `B1` closes, export fresh `xmcakbwypqgccwrghjqd` dump, encrypt via `scripts/omegaPreviewBackup.py encrypt`, escrow passphrase separately in a password manager, place `.tar.gz.age` in approved off-device storage, retrieve it, and pass `verify` with matching SHA-256.

### `B3` — Conversion Cutover (`0028`), Synthetic Outbox & Preview Unbinding (`Approval B`) *(P0 · Owner / Eng)*
- **25 Dec 2026 Verified Evidence:** On live hosted `xmcakbwypqgccwrghjqd`:
  - Migrations applied: **`27`** (`max_mig: "0027"`); **`0028_production_test_data_segregation.sql` is NOT applied**.
  - `auth.users`: **`4` total, `0` banned** (3 synthetic `@algotech-qa.invalid` accounts remain unbanned).
  - `public.enquiry_email_outbox`: **`1` unsent row** (`ec66910a-d225-4d23-b7aa-ae5538caaf87`, `accepted_at: null`, `attempts: 0`).
  - `public.payment_email_outbox`: **`1` unsent row** (`48ac684f-0280-414e-bdb1-1a2da9045e04`, `delivered_at: null`, `attempts: 0`).
  - Preview webhook Worker `algotech-razorpay-webhook-preview` is still live (`401` on unsigned POST) and Cloudflare Preview still points at `xmcakbwypqgccwrghjqd`.
- **Risk if Bypassed:** Test Mode invoices (`ALG-DRAFT-5D071E`, `ALG-2026-B2BC37`, `ALG-G4TEST-100INR`), QA accounts, and queued outbox rows would contaminate live admin revenue/counters and email synthetic recipients once outbound flags turn on; Preview deployments would retain access to Production data.
- **Exact Resolution Criteria:** Owner grants written `Approval B` (plus explicit **segregate/suppress vs. delete** choice for demo enquiry `ec66910a`); apply `0028`, run `pre_production_preservation_cutover_preview_only.sql` (`ROLLBACK;` → `COMMIT;`, zero financial/audit records deleted, `5/5` immutability triggers enabled), unbind all `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` Preview env vars, retire Preview Worker & webhook `UDvWQF0J8A6KwC`, and remove Preview URLs from `xmcakbwypqgccwrghjqd` Auth redirects.

### `B4` — Cloudflare Pages Production Env Vars & Secret Rotation Unconfigured *(P0 · Owner)*
- **25 Dec 2026 Verified Evidence:** Live Production currently serves static public-only `8fc35c5` (`connect-src 'none'`; `/api/health` → `404`). Production env vars for the full commercial platform have not yet been populated/rotated.
- **Risk if Bypassed:** APIs fail closed (`503`), portal login/auth breaks, or reused Preview secrets weaken isolation.
- **Exact Resolution Criteria:** Populate Production-scoped Cloudflare Pages variables (`VITE_SITE_URL`, `VITE_SUPABASE_*`, `VITE_PUBLIC_CONTACT_EMAIL=chetanaagle2007@gmail.com`, `VITE_PUBLIC_CONTACT_EMAIL_APPROVED=true`, `SUPABASE_*`, `PUBLIC_PORTAL_URL`, `BREVO_API_KEY`, `CONTACT_*`, **fresh** `ENQUIRY_RATE_LIMIT_SECRET`, **fresh** `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_LIVE_RECOVERY_ENABLED=false`, and initial pause flags `OUTBOUND_COMMUNICATIONS_PAUSED=true` + 3 dispatch flags `false`).

### `B5` — Razorpay Live Mode Clearance, Keys & Production Webhook Missing *(P0 · Owner)*
- **25 Dec 2026 Verified Evidence:** Only `rzp_test_` credentials are configured locally/Preview; Live webhook registration and website clearance confirmation on `https://algotech-website.pages.dev` are not complete.
- **Risk if Bypassed:** Live checkout cannot accept real payments or verify webhooks fail-closed.
- **Exact Resolution Criteria:** Confirm Razorpay Live Mode website/merchant clearance for `https://algotech-website.pages.dev`, provision `rzp_live_` keys strictly in Production env, and register **one** Live webhook (`POST /api/webhooks/razorpay`, 7 events) with fresh signing secret. Keep `RAZORPAY_LIVE_RECOVERY_ENABLED=false` initially.

### `B6` — Brevo Production No-Cost Sender Verification Pending *(P0 · Owner)*
- **25 Dec 2026 Verified Evidence:** Gate 3 proved Brevo API delivery on 19 Dec (`2/2` test emails), and `supabase/templates/recovery.html` was pushed on 20 Dec, but final Production sender alignment using `chetanaagle2007@gmail.com` / `algotech-website.pages.dev` (without purchasing a custom domain) is still pending owner check.
- **Risk if Bypassed:** Transactional enquiries, receipts, invites, or password resets may land in spam or be rejected by Brevo.
- **Exact Resolution Criteria:** Confirm Brevo-supported no-cost sender with 1 controlled inbox test (noting `@gmail.com` rewrites envelope to `*.brevosend.com` until a custom domain with SPF/DKIM/DMARC is adopted).

### `B7` — `billing_settings` Incomplete & Legal / AI Draft Sign-Off Open *(P0 · Owner)*
- **25 Dec 2026 Verified Evidence:** Live hosted `public.billing_settings` (`id = 'default'`) on 25 Dec shows:
  - `business_display_name: "ALGOTECH"` *(needs `"ALGOTECH Technologies"`)*
  - `support_email: ""` *(needs `"chetanaagle2007@gmail.com"`)*
  - `tax_registration_label: ""`, `tax_registration_id: ""`, `default_tax_rate_bps: 0` *(correct for unregistered Individual)*
  - Written founder sign-off on [26_COMMERCIAL_LEGAL_OWNER_REVIEW.md](docs/project-omega/26_COMMERCIAL_LEGAL_OWNER_REVIEW.md) and `AI_AUTOMATION_OWNER_DRAFT.md` remains open (including publishable correspondence address, grievance contact designation, effective dates, and tax-adviser confirmation).
- **Risk if Bypassed:** Generated invoices omit legal display name/contact email, and commercial policies lack explicit owner sign-off.
- **Exact Resolution Criteria:** Save billing fields via **Admin → Settings**, verify 1 draft PDF, and record written sign-off on legal/AI policy docs.

### `B8` — Divergent `origin/main` (`8fc35c5`) & Pending Promotion `Approval C` *(P0 · Eng / Owner)*
- **25 Dec 2026 Verified Evidence:** `origin/main` (`8fc35c5`) is **1 commit ahead** and `origin/preview/algotech-platform` (`0778ff1`) is **16 commits ahead** (`283 files changed, 34524 insertions(+), 1926 deletions(-)`). Specifically, `8fc35c5` **deleted** `functions/api/submit.ts`, `functions/api/emailTemplates.ts`, `src/lib/submissions.ts`, `src/lib/validation.ts`, `src/components/forms/*`, and `tests/emailDelivery.test.ts` for the isolated public-only release.
- **Risk if Bypassed:** A careless merge could drop commercial backend/form files or expose an incomplete launch before Gates 4–5 close.
- **Exact Resolution Criteria:** After `B1`–`B7` pass, prepare a non-destructive merge keeping `preview/algotech-platform`'s full commercial tree (retaining rollback anchor `8fc35c5` / `aaa7e129-5609-403e-98ff-9b6c93121764`), receive explicit written founder `GO` (`Approval C`) naming the exact SHA, deploy Production, and pass `node scripts/omegaReleaseSmoke.mjs production`.

### `B9` — Supabase Free-Tier 7-Day Inactivity Auto-Pause & Backup Gap *(P1 · Operational Risk)*
- **25 Dec 2026 Verified Evidence:** `xmcakbwypqgccwrghjqd` is `ACTIVE_HEALTHY` on 25 Dec (5 days since last intensive activity on 20 Dec), actively approaching the **7-day Free-tier inactivity auto-pause threshold**. Free tier also lacks automated daily backups, PITR, and HIBP leaked-password protection.
- **Risk if Bypassed:** Quiet periods between client logins could auto-pause Production Postgres/Auth, taking portals and enquiry submission offline.
- **Exact Resolution Criteria:** Put an operational keepalive cadence (e.g. periodic legitimate owner login / scheduled read-only health check within 7 days) and weekly manual encrypted off-device backups in place before onboarding paying clients — or approve Supabase Pro (`$25/mo`) when revenue warrants it.

---

## Non-Blocking Hygiene & Audit Observations (Not Launch Blockers)

| Item | Severity | Detail |
| --- | --- | --- |
| **Untracked Root Workspace Artifacts** | Low | `ALGOTECH_PHASE3_AUDIT.txt`, `ALGOTECH_PHASE3_SOURCE_REVIEW.txt`, `ALGOTECH_RELEASE_EVIDENCE/`, 5 `*.bak` files, and `supabase/.temp/` sit untracked in `D:\Projects\software-agency`. Leave untouched until intentionally archived; never `git add .` blindly. |
| **Obsolete Cloudflare Access Bypass App** | Low | Earlier Gate 4 test Bypass policy/app can be removed cleanly after verifying its exact identity. |
| **Docker Desktop Stopped During 25 Dec Audit** | Info | Local Docker Postgres/Mailpit suites (`0028`, `reconcile_razorpay_event` `11/11`, `recovery.html` Mailpit E2E) were verified on 20 Dec and not re-run on 25 Dec because Docker Desktop daemon was not running. Start Docker before running any future SQL edits. |
| **`src/data/site.ts` Default Public Email Fallback** | Info | When `VITE_PUBLIC_CONTACT_EMAIL_APPROVED` is omitted, `publicEmail` falls back to `chetanaagle2007@gmail.com`. Setting `VITE_PUBLIC_CONTACT_EMAIL=chetanaagle2007@gmail.com` and `VITE_PUBLIC_CONTACT_EMAIL_APPROVED=true` explicitly on Production is recommended for auditability. |
| **Missing Custom Domain / Brevo Envelope Rewrite** | Low | Without an owned domain, Brevo sends `@gmail.com` via `*.brevosend.com` envelope. Functional at `$0/mo`, but less polished for enterprise clients than SPF/DKIM/DMARC on a custom domain (`~$10–$15/yr`). |
| **Supabase CLI Update Notice** | Info | Installed `v3.0.0` (available `v3.8.0`). No impact on current audit. |
| **1 Owner Google Sign-In Spot-Check** | Low | Unit tests already prove `11/11` `/api/admin/*` return `403` for non-admin Google users; 1 manual browser spot-check on `/admin/login` with a non-admin Google account is still listed in the owner checklist. |
