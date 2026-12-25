# ALGOTECH Technologies — Founder / Owner Actions Required

**Updated:** 25 December 2026 *(Post Account Isolation Audit & Razorpay `TVphy662FfnKUH` Inspection)*  
**Founder & Sole Owner:** Chetan Aagle (`chetanaagle2007@gmail.com`)  
**Guardrails:** Zero cross-project edits (**`VS Intelligence`**, **`VS Designs`**, **`Notesopedia` `txuyyazekegdiityhcwi`**, **`Aarya Messenger`** untouched), zero paid upgrades without approval, zero live payments/refunds without explicit approval.

---

### Action 0 — Restore Isolated ALGOTECH Browser & MCP Sessions *(P0 — Isolation Gate)*
- **Accounts / Services:** Cloudflare & Supabase Dashboards + MCP Plugins
- **Confirmed Finding (25 Dec 2026):** Both browser dashboard sessions (`dash.cloudflare.com` & `supabase.com/dashboard`) **AND** both MCP plugins (`cloudflare_cloudflare` & `supabase_mcp`) are currently authenticated to the separate **`VS Designs`** client account (`vsdesigns.classes@gmail.com`). **All Cloudflare & Supabase mutations are suspended and both MCPs are hard-blocked.**
- **Exact Action:** Switch to your dedicated **ALGOTECH** browser profile (`chetanaagle2007@gmail.com` — Account `b830451d217b6b03cfb214db75b8606e` / Supabase Org `ALGOTECH` `pipbxaxsdpbhuhdfesdd`) without touching/deleting the client's existing browser profile, and reconnect Cloudflare/Supabase MCP plugins if you want MCP-assisted UI work. *(CLI `gh`, `wrangler`, and `supabase` are already verified as authorized ALGOTECH accounts.)*
- **Money / Legal / Security:** `$0` · Prevents any accidental cross-client modification.

### Action 1 — Razorpay Live Website Submission & Fresh Test-Mode Refund Test *(P0 — Gate 4 & Live Readiness)*
- **Account / Service:** Razorpay **`TVphy662FfnKUH`** (`Chetan Aagle` / `Chetan Namdeo Agale`, Individual/Unregistered)
- **Confirmed Findings (25 Dec 2026):**
  - **Ticket `#22458275` is `Closed / Resolved`:** Support confirmed Test Mode refunds require **available Test Mode balance** (*settlement balance does not apply*) and recommended creating a new test payment (e.g. `₹1,000`) and refunding it **before `T+2` settlement** sweeps the balance to `₹0.00`.
  - **Live Mode is blocked (`0 / 3 COMPLETED`, `Account Access: Limited`):** `"Add your Website and App links"` was **`Skipped`** during onboarding, so **`+ Generate Key` is DISABLED** until `https://algotech-website.pages.dev` is submitted & approved!
- **Exact Actions:**
  1. In **Razorpay Live Mode → Account & Settings → Business website detail**, submit **`https://algotech-website.pages.dev`** (ensure policy pages — Privacy, Terms, Refund, Delivery, Contact — are accessible on the live site; Live Mode already serves public policy pages `200`).
  2. Authorize **1** fresh Test Mode checkout (`rzp_test_`, zero real money — e.g. `₹1,000.00` synthetic invoice) followed **immediately** by **1** full Test Mode refund **before `T+2` settlement** to capture a real `rfnd_...` ID + live signed refund webhooks on `xmcakbwypqgccwrghjqd`.
- **Money / Legal / Security:** `$0` (Test Mode + website submission) · Once website is approved, generate `rzp_live_` keys & register 1 Live webhook (`0` exist today).

### Action 2 — GitHub Security Settings *(P1 — Account Hardening)*
- **Exact Location:** GitHub `chetanaagle2007-sudo/ALGOTECH` → **Settings → Branches** & **Settings → Code security**
- **Exact Action:** Enable branch protection on `main` (require `CI` check, block force-push/deletion; currently **`404`**) and enable **Dependabot alerts** + **Secret scanning** (currently **`403` disabled**).
- **Money / Security:** `$0` · Protects release branch & catches leaked secrets/vulns.

### Action 3 — Brevo Key Scope & Sender Verification *(P0 — Gate 5)*
- **Exact Location:** Brevo Dashboard → **Senders & IPs** and **SMTP & API**
- **Exact Action:** `.dev.vars` `BREVO_API_KEY` returned `403` on `/v3/account` & `/v3/senders` (likely scoped/IP-restricted). Confirm active no-cost sender (`chetanaagle2007@gmail.com` / `*.brevosend.com` note) and approve 1 controlled inbox test.
- **Money / Security:** `$0/mo` Free tier (`300/day`).

### Action 4 — Approval A: Post-Refund Off-Device Encrypted Backup *(P0 — Gate 7)*
- **Exact Action:** After Action 1 Test refund closes, escrow passphrase separately, upload the fresh encrypted `.tar.gz.age` snapshot of `xmcakbwypqgccwrghjqd` to your approved off-device store, retrieve once, verify SHA-256 via `scripts/omegaPreviewBackup.py verify`, and grant written **`Approval A`**.

### Action 5 — Approval B: Preservation-First DB Cutover & Preview Isolation *(P0 — Gate 5)*
- **Exact Action:** Issue written **`Approval B`** to: (a) apply `0028_production_test_data_segregation.sql`, (b) run `pre_production_preservation_cutover_preview_only.sql` (`ROLLBACK;` → `COMMIT;`, zero financial/audit deletions), (c) choose **segregate vs. delete** for demo enquiry `ec66910a`, (d) unbind ALL `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` env vars from **Cloudflare Pages Preview**, (e) retire Worker `algotech-razorpay-webhook-preview` & Razorpay Test webhook `UDvWQF0J8A6KwC`, and (f) remove Preview URLs from `xmcakbwypqgccwrghjqd` Auth redirects.
- **Guardrail:** **`Notesopedia` (`txuyyazekegdiityhcwi`) untouched.**

### Action 6 — Production Env Vars, Razorpay Live Webhook, `billing_settings` & Legal Sign-Off *(P0 — Gate 5)*
- **Razorpay Live Mode (after website approval):** Generate `rzp_live_` keys + register **1** Live webhook (`POST https://algotech-website.pages.dev/api/webhooks/razorpay`, 7 events, fresh secret).
- **Cloudflare Pages → `algotech-website` → Production Env Vars:** Populate `VITE_SITE_URL`, `VITE_SUPABASE_*`, `VITE_PUBLIC_CONTACT_EMAIL=chetanaagle2007@gmail.com`, `VITE_PUBLIC_CONTACT_EMAIL_APPROVED=true`, `SUPABASE_*`, `PUBLIC_PORTAL_URL`, `BREVO_API_KEY`, `CONTACT_*`, `RAZORPAY_*` (`rzp_live_*`), fresh `ENQUIRY_RATE_LIMIT_SECRET`, fresh `RAZORPAY_WEBHOOK_SECRET`, initial pause flags (`OUTBOUND_COMMUNICATIONS_PAUSED=true`, 3 dispatch flags `false`, `RAZORPAY_LIVE_RECOVERY_ENABLED=false`).
- **Admin → Settings:** Save `ALGOTECH Technologies`, `support_email = "chetanaagle2007@gmail.com"`, blank GST fields, `0` tax.
- **Non-Admin Google Spot-Check:** Sign in at `/admin/login` with a non-admin Google account → confirm `403`.
- **Legal/Tax Sign-Off:** Approve [docs/project-omega/26_COMMERCIAL_LEGAL_OWNER_REVIEW.md](docs/project-omega/26_COMMERCIAL_LEGAL_OWNER_REVIEW.md) & `AI_AUTOMATION_OWNER_DRAFT.md`.
- **Free-Tier Continuity:** Calendar check `<7 days` on `xmcakbwypqgccwrghjqd` + weekly manual `.tar.gz.age` backups.

### Action 7 — Approval C (`GO`) & Public Launch *(P0 — Gates 8/9/10)*
- Approve exact `preview/algotech-platform` SHA for non-destructive merge to `main` ([PRODUCTION_DEPLOYMENT_PLAN.md](docs/launch/PRODUCTION_DEPLOYMENT_PLAN.md)), authorize staged outbound un-pause after smoke checks, and approve final Production screenshots & LinkedIn post ([LINKEDIN_LAUNCH_PACKAGE.md](LINKEDIN_LAUNCH_PACKAGE.md)). *(Separate approval required for any `INR 10.00` Live smoke payment.)*
