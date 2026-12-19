# External configuration

**19 December 2026 live read-only inspection (updated after owner resumed Supabase `xmcakbwypqgccwrghjqd`).**

## Verified Cloudflare Pages configuration (`algotech-website`, no secrets printed)
- `PROD_BRANCH=main` · build `npm run build` → `dist` · Preview compat date `2026-12-01`.
- Both `https://preview-algotech-platform.algotech-website.pages.dev` and unique deployment URLs return `302 Found` → Cloudflare Access (`algotech-website-pages.cloudflareaccess.com`).
- Preview isolation flags: `OUTBOUND_COMMUNICATIONS_PAUSED=true`, `CLIENT_INVITATIONS_ENABLED=false`, `PAYMENT_EMAIL_DISPATCH_ENABLED=false`, `ENQUIRY_EMAIL_DISPATCH_ENABLED=false`.
- Preview `PUBLIC_PORTAL_URL=https://preview-algotech-platform.algotech-website.pages.dev`; matched `SUPABASE_URL`/`VITE_SUPABASE_URL` → `https://xmcakbwypqgccwrghjqd.supabase.co`.
- Six encrypted Preview secrets present: `BREVO_API_KEY`, `ENQUIRY_RATE_LIMIT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`.
- Production (`main`) untouched at `0b191f9` (`9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`) with legacy env bindings only (`RESEND_API_KEY`, `CONTACT_SENDER_EMAIL`, `CONTACT_RECIPIENT_EMAIL`, `ENQUIRY_RATE_LIMIT_SECRET`).

## Verified hosted Supabase read-only audit (`xmcakbwypqgccwrghjqd`, 19 Dec 2026)
- Status: **`ACTIVE_HEALTHY`** (PostgreSQL `17.12.0.002`, `ap-northeast-1`).
- Auth settings: `disable_signup: false`, `mailer_autoconfirm: false`, `external_email: true`.
- Storage buckets: `message-attachments` (`public: false`, `10 MB` limit) and `project-documents` (`public: false`, `20 MB` limit).
- Table row counts (no PII printed): `profiles: 1`, `user_roles: 1` (`admin`), `billing_settings: 1`, `admin_audit_logs: 1`, operational tables (`enquiries`, `proposals`, `projects`, `invoices`, `payments`, `project_documents`, `conversations`): `0`.
- Anonymous RLS check: **8/8** sensitive tables (`profiles`, `enquiries`, `proposals`, `invoices`, `payments`, `admin_audit_logs`, `enquiry_email_outbox`, `payment_email_outbox`) denied (`401`/`400`).
- Anonymous RPC check: **14/14** tested platform & payment RPCs denied (`401` on `admin_operational_overview`, `404` schema-visibility denial on the remaining 13). Service-role `admin_operational_overview` returned `200`.

## GitHub Actions CI
- Added `.github/workflows/ci.yml` running `npm ci`, `typecheck`, `lint`, `test`, `build`, and `test:static` on `push` and `pull_request` to `main` and `preview/**` (zero secrets required, free tier).

## Remaining hosted/provider gates
Hosted Auth redirect/SMTP check, Brevo controlled inbox receipt, Razorpay merchant brand name (`Chetan Namdeo Agale` vs `ALGOTECH`) & Test Mode webhook/capture/refund verification, commercial/legal sign-off, and separate Production promotion GO. See [MANUAL_OWNER_ACTIONS.md](MANUAL_OWNER_ACTIONS.md).
