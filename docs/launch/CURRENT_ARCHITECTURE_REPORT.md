# Current Architecture Report

**Date:** 25 December 2026  
**Repository:** `chetanaagle2007-sudo/ALGOTECH` (`preview/algotech-platform`, base checkpoint `0778ff1` tagged `checkpoint-pre-launch-mission-20261225`)  
**Status:** `Verified`

## 1. System Topology

```text
Visitor / Client / Admin Browser
        │  HTTPS (TLS 1.3 · HSTS · Strict CSP)
        ▼
Cloudflare Pages (algotech-website.pages.dev)
  ├── Static Prerendered Public Site (22 HTML routes + 404 + sitemap.xml)
  ├── Private SPA Shells (25 routes, X-Robots-Tag: noindex, nofollow, no-store)
  └── Cloudflare Pages Functions (/api/*)
        ├── Public Intake: /api/submit (validation, honeypot, HMAC rate-limit, Brevo)
        ├── Auth Gate: requireAuth() → Supabase JWT + public.user_roles
        ├── Client APIs: enquiries, nda, profile, messages, proposals, projects, documents, invoices, payments
        ├── Admin APIs: overview, enquiries, clients, proposals, projects, invoices, payments, settings, audit-logs
        └── Webhook Ingress: POST /api/webhooks/razorpay (HMAC-SHA256, 256 KiB cap, SHA-256 replay dedup)
        │
        ├──► Supabase PostgreSQL 17.12 (xmcakbwypqgccwrghjqd, ap-northeast-1)
        │      • 33/33 public tables with FORCE ROW LEVEL SECURITY
        │      • 99 public indexes · 42 public functions · 33 policies · 15 MB DB size
        │      • 2 private Storage buckets (project-documents, message-attachments)
        │      • Supabase Auth (Email + Password min 8, Google OAuth, TOTP MFA, recovery.html)
        ├──► Razorpay API (Test Mode rzp_test_ verified / Live Mode rzp_live_ pending)
        └──► Brevo Transactional Email API & SMTP (smtp-relay.brevo.com:587)
```

## 2. Stack Breakdown

| Layer | Technology | Role |
| --- | --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8.4, Tailwind CSS 4, Framer Motion (`reducedMotion="user"`), Lucide icons | Dark/light design system, SSR prerendered public site, lazy-loaded Client & Admin portals |
| **Edge & API** | Cloudflare Pages & Pages Functions (`functions/api/**`) | Static CDN + serverless API routes + `public/_headers` CSP/HSTS |
| **Webhook Isolation (Preview)** | Cloudflare Worker (`workers/razorpay-webhook-preview`) | Dedicated Test-Mode ingress while Preview remains behind Cloudflare Access |
| **Database & Auth** | Supabase (PostgreSQL `17.12.0.002`, Auth, Storage) | Relational ledger, RLS tenant isolation, private document storage, OAuth/MFA |
| **Payments** | Razorpay Orders, Checkout, HMAC verify & webhooks | Minor-unit INR/multi-currency billing with replay-safe `reconcile_razorpay_event` RPC |
| **Email** | Brevo v3 REST API + SMTP relay | Enquiries, payment receipts, invites, and password recovery |
| **CI/CD** | GitHub Actions (`.github/workflows/ci.yml`) | Typecheck, lint, unit/security tests, production build & static checks |

## 3. Branch & Environment Divergence (`Verified`)

- **`origin/main` @ `8fc35c554a51aed2b5efe34b21aa2727d985843a`:** Restricted static public-only release (`connect-src 'none'; form-action 'none'; frame-src 'none'`; `/client/login`, `/admin/login`, `/api/health` return `404`). Deleted `functions/api/submit.ts`, `functions/api/emailTemplates.ts`, `src/lib/*`, and `src/components/forms/*`.
- **`preview/algotech-platform`:** Complete commercial platform (`16+` commits ahead of `origin/main`). Deployed to `https://preview-algotech-platform.algotech-website.pages.dev` behind Cloudflare Access (`302`).
- **New Routes Added (25 Dec 2026):** `/solutions` (`src/pages/SolutionsPage.tsx`, `src/data/solutions.ts`) and `/support` (`src/pages/SupportPage.tsx`), bringing prerendered public routes from `20` → **`22`** plus custom `404` and **`25`** private shells.
- **Unresolved Architecture Item:** Hosted Supabase `xmcakbwypqgccwrghjqd` serves as the approved future Production database (`$0/mo` strategy). Migration `0028_production_test_data_segregation.sql` is ready locally but **not yet applied** to hosted DB (`27/28` applied).
