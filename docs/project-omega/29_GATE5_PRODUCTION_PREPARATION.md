# Gate 5 Production Preparation & Architecture Specification

**Date:** 20 December 2026  
**Branch:** `preview/algotech-platform` (Production `main` untouched at `8fc35c554a51aed2b5efe34b21aa2727d985843a` / deploy `aaa7e129-5609-403e-98ff-9b6c93121764`)  
**Overall Commercial Launch Decision:** **NO-GO** *(Gate 4 is `PARTIAL PASS — External Razorpay Test-Mode Refund Blocked`; Gate 5 conversion approvals & owner configuration pending; Gate 6 approval open)*

This document covers every independent engineering specification required before **Gate 6 (Production Promotion)**. Per the owner's approved zero-additional-cost database strategy, existing Supabase project **`xmcakbwypqgccwrghjqd`** will be safely converted in place to **Production** after Razorpay refund closure, verified post-refund off-device encrypted backup, Preview unbinding, reviewed synthetic cleanup, and explicit owner approval — see [30_XMC_PRODUCTION_CONVERSION_PLAN.md](30_XMC_PRODUCTION_CONVERSION_PLAN.md). No paid resources were created, no Live Mode credentials were activated, `Notesopedia` (`txuyyazekegdiityhcwi`) was untouched, and no Production settings were changed.

---

## 1. Production Environment Isolation Design

Preview and Production must remain strictly isolated across code branch, database access, auth redirect allowlists, storage, payment keys, webhook secrets, and outbound email controls.

| Layer | Preview (Pre-Conversion QA → Unbound After Conversion) | Production (Target Gate 5/6) |
| --- | --- | --- |
| **Git Branch** | `preview/algotech-platform` | `main` (promoted via PR only after Gate 6 GO) |
| **Cloudflare Pages URL** | `https://preview-algotech-platform.algotech-website.pages.dev` | `https://algotech-website.pages.dev` |
| **Edge Access Gate** | Cloudflare Access (`302` → `algotech-website-pages.cloudflareaccess.com`) on **all** Preview routes | Public HTTPS site; portal routes protected by Supabase Auth + `user_roles` + RLS |
| **Supabase Project** | **Currently** `xmcakbwypqgccwrghjqd` for Gate 4 closeout; **at conversion, UNBIND all Preview Supabase env vars** so Preview fails closed (`503`) and move future dev/QA to local Docker `supabase_db_algotech-isolated-testing` | **Existing `xmcakbwypqgccwrghjqd` (`ap-northeast-1`, PG 17.12, Free `$0/mo`)** converted in place after refund closure, off-device `.age` backup & approved synthetic cleanup. Never touch `Notesopedia` (`txuyyazekegdiityhcwi`). |
| **Razorpay Mode** | `rzp_test_` keys only; webhook `UDvWQF0J8A6KwC` *(retired after Gate 4 refund closes)* | `rzp_live_` keys only (after provider access/website clearance, Gate 4 closure and explicit authorization); **separate** Production webhook & signing secret |
| **Webhook Ingress** | Dedicated Worker `algotech-razorpay-webhook-preview` *(retired at conversion)* | Dedicated Production Worker `algotech-razorpay-webhook-production` at `POST /api/webhooks/razorpay` |
| **Admin Live Recovery** | Test Mode allowed by default (`rzp_test_`) | `RAZORPAY_LIVE_RECOVERY_ENABLED=false` by default; requires explicit `'true'` + non-preview HTTPS `PUBLIC_PORTAL_URL` |
| **Email & Outbound** | `OUTBOUND_COMMUNICATIONS_PAUSED=true`, all 3 dispatch flags `false`, `@gmail.com` test sender | Provider-supported no-cost sender verified with a controlled inbox; staged un-pause only after explicit approval |
| **Secrets** | Distinct Preview-only secrets (cleared at conversion) | **Fresh rotated** Production-only secrets stored encrypted in Cloudflare Pages Production env vars |

> **Hard Isolation Rule:** Once `xmcakbwypqgccwrghjqd` is converted to Production, **Preview deployments MUST be unbound** from `xmcakbwypqgccwrghjqd` (zero `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` Preview bindings), Test Worker `algotech-razorpay-webhook-preview` and webhook `UDvWQF0J8A6KwC` must be retired, Preview Auth redirects must be removed, and `Notesopedia` (`txuyyazekegdiityhcwi`) must remain untouched.

---

## 2. Complete Environment-Variable Inventory

### A. Browser / Build-Time Variables (`VITE_*`, enforced by [publicBuildEnv.ts](../../scripts/publicBuildEnv.ts))

All `VITE_*` values are baked into public client bundles. Privileged secrets (`service_role`, `sb_secret_`, `RAZORPAY_KEY_SECRET`, `BREVO_API_KEY`) are **rejected at build time**.

| Variable | Classification | Preview (Pre-Conversion → Unbound After) | Production | Notes / Fail-Closed Rule |
| --- | --- | --- | --- | --- |
| `VITE_SITE_URL` | Public plaintext | `https://preview-algotech-platform.algotech-website.pages.dev` | `https://algotech-website.pages.dev` | Canonical SEO URLs & sitemap. |
| `VITE_SUPABASE_URL` | Public plaintext | **Clear at conversion** *(pre-conversion: `xmcakbwypqgccwrghjqd`)* | `https://xmcakbwypqgccwrghjqd.supabase.co` | Must pair with `VITE_SUPABASE_ANON_KEY`; HTTPS origin only. |
| `VITE_SUPABASE_ANON_KEY` | Public plaintext (`anon` / `sb_publishable_`) | **Clear at conversion** | `xmcakbwypqgccwrghjqd` publishable/anon key | Build rejects `service_role` JWTs and `sb_secret_*` keys. |
| `VITE_CONTACT_ENDPOINT` | Public plaintext (optional) | Blank (`/api/submit`) | Blank (`/api/submit`) | Optional override endpoint. |
| `VITE_QUOTE_ENDPOINT` | Public plaintext (optional) | Blank (`/api/submit`) | Blank (`/api/submit`) | Optional override endpoint. |
| `VITE_PUBLIC_CONTACT_EMAIL` | Public plaintext (optional) | Blank | `chetanaagle2007@gmail.com` | Set the canonical value explicitly for Production. |
| `VITE_PUBLIC_CONTACT_EMAIL_APPROVED` | Public flag | `false` | `true` (owner-approved) | Build fails if `true` without valid email format. |
| `VITE_SOCIAL_GITHUB` | Public plaintext (optional) | Blank or verified URL | Verified URL or blank | Footer link. |
| `VITE_SOCIAL_LINKEDIN` | Public plaintext (optional) | Blank or verified URL | Verified URL or blank | Footer link. |
| `VITE_SOCIAL_X` | Public plaintext (optional) | Blank or verified URL | Verified URL or blank | Footer link. |

### B. Server-Side Cloudflare Pages Functions Variables (`PlatformEnv`, [supabase.ts](../../functions/_lib/supabase.ts))

Configure strictly in **Cloudflare Dashboard → Pages → `algotech-website` → Settings → Variables and Secrets** under the **Production** tab (separate from **Preview**).

| Variable | Secret? | Preview | Production Target | Fail-Closed Behavior |
| --- | --- | --- | --- | --- |
| `SUPABASE_URL` | Plaintext | **Clear at conversion** *(pre-conversion: `xmcakbwypqgccwrghjqd`)* | `https://xmcakbwypqgccwrghjqd.supabase.co` | Missing → `503 SUPABASE_NOT_CONFIGURED`. |
| `SUPABASE_ANON_KEY` | Plaintext | **Clear at conversion** | `xmcakbwypqgccwrghjqd` anon key | Used alongside server config when needed. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | **Clear at conversion** | `xmcakbwypqgccwrghjqd` secret/service key | Missing → `503 SUPABASE_NOT_CONFIGURED`. Server-only. |
| `PUBLIC_PORTAL_URL` | Plaintext | `https://preview-algotech-platform.algotech-website.pages.dev` | `https://algotech-website.pages.dev` | Must be clean non-preview HTTPS origin for invites & live recovery. |
| `BREVO_API_KEY` | **Secret** | Preview/scoped Brevo API key | Production-scoped Brevo API key | Missing → skips/holds outbound delivery (`503`). |
| `CONTACT_SENDER_EMAIL` | Plaintext | Verified test sender | Verified provider-supported no-cost sender | Missing/invalid → refuses dispatch. |
| `CONTACT_RECIPIENT_EMAIL` | Plaintext | Owner inbox | Approved monitored business inbox | Missing/invalid → refuses dispatch. |
| `ENQUIRY_RATE_LIMIT_SECRET` | **Secret** | Distinct random 32+ byte secret | **New** distinct random 32+ byte secret | HMAC key for privacy-preserving submission rate-limiting. |
| `OUTBOUND_COMMUNICATIONS_PAUSED` | Plaintext flag | `true` | `true` initially → `false` at Gate 6 | Master kill-switch overrides all 3 dispatch flags below. |
| `CLIENT_INVITATIONS_ENABLED` | Plaintext flag | `false` | `false` initially → `true` at Gate 6 | `false` → refuses invite dispatch (`503`). |
| `PAYMENT_EMAIL_DISPATCH_ENABLED` | Plaintext flag | `false` | `false` initially → `true` at Gate 6 | `false` → leaves `payment_email_outbox` queued safely. |
| `ENQUIRY_EMAIL_DISPATCH_ENABLED` | Plaintext flag | `false` | `false` initially → `true` at Gate 6 | `false` → leaves `enquiry_email_outbox` queued safely. |
| `CONTACT_WEBHOOK_URL` | Plaintext (optional) | Blank | Blank (unless legacy fallback desired) | Used only when Brevo vars are unset. |
| `CONTACT_WEBHOOK_SECRET` | **Secret** (optional) | Blank | Blank or distinct secret | Sent as `X-Webhook-Secret` if fallback URL set. |
| `RAZORPAY_KEY_ID` | Plaintext | `rzp_test_*` | `rzp_live_*` *(after provider access/website clearance, Gate 4 closure and explicit authorization)* | Missing → `503 PAYMENT_NOT_CONFIGURED`. |
| `RAZORPAY_KEY_SECRET` | **Secret** | Test-Mode secret | Live-Mode secret *(after provider access/website clearance, Gate 4 closure and explicit authorization)* | Missing → `503 PAYMENT_NOT_CONFIGURED`. |
| `RAZORPAY_WEBHOOK_SECRET` | **Secret** | Test-Mode webhook secret | Leave unset in Pages. Use the separate Production Worker binding. | Missing → `503 WEBHOOK_NOT_CONFIGURED`; mismatch → `401`. |
| `RAZORPAY_LIVE_RECOVERY_ENABLED` | Plaintext flag | `false` | `false` default; `'true'` only when explicitly approved | Blocks `rzp_live_*` admin manual recovery unless `'true'` **and** non-preview HTTPS `PUBLIC_PORTAL_URL`. |

### C. Dedicated Preview Webhook Worker Variables ([wrangler.toml](../../workers/razorpay-webhook-preview/wrangler.toml))

| Variable | Secret? | Value | Purpose |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Plaintext `[vars]` | `https://xmcakbwypqgccwrghjqd.supabase.co` | Isolated Preview DB only. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Encrypted Worker Secret** | Preview service role key | Calls `reconcile_razorpay_event` RPC only. |
| `RAZORPAY_WEBHOOK_SECRET` | **Encrypted Worker Secret** | Test-Mode webhook secret (`UDvWQF0J8A6KwC`) | HMAC-SHA256 verification. |

*(Production `/api/webhooks/razorpay` does not require a separate Worker unless the owner puts Production behind Cloudflare Access.)*

---

## 3. Production Database Conversion & Backup Plan (`xmcakbwypqgccwrghjqd`)

### A. In-Place Verified Conversion (Zero Additional Cost — Approved Strategy)
Per [30_XMC_PRODUCTION_CONVERSION_PLAN.md](30_XMC_PRODUCTION_CONVERSION_PLAN.md), existing Supabase project **`xmcakbwypqgccwrghjqd`** already holds all **`27/27` reviewed migrations (`0001–0027`)**, `33/33` `FORCE ROW LEVEL SECURITY` tables, and both private Storage buckets (`0` objects). Do **NOT** create another Supabase project, do **NOT** replay migrations, and do **NOT** touch `Notesopedia` (`txuyyazekegdiityhcwi`):
1. Complete Razorpay refund closure (`#22458275`) and take a fresh **post-refund off-device `.tar.gz.age` backup** via `scripts/omegaPreviewBackup.py`.
2. Unbind Preview Supabase/Razorpay env vars, retire `algotech-razorpay-webhook-preview` Worker & webhook `UDvWQF0J8A6KwC`, and remove Preview Auth redirects.
3. After explicit owner Approval B, execute [reviewed_synthetic_cleanup_preview_only.sql](../../supabase/scripts/reviewed_synthetic_cleanup_preview_only.sql) (swapping `ROLLBACK;` → `COMMIT;` only in the authorized operator session; dry-run verified on local scratch DB) — preserving owner admin `363b7ce1`, `bootstrap_first_admin` audit row `220bd978`, and `billing_settings`.
4. Verify post-install SQL suites (`linterHardening.sql`, `platformPostInstall.sql`, `paymentPostInstall.sql`) and `pre_production_synthetic_inventory.sql` (`0` `@algotech-qa.invalid` users, `0` synthetic financial rows, `5/5` immutability triggers enabled).
5. Move all future dev/QA to isolated local Docker Supabase (`supabase_db_algotech-isolated-testing`).

### B. Backup & Recovery Plan
- **Verified Pre-Conversion Snapshot (20 December 2026):** `C:\Users\Pramod\algotech-backups\hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441` passed `pyrage==1.3.0` age drill and isolated local scratch restore (`algotech_preprod_drill_20261219`, dropped after drill).
- **Mandatory Post-Refund Off-Device Copy:** Capture and encrypt a fresh post-refund snapshot (`scripts/omegaPreviewBackup.py encrypt` + `verify` on retrieved copy) before executing synthetic cleanup.
- **Ongoing Cadence (Free tier — `$0/mo`):** No automated daily backups or PITR. Run **weekly manual encrypted `supabase db dump`** + pre-migration dumps via `omegaPreviewBackup.py`, and quarterly scratch restore drills.
- **Restore Verification:** Always restore into an ephemeral local Postgres container first — never overwrite Production directly without verifying checksums and schema parity.

---

## 4. Authentication & Authorization Configuration

Configure on **`xmcakbwypqgccwrghjqd`** (`Authentication → URL Configuration`, `Providers → Email`, `Providers → Google`, `Auth → SMTP Settings`, `Auth → Rate Limits`) during conversion:
- **Site URL:** `https://algotech-website.pages.dev`.
- **Exact Redirect Allowlist (no wildcards; REMOVE Preview URLs at conversion):**
  - `https://algotech-website.pages.dev/client/dashboard`
  - `https://algotech-website.pages.dev/client/reset-password`
  - `https://algotech-website.pages.dev/workspace`
- **Google OAuth:** Web Client callback `https://xmcakbwypqgccwrghjqd.supabase.co/auth/v1/callback`; enable in Supabase Dashboard (`external.google: true`). Google OAuth never grants `admin` role.
- **Email Confirmations:** `mailer_autoconfirm = false` (mandatory; `requireAuth` rejects unconfirmed accounts).
- **Password Policy:** Minimum length **`8`** (already aligned on `xmcakbwypqgccwrghjqd`). *Note:* Leaked Password Protection is unavailable on Supabase Free tier (Pro+ feature).
- **MFA:** TOTP enabled (strongly recommended for all `admin` accounts).
- **SMTP:** `smtp-relay.brevo.com:587`, Brevo SMTP credentials, provider-supported no-cost sender verified by controlled delivery.
- **Rate Limits:** Keep `max_frequency >= 60s` per email and sensible hourly email cap (`30/hr` or Brevo plan limit).
- **Authorization Model:** Server-authoritative `public.user_roles` table only (`requireAuth` never trusts client role flags or mutable `user_metadata`); `public.reconcile_razorpay_event` executable exclusively by `service_role`; all 33 tables enforce `FORCE ROW LEVEL SECURITY`.

---

## 5. Production Webhook Security & Live Mode Payment Recovery Guard

### A. Production Webhook (`/api/webhooks/razorpay`)
- Register **one** Live-Mode webhook in **Razorpay Dashboard (Live Mode ON) → Account & Settings → Webhooks** pointing to the dedicated Production Worker URL ending in `/api/webhooks/razorpay`.
- Generate a **unique cryptographically random signing secret** distinct from Preview (`UDvWQF0J8A6KwC`) and store it in the dedicated Production Worker secret `RAZORPAY_WEBHOOK_SECRET`.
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

Gate 3 verified controlled Preview delivery. The owner chose the current Pages hostname and no domain purchase. Use chetanaagle2007@gmail.com for customer support. Verify a provider-supported no-cost SMTP and transactional sender, including any Brevo-managed address rewriting, by controlled Production delivery when the isolated target exists. If sender verification or alignment fails, keep Production email and launch blocked. No DNS records are currently required for the approved website hostname.
5. **Template fix completed in Gate 5 Prep:** [emailTemplates.ts](../../functions/api/emailTemplates.ts) now renders valid `https://` action links as clickable `<a href="..." target="_blank" rel="noopener noreferrer">` CTAs (neutralizing `http:`, `javascript:`, and `data:` schemes) and uses the portal footer (`Sent via ALGOTECH Client Portal notification service.`).

---

## 7. Security Headers & CSP Review

Reviewed [public/\_headers](../../public/_headers) against live Preview/Production responses:

| Header | Current Live Production (`8fc35c5`) | Candidate (`preview/algotech-platform` `_headers`) | Assessment |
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
   - Unsigned POST to the configured Production Worker webhook returns `401 INVALID_WEBHOOK_SIGNATURE`. The Pages webhook returns `503 WEBHOOK_NOT_CONFIGURED` with the secret unset.
   - Bad-signature POST to the configured Production Worker webhook → `401 INVALID_WEBHOOK_SIGNATURE`.
5. **Auth & Isolation (Owner Admin + 1 controlled test client):** Confirm signup confirmation email from the approved sender, login, password reset redirect, dashboard load, private document isolation, logout. Clean up test data afterward.
6. **Staged Outbound Un-Pause:** Test 1 contact/quote enquiry to owner inbox, confirm outbox record + Brevo message ID + inbox receipt and the sender shown to the recipient, then enable only the dispatch flags separately approved by the owner.
7. **Live Payment Guard:** Confirm `RAZORPAY_LIVE_RECOVERY_ENABLED=false` initially; verify checkout config only when owner authorizes Live Mode.

---

## 10. Rollback & Disaster Recovery Procedures

| Scenario | Immediate Action | Verified Anchor / Target | RTO |
| --- | --- | --- | --- |
| **Bad Frontend / Function Release** | **Cloudflare Dashboard → Pages → `algotech-website` → Deployments** → **Rollback** to last known-good deploy | **`aaa7e129-5609-403e-98ff-9b6c93121764`** (`main` commit `8fc35c5`) | < 2 minutes |
| **Runaway / Misaddressed Outbound Emails** | Set `OUTBOUND_COMMUNICATIONS_PAUSED=true` in Production env vars + redeploy | Halts all Brevo API dispatches (`submit`, `invite`, `payment_email_outbox`) | < 3 minutes |
| **Suspicious Live Payment / Recovery Issue** | Set `RAZORPAY_LIVE_RECOVERY_ENABLED=false`; if critical, blank `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` (forces `503 PAYMENT_NOT_CONFIGURED`) | Live checkout & recovery fail closed immediately without affecting public site | < 3 minutes |
| **Webhook Secret Compromise** | Rotate secret in Razorpay Dashboard (Live) + the dedicated Production Worker `RAZORPAY_WEBHOOK_SECRET` | Coordinate the change with Razorpay, then verify retry delivery and ledger reconciliation | < 5 minutes |
| **Database Corruption / Data Loss** | Restore latest verified encrypted `supabase db dump` (or Supabase Pro daily backup) into scratch DB, verify row counts/checksums, promote | Pre-cutover + weekly/daily encrypted backups | 30–120 minutes |

---

## 11. Free-Tier Infrastructure Evaluation *(Grounded in Actual Account State)*

Verified read-only on **19 December 2026** via `supabase projects list`:

| Service | Current Account State | Free-Tier Limits | Production Fit & Constraints | Potential Cost (Requires Owner Approval) |
| --- | --- | --- | --- | --- |
| **Supabase** | **Approved `$0/mo` conversion:** reuse existing `xmcakbwypqgccwrghjqd` as Production; future dev/QA moves to local Docker Supabase. `Notesopedia` (`txuyyazekegdiityhcwi`) remains untouched. | 7-day inactivity auto-pause; 500 MB DB / 1 GB Storage / 5 GB egress; no automated daily backups/PITR; no leaked-password protection. | **Zero additional cost.** Requires strict Preview unbinding, weekly manual encrypted `.tar.gz.age` off-device backups, inactivity monitoring & TOTP MFA. | **`$0/mo`** (Free tier; no paid plan approved) |
| **Cloudflare Pages & Workers** | Active Free account (`algotech-website` Pages + `algotech-razorpay-webhook-preview` Worker) | Unlimited static requests/bandwidth; 100,000 Function/Worker requests/day; 500 builds/month; 10 ms CPU/req | **Strong fit for launch.** Add Cloudflare Pro only if WAF/bot features are later needed. | **\$0/mo** (Free tier) |
| **Brevo** | Active Free account (`2/2` Gate 3 test emails delivered `<1s`) | **300 transactional emails/day**, custom-domain SPF/DKIM/DMARC supported | **Strong fit for early commercial launch.** Monitor daily quota if client volume grows. | **\$0/mo** (Free tier; paid starts only above 300/day) |
| **Razorpay** | Test Mode active (`rzp_test_`), Live Mode NOT activated; Test-Mode refund currently blocked | No monthly fee | Standard per-transaction fee (~2% domestic + GST; varies by method/plan). Requires KYC, bank verification, and website approval. | **\$0/mo fixed**; per-transaction gateway fees on live revenue only |
| **Website hostname** | algotech-website.pages.dev | Current Cloudflare Pages plan | Owner approved retaining the current hostname. Verify website approval with Razorpay and email delivery separately. | Zero upfront |

---

## 12. Final owner decisions

Use the [final owner checklist](MANUAL_OWNER_ACTIONS.md). The owner confirmed KYC approval. Razorpay case #22458275 remains open for limited account access and the Test Mode refund. Preserve the existing captured payment and Preview webhook until a real refund reconciles.

[Supabase quota](https://supabase.com/docs/guides/platform/billing-faq) · [Supabase pricing](https://supabase.com/pricing) · [Supabase backups](https://supabase.com/docs/guides/platform/backups) · [Brevo domain authentication](https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-Brevo-code-DKIM-DMARC).

## Owner-confirmed invoice configuration

Use the existing Admin → Settings billing form on the isolated Production project. The equivalent Admin Settings API payload is:

```json
{
  "businessDisplayName": "ALGOTECH Technologies",
  "taxRegistrationLabel": "",
  "taxRegistrationId": "",
  "defaultTaxRateBps": 0,
  "supportEmail": "chetanaagle2007@gmail.com"
}
```

Verify a draft invoice and PDF show the business name, zero tax and no GST registration number. Enter zero for any per-invoice tax override. Confirm exact invoice identity and address requirements with the owner or tax adviser before issuing invoices. Preserve historical invoice records and existing signed terms. These settings are prepared for the future Production project and have not been applied to a hosted database.

### Production template entry points

Use [.env.example](../../.env.example) for public build variables and [.dev.vars.example](../../.dev.vars.example) for server-side names and disabled defaults. Enter Production values in Cloudflare's Production scope. Use only the new project ref in both Supabase URLs. The [Worker template](../../workers/razorpay-webhook-preview/wrangler.production.toml.example) reuses the tested entry point. Copy it under a separate filename in the same Worker directory; replace the project placeholder, use protected secret bindings and verify the target name before any authorized deploy. Keep the original Preview config in place. Leave Pages checkout credentials blank, outbound paused and Live recovery false until specifically authorized.
