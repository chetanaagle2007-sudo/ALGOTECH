# External configuration

**19 December 2026 live read-only inspection.** Verified Cloudflare Pages `algotech-website` (`PROD_BRANCH=main`, build `npm run build` → `dist`, Preview compat date `2026-12-01`), both Preview URLs behind Cloudflare Access (`302 Found` → `algotech-website-pages.cloudflareaccess.com`), and hosted Supabase project `xmcakbwypqgccwrghjqd` (PostgreSQL 17.12, `ap-northeast-1`, currently `INACTIVE`/paused). Production remains untouched at `0b191f9` (`9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`).

## Verified Preview configuration (no secrets printed)

| Surface | Observed setting (19 Dec 2026) | Status |
| --- | --- | --- |
| Cloudflare Pages project | `algotech-website`, Git `chetanaagle2007-sudo/ALGOTECH`, production branch `main`, Preview branch includes `["*", "preview/algotech-platform"]`, build `npm run build` → `dist`, compat date `2026-12-01` | VERIFIED |
| Preview access protection | Both `https://preview-algotech-platform.algotech-website.pages.dev` and unique deployment URLs return `302 Found` redirecting to `algotech-website-pages.cloudflareaccess.com` | VERIFIED |
| Preview isolation flags | `OUTBOUND_COMMUNICATIONS_PAUSED=true`, `CLIENT_INVITATIONS_ENABLED=false`, `PAYMENT_EMAIL_DISPATCH_ENABLED=false`, `ENQUIRY_EMAIL_DISPATCH_ENABLED=false` | VERIFIED SAFE |
| Preview origin & Supabase | `PUBLIC_PORTAL_URL=https://preview-algotech-platform.algotech-website.pages.dev`, `SUPABASE_URL=https://xmcakbwypqgccwrghjqd.supabase.co`, `VITE_SUPABASE_URL=https://xmcakbwypqgccwrghjqd.supabase.co` (exact match; project currently `INACTIVE`/paused) | VERIFIED ISOLATED (hosted project paused) |
| Preview encrypted secrets | `BREVO_API_KEY`, `ENQUIRY_RATE_LIMIT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` | PRESENT (encrypted; values not inspected) |
| Preview email bindings | `CONTACT_RECIPIENT_EMAIL` and `CONTACT_SENDER_EMAIL` set as plain text (`chetanaagle2007@gmail.com`) | PRESENT (inbox delivery untested) |
| Production environment (`main`) | Legacy `0b191f9` bindings only: `CONTACT_RECIPIENT_EMAIL`, `CONTACT_SENDER_EMAIL`, `ENQUIRY_RATE_LIMIT_SECRET`, `RESEND_API_KEY` (no Supabase/Razorpay bindings yet) | UNTOUCHED |

## Protected-preview acceptance requirements

| Surface | Required configuration | Acceptance evidence |
| --- | --- | --- |
| Cloudflare Pages | Keep Preview access policy active on both branch and unique deployment URLs. Build with `npm run build`, publish `dist` with Pages Functions. Keep `PUBLIC_PORTAL_URL` set to the exact HTTPS Preview origin. | Anonymous visitors receive `302` Access challenge; authorized testers enter and confirm the new revision serves JSON APIs cleanly. |
| Supabase | Unpause `xmcakbwypqgccwrghjqd` (PostgreSQL 17.12) only when ready for hosted Preview QA. Confirm exact Auth redirect allowlist for `/client/dashboard` (signup) and `/client/reset-password` (invite/recovery) on `https://preview-algotech-platform.algotech-website.pages.dev`. | Confirm 0001–0026 migrations, forced RLS, private buckets, backup/restore path, and real signup/recovery/logout round-trip. |
| Outbound isolation | Start with `OUTBOUND_COMMUNICATIONS_PAUSED=true` and all three dispatch/invitation flags `false`. Keep optional contact webhook unset. Isolate Supabase Auth SMTP, hooks and database webhooks separately. | Enable only the single authorized flow during testing, record outcome, and restore paused defaults afterward. |
| Razorpay | Use Test Mode keys only in Preview and a distinct `RAZORPAY_WEBHOOK_SECRET`. Register exact callback `https://preview-algotech-platform.algotech-website.pages.dev/api/webhooks/razorpay` with scoped reachability (never open the entire workspace). Align checkout business name with verified merchant identity (`Chetan Namdeo Agale` vs `ALGOTECH`). | Verify raw-body HMAC, invalid signature rejection (`401`), recognized events (`payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.created`, `refund.processed`, `refund.failed`), duplicate/out-of-order idempotency, capture, receipt, refund, and invoice balance. |
| Brevo | Confirm verified sender, private `BREVO_API_KEY`, `CONTACT_SENDER_EMAIL`, controlled `CONTACT_RECIPIENT_EMAIL`, and Auth SMTP. | Match application outbox state, provider message ID, and actual inbox receipt separately for contact/quote, invite, confirmation, and recovery. |

All hosted mutations, unpausing, external email tests, live payment changes, and production configuration updates require explicit owner authorization.
