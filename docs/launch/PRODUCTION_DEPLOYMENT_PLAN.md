# Production Deployment Plan

**Updated:** 25 December 2026 *(Final Launch Gate Execution — Consolidated Package Ready)*  
**Target Production URL:** `https://algotech-website.pages.dev`  
**Integrated Release Candidate (`preview/algotech-platform`):** `f6e19c320358db3ab14d43ae5922374637073b6d` *(plus Final Gate legal disclosure & `ec66910a` preserve-and-segregate commit; integrates `origin/main` `8fc35c5` ancestry via `-s ours` with **0 files regressed** vs `406b756`; `git merge-base --is-ancestor origin/main 688e111` = `exit 0`)*  
**Rollback Anchor (`origin/main`):** `8fc35c554a51aed2b5efe34b21aa2727d985843a` (Cloudflare Pages deploy `aaa7e129-5609-403e-98ff-9b6c93121764`)  
**Status:** **`Blocked — Pending Sandbox Refund (`order_UG9brVY6zpx2VC`), Razorpay Website Review Pathway/Approval & Approvals A / B / Staged / C`**

---

## 1. Mandatory Pre-Deployment Prerequisites
1. Sandbox payment/refund closure on preserved order **`order_UG9brVY6zpx2VC`** (`ALG-M4TEST-1000INR`, `INR 1,000.00`, `rzp_test_`) — **1** full refund (`rfnd_...`) reconciled with live signed webhooks (`ALG-M4TEST-1000INR` → `refunded`).
2. **`Approval A`:** Post-refund off-device `.tar.gz.age` backup of `xmcakbwypqgccwrghjqd` retrieved and verified (`scripts/omegaPreviewBackup.py verify`).
3. **`Approval B`:** Migration `0028` applied + `pre_production_preservation_cutover_preview_only.sql` committed (`0` financial/audit deletions; demo enquiry `ec66910a` disposition applied); Preview DB/Razorpay env vars unbound; Test Worker `algotech-razorpay-webhook-preview` & webhook `UDvWQF0J8A6KwC` retired (after refund closes); Preview Auth redirects removed.
4. Brevo Production sender test verified; Razorpay Live Mode website approved & Live webhook registered; Cloudflare Pages **Production** env vars & rotated secrets populated (initial safety flags paused); `billing_settings` updated; legal/AI draft written sign-off logged.

---

## 2. Dual Production Configuration Manifests *(Audited 25 Dec 2026)*

Verified across every `env.*` reference in `functions/` & `workers/` and every `import.meta.env.*` reference in `src/`.
- **Legacy `RESEND_API_KEY`:** Verified **`0` references** across `src/`, `functions/`, `scripts/`, `workers/`, `.github/`, `tests/`, `package.json`, `.dev.vars.example`, and `.env.example` — **safe to remove** during Production configuration (not removed yet pending approval).
- **Fail-Closed `503` Verified When `RAZORPAY_*` Unset:**
  - `functions/api/payments/create-order.ts` (lines 36–43) → **`503 PAYMENT_NOT_CONFIGURED`**
  - `functions/api/payments/verify.ts` (lines 38–40) → **`503 PAYMENT_NOT_CONFIGURED`**
  - `functions/api/webhooks/razorpay.ts` (line 23) → **`503 WEBHOOK_NOT_CONFIGURED`**
  - Automated proof: `npm test` (`92/92 PASS`, including `missing-config 503` in `tests/platformSecurity.test.ts` and `tests/paymentMatrixComplete.test.ts`).

### Current Cloudflare Pages Production Secrets (Read-Only Inventory)
`CONTACT_RECIPIENT_EMAIL`, `CONTACT_SENDER_EMAIL`, `ENQUIRY_RATE_LIMIT_SECRET`, `RESEND_API_KEY` *(legacy — 0 code refs)*.

### Manifest 1 — Limited Staged Production Review *(Option 3 — Payments Disabled)*

| Variable / Secret | Type | Required Value / Rule |
| --- | --- | --- |
| `VITE_SITE_URL` | Plaintext | `https://algotech-website.pages.dev` |
| `VITE_SUPABASE_URL` | Plaintext | `https://xmcakbwypqgccwrghjqd.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Plaintext | Public anon key of `xmcakbwypqgccwrghjqd` |
| `VITE_PUBLIC_CONTACT_EMAIL` | Plaintext | `chetanaagle2007@gmail.com` |
| `VITE_PUBLIC_CONTACT_EMAIL_APPROVED` | Plaintext | `true` |
| `VITE_SOCIAL_GITHUB` / `LINKEDIN` / `X` | Plaintext | Optional verified URLs (blank allowed) |
| `SUPABASE_URL` | Plaintext | `https://xmcakbwypqgccwrghjqd.supabase.co` |
| `SUPABASE_ANON_KEY` | Plaintext | Public anon key of `xmcakbwypqgccwrghjqd` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Rotated/current service-role key of `xmcakbwypqgccwrghjqd` |
| `PUBLIC_PORTAL_URL` | Plaintext | `https://algotech-website.pages.dev` |
| `BREVO_API_KEY` | **Secret** | Least-privilege transactional Brevo key (`$0` tier) |
| `CONTACT_SENDER_EMAIL` | Plaintext | Verified Brevo sender (keep existing) |
| `CONTACT_RECIPIENT_EMAIL` | Plaintext | `chetanaagle2007@gmail.com` (keep existing) |
| `ENQUIRY_RATE_LIMIT_SECRET` | **Secret** | Keep existing (or rotate cleanly) |
| `OUTBOUND_COMMUNICATIONS_PAUSED` | Plaintext | **`true`** *(zero outbound emails during review)* |
| `CLIENT_INVITATIONS_ENABLED` | Plaintext | **`false`** |
| `PAYMENT_EMAIL_DISPATCH_ENABLED` | Plaintext | **`false`** |
| `ENQUIRY_EMAIL_DISPATCH_ENABLED` | Plaintext | **`false`** |
| `RAZORPAY_LIVE_RECOVERY_ENABLED` | Plaintext | **`false`** |
| `RAZORPAY_KEY_ID` | **UNSET** | **EXPLICITLY UNSET** → `503 PAYMENT_NOT_CONFIGURED` |
| `RAZORPAY_KEY_SECRET` | **UNSET** | **EXPLICITLY UNSET** → `503 PAYMENT_NOT_CONFIGURED` |
| `RAZORPAY_WEBHOOK_SECRET` | **UNSET** | **EXPLICITLY UNSET** → `503 WEBHOOK_NOT_CONFIGURED` |
| `RESEND_API_KEY` | **REMOVE** | Verified `0` codebase refs — safe to delete at cutover |
| `CONTACT_WEBHOOK_URL` / `_SECRET` | Optional | Leave unset unless generic fallback webhook desired |

### Manifest 2 — Full Payment-Enabled Commercial Production *(Post-Website Approval & `Approval C`)*
Identical to Manifest 1, **plus**:
- `RAZORPAY_KEY_ID` (**Secret**): Live Mode `rzp_live_...` *(never copy `rzp_test_` keys to Production!)*
- `RAZORPAY_KEY_SECRET` (**Secret**): Live Mode secret
- `RAZORPAY_WEBHOOK_SECRET` (**Secret**): Fresh dedicated secret for Live webhook `POST https://algotech-website.pages.dev/api/webhooks/razorpay` (7 events)
- `RAZORPAY_LIVE_RECOVERY_ENABLED`: Keep **`false`** unless an approved Live recovery operation requires it
- Staged outbound un-pause **only after** smoke verification: `OUTBOUND_COMMUNICATIONS_PAUSED=false`, then enable `ENQUIRY_EMAIL_DISPATCH_ENABLED`, `CLIENT_INVITATIONS_ENABLED`, `PAYMENT_EMAIL_DISPATCH_ENABLED` intentionally one by one.

---

## 3. Consolidated Limited Staged Release Approval Package *(Option 3 — Razorpay Website Review)*

Because ALGOTECH's intended commercial payment workflow **requires client authentication** (`/client/login` → `/client/invoices`), answering `No` to Razorpay's login-required question would be inaccurate.

| Option | Mechanism | Assessment | Recommendation |
| --- | --- | --- | --- |
| **1. Protected Preview Access** | Point Razorpay reviewers to Access-protected Preview | External reviewers cannot bypass Access SSO without weakening Access. | **Not Recommended** |
| **2. Unrestricted Preview Access** | Disable Cloudflare Access on Preview | Breaks environment isolation. | **Rejected (Unsafe)** |
| **3. Limited Staged Production Review** | Promote commercial platform to `https://algotech-website.pages.dev` with **Manifest 1** (Live `RAZORPAY_*` UNSET / `503`), `OUTBOUND_COMMUNICATIONS_PAUSED=true`, **1 restricted `client` reviewer account**, truthful **`Login Required = Yes`** | Reviewers inspect exact Production domain, policies, `/client/login`, and invoice UI with **zero live charges, zero real client data, zero admin access, zero outbound emails**. | **`RECOMMENDED` (Separate Limited-Release Approval)** |
| **4. Support-Assisted Review** | Ask Razorpay to review Preview demo/screenshots | Slower; often still requires live login URL. | **Fallback Only** |
| **5. Full Live Launch Before Approval** | Enable Live payments before approval | Impossible — `+ Generate Key` disabled until website approval. | **Not Possible** |

### Exact Scope Requiring Separate Founder Sign-Off (Staged Review Approval)
- **Single Consolidated Approval Table:** See [OWNER_ACTIONS_REQUIRED.md](../../OWNER_ACTIONS_REQUIRED.md) for the full 10-item consolidated decision table combining `Approval A` (recommended `$0` private GitHub repo `chetanaagle2007-sudo/algotech-encrypted-backups`; local `OneDrive` belongs to `pramodaagle007@outlook.com` and is excluded), `Approval B` (B1–B4, including founder-confirmed `ec66910a` preserve-and-segregate), and Limited Staged Production Deployment (Manifest 1 + S1–S4).
- **Required `Approval B` Subset BEFORE Staged Review:**
  - Apply migration `0028_production_test_data_segregation.sql` on `xmcakbwypqgccwrghjqd`
  - Commit `pre_production_preservation_cutover_preview_only.sql` (bans 3 QA accounts, preserves and segregates `ec66910a` + all immutable financial/audit records with `0` deletions, clears unsent synthetic outbox rows)
  - Save `billing_settings` (`ALGOTECH Technologies`, `chetanaagle2007@gmail.com`, blank GST fields, `0` tax)
  - Unbind `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` from **Cloudflare Pages Preview** so Preview cannot touch Production data
  - *Deferred until AFTER `order_UG9brVY6zpx2VC` refund closes:* retiring `algotech-razorpay-webhook-preview` Worker and Test webhook `UDvWQF0J8A6KwC`
- **Restricted Reviewer Account:** `1` dedicated synthetic account (`role = 'client'` ONLY, `0` admin rights, `0` access to real client data), viewing `1` synthetic sample invoice (`Live` payment buttons return fail-closed `503`). **Revoke/ban immediately** after Razorpay approval completes.
- **Provider Confirmation Requirement:** Confirm with Razorpay that staged fail-closed (`503`) portal review satisfies their reviewer checklist (or offer an isolated Test Mode checkout demonstration if requested). **Never submit inaccurate declarations.**
- **Business, Legal & Checkout Styling Alignment (`TVphy662FfnKUH`):**
  - Trade / customer-facing name: **`ALGOTECH Technologies`** | Status: **`Individual / Unregistered`**
  - Locked verified PAN/KYC legal proprietor: **`Chetan Namdeo Agale`** *(publicly styled founder name: **`Chetan Aagle`** — retain locked KYC field untouched; include accurate proprietor/trade-name disclosure on legal pages & Checkout Styling → Brand Name / Logo: Text only / Wordmark / Logo & Text; note Dashboard Account Details `Display Name` is internal only).*
- **Cloudflare Bindings:** Apply **Manifest 1** only (no Live `RAZORPAY_*` secrets; safe removal of unused `RESEND_API_KEY`).
- **Rollback Anchor:** Instant revert to `8fc35c554a51aed2b5efe34b21aa2727d985843a` / deploy `aaa7e129-5609-403e-98ff-9b6c93121764`.

---

## 4. Non-Destructive Promotion Strategy (`preview/algotech-platform` → `main`)
> **CRITICAL:** `origin/main` (`8fc35c5`) is a restricted public-only commit that **deleted** `functions/api/submit.ts`, `functions/api/emailTemplates.ts`, `src/lib/*`, and `src/components/forms/*`. **Never** merge `origin/main` carelessly over `preview/algotech-platform`.

```bash
# Run ONLY after explicit founder approval naming <APPROVED_SHA>:
git fetch origin
git checkout -B release/prod-cutover origin/preview/algotech-platform
git merge -s ours origin/main -m "release(prod): promote approved commercial platform (<APPROVED_SHA>) over public-only 8fc35c5"
git diff --stat origin/preview/algotech-platform..HEAD   # MUST be empty (zero regressions!)
```

## 5. Post-Deploy Verification Sequence
1. Confirm Cloudflare Pages Production deployment serves the exact approved SHA on `https://algotech-website.pages.dev`.
2. Run `node scripts/omegaReleaseSmoke.mjs production`.
3. Verify `HTTP 200` on `/`, `/services`, `/solutions`, `/projects`, `/support`, `/quote`, `/client/login`, `/admin/login`.
4. Verify commercial HSTS, CSP, `X-Frame-Options: DENY`, and `noindex, nofollow` + `private, no-store` on `/client/*` and `/admin/*`.
5. Verify fail-closed APIs (`401` unauthenticated `/api/payments/create-order`, `503` when `RAZORPAY_*` unset during Staged Review, `405` `GET /api/webhooks/razorpay`, `401` invalid signature when Live secret set).
6. Verify owner admin login + TOTP MFA, default admin dashboard shows `0` live synthetic records (`?includeArchivedTest=true` shows preserved archive), and `billing_settings` PDF renders `ALGOTECH Technologies`.
7. After `Approval C`, execute staged outbound un-pause intentionally, capture real **Production** screenshots, and hold LinkedIn launch until founder approval.
