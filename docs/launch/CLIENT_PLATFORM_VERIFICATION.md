# Client Platform Verification Report

**Date:** 25 December 2026  
**Scope:** `/client/*` routes, authentication, tenant isolation, resilience, and business workflows  

| Capability | Route / API | Status | Evidence Basis |
| --- | --- | --- | --- |
| **Registration & Email Verification** | `/client/register` | `Passed` | Hosted `mailer_autoconfirm = false`, `min_password_length = 8`; Gate 2 hosted E2E (19 Dec). |
| **Email/Password Login & Logout** | `/client/login` | `Passed` | Verified unit + Gate 2 hosted E2E + Chrome QA. |
| **Google OAuth Login** | `/client/login` | `Passed` | Live `xmcakbwypqgccwrghjqd` `/auth/v1/settings` verified `external.google: true` (25 Dec); unit checks pass. |
| **Forgot & Reset Password** | `/client/forgot-password`, `/client/reset-password` | `Passed` | Hosted `supabase/templates/recovery.html` updated 20 Dec; full Mailpit E2E verified 20 Dec (not re-run 25 Dec — Docker stopped). |
| **Client Dashboard & Retry State** | `/client/dashboard` | `Passed` | Chrome `--portal` QA verified retry of failed summaries & responsive layout (`320–1920px`). |
| **Profile & Password Re-Auth** | `/client/profile` | `Passed` | Chrome `--portal` QA verified current-password check flow. |
| **Project Overview, Milestones & Tasks** | `/client/projects`, `/api/projects/*` | `Passed` | `npm test` verifies 15 lifecycle statuses, milestone ownership guard & client isolation. |
| **Private Documents** | `/api/projects/[id]/documents` | `Passed` | `npm test` verifies client/admin-only/restricted visibility, SHA-256 integrity, revoked-grant recheck & no signed URL leaks. |
| **Messages & Attachments** | `/client/messages`, `/api/messages/*` | `Passed` | Cross-client isolation, bucket check & composer clear verified in `npm test` + Chrome QA. |
| **Proposals & Version-Locked Acceptance** | `/client/proposals`, `/api/proposals/*` | `Passed` | Version lock, edit block after acceptance & PDF generation verified in `npm test` + Chrome QA. |
| **Invoices, Summary Strip & PDF** | `/client/invoices`, `/api/invoices/*` | `Passed` | Real computed summary strip (`Total Billed`, `Verified Paid`, `Balance Due`), mobile PDF action & cross-client `403` verified. |
| **Payment Initiation & Receipts** | `/api/payments/*` | `Partial / Blocked` | Order/verify/cross-client guards pass automated tests (`tests/paymentMatrixComplete.test.ts`); live refund verification blocked (`#22458275`). |
| **Trust & NDA Acknowledgement** | `/client/trust`, `/api/client/nda` | `Passed` | Typed-name acknowledgement verified in Chrome `--portal` QA. |
| **Notifications & Support Guidance** | `/client/notifications`, `/support` | `Passed` | Dedicated `/support` hub added 25 Dec; notification feed verified. |
| **Offline Connectivity Banner** | `PortalShell.tsx` | `Passed` | Added 25 Dec `online`/`offline` event banner (`role="status"`, `aria-live="polite"`, theme-neutral contrast). |
| **Cross-Tenant & Admin Isolation** | `AuthGuard` + RLS + APIs | `Passed` | `11/11` `/api/admin/*` return `403` for non-admin Google users; Chrome QA confirms client cannot enter admin shell. |
| **Live Production Deployment** | `algotech-website.pages.dev/client/*` | `Blocked (Pre-Launch)` | Production still serves public-only `8fc35c5` (`/client/login` returns `404`). |
