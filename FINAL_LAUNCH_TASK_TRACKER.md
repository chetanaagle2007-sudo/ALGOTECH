# ALGOTECH Technologies — Final Launch Task Tracker

**Date:** 25 December 2026  
**Candidate:** `preview/algotech-platform` @ `0778ff1e2ff31e90e786f8e0a0494c69984d192d`  
**Live Production:** `main` @ `8fc35c554a51aed2b5efe34b21aa2727d985843a` (public-only)  
**Target Architecture:** Zero-additional-cost (`$0/mo` fixed) conversion of `xmcakbwypqgccwrghjqd` ([30_XMC_PRODUCTION_CONVERSION_PLAN.md](docs/project-omega/30_XMC_PRODUCTION_CONVERSION_PLAN.md))

---

## P0 — Mandatory Launch Blockers (Must Complete Before Commercial `GO`)

| ID | Task | Owner | Dependency | Status (25 Dec 2026) | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| **T-01** | Resolve **Razorpay Support Ticket `#22458275`** for `pay_UDwYEpkohXXvNC` (note new 25 Dec finding: auto-settled `setl_UF0nm40q1oL0nv` `INR 98.00` on `2026-12-22 13:05:25 IST`, Test `balance: 0`). | **Provider / Owner** | None | **BLOCKED — PROVIDER** | Written provider resolution explaining refund path / cleared block on `pay_UDwYEpkohXXvNC`. |
| **T-02** | Execute **exactly one** full `INR 100.00` Test Mode refund on `pay_UDwYEpkohXXvNC` and reconcile signed webhooks. | **Owner + Eng** | `T-01` | **PENDING** | Real `rfnd_...` ID; live signed `refund.created` / `refund.processed` stored in `public.payment_events`; `ALG-G4TEST-100INR` status = `refunded`, `paid_minor = 0`, `refunded_minor = 10000`. |
| **T-03** | **Approval A:** Capture fresh post-refund snapshot of `xmcakbwypqgccwrghjqd`, encrypt via `scripts/omegaPreviewBackup.py encrypt`, escrow passphrase separately, upload to approved off-device store, retrieve & `verify`. | **Owner + Eng** | `T-02` | **PENDING** | Retrieved `.tar.gz.age` SHA-256 matches receipt & passes `verify`. |
| **T-04** | **Approval B — Database Cutover:** Apply reviewed migration `0028_production_test_data_segregation.sql` and run `pre_production_preservation_cutover_preview_only.sql` (`ROLLBACK;` dry-run → `COMMIT;`), plus explicit disposition (**segregate vs. delete**) for demo enquiry `ec66910a`. | **Owner + Eng** | `T-03` | **PENDING** | `28/28` migrations applied; `34/34` forced RLS; `3/3` QA accounts banned; `payment_email_outbox` cleared (`0` synthetic queued); `invoices=3`, `payments=1`, `payment_events=5+`, `admin_audit_logs=6` preserved intact; `admin_operational_overview()` returns `0` / `{}` before live traffic. |
| **T-05** | **Approval B — Preview Isolation Cutover:** Unbind all `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` env vars from **Cloudflare Pages Preview**, retire Worker `algotech-razorpay-webhook-preview` & Razorpay Test webhook `UDvWQF0J8A6KwC`, and remove Preview URLs from `xmcakbwypqgccwrghjqd` Auth redirects. | **Owner + Eng** | `T-02`, `T-03` | **PENDING** | Preview APIs fail closed (`503`); Test Worker deleted/disabled; only Production Auth redirects remain (`/client/dashboard`, `/client/reset-password`, `/workspace`); `Notesopedia` untouched. |
| **T-06** | Configure **Brevo Production no-cost sender** aligned with `algotech-website.pages.dev` & `chetanaagle2007@gmail.com` and run 1 controlled inbox delivery test. | **Owner** | None (parallel) | **PENDING** | Verified sender accepted by Brevo; clean SPF/DKIM envelope behavior understood (`*.brevosend.com` caveat noted). |
| **T-07** | Verify **Razorpay Live Mode** merchant/website approval for `https://algotech-website.pages.dev`, generate `rzp_live_` keys, and register **one** Live webhook (`POST /api/webhooks/razorpay`, 7 events) with fresh Production signing secret. | **Owner** | `T-01` (clearance) | **PENDING** | Active Live webhook for all 7 events; Live keys stored strictly in Cloudflare Pages **Production** (never Preview/Git). |
| **T-08** | Populate **Cloudflare Pages Production** env vars & rotated secrets (`VITE_SITE_URL`, `VITE_SUPABASE_*`, `VITE_PUBLIC_CONTACT_EMAIL=chetanaagle2007@gmail.com`, `VITE_PUBLIC_CONTACT_EMAIL_APPROVED=true`, `SUPABASE_*`, `PUBLIC_PORTAL_URL`, `BREVO_API_KEY`, `CONTACT_*`, fresh `ENQUIRY_RATE_LIMIT_SECRET`, `RAZORPAY_*`, fresh `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_LIVE_RECOVERY_ENABLED=false`, staged pause flags initially paused). | **Owner** | `T-05`, `T-06`, `T-07` | **PENDING** | Production env strictly isolated from Preview; `OUTBOUND_COMMUNICATIONS_PAUSED=true` & 3 dispatch flags `false` for initial deploy. |
| **T-09** | Update **`public.billing_settings`** via **Admin → Settings** (`ALGOTECH Technologies`, `support_email: chetanaagle2007@gmail.com`, blank GST fields, `0` tax rate) and verify draft PDF rendering. | **Owner** | `T-04` | **PENDING** | Draft PDF shows `ALGOTECH Technologies`, zero GST ID, zero tax, and `chetanaagle2007@gmail.com`. |
| **T-10** | Complete **written legal & AI-draft sign-off** ([26_COMMERCIAL_LEGAL_OWNER_REVIEW.md](docs/project-omega/26_COMMERCIAL_LEGAL_OWNER_REVIEW.md), `AI_AUTOMATION_OWNER_DRAFT.md`, business/grievance correspondence details, effective dates). | **Owner (with adviser)** | None (parallel) | **PENDING** | Written approval logged before accepting live commercial engagements. |
| **T-11** | **Non-destructive `main` Promotion & Cutover (`Approval C`):** Prepare release merge preserving 100% of commercial `preview/algotech-platform` code (never letting public-only `8fc35c5` delete `functions/api/submit.ts`, `src/lib/*`, or forms), obtain explicit founder `GO` naming SHA, merge to `main`, and deploy Production. | **Eng + Owner** | `T-04`–`T-10` | **PENDING** | Rollback anchor retained (`8fc35c5` / `aaa7e129-5609-403e-98ff-9b6c93121764`); CI passes on `main`; Cloudflare Pages deploys full commercial build to `https://algotech-website.pages.dev`. |

---

## P1 — Pre-Launch Verification & Operational Readiness

| ID | Task | Owner | Dependency | Status (25 Dec 2026) | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| **T-12** | Start Docker Desktop and re-run local isolated Postgres verification (`0028` migration, `reconcile_razorpay_event` `11/11`, `pre_production_preservation_cutover_preview_only.sql` dry-run, Mailpit recovery E2E) if any code or SQL changes prior to `T-04`. | **Eng** | Docker Desktop running | **DEFERRED (Docker stopped 25 Dec)** | Clean local pass recorded prior to hosted `COMMIT;`. |
| **T-13** | Perform **1 owner spot-check** signing in via `/admin/login` with a **non-admin Google account**. | **Owner** | None (parallel) | **PENDING** | Receives **403 — Administrator Access Required** with **Sign Out & Switch Account**; zero admin API data leaked. |
| **T-14** | Run **Post-Deployment Production Smoke Suite**: `node scripts/omegaReleaseSmoke.mjs production`, verify `200` on public/portal routes, commercial HSTS/CSP, `noindex, nofollow` + `private, no-store` on `/client/*` & `/admin/*`, fail-closed API guards (`401`/`405`), and zero synthetic records in default admin dashboard. | **Eng** | `T-11` | **PENDING** | All smoke checks PASS on `https://algotech-website.pages.dev`. |
| **T-15** | Establish **Free-Tier Continuity Procedure** for `xmcakbwypqgccwrghjqd` (7-day auto-pause keepalive cadence + weekly manual encrypted off-device backup schedule + restore drill cadence). | **Owner + Eng** | `T-03` | **PENDING** | Documented owner calendar reminder / approved low-frequency health check; zero risk of silent client portal pause. |
| **T-16** | Verify **1 real controlled client onboarding & enquiry workflow** after staged un-pause (`OUTBOUND_COMMUNICATIONS_PAUSED=false`, dispatch flags enabled one by one). | **Owner + Eng** | `T-14` | **PENDING** | Real enquiry persists & notifies; invite creates `user_roles = 'client'`; client sees only own records. |

---

## P2 — Launch Announcement & Post-Launch Hygiene

| ID | Task | Owner | Dependency | Status (25 Dec 2026) | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| **T-17** | Capture real **Production screenshots** (replacing Preview/synthetic QA screenshots) with zero sensitive data visible. | **Eng / Owner** | `T-14` | **PENDING** | Clean desktop & mobile screenshots captured from live `https://algotech-website.pages.dev`. |
| **T-18** | Approve and publish **LinkedIn commercial launch announcement**. | **Owner** | `T-16`, `T-17` | **PENDING** | Explicit founder sign-off; no premature announcement. |
| **T-19** | Clean up obsolete **Cloudflare Zero Trust Bypass application** created during earlier Gate 4 testing (verify identity first). | **Owner** | `T-05` | **PENDING** | Only active intended Access policies remain. |
| **T-20** | Clean up / archive **untracked local audit/backup leftovers** in workspace root (`ALGOTECH_PHASE3_*.txt`, `ALGOTECH_RELEASE_EVIDENCE/`, 5 `*.bak` files, `supabase/.temp/`). | **Eng / Owner** | None | **PENDING** | Clean `git status` after confirming nothing inside `.bak` files is needed. |
| **T-21** | *(Optional — Future Paid Approval)* Purchase custom domain (`~$10–$15/yr`) for `@algotech...` Brevo SPF/DKIM/DMARC domain authentication and branded URL, and evaluate Supabase Pro (`$25/mo`) once revenue/SLA justifies automated PITR & no auto-pause. | **Owner** | Revenue / SLA trigger | **OPTIONAL** | Explicitly approved before any expenditure. |

---

## Completed Engineering Tasks (Verified Baseline on `0778ff1`)

- [x] **E-01:** `tsc -b` (`exit 0`), `eslint .` (`exit 0`), `npm test` (`87/87 PASS`), `npm run build` (`1.26s`), `npm run test:static` (`20` public + `25` private shells), `npm audit` (`0` vulnerabilities) — **re-verified 25 Dec 2026**.
- [x] **E-02:** Headless Chrome responsive & interactive QA (`26` public/auth + `19` portal scenarios × `9` widths `320–1920px` = `405/405`, `22/22` interactions, `0` findings) — **re-verified 25 Dec 2026**.
- [x] **E-03:** Codebase placeholder/TODO/mock scan (`0` defects in `src/` & `functions/`), `public/_headers`, `scripts/publicBuildEnv.ts` verification — **re-verified 25 Dec 2026**.
- [x] **E-04:** Live read-only checks on Production (`8fc35c5`), Preview (`0778ff1` / `302` Access), Webhook Worker (`401`/`404`), hosted Supabase `xmcakbwypqgccwrghjqd` (`27` migs, `33/33` forced RLS, `Notesopedia` healthy & untouched), and Razorpay Test Mode (`pay_UDwYEpkohXXvNC`, `setl_UF0nm40q1oL0nv`, `balance: 0`, `refunds: 0`) — **verified 25 Dec 2026**.
- [x] **E-05:** Forward-only migration `0028_production_test_data_segregation.sql`, API segregation layer across 9 endpoints, and `11/11` non-admin Google `403` regression tests committed on `0778ff1` *(local PG apply verified 20 Dec; awaiting hosted apply in `T-04`)*.
- [x] **E-06:** `RAZORPAY_LIVE_RECOVERY_ENABLED=false` guard, safe transactional email CTA sanitizer, hosted `supabase/templates/recovery.html`, and Google Sign-In on both Client & Admin login pages.
