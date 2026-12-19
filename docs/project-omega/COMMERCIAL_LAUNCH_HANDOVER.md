# ALGOTECH commercial launch handover

19 December 2026 IST · Branch `preview/algotech-platform` · Base commit `676a4af`

**Local real-stack integration, F4.9, SQL regressions, build/SEO, and browser QA: PASS. Protected Preview push authorized (`preview/algotech-platform`). Production promotion: NO-GO.**

## 1. Engineering & verification completed (19 December 2026)

| Check | Classification | Result |
| --- | --- | --- |
| Primary ↔ isolated workspace sync | VERIFIED | Backed up working tree to `scratch/backup-2026-12-19/`; synced all 14 remaining non-doc files; verified 0 code/asset/test content diffs (`.env.local`/`.dev.vars` preserved). |
| Local isolated environment | PASS_REAL | Started all 10 existing `supabase_*_algotech-isolated-testing` containers (no reset, no volume delete, `vsi-*` untouched). Loopback-only `54321–54324`, PostgreSQL 17.11, 26/26 migrations (`0001–0026`), 33/33 tables `FORCE RLS`, both buckets private, zero `cloudflared` tunnels. Built isolated app (`--mode test`) with generated-only `dist/_headers` patch; `public/_headers` untouched. Compiled Wrangler Pages Worker on `127.0.0.1:8788` (`compatibility-date=2026-12-01`). |
| F4.9 Alpha original document (`340c8e45-8929-4042-9f9d-23f3334f0c2e`) | PASS_REAL | Client A, Admin, and explicit `version=1` returned HTTP `200`, **152 bytes**, exact SHA-256 `84681ba6ac0263f039929c0c92df53b77ccc79ae7a61b1d770c6cf6ba12a5850`, `text/plain`, `alpha-visible-qa-document.txt`, `Cache-Control: private, no-store, max-age=0`. Anon `401`, Client B `403`/`403`, admin-only `404`/`200`, direct Storage JWT reads denied `400`, wrong SHA-256 `400 DOCUMENT_DIGEST_MISMATCH`, `v1`+`v2` verified, grant revoke `404` (Admin `200`). |
| Real-stack E2E suite (`real_stack_e2e.mjs`) | PASS_REAL | **13/13 passed**: F4.9 + denials + upload/version/revoke, private message attachments + signed links, Auth + Mailpit confirmation/unconfirmed `400`/logout refresh invalidation/unknown recovery `200`/replay `403`/malformed JWT `401`, enquiry validation/honeypot/elapsedMs/quote `201`/dup `200`/paused outbox, 9 admin RBAC routes, proposal draft hidden/PDF/stale `409`/accept `200`/edit lock `409`, project/internal task hidden/Client B `403`/NDA idempotency, invoice PDF/payment fail-closed `503`, notification isolation, 25 audit log rows. |
| SQL post-install & rollback regressions | PASS_REAL | **7/7 passed**: `platformPostInstall` (20/20 RPCs `service_role`-only), `paymentPostInstall` (6/6 RPCs `service_role`-only), `documentVersionDelivery`, `messageDeliveryRollback`, `proposalCreationRollback`, `draftInvoiceVisibility`, `paymentRecoveryRollback`. |
| Persistence across Worker restart | PASS_REAL | **4/4 passed** (`enquiry`, accepted `proposal`, `project`, `invoice` PDF) after restarting the Wrangler Worker daemon. |
| Node tests, typecheck, lint & audit | PASS_FIXTURE | `npm run typecheck` passed, `npm run lint` passed, `npm test` **64/64 passed** (0 failed, 0 skipped), `npm audit --omit=dev` **0 vulnerabilities**. |
| Production build & static SEO | PASS_REAL | `npm run build` + `npm run test:static` verified 20 prerendered public routes, 25 private `noindex` shells, sitemap, canonical URLs, custom `404.html`, portfolio WebP budgets & live/repo links, and zero `RDBMS`/revision-workspace claims on Notsopedia. |
| Chrome responsive & workflow matrices | PASS_FIXTURE | Public: 26 routes × 9 widths (320–1920 px), `findings: []`, 5/5 interactions. Portal: 19 scenarios × 9 widths, `findings: []`, 17/17 interactions, `unknown: []`. Total **405 route-width combinations, 0 findings**. |
| Real-stack Chrome E2E (`real_browser_e2e.mjs`) | PASS_REAL | 20 public routes at 1280 px & 390 px (40 renders, 0 overflow, 0 broken imgs), `/projects` native `<dialog>` modal (`imgCount=2`, `dialogImgs=3`, no RDBMS claim), real Contact form → `/api/enquiries`, HTTP `404` + custom 404 UI, real Client A (8 routes), real Admin (10 routes + outbound pause banner), **0 console errors, 0 failed requests**. |
| External portfolio URLs | VERIFIED | `notsopedia.vercel.app` (`200`), Streamlit demo (`303`), `notsopedia-vercel` GitHub (`200`), `PDF_Malware_Analysis_New` GitHub (`200`). |
| Cloudflare Pages read-only check | VERIFIED | `algotech-website`, `PROD_BRANCH=main`, build `npm run build` → `dist`, Preview compat date `2026-12-01`. Preview env safely isolated: `OUTBOUND_COMMUNICATIONS_PAUSED=true`, all 3 dispatch/invite flags `false`, `PUBLIC_PORTAL_URL=https://preview-algotech-platform.algotech-website.pages.dev`, matched `SUPABASE_URL`/`VITE_SUPABASE_URL` → paused `xmcakbwypqgccwrghjqd` (`INACTIVE`), 6 encrypted secrets. Both branch & unique Preview URLs return Cloudflare Access `302`. Production (`0b191f9`) untouched. |

## 2. Historical & current code changes in this candidate
- Cloudflare `workerd` compatibility fix: `redirect: 'manual'` with explicit rejection of non-success/redirect responses in document download, admin upload-digest check, Razorpay order/payment/recovery, Brevo delivery, and optional contact webhook.
- Commercial PDF safety: `/api/invoices/[id]/pdf` and `/api/proposals/[id]/pdf` return retryable `503 PDF_DATA_UNAVAILABLE` if supporting queries fail.
- Portal UI resilience: visible PDF error feedback on admin/client invoice & proposal pages; retryable client invoice list failure state.
- Portfolio accuracy: genuine Notsopedia (multi-subject study hub & AI workspace, no RDBMS claim) and PDF Malware Analysis Toolkit captures (6 WebP assets under `public/images/projects/`), native `<dialog>` modal, live/repo links, and static checks.
- CRLF-tolerant SQL assertion in `tests/platformSecurity.test.ts`.

## 3. Open gates before Production promotion
See [MANUAL_OWNER_ACTIONS.md](MANUAL_OWNER_ACTIONS.md) for the single minimal checklist:
1. Unpause hosted Preview Supabase `xmcakbwypqgccwrghjqd` and verify exact Auth redirect allowlist (`/client/dashboard`, `/client/reset-password`).
2. Run hosted Preview HTTPS browser QA & cold mobile performance check under authorized Cloudflare Access session.
3. Authorize controlled Brevo inbox receipt test (then restore paused flags).
4. Align Razorpay checkout business name (`Chetan Namdeo Agale` vs `ALGOTECH`) and authorize Test Mode checkout/webhook/refund verification (`/api/webhooks/razorpay` scoped Access bypass only).
5. Approve commercial, legal, tax/billing, contact channel, and [AI Automation wording](AI_AUTOMATION_OWNER_DRAFT.md).
6. Issue separate explicit **GO** approval before configuring Production bindings and merging `preview/algotech-platform` → `main`.

## 4. Rollback & source archive checkpoints
- Production rollback target: `0b191f9741b85388d5ac8b4232ade9176a76ddd6` / deployment `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`.
- Previous Preview checkpoint: `676a4aff0396f626255603b85829ca7abc8b5e90` / deployment `9d5a5fc1-e8a0-4c7e-be2c-0e483d814bbf`.
- Local archives verified (`.wrangler/release-candidates/`, untracked):
  - `ALGOTECH-preview-source-2026-12-06.zip` — SHA-256 `9a06fba80b976945d75c99048a2ad488b14d09470d48d8a33194e3c31c96be72`
  - `ALGOTECH-preview-source-2026-12-06-integration.zip` — SHA-256 `57460a275bae20b6d7f561e3dfebcf3b3a033c5616b568eddd96768a32ed0f3c`
