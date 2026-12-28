# ALGOTECH Technologies — Remaining Actions (Post Track A1 Public Launch)

**Track A1 Public Launch:** **`LIVE`** at **`https://algotech-website.pages.dev`** (`08ffe90` / `1362a2b9-a0f0-49e3-a321-76fddac29c81`, Brevo `9/9 delivered`).

## 1. Publish LinkedIn Launch Today *(Founder Action)*
- Copy the ready-to-post Founder Announcement and Company Intro from [LINKEDIN_LAUNCH_PACKAGE.md](LINKEDIN_LAUNCH_PACKAGE.md).
- Attach your preferred live Production screenshots from `screenshots/production-live-20261228/` (zero PII/secrets).

## 2. Unlock Track A2 — Full Client / Admin Portal (Already Authorized)
- Open **`http://127.0.0.1:49173/`** (`order_UG9brVY6zpx2VC`, `ALG-M4TEST-1000INR`, **`\$0.00` real money**) → click **Pay INR 1,000.00 (Test Mode)** → Card `4111 1111 1111 1111` · `12/30` · `123` → **Pay** → **`Success`** → reply **`done`**.
- Triggers automatically: `Refund → Webhook/DB Verify → Encrypted .tar.gz.age Backup → Upload to Google Drive 1mmLG5mLeWgKgtpfIx-AMcO6MzkeNJySg → Migration 0028 → Cutover (ec66910a segregated) → Billing Settings → Preview Isolation → Manifest 1 Staged Deploy`.

## 3. External Provider Watch
- **Razorpay Support Ticket `#22549896`:** `In Progress` (SLA `28 Dec`, no reply yet; Checkout Brand Name stays `Chetan Namdeo Agale`). Website submission waits until provider replies & staged portal is live.

## 4. Subsequent Separate Gate — `Approval C` (Live Payments)
- Generate `rzp_live_` API keys & register Live webhook (`POST https://algotech-website.pages.dev/api/webhooks/razorpay`, 7 events).
- Apply **Manifest 2** on Cloudflare Pages **Production** (keep `RAZORPAY_LIVE_RECOVERY_ENABLED=false`).
- Optional `INR 10.00` Live smoke payment/refund (~`INR 0.24` non-refundable MDR) under separate explicit approval.
