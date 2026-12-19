# ALGOTECH launch readiness

**19 December 2026 verdict. Local real-stack, SQL, build/SEO, and browser verification PASSED. Protected Preview push/deployment authorized for `preview/algotech-platform`. Production promotion is NO-GO.** [Current handover and evidence](COMMERCIAL_LAUNCH_HANDOVER.md)

| Gate | Status | Evidence |
| --- | --- | --- |
| Isolated environment | PASS_REAL | Docker 29.10.1, all 10 `supabase_*_algotech-isolated-testing` containers running loopback-only (`54321–54324`), PostgreSQL 17.11, 26/26 migrations, 33/33 tables `FORCE RLS`, both buckets private, zero public tunnels, compiled Wrangler Worker on `127.0.0.1:8788`. |
| F4.9 document delivery | PASS_REAL | Original Alpha object (`340c8e45-8929-4042-9f9d-23f3334f0c2e`) returned `200`, `152` bytes, SHA-256 `84681ba6ac0263f039929c0c92df53b77ccc79ae7a61b1d770c6cf6ba12a5850`, `private, no-store, max-age=0` to Client A & Admin; explicit `v1` passed; wrong digest `400`; grant revoke `404`. |
| Real-stack API, Auth & tenant security | PASS_REAL | 13/13 real-stack E2E checks passed (incl. Mailpit signup confirmation, unconfirmed `400`, logout refresh invalidation, recovery replay `403`, quote/outbox paused, 9 admin RBAC routes, proposal PDF/stale `409`/accept/lock `409`, internal task hidden, NDA idempotency, invoice PDF, payment fail-closed `503`, notification isolation, audit logs). |
| SQL & persistence | PASS_REAL | 7/7 SQL scripts passed (20/20 platform + 6/6 payment RPCs `service_role`-only, 5 rollback regressions). 4/4 persistence checks passed after Worker restart. |
| Unit, build, SEO & responsive QA | PASS_FIXTURE / PASS_REAL | 64/64 Node tests, `typecheck`, `lint`, `npm audit --omit=dev` (0 vulns), production build, `test:static` (20 public, 25 private shells, sitemap, 404), 405 Chrome route-widths (`findings: []`, 22 interactions). |
| Protected Preview isolation | VERIFIED | `algotech-website` `PROD_BRANCH=main`; Preview compat date `2026-12-01`; `OUTBOUND_COMMUNICATIONS_PAUSED=true`, 3 flags `false`, `PUBLIC_PORTAL_URL` & matched `SUPABASE_URL`/`VITE_SUPABASE_URL` pointing to paused `xmcakbwypqgccwrghjqd`; both Preview URLs behind Cloudflare Access (`302`). |
| Hosted Preview E2E, Brevo & Razorpay Test Mode | BLOCKED | Awaits owner unpausing `xmcakbwypqgccwrghjqd`, authorizing controlled Brevo inbox test, and aligning Razorpay merchant name + Test Mode webhook. [Owner actions](MANUAL_OWNER_ACTIONS.md) |
| Production promotion (`main`) | NO-GO | Remains untouched at `0b191f9` (`9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`) pending hosted Preview sign-off and explicit owner GO. |
