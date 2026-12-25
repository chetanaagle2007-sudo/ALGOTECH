# ALGOTECH Technologies — Founder Approvals & Actions Required

**Updated:** 25 December 2026 *(Mission 03 Final Consolidated Packages)*  
**Founder:** Chetan Aagle (`chetanaagle2007@gmail.com`)  
**Completed Autonomously in Mission 03:** GitHub `main` branch protection + Dependabot alerts + automated security fixes + `.github/dependabot.yml` (`$0`), Brevo `403` root cause resolved (`HTTP 200` on transactional SMTP stats — `8/8` delivered, `0` bounces/errors), Razorpay `Add website/app` form inspected read-only (`TVphy662FfnKUH`), live site compliance audited (`10/10` routes `200`), and `origin/main` (`8fc35c5`) non-destructively integrated on `preview/algotech-platform` @ `688e111` (zero regressions).

---

## Immediate Unavoidable Action 0 — 15-Second Test Card Click in Open Browser Pane *(Gate 4)*
- Official **Razorpay Test Checkout** modal is **already open** at `http://127.0.0.1:49173/` for **`ALG-M4TEST-1000INR` / `order_UG9brVY6zpx2VC`** (`INR 1,000.00`, `rzp_test_`, **`$0.00` real money**). Browser subagent paused per `PAYMENT_REQUIRED` iframe rule.
- **Click once:** Card → `4111 1111 1111 1111` · `12/30` · `123` → Pay → **`Success`**. Reply **`done`** and engineering will automatically verify capture, Test balance, issue the **1** authorized full **`INR 1,000.00`** refund, verify signed webhooks & DB reconciliation, and test replay idempotency.

## Immediate Approval Request 1 — Razorpay Live Website Submission (`TVphy662FfnKUH`)
*(Required to unlock `+ Generate Key` and clear `Account Access: Limited` — Review timeline: **24–48 hours**)*

- **Exact Website URL:** `https://algotech-website.pages.dev` (`Platform: Website`, Category: `"It And Software"`)
- **Two Founder Decisions Needed Before Submission:**
  1. **Business Name Match Check:** Razorpay lists **`Chetan Namdeo Agale`** (Display Name: `--`), while website/policies state **`ALGOTECH Technologies`** (owner **`Chetan Aagle`** — spelling `Agale` vs `Aagle`). Confirm whether to add Display Name **`ALGOTECH Technologies`** in Razorpay settings and confirm how to align legal/trade naming.
  2. **Login-Required Question:** `"Does your website require users to login to complete a payment?"` → Select **`Yes`** (commercial portal requires `/client/login` + reviewer test account credentials once portal is promoted) **OR** confirm submitting after Production cutover so reviewers can reach `/client/login`.
- **Money / Legal:** `$0` · No declaration accepted without your explicit go-ahead.

---

## Immediate Approval Request 2 — Consolidated Sandbox Payment + Immediate Full Refund *(Gate 4)*
*(Per closed Razorpay Support Ticket `#22458275` — Test Mode refunds require available Test balance before `T+2` settlement)*

- **Verified Pre-Flight Safety Checks (25 Dec 2026):**
  - `.dev.vars` key prefix: **`rzp_test_`** (`True` — NOT Live Mode)
  - Zero real bank account, UPI, or financial charge involved (`INR 0.00` real money)
  - Authorized Preview webhook: `UDvWQF0J8A6KwC` (`Enabled`, 7 events, `curl.exe` unsigned POST → **`401`**)
  - Outbound emails paused: `OUTBOUND_COMMUNICATIONS_PAUSED=true`, all 3 dispatch flags `false`
- **Proposed Single Execution:** Create **1** synthetic Test Mode invoice & order for **`INR 1,000.00`**, complete via official Razorpay Test card, verify capture & Test balance, and **immediately** issue **1** full **`INR 1,000.00`** Test Mode refund **before `T+2` settlement**, recording `rfnd_...` + live signed webhooks reconciled on `xmcakbwypqgccwrghjqd`. *(Does NOT prove Live Mode refund readiness — only Test Mode.)*

---

## Approval Package A — Post-Refund Off-Device Encrypted Backup *(Gate 7)*
- Capture fresh snapshot of `xmcakbwypqgccwrghjqd` **after** sandbox refund closes, encrypt (`scripts/omegaPreviewBackup.py encrypt`), escrow passphrase separately, upload to approved off-device store, download once, verify SHA-256 (`verify`), and issue written **`Approval A`**. (`$0`)

## Approval Package B — Preservation-First DB Cutover & Preview Isolation *(Gate 5)*
- Execute on `xmcakbwypqgccwrghjqd` (**`Notesopedia` untouched**, zero financial/audit deletions):
  1. Apply migration `0028_production_test_data_segregation.sql`.
  2. Run `pre_production_preservation_cutover_preview_only.sql` (`ROLLBACK;` → `COMMIT;`).
  3. State choice for demo enquiry `ec66910a`: **segregate/suppress** *(recommended)* vs. **delete**.
  4. Unbind ALL `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` env vars from **Cloudflare Pages Preview**, retire Test Worker `algotech-razorpay-webhook-preview` & webhook `UDvWQF0J8A6KwC`, and remove Preview URLs from `xmcakbwypqgccwrghjqd` Auth redirects.
  5. *(Optional prerequisite)* Switch browser profile & reconnect MCP plugins from `VS Designs` to **`ALGOTECH`** (`b830451d217b6b03cfb214db75b8606e` / `pipbxaxsdpbhuhdfesdd`).

## Approval Package C — Production Config & Commercial Launch `GO` *(Gates 8/9/10)*
1. After Razorpay approves website → generate `rzp_live_` keys & register **1** Live webhook (`POST https://algotech-website.pages.dev/api/webhooks/razorpay`, 7 events, fresh secret).
2. Populate Cloudflare Pages **Production** env vars & rotated secrets (keeping initial pause flags paused & `RAZORPAY_LIVE_RECOVERY_ENABLED=false`).
3. Save `billing_settings` in **Admin → Settings** (`ALGOTECH Technologies`, `chetanaagle2007@gmail.com`, blank GST fields, `0` tax).
4. Complete 1 non-admin Google Sign-In spot-check on `/admin/login` (`403`), written sign-off on `26_COMMERCIAL_LEGAL_OWNER_REVIEW.md` & `AI_AUTOMATION_OWNER_DRAFT.md`, and start Docker Desktop locally if you want a fresh pre-cutover PG/Mailpit rerun.
5. Issue explicit written **`Approval C (GO)`** naming the approved SHA to fast-forward `main` (rollback anchor retained: `8fc35c5` / `aaa7e129-5609-403e-98ff-9b6c93121764`), run smoke tests, un-pause outbound email intentionally, and approve final Production screenshots & LinkedIn post. *(Separate approval required for any `INR 10.00` Live smoke payment.)*
