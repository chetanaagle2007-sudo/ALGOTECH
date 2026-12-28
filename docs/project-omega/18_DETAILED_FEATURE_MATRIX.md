# Detailed functional acceptance matrix

**19 December 2026 (Project Omega Next-Level Upgrade).** [Handover](COMMERCIAL_LAUNCH_HANDOVER.md) · [Visual review](19_BROWSER_VISUAL_REVIEW.md)

| Module / Feature | Route / API | Rating | Evidence (19 Dec 2026) |
| --- | --- | --- | --- |
| Home hero, interactive 4-stage blueprint & capability strip | `/` | PASS_FIXTURE / PASS_REAL | Visual before/after verified; 26×9 responsive matrix (`findings: []`). |
| Services catalogue, filter pills, search & 9 enriched detail pages | `/services`, `/services/*` | PASS_FIXTURE / PASS_REAL | Group filter pills, search, delivery stages, scope boundaries, support assumptions, linked builds; service→quote preselect passed. |
| Portfolio (Notsopedia & PDF toolkit) + provenance badge | `/projects`, `ProjectModal` | PASS_REAL | Genuine 6 WebP captures, `Live demo & source verified` badge, `<dialog>` (`dialogImgs=3`), Enter/Escape keyboard checks, no RDBMS claim. |
| Quote form + live Brief readiness rail & Contact | `/quote`, `/contact`, `POST /api/enquiries` | PASS_REAL | Real browser submit accepted; sticky readiness bar; honeypot/fast/dup/paused outbox verified. |
| Legal pages & custom 404 | `/privacy-policy`, `/terms`, `/refund-policy`, `/delivery-policy`, `/404` | PASS_REAL | HTTP `404` + custom UI, policy links & contents anchor verified; legal copy approval `BLOCKED`. |
| Auth signup, confirmation, recovery & logout | `/client/*`, `/admin/login`, Supabase Auth | PASS_REAL | Local Mailpit verified; hosted `mailer_autoconfirm: false` verified; hosted SMTP/redirects `BLOCKED`. |
| Client dashboard (`Action` rail + `ProgressBar`) & profile/NDA | `/client/dashboard`, `/profile`, `/trust` | PASS_REAL | Real Client A (8 routes), NDA idempotent `200`/`200`, visual before/after & retry passed. |
| Client projects + document search/filter/F4.9/versions | `/client/projects`, `/api/projects/:id/documents` | PASS_REAL | F4.9 152 B Alpha SHA-256 matched; search, category pills, size, `v1`+`v2`, revoke `404`, internal task hidden. |
| Proposals, PDF, acceptance & lock | `/client/proposals`, `/admin/proposals` | PASS_REAL | Draft hidden, `%PDF-`, stale `409`, accept `200`, post-accept edit `409`. |
| Messaging & private attachments | `/client/messages`, `/admin/messages` | PASS_REAL | Pre-register `404`, direct Storage `400`, signed links, Client B `403`. |
| Invoices, PDFs & minor-unit math | `/client/invoices`, `/admin/invoices` | PASS_REAL | `%PDF-`, `total_minor=5000000`, draft hidden SQL, Client B `403`. |
| Admin overview (4×2 grid + Action queue + Retry) | `/admin/dashboard`, `/api/admin/overview` | PASS_REAL | Balanced 4×2 grid incl. `Pending Milestones`, zero sidebar scroll, real Admin (10 routes), `Retry overview`. |
| Admin enquiries (filters, sort, pagination, formula-safe CSV) | `/admin/enquiries`, `/api/admin/enquiries` | PASS_REAL / PASS_FIXTURE | Status pills, type/sort, RFC 4180 formula-safe CSV (`tests/upgradeUtilities.test.ts`), pagination/retry/outbox panel verified. |
| Admin settings (audit filter, formula-safe CSV, outbound pause) | `/admin/settings`, `/api/admin/settings` | PASS_REAL / PASS_FIXTURE | Audit search & CSV export, fail-closed disabled form, outbound pause banner verified. |
| Hosted Supabase `xmcakbwypqgccwrghjqd` DB/RLS/Buckets | Hosted read-only | PASS_REAL | `ACTIVE_HEALTHY` (PG 17.12), private buckets, `user_roles: [admin]`, 8/8 tables & 14/14 RPCs deny `anon`. |
| CI workflow (`.github/workflows/ci.yml`) | GitHub Actions | PASS_FIXTURE | Configured for `main` & `preview/**` (`npm ci`, `typecheck`, `lint`, `test`, `build`, `test:static`). |
| Payments / Razorpay Test Mode & Brevo inbox delivery | `/api/payments/*`, `/api/webhooks/razorpay`, Brevo | BLOCKED | Fail-closed `503` (`PASS_REAL`); live Test Mode, merchant brand name, & inbox receipt await owner. |
| Global enquiry search, bulk ops, MFA policy, multi-company RBAC | Post-launch backlog | DEFERRED | Non-blocking future enhancements. |
