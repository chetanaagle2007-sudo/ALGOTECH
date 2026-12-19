# End-to-end test report

**19 December 2026. Real local integration and regression verification PASSED.** Compiled Wrangler Pages Worker (`compatibility-date=2026-12-01`) ran against existing local Supabase Auth, PostgreSQL 17.11, private Storage, and Mailpit (`127.0.0.1:54321–54324`, `127.0.0.1:8788`). [Full handover](COMMERCIAL_LAUNCH_HANDOVER.md)

| Check | Class | Result (19 Dec 2026) |
| --- | --- | --- |
| F4.9 Alpha original document (`340c8e45-8929-4042-9f9d-23f3334f0c2e`) | PASS_REAL | Client A, Admin, and explicit `v1` returned `200`, `152` bytes, SHA-256 `84681ba6ac0263f039929c0c92df53b77ccc79ae7a61b1d770c6cf6ba12a5850`, `text/plain`, `private, no-store, max-age=0`. |
| Document denials, upload digest, history & revocation | PASS_REAL | Anon `401`, Client B `403`/`403`, admin-only `404`/`200`, direct Storage JWT reads denied `400`, wrong SHA-256 `400`, `v1`+`v2` verified, grant revoke `404` (Admin `200`). |
| Messaging & private attachments | PASS_REAL | Unregistered download link `404`, anon `401`, Client B `403`, direct Storage `400`, Client A & Admin signed-link bytes matched, Admin reply visible, Client B conversation read `403`. |
| Auth & Mailpit | PASS_REAL | Signup sent Mailpit mail to exact disposable recipient; unconfirmed login `400`; confirmation activated; logout invalidated refresh (`400`); unknown recovery `200`; recovery replay `403`; malformed JWT `401`. |
| Enquiries & paused outbox | PASS_REAL | Invalid `400`, honeypot `400`, fast submit `400`, AI & Automation quote `201`, duplicate `200`, outbox row present with `accepted_at = null`. |
| Admin RBAC | PASS_REAL | All 9 routes (6 GET + 3 POST) enforced `401` anon / `403` Client A & B. |
| Proposals, projects, NDA, invoices & notifications | PASS_REAL | Draft hidden, proposal PDF (`%PDF-`, 2917 B), stale accept `409`, accept `200`, post-accept edit `409`; internal task excluded, Client B `403`, NDA idempotent `200`/`200`; invoice PDF (`%PDF-`, 2197 B), `total_minor=5000000`, unconfigured payment/webhook fail-closed `503`; notification isolation (`404`/`200`); 25 audit log rows returned. |
| Persistence across Worker restart | PASS_REAL | 4/4 re-queries passed (`enquiry`, accepted `proposal`, `project`, `invoice` PDF) after restarting the Wrangler Worker daemon. |
| PostgreSQL SQL regressions | PASS_REAL | 7/7 passed: `platformPostInstall`, `paymentPostInstall`, `documentVersionDelivery`, `messageDeliveryRollback`, `proposalCreationRollback`, `draftInvoiceVisibility`, `paymentRecoveryRollback`. |
| Node unit/security suite & audit | PASS_FIXTURE | 64/64 passed, `typecheck` passed, `lint` passed, `npm audit --omit=dev` found 0 vulnerabilities. |
| Production build & static SEO | PASS_REAL | 20 public routes, 25 private `noindex` shells, sitemap, custom `404.html`, portfolio WebP budgets & live/repo links verified. |
| Responsive Chrome suites | PASS_FIXTURE | 26 public/auth × 9 widths + 19 portal × 9 widths = 405 route-width combinations, `findings: []`, 5 public + 17 portal interactions passed. |
| Real-stack external & hosted gates | BLOCKED | Hosted Preview browser QA, Brevo inbox delivery, and Razorpay Test Mode checkout/webhook/refund await owner actions. |
