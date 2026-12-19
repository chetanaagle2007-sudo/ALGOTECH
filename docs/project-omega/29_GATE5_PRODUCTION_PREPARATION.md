# Gate 5 Production Preparation & Architecture Specification

**Date:** 19 December 2026  
**Branch:** `preview/algotech-platform` (Production `main` untouched at `0b191f9741b85388d5ac8b4232ade9176a76ddd6`)  
**Overall Commercial Launch Decision:** **NO-GO** *(Gate 4 is `PARTIAL PASS — External Razorpay Test-Mode Refund Blocked`; Gate 5 owner configuration is pending; Gate 6 approval is open)*

This document covers every independent engineering specification required before **Gate 6 (Production Promotion)**. No paid resources were created, no Live Mode credentials were activated, no existing databases were repurposed, and no Production settings were changed.

---

## 1. Production Environment Isolation Design

Preview and Production must remain strictly isolated across code branch, database, auth, storage, payment keys, webhook secrets, and outbound email controls.

| Layer | Preview (Isolated QA) | Production (Target Gate 5/6) |
| --- | --- | --- |
| **Git Branch** | `preview/algotech-platform` | `main` (promoted via PR only after Gate 6 GO) |
| **Cloudflare Pages URL** | `https://preview-algotech-platform.algotech-website.pages.dev` | `https://algotech-website.pages.dev` (or approved custom domain) |
| **Edge Access Gate** | Cloudflare Access (`302` → `algotech-website-pages.cloudflareaccess.com`) on **all** Preview routes | Public HTTPS site; portal routes protected by Supabase Auth + `user_roles` + RLS |
| **Supabase Project** | `xmcakbwypqgccwrghjqd` (`ap-northeast-1`, PG 17.12) — **do NOT reuse for Production** | **New dedicated Production Supabase project** (never share with Preview or `Notesopedia` `txuyyazekegdiityhcwi`) |
| **Razorpay Mode** | `rzp_test_` keys only; webhook `UDvWQF0J8A6KwC` | `rzp_live_` keys only (after KYC & Gate 4 closure); **separate** Production webhook & signing secret |
| **Webhook Ingress** | Dedicated Worker `algotech-razorpay-webhook-preview` (bypasses Preview Access safely) | Native Pages Function `POST /api/webhooks/razorpay` (Production is not behind Access) |
| **Admin Live Recovery** | Test Mode allowed by default (`rzp_test_`) | `RAZORPAY_LIVE_RECOVERY_ENABLED=false` by default; requires explicit `'true'` + non-preview HTTPS `PUBLIC_PORTAL_URL` |
| **Email & Outbound** | `OUTBOUND_COMMUNICATIONS_PAUSED=true`, all 3 dispatch flags `false`, `@gmail.com` test sender | Custom-domain verified sender (SPF/DKIM/DMARC); staged un-pause only at Gate 6 |
| **Secrets** | Distinct Preview-only `RAZORPAY_WEBHOOK_SECRET`, `ENQUIRY_RATE_LIMIT_SECRET`, Supabase keys | Distinct Production-only secrets stored encrypted in Cloudflare Pages Production env vars |

> **Hard Isolation Rule:** Never bind Preview variables to Production, never reuse `xmcakbwypqgccwrghjqd` for live client billing, and never touch or repurpose `Notesopedia` (`txuyyazekegdiityhcwi`).

---

## 2. Complete Environment-Variable Inventory

### A. Browser / Build-Time Variables (`VITE_*`, enforced by [publicBuildEnv.ts](../../scripts/publicBuildEnv.ts))

All `VITE_*` values are baked into public client bundles. Privileged secrets (`service_role`, `sb_secret_`, `RAZORPAY_KEY_SECRET`, `BREVO_API_KEY`) are **rejected at build time**.

| Variable | Classification | Preview | Production | Notes / Fail-Closed Rule |
| --- | --- | --- | --- | --- |
| `VITE_SITE_URL` | Public plaintext | `https://preview-algotech-platform.algotech-website.pages.dev` | `https://algotech-website.pages.dev` (or custom domain) | Canonical SEO URLs & sitemap. |
| `VITE_SUPABASE_URL` | Public plaintext | `https://xmcakbwypqgccwrghjqd.supabase.co` | Dedicated Production project HTTPS origin | Must pair with `VITE_SUPABASE_ANON_KEY`; HTTPS origin only. |
| `VITE_SUPABASE_ANON_KEY` | Public plaintext (`anon` / `sb_publishable_`) | Preview publishable/anon key | Production publishable/anon key | Build rejects `service_role` JWTs and `sb_secret_*` keys. |
| `VITE_CONTACT_ENDPOINT` | Public plaintext (optional) | Blank (`/api/submit`) | Blank (`/api/submit`) | Optional override endpoint. |
| `VITE_QUOTE_ENDPOINT` | Public plaintext (optional) | Blank (`/api/submit`) | Blank (`/api/submit`) | Optional override endpoint. |
| `VITE_PUBLIC_CONTACT_EMAIL` | Public plaintext (optional) | Blank | Approved business/grievance mailbox | Displayed only when approval flag is `true`. |
| `VITE_PUBLIC_CONTACT_EMAIL_APPROVED` | Public flag | `false` | `true` **only after** owner mailbox approval | Build fails if `true` without valid email format. |
| `VITE_SOCIAL_GITHUB` | Public plaintext (optional) | Blank or verified URL | Verified URL or blank | Footer link. |
| `VITE_SOCIAL_LINKEDIN` | Public plaintext (optional) | Blank or verified URL | Verified URL or blank | Footer link. |
| `VITE_SOCIAL_X` | Public plaintext (optional) | Blank or verified URL | Verified URL or blank | Footer link. |

### B. Server-Side Cloudflare Pages Functions Variables (`PlatformEnv`, [supabase.ts](../../functions/_lib/supabase.ts))

Configure strictly in **Cloudflare Dashboard → Pages → `algotech-website` → Settings → Variables and Secrets** under the **Production** tab (separate from **Preview**).

| Variable | Secret? | Preview | Production Target | Fail-Closed Behavior |
| --- | --- | --- | --- | --- |
| `SUPABASE_URL` | Plaintext | `https://xmcakbwypqgccwrghjqd.supabase.co` | Dedicated Production Supabase URL | Missing → `503 SUPABASE_NOT_CONFIGURED`. |
| `SUPABASE_ANON_KEY` | Plaintext | Preview anon key | Production anon key | Used alongside server config when needed. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Preview secret/service key | Production secret/service key | Missing → `503 SUPABASE_NOT_CONFIGURED`. Server-only. |
| `PUBLIC_PORTAL_URL` | Plaintext | `https://preview-algotech-platform.algotech-website.pages.dev` | `https://algotech-website.pages.dev` (or custom domain) | Must be clean non-preview HTTPS origin for invites & live recovery. |
| `BREVO_API_KEY` | **Secret** | Preview/scoped Brevo API key | Production-scoped Brevo API key | Missing → skips/holds outbound delivery (`503`). |
| `CONTACT_SENDER_EMAIL` | Plaintext | Verified test sender | Verified **custom-domain** sender (e.g. `no-reply@<domain>`) | Missing/invalid → refuses dispatch. |
| `CONTACT_RECIPIENT_EMAIL` | Plaintext | Owner inbox | Approved monitored business inbox | Missing/invalid → refuses dispatch. |
| `ENQUIRY_RATE_LIMIT_SECRET` | **Secret** | Distinct random 32+ byte secret | **New** distinct random 32+ byte secret | HMAC key for privacy-preserving submission rate-limiting. |
| `OUTBOUND_COMMUNICATIONS_PAUSED` | Plaintext flag | `true` | `true` initially → `false` at Gate 6 | Master kill-switch overrides all 3 dispatch flags below. |
| `CLIENT_INVITATIONS_ENABLED` | Plaintext flag | `false` | `false` initially → `true` at Gate 6 | `false` → refuses invite dispatch (`503`). |
| `PAYMENT_EMAIL_DISPATCH_ENABLED` | Plaintext flag | `false` | `false` initially → `true` at Gate 6 | `false` → leaves `payment_email_outbox` queued safely. |
| `ENQUIRY_EMAIL_DISPATCH_ENABLED` | Plaintext flag | `false` | `false` initially → `true` at Gate 6 | `false` → leaves `enquiry_email_outbox` queued safely. |
| `CONTACT_WEBHOOK_URL` | Plaintext (optional) | Blank | Blank (unless legacy fallback desired) | Used only when Brevo vars are unset. |
| `CONTACT_WEBHOOK_SECRET` | **Secret** (optional) | Blank | Blank or distinct secret | Sent as `X-Webhook-Secret` if fallback URL set. |
| `RAZORPAY_KEY_ID` | Plaintext | `rzp_test_*` | `rzp_live_*` *(only after Gate 4 & KYC)* | Missing → `503 PAYMENT_NOT_CONFIGURED`. |
| `RAZORPAY_KEY_SECRET` | **Secret** | Test-Mode secret | Live-Mode secret *(only after Gate 4 & KYC)* | Missing → `503 PAYMENT_NOT_CONFIGURED`. |
| `RAZORPAY_WEBHOOK_SECRET` | **Secret** | Test-Mode webhook secret | **Separate** Production webhook secret | Missing → `503 WEBHOOK_NOT_CONFIGURED`; mismatch → `401`. |
| `RAZORPAY_LIVE_RECOVERY_ENABLED` | Plaintext flag | `false` | `false` default; `'true'` only when explicitly approved | Blocks `rzp_live_*` admin manual recovery unless `'true'` **and** non-preview HTTPS `PUBLIC_PORTAL_URL`. |

### C. Dedicated Preview Webhook Worker Variables ([wrangler.toml](../../workers/razorpay-webhook-preview/wrangler.toml))

| Variable | Secret? | Value | Purpose |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Plaintext `[vars]` | `https://xmcakbwypqgccwrghjqd.supabase.co` | Isolated Preview DB only. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Encrypted Worker Secret** | Preview service role key | Calls `reconcile_razorpay_event` RPC only. |
| `RAZORPAY_WEBHOOK_SECRET` | **Encrypted Worker Secret** | Test-Mode webhook secret (`UDvWQF0J8A6KwC`) | HMAC-SHA256 verification. |

*(Production `/api/webhooks/razorpay` does not require a separate Worker unless the owner puts Production behind Cloudflare Access.)*

---

## 3. Production Database Migration & Backup Plan

### A. Clean Forward Deployment (Fresh Production Project)
Unlike Preview `xmcakbwypqgccwrghjqd` (which required ledger repair in Gate 1), a **brand-new empty Production Supabase project** receives all 27 reviewed migrations cleanly in order:
1. Link CLI temporarily to the **new Production ref** (`supabase link --project-ref <prod-ref>`).
2. Run `supabase db push --dry-run` and confirm **exact list `0001` through `0027`** (no extra or missing migrations).
3. Run `supabase db push` to apply `0001–0027`.
4. Verify post-install SQL suites (read-only / rollback-only):
   - `tests/platformPostInstall.sql`
   - `tests/paymentPostInstall.sql`
   - `tests/linterHardening.sql` (confirm `0` mutable `search_path`, `0` bare `auth.uid()` RLS policies, `33/33` `FORCE ROW LEVEL SECURITY`, both storage buckets private).
5. Run Supabase Database Advisors (target: `0 ERROR`, only expected intentional `public.is_admin` warning; `auth_leaked_password_protection` enabled on Pro or documented as Free-tier limitation).
6. Bootstrap **only** the owner admin identity in `auth.users` + `public.user_roles (role = 'admin')` after email confirmation. Never seed synthetic `@algotech-qa.invalid` accounts in Production.

### B. Backup & Recovery Plan
- **Pre-Cutover Snapshot:** Immediately after applying `0001–0027` (and before any live traffic), dump `schema.sql`, `data.sql`, `roles.sql`, and `storage-buckets-and-policies.json` via `supabase db dump`, generate `SHA256SUMS.txt`, restrict local ACLs, and store an **encrypted off-device copy** (also do this for Gate 1 backup `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-gate1-20261219-182018`).
- **Ongoing Cadence:**
  - **Free tier (no automated daily backups):** Weekly manual encrypted `supabase db dump` + pre-migration dump before every schema change (RPO up to 7 days unless automated off-site).
  - **Pro tier (`$25/mo`):** Automated daily backups (7-day retention) + optional PITR add-on; still take pre-migration dumps and quarterly scratch restore drills.
- **Restore Verification:** Periodically restore into an ephemeral local Postgres container (`BEGIN; ...` / scratch DB) — never overwrite Production directly without verifying checksums and schema parity first.

---

## 4. Authentication & Authorization Configuration

Configure on the **new Production Supabase project** (`Authentication → URL Configuration`, `Providers → Email`, `Auth → SMTP Settings`, `Auth → Rate Limits`):
- **Site URL:** `https://algotech-website.pages.dev` (or approved custom domain).
- **Exact Redirect Allowlist (no wildcards):**
  - `https://algotech-website.pages.dev/client/dashboard`
  - `https://algotech-website.pages.dev/client/reset-password`
  - *(Add custom-domain equivalents only when custom domain is active.)*
- **Email Confirmations:** `mailer_autoconfirm = false` (mandatory; `requireAuth` rejects unconfirmed accounts).
- **Password Policy:** Minimum length **`8`** (aligned with frontend validation). Enable **Leaked Password Protection** if on Supabase Pro+.
- **MFA:** TOTP enabled (strongly recommended for all `admin` accounts).
- **SMTP:** `smtp-relay.brevo.com:587`, Brevo SMTP credentials, sender matching verified custom domain.
- **Rate Limits:** Keep `max_frequency >= 60s` per email and sensible hourly email cap (`30/hr` or Brevo plan limit).
- **Authorization Model:** Server-authoritative `public.user_roles` table only (`requireAuth` never trusts client role flags or mutable `user_metadata`); `public.reconcile_razorpay_event` executable exclusively by `service_role`; all 33 tables enforce `FORCE ROW LEVEL SECURITY`.

---

## 5. Production Webhook Security & Live Mode Payment Recovery Guard

### A. Production Webhook (`/api/webhooks/razorpay`)
- Register **one** Live-Mode webhook in **Razorpay Dashboard (Live Mode ON) → Account & Settings → Webhooks** pointing to `https://algotech-website.pages.dev/api/webhooks/razorpay` (or custom domain).
- Generate a **unique cryptographically random signing secret** distinct from Preview (`UDvWQF0J8A6KwC`) and store it in Cloudflare Pages Production secret `RAZORPAY_WEBHOOK_SECRET`.
- Subscribe to the **7 recognized events**: `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `refund.failed`.
- Security properties verified in [razorpay.ts](../../functions/api/webhooks/razorpay.ts) and [razorpayRefundWebhook.test.ts](../../tests/razorpayRefundWebhook.test.ts):
  - `POST`-only (`405 Allow: POST` otherwise)
  - Raw-body cap `256 KiB` before UTF-8 decode (`400` on overflow)
  - Constant-time HMAC-SHA256 verification over exact raw bytes (`401` on missing/invalid/tampered signature)
  - Raw-body SHA-256 idempotency identity (`webhook:v2:<sha256>`) preventing replay double-mutations
  - Strict ID prefixes (`pay_`, `order_`, `rfnd_`), currency/amount checks, event-to-status invariants (`400`)
  - Fail-closed `503 RECONCILIATION_RETRY` when RPC fails or rejects over-refund / pre-capture / mismatch

### B. Explicitly Controlled Live Mode Recovery Guard (Implemented in Gate 5 Prep)
Previously, [payments.ts](../../functions/api/admin/payments.ts) hardcoded `!keyId.startsWith('rzp_test_')`, which permanently blocked manual admin recovery in Live Mode. That has been replaced with `resolveRazorpayRecoveryCredentials(env)` in [razorpay.ts](../../functions/_lib/razorpay.ts):
- **`rzp_test_*` keys:** allowed by default (Test Mode QA).
- **`rzp_live_*` keys:** **denied by default** (`409 PAYMENT_RECOVERY_UNRESOLVED`). Allowed **only** when **both** conditions hold:
  1. `RAZORPAY_LIVE_RECOVERY_ENABLED === 'true'` (explicit owner opt-in; defaults to `'false'` in `.dev.vars.example`).
  2. `PUBLIC_PORTAL_URL` parses as a clean `https:` origin with no credentials, path, query, or hash, and is **not** `localhost`, `127.0.0.1`, `*.invalid`, or `preview-*`.
- Unknown key prefixes or missing secrets are always rejected. Unit-tested in [paymentOrderRecovery.test.ts](../../tests/paymentOrderRecovery.test.ts).

---

## 6. Email Domain Authentication Requirements (Brevo)

In Gate 3, Brevo delivered 2/2 test emails cleanly, but rewrote the `@gmail.com` sender envelope to `*.brevosend.com` for DMARC alignment. Before commercial launch:
1. Acquire/confirm an owned custom domain (e.g., `algotech.<tld>`).
2. In **Brevo Dashboard → Senders, Domains & Dedicated IPs → Domains → Add a domain**, publish the exact DNS records at your registrar/Cloudflare DNS:
   - **SPF TXT:** Include `include:spf.brevo.com` (merge into existing SPF record — never publish two `v=spf1` records).
   - **DKIM TXT/CNAME:** Both Brevo-generated DKIM selector keys.
   - **DMARC TXT (`_dmarc.<domain>`):** Start with `v=DMARC1; p=quarantine; rua=mailto:<dmarc-inbox>; adkim=r; aspf=r;`, then tighten to `p=reject` after clean delivery reports.
3. Verify the domain shows **Authenticated** in Brevo (green status).
4. Set `CONTACT_SENDER_EMAIL` to an authenticated sender on that domain (e.g., `ALGOTECH <no-reply@<domain>>`) and configure the same sender in Supabase Production Auth SMTP.
5. **Template fix completed in Gate 5 Prep:** [emailTemplates.ts](../../functions/api/emailTemplates.ts) now renders valid `https://` action links as clickable `<a href="..." target="_blank" rel="noopener noreferrer">` CTAs (neutralizing `http:`, `javascript:`, and `data:` schemes) and uses the portal footer (`Sent via ALGOTECH Client Portal notification service.`).

---

## 7. Security Headers & CSP Review

Reviewed [public/\_headers](../../public/_headers) against live Preview/Production responses:

| Header | Current Live Production (`0b191f9`) | Candidate (`preview/algotech-platform` `_headers`) | Assessment |
| --- | --- | --- | --- |
| `Strict-Transport-Security` | **MISSING (`null`)** | `max-age=31536000; includeSubDomains` | **Critical improvement on promotion.** |
| `Content-Security-Policy` | **MISSING (`false`)** | Full strict CSP (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`, scoped Supabase + Razorpay origins) | **Critical improvement on promotion.** |
| `X-Frame-Options` | `DENY` | `DENY` | OK. |
| `X-Content-Type-Options` | `nosniff` | `nosniff` | OK. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | `strict-origin-when-cross-origin` | OK. |
| `Permissions-Policy` | Not verified | `camera=(), microphone=(), geolocation=()` | OK. |
| `Cross-Origin-Opener-Policy` | Not verified | `same-origin` | OK. |
| Private route caching/SEO | — | `X-Robots-Tag: noindex, nofollow` + `Cache-Control: private, no-store` on `/client/*`, `/admin*`, `/workspace` | OK. |

- **Deliberate CSP Decision on `lumberjack.razorpay.com`:** Gate 4 observed Razorpay Checkout's optional telemetry beacon (`https://lumberjack.razorpay.com/v2/m/logz`) being blocked by `connect-src`. Checkout, card auth, signature verification, and webhooks all succeeded without it. **Recommendation:** Keep `lumberjack.razorpay.com` **blocked** by default to preserve minimal third-party telemetry exposure. (Only add if Razorpay support specifically requests it.)
- **Minor Note:** `'unsafe-inline'` in `style-src` is required by Tailwind/Framer Motion inline styles and Razorpay Checkout widget injection; `script-src` strictly omits `'unsafe-inline'` and `'unsafe-eval'`.

---

## 8. Legal & Commercial Website Requirements

Per [26_COMMERCIAL_LEGAL_OWNER_REVIEW.md](26_COMMERCIAL_LEGAL_OWNER_REVIEW.md), confirm before Gate 6:
- **Legal contracting entity & business address** (matches Razorpay KYC, bank account, and GST/invoice header).
- **Monitored contact & grievance mailbox** — publish via `VITE_PUBLIC_CONTACT_EMAIL` + `VITE_PUBLIC_CONTACT_EMAIL_APPROVED=true` only after owner sign-off.
- **Effective dates & terms** across `/privacy-policy`, `/terms`, `/refund-policy`, and `/delivery-policy` (retention periods, deletion verification, refund eligibility/timelines, SOW IP/confidentiality/jurisdiction).
- **Tax / GST disclosures** if applicable to Indian/international invoicing.
- **Regulatory review** (India DPDP Rules 2025 / IT Act) — owner legal review required; no compliance certification is claimed.
- **Portfolio allowlist verified:** Only `Notsopedia` and `PDF Malware Analysis Toolkit` appear publicly.

---

## 9. Production Smoke-Test Plan (Execute Immediately After Gate 6 Cutover)

Non-destructive read-only & controlled checks (zero unintended emails, zero real money unless explicitly approved):
1. **HTTP & Security Headers:** Confirm `https://algotech-website.pages.dev/` returns `200`, `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
2. **Public Routes & SEO:** Verify all 20 prerendered public routes return `200`, `/non-existent-route` returns custom `404`, and `/sitemap.xml` matches canonical origin.
3. **Private Route Headers:** Confirm `/client/login`, `/client/dashboard`, `/admin` return `X-Robots-Tag: noindex, nofollow` and `Cache-Control: private, no-store`.
4. **Fail-Closed API Guards:**
   - Unauthenticated `POST /api/payments/create-order` → `401`.
   - `GET /api/webhooks/razorpay` → `405 Allow: POST`.
   - Unsigned `POST /api/webhooks/razorpay` → `401 INVALID_WEBHOOK_SIGNATURE`.
   - Bad-signature `POST /api/webhooks/razorpay` → `401 INVALID_WEBHOOK_SIGNATURE`.
5. **Auth & Isolation (Owner Admin + 1 controlled test client):** Confirm signup confirmation email (custom-domain DKIM/SPF/DMARC pass), login, password reset redirect, dashboard load, private document isolation, logout. Clean up test data afterward.
6. **Staged Outbound Un-Pause:** Test 1 contact/quote enquiry to owner inbox, confirm outbox record + Brevo message ID + inbox receipt (no `*.brevosend.com` rewrite), then enable live dispatch flags.
7. **Live Payment Guard:** Confirm `RAZORPAY_LIVE_RECOVERY_ENABLED=false` initially; verify checkout config only when owner authorizes Live Mode.

---

## 10. Rollback & Disaster Recovery Procedures

| Scenario | Immediate Action | Verified Anchor / Target | RTO |
| --- | --- | --- | --- |
| **Bad Frontend / Function Release** | **Cloudflare Dashboard → Pages → `algotech-website` → Deployments** → **Rollback** to last known-good deploy | **`9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`** (`main` commit `0b191f9`) | < 2 minutes |
| **Runaway / Misaddressed Outbound Emails** | Set `OUTBOUND_COMMUNICATIONS_PAUSED=true` in Production env vars + redeploy | Halts all Brevo API dispatches (`submit`, `invite`, `payment_email_outbox`) | < 3 minutes |
| **Suspicious Live Payment / Recovery Issue** | Set `RAZORPAY_LIVE_RECOVERY_ENABLED=false`; if critical, blank `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` (forces `503 PAYMENT_NOT_CONFIGURED`) | Live checkout & recovery fail closed immediately without affecting public site | < 3 minutes |
| **Webhook Secret Compromise** | Rotate secret in Razorpay Dashboard (Live) + Cloudflare Pages Production `RAZORPAY_WEBHOOK_SECRET` | Old signatures immediately fail `401` | < 5 minutes |
| **Database Corruption / Data Loss** | Restore latest verified encrypted `supabase db dump` (or Supabase Pro daily backup) into scratch DB, verify row counts/checksums, promote | Pre-cutover + weekly/daily encrypted backups | 30–120 minutes |

---

## 11. Free-Tier Infrastructure Evaluation *(Grounded in Actual Account State)*

Verified read-only on **19 December 2026** via `supabase projects list`:

| Service | Current Account State | Free-Tier Limits | Production Fit & Constraints | Potential Cost (Requires Owner Approval) |
| --- | --- | --- | --- | --- |
| **Supabase** | **4 projects / 4 orgs — 2/2 ACTIVE free slots FULL:**<br>• `txuyyazekegdiityhcwi` (`Notesopedia`, `ACTIVE_HEALTHY`, `ap-northeast-1`) — **DO NOT TOUCH**<br>• `xmcakbwypqgccwrghjqd` (ALGOTECH Preview, `ACTIVE_HEALTHY`, `ap-northeast-1`)<br>• `ddlqlpmjisrqafcjyjfi` (`INACTIVE`, `ap-northeast-2`)<br>• `asunyhgqmveyzrzezkbj` (`INACTIVE`, `us-east-1`) | • Max **2 active** Free projects per account<br>• **7-day inactivity auto-pause**<br>• 500 MB DB, 5 GB egress, 1 GB Storage<br>• **No daily automated backups / PITR**<br>• **No leaked-password protection** | **Cannot add a 3rd active Free project on the current account.** Do **not** repurpose `Notesopedia` or share Preview DB `xmcakbwypqgccwrghjqd`.<br>• **Option A (\$0/mo):** Separate Supabase account on Free tier for Production — preserves zero cost but keeps 7-day auto-pause, no automated backups, and no leaked-password protection.<br>• **Option B (Recommended for real billing):** Supabase **Pro** on org `pipbxaxsdpbhuhdfesdd` — eliminates auto-pause, adds daily automated backups, 8 GB DB, 250 GB egress, and leaked-password protection. | **\$0/mo** (Option A, separate Free account) **OR** **\$25/mo** + ~\$10/mo extra active compute (Option B, Supabase Pro — *requires explicit approval*) |
| **Cloudflare Pages & Workers** | Active Free account (`algotech-website` Pages + `algotech-razorpay-webhook-preview` Worker) | Unlimited static requests/bandwidth; 100,000 Function/Worker requests/day; 500 builds/month; 10 ms CPU/req | **Strong fit for launch.** Add Cloudflare Pro only if WAF/bot features are later needed. | **\$0/mo** (Free tier) |
| **Brevo** | Active Free account (`2/2` Gate 3 test emails delivered `<1s`) | **300 transactional emails/day**, custom-domain SPF/DKIM/DMARC supported | **Strong fit for early commercial launch.** Monitor daily quota if client volume grows. | **\$0/mo** (Free tier; paid starts only above 300/day) |
| **Razorpay** | Test Mode active (`rzp_test_`), Live Mode NOT activated; Test-Mode refund currently blocked | No monthly fee | Standard per-transaction fee (~2% domestic + GST; varies by method/plan). Requires KYC, bank verification, and website approval. | **\$0/mo fixed**; per-transaction gateway fees on live revenue only |
| **Custom Domain** | Currently using `*.pages.dev` & `@gmail.com` sender | N/A | Required for branded URL, Brevo domain auth (eliminates `*.brevosend.com` rewrite), and professional trust/Razorpay review. | **~\$10–\$15/yr** (registrar fee if not already owned — *requires approval*) |

---

## 12. Consolidated Owner Action Checklist *(Single Master Reference)*

| # | Priority | Area | Exact Dashboard Location | Required Settings / Action | Dependencies | Expected Verification Evidence | Free-Tier Limitations | Potential Cost (Approval Required) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **1** | **P0 — Gate 4** | Razorpay Test-Mode Refund Ticket | **Razorpay Dashboard (Test Mode) → Support / Raise a Ticket** | Submit the drafted ticket citing `order_UDw38IFbcLBhY0` / `pay_UDwYEpkohXXvNC` (`HTTP 400 BAD_REQUEST_ERROR: "invalid request sent"` on API & Dashboard; instant refund disabled due to insufficient balance; `settlements: 0`). Once resolved, trigger **1** full `INR 100.00` refund. | Existing captured `pay_UDwYEpkohXXvNC` | Real `rfnd_...` ID + live `refund.created` / `refund.processed` webhooks reconciled on `xmcakbwypqgccwrghjqd` (`invoice.status = refunded`) | Test Mode balance/settlement quirk blocks unactivated refund testing | **\$0** |
| **2** | **P0 — Gate 5** | Custom Domain & DNS | **Domain Registrar / Cloudflare DNS** | Confirm/register business domain and point DNS to Cloudflare (optional CDN/DNS free plan). | Owner brand decision | Active HTTPS custom domain + DNS control for Brevo TXT/CNAME records | N/A | **~\$10–\$15/yr** if not already owned |
| **3** | **P0 — Gate 5** | Brevo Domain Authentication | **Brevo Dashboard → Senders, Domains & Dedicated IPs → Domains** | Add custom domain, publish SPF (`include:spf.brevo.com`), DKIM records, and DMARC (`p=quarantine`), verify green **Authenticated** status, create sender `no-reply@<domain>`. | #2 Custom Domain | Authenticated domain in Brevo; controlled test email shows DKIM/SPF/DMARC `PASS` with zero `*.brevosend.com` rewriting | 300 emails/day cap on Free tier | **\$0/mo** (Free tier) |
| **4** | **P0 — Gate 5** | Production Supabase Provisioning | **Supabase Dashboard → New Project** (separate Free account **OR** Pro upgrade on `pipbxaxsdpbhuhdfesdd`) | Choose Option A (\$0 separate Free account) or Option B (\$25/mo Pro). Provision **dedicated empty Production project** in `ap-northeast-1`. Never reuse `xmcakbwypqgccwrghjqd` or `Notesopedia`. | Owner cost/tier decision | New Production project ref (`ACTIVE_HEALTHY`, PG 17), migrations `0001–0027` applied cleanly, `linterHardening.sql` green | Free: 2 active projects/account (currently full!), 7-day auto-pause, no auto-backups, no leaked-password protection | **\$0/mo** (Option A) or **\$25+/mo** (Option B) |
| **5** | **P0 — Gate 5** | Production Supabase Auth & SMTP | **Supabase Dashboard (Production project) → Authentication** | Set Site URL, exact redirect URLs (`/client/dashboard`, `/client/reset-password`), `minimum_password_length=8`, `mailer_autoconfirm=false`, TOTP MFA ON, Brevo SMTP (`smtp-relay.brevo.com:587`) with custom-domain sender. Enable leaked-password protection if Pro. | #3 & #4 | Hosted Auth config matches spec; owner admin confirmed + `user_roles = admin` | Leaked-password protection requires Pro+ | Included in #4 |
| **6** | **P1 — Gate 5** | Razorpay KYC & Live Mode | **Razorpay Dashboard → Account & Settings → KYC / Activation / Webhooks (Live Mode)** | Complete KYC, bank verification, business identity (`Chetan Namdeo Agale` / `ALGOTECH`), website approval, settlement & auto-capture settings. After Gate 4 passes, generate `rzp_live_` keys + **separate** Live webhook (`https://algotech-website.pages.dev/api/webhooks/razorpay`, 7 events). | #1, #2, #7 | KYC Approved, Live keys stored encrypted in Cloudflare Production only, Live webhook active with distinct signing secret | No fixed monthly fee; ~2% + GST per domestic live transaction | **Per-transaction fees only** |
| **7** | **P1 — Gate 5** | Legal & Commercial Sign-Off | **Written owner review** of [26_COMMERCIAL_LEGAL_OWNER_REVIEW.md](26_COMMERCIAL_LEGAL_OWNER_REVIEW.md) & [AI_AUTOMATION_OWNER_DRAFT.md](AI_AUTOMATION_OWNER_DRAFT.md) | Approve contracting entity, address, monitored contact/grievance mailbox, GST/invoice header, policy effective dates, refund/retention/SOW terms, DPDP review. | None | Written owner approval + approved `VITE_PUBLIC_CONTACT_EMAIL` | N/A | Legal/CA review fee if engaged externally |
| **8** | **P1 — Hygiene** | Remove Ineffective Preview Access Bypass App | **Cloudflare Zero Trust Dashboard → Access → Applications** | Delete the earlier ineffective Bypass app created for Preview webhook testing (leave built-in Preview `algotech-website-pages.cloudflareaccess.com` protection ON). | None | Preview still returns `302` to Access on all routes; stale Bypass app removed | N/A | **\$0** |
| **9** | **P1 — DR** | Encrypted Off-Device Backup | **Local backup folder** `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-gate1-20261219-182018` | Store an encrypted copy off-device (and repeat after Production `0001–0027` migration before Gate 6). | #4 (for Prod backup) | Encrypted archive stored off-device with verified `SHA256SUMS.txt` | Free Supabase lacks automated daily backups | **\$0** |
| **10** | **P1 — Gate 5** | Cloudflare Pages Production Bindings | **Cloudflare Dashboard → Pages → `algotech-website` → Settings → Variables and Secrets (Production)** | Populate every Production variable in Section 2B (replacing legacy `0b191f9` bindings). Keep `OUTBOUND_COMMUNICATIONS_PAUSED=true`, 3 dispatch flags `false`, and `RAZORPAY_LIVE_RECOVERY_ENABLED=false` until Gate 6 smoke test. | #3, #4, #5, #6, #7 | Complete encrypted Production env inventory (no Preview values shared) | 100k req/day Free limit | **\$0/mo** |
| **11** | **P2 — Gate 6** | Explicit Production Promotion GO | **GitHub PR (`preview/algotech-platform` → `main`) + Cloudflare Production** | After #1–#10 close, give explicit **GO** approval to merge to `main`, execute Section 9 smoke tests, then stage-enable outbound email & Live Mode checkout. Retain rollback anchor `0b191f9` / `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`. | #1–#10 complete | Green PR/CI, HSTS+CSP live, smoke tests passed, owner launch sign-off | N/A | **\$0** |
