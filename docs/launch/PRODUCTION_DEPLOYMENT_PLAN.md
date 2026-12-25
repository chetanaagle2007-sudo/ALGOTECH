# Production Deployment Plan

**Updated:** 25 December 2026 *(Mission 03 Integrated Candidate Ready)*  
**Target Production URL:** `https://algotech-website.pages.dev`  
**Integrated Release Candidate (`preview/algotech-platform`):** `688e111e3510b7556524a390531735d9dd04ab52` *(integrates `origin/main` `8fc35c5` ancestry via `-s ours` with **0 files regressed** vs `406b756`; `git merge-base --is-ancestor origin/main 688e111` = `exit 0`)*  
**Rollback Anchor (`origin/main`):** `8fc35c554a51aed2b5efe34b21aa2727d985843a` (Cloudflare Pages deploy `aaa7e129-5609-403e-98ff-9b6c93121764`)  
**Status:** **`Blocked — Pending Razorpay Website Approval, Sandbox Refund Closure & Approvals A / B / C`**

## 1. Mandatory Pre-Deployment Prerequisites
1. Razorpay Ticket `#22458275` resolved + **1** real Test Mode refund (`rfnd_...`) reconciled (`ALG-G4TEST-100INR` → `refunded`).
2. **`Approval A`:** Post-refund off-device `.tar.gz.age` backup of `xmcakbwypqgccwrghjqd` retrieved and verified (`scripts/omegaPreviewBackup.py verify`).
3. **`Approval B`:** Migration `0028` applied + `pre_production_preservation_cutover_preview_only.sql` committed (`0` financial/audit deletions; demo enquiry `ec66910a` disposition applied); Preview env vars unbound; Test Worker `algotech-razorpay-webhook-preview` & webhook `UDvWQF0J8A6KwC` retired; Preview Auth redirects removed.
4. Brevo Production no-cost sender test passed; Razorpay Live Mode cleared & Live webhook registered; Cloudflare Pages **Production** env vars & rotated secrets populated (initial safety flags paused); `billing_settings` updated; legal/AI draft written sign-off logged.

## 2. Non-Destructive Promotion Strategy (`preview/algotech-platform` → `main`)
> **CRITICAL:** `origin/main` (`8fc35c5`) is a restricted public-only commit that **deleted** `functions/api/submit.ts`, `functions/api/emailTemplates.ts`, `src/lib/*`, and `src/components/forms/*`. **Never** merge `origin/main` carelessly over `preview/algotech-platform`.

```bash
# Run ONLY after explicit founder Approval C naming <APPROVED_SHA>:
git fetch origin
git checkout -B release/prod-cutover origin/preview/algotech-platform
# Merge origin/main ancestry using -s ours so 100% of the commercial tree is preserved:
git merge -s ours origin/main -m "release(prod): promote approved commercial platform (<APPROVED_SHA>) over public-only 8fc35c5"
git diff --stat origin/preview/algotech-platform..HEAD   # MUST be empty (zero regressions!)
# Open PR -> main (or push after Approval C), verify CI green, merge to main.
```

## 3. Post-Deploy Verification Sequence
1. Confirm Cloudflare Pages Production deployment serves the exact approved SHA on `https://algotech-website.pages.dev`.
2. Run `node scripts/omegaReleaseSmoke.mjs production`.
3. Verify `HTTP 200` on `/`, `/services`, `/solutions`, `/projects`, `/support`, `/quote`, `/client/login`, `/admin/login`.
4. Verify commercial `Strict-Transport-Security`, `Content-Security-Policy` (`checkout.razorpay.com`, `*.supabase.co`, `lumberjack.razorpay.com` blocked), `X-Frame-Options: DENY`, and `noindex, nofollow` + `private, no-store` on `/client/*` and `/admin/*`.
5. Verify fail-closed APIs (`401` unauthenticated `/api/payments/create-order`, `405` `GET /api/webhooks/razorpay`, `401` invalid signature).
6. Verify owner admin login + TOTP MFA, default admin dashboard shows `0` live synthetic records (`?includeArchivedTest=true` shows preserved archive), and `billing_settings` PDF renders `ALGOTECH Technologies`.
7. Execute staged outbound un-pause (`OUTBOUND_COMMUNICATIONS_PAUSED=false`, enabling dispatch flags one by one) after founder confirms.
8. Capture real **Production** screenshots and prepare LinkedIn launch approval.

## 4. Decision 2 — Razorpay Website Approval Pathway Evaluation (`TVphy662FfnKUH`)

Because ALGOTECH's intended commercial payment workflow **requires client login** (`/client/login` → `/client/invoices`), answering `No` to Razorpay's login-required question would be inaccurate. Evaluation of all 5 options:

| Option | Mechanism | Assessment | Recommendation |
| --- | --- | --- | --- |
| **1. Protected Preview Access** | Point Razorpay reviewers to Cloudflare Access-protected Preview URL | Reviewers cannot bypass Access SSO without issuing external Access seats or weakening Access. | **Not Recommended** |
| **2. Unrestricted Preview Access** | Remove Cloudflare Access on Preview | Exposes pre-production environment & breaks isolation policy. | **Rejected (Unsafe)** |
| **3. Dedicated Restricted Reviewer Credentials on Staged Production** | Promote commercial platform to `https://algotech-website.pages.dev` with Auth enabled, **`RAZORPAY_*` Live keys UNSET (fail-closed `503`)**, `OUTBOUND_COMMUNICATIONS_PAUSED=true`, **1 lowest-privilege `client` reviewer account** (`user_roles = 'client'`, 0 admin access) viewing **1 synthetic sample invoice**, truthful **`Login Required = Yes`** | Reviewers verify the **exact real Production domain**, real policy pages, real `/client/login`, and real invoice UX with **zero risk of live financial charges**, **zero real client data**, **zero admin access**, and **zero email dispatch**. | **`RECOMMENDED` (Requires Separate Limited-Release Founder Approval)** |
| **4. Razorpay Support-Assisted Review** | Open ticket asking manual review of Preview screenshots/demo video | Slow, unpredictable, often still requires live reachable login URL before `+ Generate Key` unlocks. | **Fallback Only** (if staged release declined) |
| **5. Full Live Launch Before Approval** | Promote commercial site with Live payments active | Impossible — **`+ Generate Key` is disabled** until website approval succeeds. | **Not Possible** |

### Recommended Limited Staged Production Review Package *(Separate Founder Approval Required)*
- **Target URL:** `https://algotech-website.pages.dev` (fast-forward integrated SHA `688e111+` after `Approval B` cleans/segregates DB).
- **Safety Flags During Review (`24–48 hours`):**
  - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`: **UNSET** (checkout endpoints return fail-closed `503` — zero live charges possible).
  - `OUTBOUND_COMMUNICATIONS_PAUSED=true`, all 3 dispatch flags `false`, `RAZORPAY_LIVE_RECOVERY_ENABLED=false`.
- **Reviewer Account:** 1 dedicated disposable `client` account (e.g. `razorpay-reviewer@...`), `role = 'client'` ONLY, linked solely to 1 synthetic sample invoice/project. **Immediately ban/revoke** after approval completes.
- **Razorpay Submission Details:** Platform `Website`, Category `"It And Software"`, URL `https://algotech-website.pages.dev`, Display Name `ALGOTECH Technologies` (with legal-name disclosure `"Chetan Namdeo Agale"` on policies), **`Login Required = Yes`** + reviewer client credentials entered **directly inside Razorpay Dashboard** (never posted publicly).
- **Rollback Anchor:** `8fc35c554a51aed2b5efe34b21aa2727d985843a` / deploy `aaa7e129-5609-403e-98ff-9b6c93121764`.
