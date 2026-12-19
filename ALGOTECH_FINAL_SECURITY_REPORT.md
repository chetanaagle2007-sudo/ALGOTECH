# ALGOTECH Final Security Report

**Date:** 19 December 2026  
**Scope:** Full commercial platform (`preview/algotech-platform` + `feat/omega-final-transformation`)  
**Verdict:** **Zero confirmed critical or high-severity application defects.**

---

## Security Controls Verified

| Domain | Control & Evidence | Status |
| --- | --- | --- |
| **Authentication & Session** | Supabase Auth JWT verification via `requireAuth`; rejects missing, malformed, oversized, unconfirmed, or anonymous tokens; `minimum_password_length=8`; `mailer_autoconfirm=false`; TOTP MFA enabled. | **PASS** |
| **Authorization & RLS** | Server-authoritative `public.user_roles` only (never trusts `user_metadata`); `33/33` tables `FORCE ROW LEVEL SECURITY`; `0` bare `auth.uid()` initplan warnings after migration `0027`; `reconcile_razorpay_event` executable exclusively by `service_role`. | **PASS** |
| **Tenant Isolation & IDOR** | Cross-client denials verified on hosted HTTPS (Gate 2 `12/12`), client invoice PDFs (`200` Client A / `403` Client B), and portal browser QA (`Client fixture cannot enter the administrator shell`). | **PASS** |
| **Private Storage** | Both buckets (`project-documents`, `message-attachments`) private; digest/size/path validation; revocation-safe downloads; `0` orphan objects on hosted `xmcakbwypqgccwrghjqd`. | **PASS** |
| **Payments & Webhooks** | `POST`-only webhook, `256 KiB` raw-body limit, constant-time HMAC-SHA256 verification, raw-body SHA-256 replay dedup (`webhook:v2:<sha256>`), strict ID prefix/amount/currency/status validation, fail-closed `503`. | **PASS** |
| **Live Mode Recovery Guard** | `resolveRazorpayRecoveryCredentials` denies `rzp_live_*` unless `RAZORPAY_LIVE_RECOVERY_ENABLED === 'true'` **and** `PUBLIC_PORTAL_URL` is a clean non-preview `https:` origin. | **PASS** |
| **XSS / Header Injection / Forms** | HTML escaping + CR/LF stripping + `safeHttpsActionUrl` (`https:` only, char-code control-char rejection) in `emailTemplates.ts`; honeypot, elapsed-time spam check, and HMAC rate limit in `/api/submit`; explicit Privacy Policy consent checkbox in `QuotePage.tsx`. | **PASS** |
| **CSP & Security Headers** | `public/_headers` sets `Strict-Transport-Security`, strict `Content-Security-Policy` (no `'unsafe-inline'`/`'unsafe-eval'` in `script-src`; `lumberjack.razorpay.com` blocked), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, and `noindex, nofollow` + `private, no-store` on private routes. | **PASS** *(Pending promotion to `main`)* |
| **Dependencies** | `npm audit --omit=dev` & `npm audit` → **`0` vulnerabilities** across all severities. | **PASS** |
| **Secrets & Repo Hygiene** | `.gitignore` excludes `.dev.vars`, `.env.local`, `.env`; tracked-file and staged-diff scans found **`0` real secrets**. | **PASS** |
| **Preview Edge Isolation** | All routes on `preview-algotech-platform.algotech-website.pages.dev` return `302` → `algotech-website-pages.cloudflareaccess.com`. Webhook Worker rejects non-matching paths (`404`), unsupported methods (`405`), and unsigned POSTs (`401`). | **PASS** |

## Known Non-Blocking / Plan-Tier Notes
- **Supabase Leaked-Password Protection:** Requires Supabase Pro+ (not available on Free tier).
- **Legacy Public Production (`main` `8fc35c5`):** Missing full commercial HSTS/CSP headers only where isolated from Preview; promoting the commercial build applies `public/_headers` cleanly.
- **Brevo Sender Envelope:** `@gmail.com` rewrites to `*.brevosend.com` until a custom domain with SPF/DKIM/DMARC is authenticated.
