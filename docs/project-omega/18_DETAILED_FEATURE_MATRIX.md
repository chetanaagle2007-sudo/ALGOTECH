# Detailed functional acceptance matrix

**19 December 2026 update.** Ratings distinguish real local-stack execution (`PASS_REAL`) from mocked/unit/fixture checks (`PASS_FIXTURE`) and owner/provider gates (`BLOCKED`). [Current handover and evidence](COMMERCIAL_LAUNCH_HANDOVER.md)

| Module / Feature | Route / API | Rating | Evidence (19 Dec 2026) |
| --- | --- | --- | --- |
| Public site & 9 service detail routes | `/`, `/about`, `/services`, `/services/*`, `/technology` | PASS_REAL | Prerendered 20 public pages; Chrome verified 1280/390px + 26×9 responsive matrix (`findings: []`). |
| Portfolio (Notsopedia & PDF toolkit) | `/projects`, `ProjectModal` | PASS_REAL | 6 genuine WebP captures, HTTP 200 live/repo checks (`303` Streamlit wake), native `<dialog>` (`dialogImgs=3`), keyboard Enter/Escape, no RDBMS claim. |
| Legal pages & custom 404 | `/privacy-policy`, `/terms`, `/refund-policy`, `/delivery-policy`, `/404` | PASS_REAL | HTTP `404` + 17,976-byte custom `404.html`, policy links & contents anchor verified; legal copy approval pending owner sign-off (`BLOCKED` for public legal claim). |
| Contact & quote intake + outbox pause | `/contact`, `/quote`, `POST /api/enquiries` | PASS_REAL | Invalid/honeypot/fast `400`, AI quote `201`, dup `200`, outbox row `accepted_at = null`, real browser Contact submit accepted. |
| Auth signup, confirmation, recovery & logout | `/client/*`, `/admin/login`, `/workspace`, Supabase Auth | PASS_REAL | Local Mailpit confirmation, unconfirmed `400`, logout refresh `400`, unknown recover `200`, replay `403`, malformed JWT `401`. Hosted SMTP/redirects `BLOCKED`. |
| Client dashboard, profile & trust/NDA | `/client/dashboard`, `/profile`, `/trust`, `/api/client/*` | PASS_REAL | Real Client A traversed all 8 portal routes with zero console errors; NDA idempotent `200`/`200`. |
| Proposals, PDF, acceptance & lock | `/client/proposals`, `/admin/proposals`, `/api/proposals/*` | PASS_REAL | Draft hidden, `%PDF-` 2917 B, Client B `403`, stale accept `409`, accept `200`, post-accept edit `409`; PDF error UI `PASS_FIXTURE`. |
| Projects, milestones, tasks & feedback | `/client/projects`, `/admin/projects`, `/api/projects/*` | PASS_REAL | Create, milestone, internal task hidden from Client A, update posted, Client B `403`, restart persistence verified. |
| Documents, F4.9, versions & revocation | `/api/projects/:id/documents`, `/api/admin/projects/:id` | PASS_REAL | Original 152 B Alpha SHA-256 matched; anon `401`, B `403`, admin-only `404`/`200`, direct Storage `400`, wrong SHA `400`, `v1`+`v2` ok, revoke `404`. |
| Messaging & private attachments | `/client/messages`, `/admin/messages`, `/api/messages/*` | PASS_REAL | Pre-register download `404`, anon `401`, B `403`, direct Storage `400`, signed-link bytes matched, admin reply ok, B conversation `403`. |
| Invoices, PDFs & minor-unit math | `/client/invoices`, `/admin/invoices`, `/api/invoices/*` | PASS_REAL | `%PDF-` 2197 B, `total_minor=5000000`, Client B `403`, draft visibility SQL passed, restart persistence ok; supporting-query `503` guard `PASS_FIXTURE`. |
| Payments & Razorpay webhook | `/api/payments/*`, `/api/webhooks/razorpay` | BLOCKED | Fail-closed `503` when unconfigured (`PASS_REAL`); HMAC/idempotency/recovery (`PASS_FIXTURE` + SQL rollback); live Test Mode & merchant brand name `BLOCKED` on owner. |
| Notifications & read isolation | `/{client,admin}/notifications`, `/api/notifications/*` | PASS_REAL | Client B `404` on Client A notification; Client A `200`. |
| Admin overview, clients, settings & audit | `/admin/*`, `/api/admin/*` | PASS_REAL | All 9 RBAC routes (`401`/`403`/`403`), real Admin traversed 10 routes + outbound pause banner visible, 25 audit log rows returned. |
| Brevo external email delivery | `/api/emailService.ts`, enquiry/payment outbox | BLOCKED | Redirect fix & pause flags verified (`PASS_FIXTURE` / `PASS_REAL`); real inbox delivery awaits owner test window. |
| AI automation commercial fit | Quote/Proposal/Project/Invoice workflows | PASS_REAL | Existing quote category (`AI & Automation`), proposal, project & invoice workflows support scoped engagement; public copy draft awaits owner approval. |
| Global enquiry search, bulk ops, MFA, multi-company RBAC | Future enhancements | DEFERRED | Non-blocking post-launch enhancements. |
| Hosted Preview cold mobile perf & native screen-reader QA | Protected Preview HTTPS | BLOCKED | Pending owner unpausing `xmcakbwypqgccwrghjqd` and authorized Access session. |
