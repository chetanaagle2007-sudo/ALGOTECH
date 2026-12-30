# ALGOTECH Technologies — Organic Growth Security & Privacy Report

**Date:** 30 December 2026  
**Scope:** PR #13 public route expansion, GA4 privacy hygiene, secret hygiene, and cross-project isolation

---

## 1. Privacy & Analytics Hygiene (`GA4 G-Y5QQELNQ26`)

- **Basic Consent Mode v2:** GA4 script does **not** load before explicit consent (`Accept Analytics`). Equal-weight `Reject Analytics` / `Accept Analytics` options preserved.
- **Route Allowlist (`src/lib/analytics.ts`):** Expanded cleanly from `22` to `32` exact public paths (adding `/industries`, 5 `/industries/:slug`, `/insights`, 3 `/insights/:slug`). All `/client/*`, `/admin/*`, `/workspace`, `/api/*`, localhost, and Preview hosts remain hard-excluded.
- **Parameter Allowlist:** `?industry=` quote prefill is **not** passed into unapproved analytics keys; `quote_start` and `generate_lead` transmit only sanitized allowlisted non-PII categories.
- **Withdrawal & Redaction:** Consent withdrawal sets `ga-disable-G-Y5QQELNQ26 = true`, updates consent to `denied`, removes script tag, and expires `_ga*` cookies. Email/query redaction remains active.
- **CSP Preservation:** `script-src` allows `https://www.googletagmanager.com` with **zero `'unsafe-inline'`**; `connect-src` allows `https://www.google-analytics.com`. Verified automatically in `tests/prerenderOutput.check.mjs`.

## 2. Security & Integrity Controls Preserved

- **No Hosted Database / Payment Mutations:** Supabase schema (`xmcakbwypqgccwrghjqd`), Brevo credentials, and Razorpay configuration were **not** modified. Public Production portal/webhook APIs stay fail-closed `503`.
- **Anti-Spam / Form Validation:** `src/pages/QuotePage.tsx` preserves client & server validation, honeypot (`websiteHp`), elapsed-time check, explicit privacy consent checkbox, and server-side `/api/submit` handling.
- **Static Forms:** Pre-hydration HTML forms carry `inert` to avoid leaking form input in URLs before React mounts.
- **No Unapproved Data Exposure:**
  - `public/llms.txt` contains zero `/admin/` or `/client/` paths, zero credentials, and zero PAN/KYC details.
  - `ALGOTECH_QUALIFIED_PROSPECTS.csv` contains only publicly listed business websites and business contact channels—zero guessed/scraped personal data, zero placeholder phone numbers (excluded `SSK Logistics`).
  - `VS Intelligence`, `VS Designs`, `Notesopedia` DB (`txuyyazekegdiityhcwi`), and `Aarya Messenger` remain completely untouched and undisclosed.

## 3. Hard-Blocked MCPs & Account Isolation

- **`cloudflare_cloudflare` & `supabase_mcp`:** Never called during this mission (remain hard-blocked to protect unrelated client infrastructure).
- **Authorized Deploy Target:** GitHub `chetanaagle2007-sudo/ALGOTECH` (`preview/algotech-platform` → `main` via protected PR #13) → Cloudflare Pages project `algotech-website` (account `b830451d217b6b03cfb214db75b8606e`).

## 4. Audit & Secret Scan Evidence

- Secret scan across all staged PR #13 files and `npm audit --omit=dev` results are executed immediately prior to committing PR #13.
