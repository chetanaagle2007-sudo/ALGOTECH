# Account & Infrastructure Configuration Report

**Date:** 25 December 2026  
**Scope:** GitHub, Cloudflare, Supabase, Brevo, Razorpay, and Local Dev Environment  

| Service / Account | Status | Verified 25 Dec 2026 Findings | Remaining Actions |
| --- | --- | --- | --- |
| **GitHub** (`chetanaagle2007-sudo/ALGOTECH`) | `Partial / Verified` | CI workflow `CI` (`460336136`) **active** and green on `0778ff1` (`50576402510`, `54s`). **Gap found:** `branches/main/protection` returned **`404 Branch not protected`**; `dependabot/alerts` returned **`403 Dependabot alerts are disabled`** (needs `admin:repo_hook` or manual UI toggle). | Enable branch protection on `main` (require CI pass, block force-push), enable Dependabot alerts & secret scanning in GitHub Settings → Security. |
| **Cloudflare Pages** (`algotech-website`) | `Verified` | Production (`8fc35c5`, deploy `aaa7e129-5609-403e-98ff-9b6c93121764`) serves public-only site with static CSP (`connect-src 'none'`). Preview (`0778ff1`, deploy `f92cdcc3-4184-4db4-9195-6b4b5563ccc9`) gated by Access (`302` → `algotech-website-pages.cloudflareaccess.com`). | Unbind `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` from **Preview** at `Approval B`; populate rotated **Production** env vars & secrets (`B4`); optionally remove obsolete Gate 4 Bypass app. |
| **Cloudflare Worker** (`algotech-razorpay-webhook-preview`) | `Verified` | Live at `algotech-razorpay-webhook-preview.chetanaagle2007.workers.dev`; unsigned `POST /api/webhooks/razorpay` → **`401`**, `GET /` → **`404`**. | Retire after Gate 4 refund closes & `Approval B` is issued. |
| **Supabase** (`xmcakbwypqgccwrghjqd`, `ap-northeast-1`) | `Partial / Verified` | `ACTIVE_HEALTHY`, PG `17.12.0.002`, `15 MB` DB, `27/27` migrations applied (`0028` pending), `33/33` forced RLS, `2` private buckets (`0` objects), `/auth/v1/settings` shows `external.google: true`, `external.email: true`, `mailer_autoconfirm: false`, `disable_signup: false`. Approaching **7-day Free-tier auto-pause** (5 days idle since 20 Dec). | Apply `0028` + Preservation-First cutover (`Approval B`); remove Preview Auth redirect URLs; configure weekly keepalive/backup cadence. |
| **Supabase — Notesopedia** (`txuyyazekegdiityhcwi`) | `Verified (Protected)` | `ACTIVE_HEALTHY`, `ap-northeast-1`. **Zero reads, writes, or changes performed.** | Keep 100% untouched. |
| **Supabase — Legacy Inactive** (`ddlqlpmjisrqafcjyjfi`, `asunyhgqmveyzrzezkbj`) | `Verified (Inactive)` | Both `INACTIVE`. Not used by ALGOTECH. | None (2/2 active Free project slots occupied by `xmcakbwypqgccwrghjqd` and `Notesopedia`). |
| **Brevo** (Email API & Auth SMTP) | `Partial / Blocked` | Prior Gate 3 test emails (`2/2`) succeeded on 19 Dec; **25 Dec read-only API check** of `.dev.vars` `BREVO_API_KEY` against `/v3/account` & `/v3/senders` returned **`403 Forbidden`** (expected if key is scoped strictly to transactional SMTP/send or IP-restricted). | Verify active key scopes, IP allowlist, and no-cost Production sender (`chetanaagle2007@gmail.com` / `*.brevosend.com` note) in **Brevo Dashboard → Senders & IPs / SMTP & API**. Run 1 controlled inbox test before un-pausing. |
| **Razorpay** (`rzp_test_`) | `Blocked (Login & Refund)` | API read-only check works (`pay_UDwYEpkohXXvNC` captured, `setl_UF0nm40q1oL0nv` settled `INR 98.00` on 22 Dec, `balance: 0`, `refunds: 0`). Browser inspection of `https://dashboard.razorpay.com` redirected to `https://accounts.razorpay.com/auth/` (**`LOGIN_REQUIRED`** — founder sign-in needed). | Founder signs in to inspect Ticket `#22458275`, Live website approval on `algotech-website.pages.dev`, Live API keys, and webhook `UDvWQF0J8A6KwC`. |
| **Local Dev Stack** (Docker Supabase + Mailpit) | `Not Tested (25 Dec)` | Docker Desktop daemon stopped after restart; previously verified 20 Dec. | Start Docker Desktop before making SQL migration changes. |

## Environment Isolation Policy
- Never copy `.dev.vars` or Preview secrets into Production or Git.
- Never point local development scripts at `xmcakbwypqgccwrghjqd` once converted to Production.
- Production `RAZORPAY_LIVE_RECOVERY_ENABLED` must stay `false` unless explicitly authorized.
