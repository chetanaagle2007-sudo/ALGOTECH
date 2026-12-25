# ALGOTECH Technologies — Consolidated Founder Decision Package

**Updated:** 25 December 2026 *(Final Launch Gate Execution — Single Consolidated Approval Package)*  
**Founder:** Chetan Aagle (legal PAN/KYC proprietor: **`Chetan Namdeo Agale`**) · `chetanaagle2007@gmail.com`  
**Release Candidate:** `preview/algotech-platform` (base `f6e19c320358db3ab14d43ae5922374637073b6d` + legal disclosure & `ec66910a` preserve-and-segregate commit)  
**Rollback Anchor (`origin/main`):** `8fc35c554a51aed2b5efe34b21aa2727d985843a` (`aaa7e129-5609-403e-98ff-9b6c93121764`)

---

## Immediate Unavoidable Action 0 — Complete Preserved Sandbox Test Card Click *(Gate 4)*
- **Order:** `order_UG9brVY6zpx2VC` (`ALG-M4TEST-1000INR`, **`INR 1,000.00`**, `rzp_test_`, **`status: "created"`, `attempts: 0`, `amount_paid: 0`**, **`\$0.00` real money**). No duplicate order created.
- **Action:** In the open browser pane at `http://127.0.0.1:49173/` (`HTTP 200`), click Card → `4111 1111 1111 1111` · `12/30` · `123` → Pay → **`Success`**, then reply **`done`**.
- **Auto-executed immediately after:** capture check, Test balance check, **1** full `INR 1,000.00` Test Mode refund (`rfnd_...`), signed webhook & DB reconciliation, replay dedup check, and final post-refund encrypted `.tar.gz.age` backup (`Approval A`).

---

## Consolidated Decision Package — Approvals A, B & Limited Staged Production Deployment
> **Distinct Scopes & Dependencies:** Each scope below may be approved together in one message (e.g., `"Approve A + B + Staged"`) or individually. Execution respects strict ordering: **Refund reconciled → `Approval A` (backup verified) → `Approval B` (DB cutover & Preview isolation) → Limited Staged Production Deployment (Option 3, Live payments OFF `503`) → Razorpay website review (`1–3` working days) → `Approval C` (separate Live launch gate)**.

| # | Gate / Scope | Exact Proposed Configuration / Action | Dependency | Cost |
| --- | --- | --- | --- | --- |
| **1** | **`Approval A`** · Final Backup Destination | **Recommended Primary:** Dedicated **private** GitHub repo `chetanaagle2007-sudo/algotech-encrypted-backups` storing **only** age-encrypted `.tar.gz.age` + `SHA256SUMS.txt` + non-secret `BACKUP_RECEIPT.txt` (passphrase escrowed separately in founder's password manager — never committed). **Alternative:** Personal Google Drive (`chetanaagle2007@gmail.com` → `ALGOTECH-Encrypted-Backups/`). *Note: local `C:\Users\Pramod\OneDrive` belongs to `pramodaagle007@outlook.com` and is excluded for account isolation.* | After `order_UG9brVY6zpx2VC` refund reconciles | `\$0` |
| **2** | **`Approval B` (B1)** · Hosted Migration `0028` | Apply forward-only `supabase/migrations/0028_production_test_data_segregation.sql` on `xmcakbwypqgccwrghjqd` (`Notesopedia` untouched). | After `Approval A` verified | `\$0` |
| **3** | **`Approval B` (B2)** · Preservation-First DB Cutover | Commit `pre_production_preservation_cutover_preview_only.sql` on `xmcakbwypqgccwrghjqd`: bans 3 `@algotech-qa.invalid` accounts, clears QA sessions & unsent synthetic outboxes (`payment_email_outbox` + `enquiry_email_outbox` for `ec66910a`), **preserves and segregates `ec66910a` + ALL historical financial/audit records (`0` deletions)**, keeps `5/5` immutability triggers & `34/34` forced RLS active. | After B1 | `\$0` |
| **4** | **`Approval B` (B3)** · Billing Settings | Update `public.billing_settings` (`default`): `business_display_name = "ALGOTECH Technologies"`, `support_email = "chetanaagle2007@gmail.com"`, blank GST fields, `default_tax_rate_bps = 0`. | After B1 | `\$0` |
| **5** | **`Staged` (Manifest 1)** · Production Env Config | Apply **Manifest 1** on Cloudflare Pages **Production** ([PRODUCTION_DEPLOYMENT_PLAN.md](docs/launch/PRODUCTION_DEPLOYMENT_PLAN.md#manifest-1--limited-staged-production-review-option-3--payments-disabled)): `VITE_*`, `SUPABASE_*`, `BREVO_API_KEY`, `OUTBOUND_COMMUNICATIONS_PAUSED=true`, all 3 dispatch flags `false`, `RAZORPAY_LIVE_RECOVERY_ENABLED=false`; **`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` EXPLICITLY UNSET (`503`)**; remove unused legacy `RESEND_API_KEY` (`0` code refs). | Before S2 | `\$0` |
| **6** | **`Approval B` (B4)** · Preview Isolation | Unbind `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` from Cloudflare Pages Preview; remove Preview URLs from `xmcakbwypqgccwrghjqd` Auth redirects. *Defer retiring Test Worker `algotech-razorpay-webhook-preview` & webhook `UDvWQF0J8A6KwC` until **after** `order_UG9brVY6zpx2VC` refund closes.* | After B2 (Worker retirement after refund) | `\$0` |
| **7** | **`Staged` (S1)** · Restricted Razorpay Reviewer Account | Create `1` dedicated synthetic account (`role = 'client'` ONLY, `0` admin rights, `0` real client data, `1` synthetic sample invoice). Delivered privately via Razorpay Dashboard `Login Required: Yes` form. **Banned/revoked immediately** post-approval. | After B2 + S2 | `\$0` |
| **8** | **`Staged` (S2)** · Limited Staged Production Deploy | Non-destructively promote approved SHA (`preview/algotech-platform` → `main` via `-s ours` over `8fc35c5`) to `https://algotech-website.pages.dev` with Auth enabled, **Live payments disabled (`503`)**, and outbound emails paused. Submit `https://algotech-website.pages.dev` (`Category: IT and Software`, `Login Required: Yes`) **only after confirming** Razorpay accepts fail-closed `503` staged review (or provide isolated Test Mode checkout demo if requested). | After A + B1–B4 + Manifest 1 | `\$0` |
| **9** | **`Staged` (S3)** · Legal Identity & Checkout Branding | Disclosed on `/terms`, `/privacy-policy`, `/refund-policy`: **`ALGOTECH Technologies`** · **`Individual / Unregistered`** · legal proprietor (verified PAN/KYC) **`Chetan Namdeo Agale`** (publicly styled **`Chetan Aagle`**) · `Pune, Maharashtra, India` · `chetanaagle2007@gmail.com`. Set Razorpay Checkout Styling to **`ALGOTECH Technologies`** where permitted without altering locked KYC records. | Included in S2 | `\$0` |
| **10** | **`Staged` (S4)** · Rollback Procedure | Instant revert anchor: `8fc35c554a51aed2b5efe34b21aa2727d985843a` / Cloudflare Pages deploy `aaa7e129-5609-403e-98ff-9b6c93121764` + pre-cutover encrypted backup (`Approval A`). | Always ready | `\$0` |

### Razorpay Website Review Reality Check *(Official Documentation — 25 Dec 2026)*
- Website verification is mandatory before Live API keys (`rzp_live_`) can be generated (`1–3` working days typical review).
- Official requirements: functional public site (no under-construction pages), clear service descriptions/pricing model, working **Terms & Conditions**, **Privacy Policy**, **Cancellation & Refund Policy**, legal business/proprietor name, location, and active support email.
- **Honest Login/Checkout Handling:** Live Mode keys **cannot** exist prior to website approval, so staged fail-closed `503` on the reviewer invoice is **not** misrepresented as live checkout. Confirm directly with Razorpay support/reviewer notes whether staged `503` satisfies review or whether they request a brief Test Mode checkout demonstration.

---

## Subsequent Separate Gate — `Approval C` (Final Commercial Launch `GO`)
Triggered **only after** Razorpay approves `https://algotech-website.pages.dev` and unlocks `+ Generate Key`:
1. Generate authorized `rzp_live_` credentials + register Live webhook (`POST https://algotech-website.pages.dev/api/webhooks/razorpay`, 7 events, fresh secret).
2. Apply **Manifest 2** on Cloudflare Pages **Production** (keep `RAZORPAY_LIVE_RECOVERY_ENABLED=false` initially).
3. Verify Live payment/refund eligibility, settlement config (`T+2`), and 1 non-admin Google Sign-In spot-check on `/admin/login` (`403`).
4. Optional controlled **`INR 10.00`** Live smoke payment & refund (separate explicit founder approval; ~`INR 0.24` non-refundable fee).
5. Un-pause outbound emails intentionally (`OUTBOUND_COMMUNICATIONS_PAUSED=false`), run production smoke suite, finalize [LINKEDIN_LAUNCH_PACKAGE.md](LINKEDIN_LAUNCH_PACKAGE.md) (**do not publish without explicit founder approval**).
