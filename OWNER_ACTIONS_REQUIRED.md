# ALGOTECH Technologies — Founder Approvals & Actions Required

**Updated:** 25 December 2026 *(Mission 06 Final Consolidated Approval Packages)*  
**Founder:** Chetan Aagle (`chetanaagle2007@gmail.com`)  
**Completed Autonomously in Mission 06:** Complete **9/9 `exit 0`** authentic Supabase-compatible Docker PostgreSQL + Mailpit verification (`LINTER_HARDENING_OK`, `PRESERVATION_SEGREGATION_DRY_RUN_OK`, `34/34` forced RLS, `5/5` immutability triggers, rollback `0` rows, `9/9` spoofed-JWT admin guards denied, payment/refund state machine + over-refund guard, Mailpit password recovery E2E), verified `RESEND_API_KEY` has `0` codebase refs, verified `503` fail-closed payment APIs, and assembled Dual Production Configuration Manifests + Limited Staged Release Approval Package in [PRODUCTION_DEPLOYMENT_PLAN.md](docs/launch/PRODUCTION_DEPLOYMENT_PLAN.md).

---

## Immediate Unavoidable Action 0 — 15-Second Test Card Click in Open Browser Pane *(Gate 4)*
- Official **Razorpay Test Checkout** modal is **already live** at `http://127.0.0.1:49173/` (`HTTP 200`, daemon `task-2323`) for **`ALG-M4TEST-1000INR` / `order_UG9brVY6zpx2VC`** (`INR 1,000.00`, `rzp_test_`, **`status: "created"`, `attempts: 0`, `$0.00` real money**). Browser subagent paused per `PAYMENT_REQUIRED` iframe rule.
- **Click once:** Card → `4111 1111 1111 1111` · `12/30` · `123` → Pay → **`Success`**. Reply **`done`** and engineering will automatically verify capture, Test balance, issue the **1** authorized full **`INR 1,000.00`** refund, verify `rfnd_...` + live signed webhooks & DB reconciliation, test replay idempotency, and generate the final post-refund encrypted backup for `Approval A`.

---

## Approval Package A — Post-Refund Off-Device Encrypted Backup *(Gate 7)*
- Triggered **after** `order_UG9brVY6zpx2VC` refund closes: generate fresh `.tar.gz.age` snapshot of `xmcakbwypqgccwrghjqd` (`scripts/omegaPreviewBackup.py encrypt`), escrow passphrase separately in password manager, approve exact off-device destination, transfer and verify destination SHA-256 (`verify`), and issue written **`Approval A`**. (`$0`)

---

## Approval Package B — Preservation-First DB Cutover & Preview Isolation *(Gate 5)*
- Execute on `xmcakbwypqgccwrghjqd` (**`Notesopedia` untouched**, zero financial/audit deletions):
  1. Apply migration `0028_production_test_data_segregation.sql`.
  2. Commit `pre_production_preservation_cutover_preview_only.sql` (bans 3 QA accounts, preserves all immutable financial/audit records, clears synthetic `payment_email_outbox`).
  3. State choice for demo enquiry `ec66910a`: **segregate/suppress** *(recommended)* vs. **delete**.
  4. Unbind ALL `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` env vars from **Cloudflare Pages Preview** so Preview cannot touch Production data.
  5. *(After `order_UG9brVY6zpx2VC` refund closes)* Retire Test Worker `algotech-razorpay-webhook-preview`, Test webhook `UDvWQF0J8A6KwC`, and Preview Auth redirects from `xmcakbwypqgccwrghjqd`.

---

## Separate Approval — Limited Staged Production Review *(Option 3 — Razorpay Website Approval, `24–48h`)*
- Full package & Manifest 1 documented in [docs/launch/PRODUCTION_DEPLOYMENT_PLAN.md](docs/launch/PRODUCTION_DEPLOYMENT_PLAN.md#3-consolidated-limited-staged-release-approval-package-option-3--razorpay-website-approval).
- **Requires:** Approval B subset (items 1–4 above) + **Manifest 1** Production bindings (Live `RAZORPAY_*` **EXPLICITLY UNSET** → fail-closed `503`; `OUTBOUND_COMMUNICATIONS_PAUSED=true`; safe removal of unused legacy `RESEND_API_KEY`).
- **Reviewer Account:** `1` dedicated synthetic `client` account (`role='client'`, 0 admin rights, 0 real client data, 1 synthetic sample invoice, revoked immediately post-approval).
- **Two Founder Confirmations Before Submitting `https://algotech-website.pages.dev` (`Category: "It And Software"`, `Login Required = Yes`):**
  1. **Legal & Brand Disclosure:** Confirm trade name **`ALGOTECH Technologies`** alongside locked PAN/KYC legal proprietor **`Chetan Namdeo Agale`** (publicly styled **`Chetan Aagle`**) + Checkout Styling preference (Text only / Wordmark / Logo & Text). Do **not** alter locked KYC fields.
  2. **Provider Review Pathway:** Confirm Razorpay accepts staged fail-closed (`503`) portal review (or requests an isolated Test Mode checkout demonstration). Zero inaccurate declarations.
- **Money / Risk:** `$0` · Zero live charges possible · Instant rollback anchor `8fc35c5` / `aaa7e129-5609-403e-98ff-9b6c93121764`.

---

## Approval Package C — Full Payment-Enabled Production & Commercial Launch `GO` *(Gates 8/9/10)*
1. After Razorpay approves website → generate `rzp_live_` keys & register **1** Live webhook (`POST https://algotech-website.pages.dev/api/webhooks/razorpay`, 7 events, fresh secret).
2. Apply **Manifest 2** on Cloudflare Pages **Production** (keeping `RAZORPAY_LIVE_RECOVERY_ENABLED=false` initially).
3. Save `billing_settings` in **Admin → Settings** (`ALGOTECH Technologies`, `chetanaagle2007@gmail.com`, blank GST fields, `0` tax).
4. Complete 1 non-admin Google Sign-In spot-check on `/admin/login` (`403`) and written sign-off on `26_COMMERCIAL_LEGAL_OWNER_REVIEW.md` & `AI_AUTOMATION_OWNER_DRAFT.md`.
5. Issue explicit written **`Approval C (GO)`** naming the approved SHA to promote `main` non-destructively, run smoke tests, un-pause outbound email intentionally, and approve final Production screenshots & LinkedIn post. *(Separate approval required for any `INR 10.00` Live smoke payment.)*
