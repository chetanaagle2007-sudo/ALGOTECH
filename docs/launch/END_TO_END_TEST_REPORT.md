# End-to-End Test Report

**Date:** 25 December 2026  
**Candidate Branch:** `preview/algotech-platform` (base checkpoint `0778ff1` + Phase B/C launch updates)  
**Environment:** Local Node v24.19.0 + Vite 8.4 + Headless Chrome *(Docker Desktop stopped on 25 Dec)*

---

## 1. Automated & Browser Quality Gates (25 December 2026)

| Gate | Command / Tool | Status | Result |
| --- | --- | --- | --- |
| **TypeScript Type Check** | `npm run typecheck` (`tsc -b`) | `Passed` | `exit 0` (`0` errors) |
| **ESLint** | `npm run lint` (`eslint .`) | `Passed` | `exit 0` (`0` errors, `0` warnings) |
| **Unit, Security & Payment Matrix Tests** | `npm test` (`node --test tests/*.test.ts`) | `Passed` | **`92/92` PASS**, `0` fail, `0` skipped (`7.68s`) |
| **Production Build & Prerender** | `npm run build` | `Passed` | `exit 0` (`966ms`, **22 public routes + 404 + 25 private shells**) |
| **Static HTML & SEO Verification** | `npm run test:static` | `Passed` | Verified **22 public HTML pages**, **25 private shells**, `sitemap.xml`, `404.html`, WebP budgets, `1200×630` social image |
| **Dependency Security Audit** | `npm audit --omit=dev` & `npm audit` | `Passed` | **`0` vulnerabilities** |
| **Chrome QA — Public & Auth** | `node tests/browserResponsive.mjs <chrome>` | `Passed` | **`28` routes × `9` widths (`320–1920px`) = `252/252`**, `keyboardNavigation: true`, `5/5` interactions, **`0` findings**, **`0` repeated** |
| **Chrome QA — Client & Admin Portal** | `node tests/browserResponsive.mjs <chrome> --portal` | `Passed` | **`19` scenarios × `9` widths (`320–1920px`) = `171/171`**, `keyboardNavigation: true`, `17/17` interactions, **`0` findings**, **`0` repeated** |
| **Visual Screenshot Capture** | `capture_launch_shots.mjs` | `Passed` | 6 fresh safe PNGs (`1440×900` dark/light & `390×844` mobile) visually inspected |

### Local Performance Timings (Headless Chrome, 25 Dec 2026)
- `/` (`320px`): `responseStartMs: 16`, `domInteractiveMs: 43`, `firstContentfulPaintMs: 272`
- `/` (`1440px`): `responseStartMs: 7`, `domInteractiveMs: 28`, `firstContentfulPaintMs: 192`
- `/quote` (`1440px`): `responseStartMs: 5`, `domInteractiveMs: 19`, `firstContentfulPaintMs: 72`
- `/services/website-development` (`1440px`): `responseStartMs: 7`, `domInteractiveMs: 24`, `firstContentfulPaintMs: 108`

---

## 2. Commercial Lifecycle Journey Status

| Stage | Automated / Fixture | Hosted / Live | Notes |
| --- | --- | --- | --- |
| **Visitor → Public Site / Solutions / Support** | `Passed` | `Passed (Preview) / Pending (Prod)` | Prod still serves `8fc35c5` |
| **Enquiry / Quote Submission** | `Passed` | `Passed (Gate 2/3)` | Durable DB + spam/HMAC guards verified |
| **Client Onboarding & Google / Email Auth** | `Passed` | `Passed (Hosted Auth)` | `external.google: true`; 1 owner non-admin spot-check pending |
| **Proposals & Version-Locked Acceptance** | `Passed` | `Passed (Gate 2)` | PDFs & version locks verified |
| **Projects, Milestones, Private Docs & Messages** | `Passed` | `Passed (Gate 2)` | Strict cross-tenant denial verified |
| **Invoices, Checkout & Capture** | `Passed` | `Verified (Test Mode)` | `pay_UDwYEpkohXXvNC` captured (`INR 100.00`), receipt generated |
| **Full Refund & Refund Webhook** | `Passed (Simulated)` | **`Blocked (#22458275)`** | Auto-settled `setl_UF0nm40q1oL0nv`, `balance: 0`, `refunds: 0` |
| **Live Production Post-Deploy Smoke Suite** | `Not Applicable` | `Not Tested (Pre-Launch)` | Run `node scripts/omegaReleaseSmoke.mjs production` after `Approval C` |

## 3. Not Re-Executed on 25 December 2026
- **Local Docker PostgreSQL & Mailpit E2E:** Docker Desktop daemon was **stopped** on 25 Dec (`dockerDesktopLinuxEngine` unavailable). Prior 20 Dec runs verified migration `0028`, `reconcile_razorpay_event` (`11/11`), `pre_production_preservation_cutover_preview_only.sql` (`ROLLBACK;`), and local Mailpit password recovery E2E.
