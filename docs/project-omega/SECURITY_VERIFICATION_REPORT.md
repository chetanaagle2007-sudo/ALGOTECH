# Security verification

**19 December 2026 (Project Omega Next-Level Upgrade).** All prior local security controls re-passed, new CSV export strictly neutralizes spreadsheet formula injection, and resumed hosted Supabase `xmcakbwypqgccwrghjqd` passed read-only RLS/RPC/bucket verification.

- **Hosted `xmcakbwypqgccwrghjqd` (read-only):** `ACTIVE_HEALTHY` (PG `17.12.0.002`); `mailer_autoconfirm: false`; `message-attachments` (`10 MB`) & `project-documents` (`20 MB`) both `public: false`; `user_roles: [admin]` (0 customer rows); **8/8** sensitive tables denied to `anon` (`401`/`400`); **14/14** tested platform & payment RPCs denied to `anon` (`401`/`404`).
- **CSV formula-injection defense (`shared/csvExport.ts`):** All exported cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are safely prefixed with `'` and escaped per RFC 4180 (unit-tested in `tests/upgradeUtilities.test.ts`). Exports strictly cover loaded admin-only records.
- **Local real-stack replay (`QA-20261219-DE068E`):** 13/13 `PASS_REAL` — F4.9 private streaming (`private, no-store, max-age=0`), direct Storage JWT denial (`400`), wrong SHA-256 `400`, grant revocation `404`, tenant isolation across docs/messages/proposals/projects/invoices/notifications, all 9 admin RBAC routes (`401`/`403`/`403`), internal tasks hidden, Auth confirmation/logout refresh invalidation/recovery replay `403`, unconfigured Razorpay fail-closed `503`.
- **Dependencies:** `npm audit --omit=dev` **0 vulnerabilities**.
- **CI workflow (`.github/workflows/ci.yml`):** Least-privilege `contents: read`, zero secrets.
- **Remaining hosted gates:** Auth redirect allowlist confirmation, Brevo controlled inbox receipt, Razorpay Test Mode raw-body webhook HMAC verification over HTTPS with scoped path bypass, and commercial/legal sign-off.
