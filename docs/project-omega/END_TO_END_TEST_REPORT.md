# End-to-end test report

**19 December 2026 (Project Omega Next-Level Upgrade).** Re-verified the upgraded build against local isolated Supabase (`127.0.0.1:54321–54324`), compiled Wrangler Pages Worker (`127.0.0.1:8788`), headless Chrome matrices, and read-only checks on resumed hosted Supabase `xmcakbwypqgccwrghjqd`. [Handover](COMMERCIAL_LAUNCH_HANDOVER.md)

| Check | Class | Result |
| --- | --- | --- |
| Node unit & regression suite | PASS_FIXTURE | **66/66 passed** (64 baseline + 2 new CSV formula-injection & service-taxonomy tests). |
| Typecheck, lint, build, static & audit | PASS_FIXTURE | `tsc -b`, `eslint .`, production build (20 public / 25 private / 404), `test:static`, `npm audit --omit=dev` (**0 vulns**). |
| Real-stack E2E (`QA-20261219-DE068E`) | PASS_REAL | **13/13 passed**: F4.9 Alpha 152 B SHA-256, denials/direct Storage `400`, wrong SHA `400`, `v1`+`v2` history, grant revoke `404`, message attachments, Mailpit Auth/recovery/logout, quote/dup/paused outbox, 9 admin RBAC routes, proposal PDF/stale `409`/accept/lock `409`, project/internal task hidden/NDA idempotency, invoice PDF/payment fail-closed `503`, notification isolation, audit logs. |
| Chrome public + visual (`browserResponsive.mjs --visual`) | PASS_FIXTURE | 26 routes × 9 widths (`320–1920 px`), `findings: []`, `keyboardNavigation: true`, **9/9 interactions** (AX tree, reduced motion, 200% zoom, skip link, labels, refund anchor, portfolio gallery/dialog, service→quote). |
| Chrome portal + visual (`browserResponsive.mjs --portal --visual`) | PASS_FIXTURE | 19 scenarios × 9 widths, `findings: []`, `keyboardNavigation: true`, `unknown: []`, **20/20 interactions**. |
| Real-stack Chrome E2E (`127.0.0.1:8788`) | PASS_REAL | **0 console errors, 0 failed requests** across `/projects` modal (`imgCount=2`, `dialogImgs=3`), real Contact submit, HTTP `404` + custom UI, real Client A (8 routes), real Admin (10 routes + outbound pause banner). |
| Hosted Supabase read-only audit (`xmcakbwypqgccwrghjqd`) | PASS_REAL | `ACTIVE_HEALTHY` (PG 17.12), private buckets, `user_roles: [admin]`, 8/8 tables & 14/14 RPCs deny `anon`, service-role overview `200`. |
| Hosted Preview E2E, Brevo & Razorpay Test Mode | BLOCKED | Pending owner Access QA, controlled email window, and Razorpay Test Mode/brand approval. |
