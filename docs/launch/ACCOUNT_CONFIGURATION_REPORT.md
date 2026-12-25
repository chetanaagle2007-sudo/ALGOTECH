# Account & Infrastructure Configuration Report

**Updated:** 25 December 2026 *(Post Critical Account Isolation Audit)*  
**Mutation Status:** **ALL Cloudflare and Supabase mutations SUSPENDED** until browser & MCP sessions are isolated from client accounts. Zero cross-project modifications performed.

---

## 1. Account & Channel Isolation Verification Matrix (Verified Read-Only, 25 Dec 2026)

| Service / Channel | Authenticated Identity | Account / Org / Project ID | Ownership Match | Operational Rule |
| --- | --- | --- | --- | --- |
| **GitHub CLI (`gh`)** | `chetanaagle2007-sudo` | `chetanaagle2007-sudo/ALGOTECH` | **AUTHORIZED — ALGOTECH** | Allowed (never push/merge to `main` without `Approval C`). |
| **Cloudflare CLI (`wrangler`)** | `chetanaagle2007@gmail.com` | Account `b830451d217b6b03cfb214db75b8606e` → Pages **`algotech-website`** | **AUTHORIZED — ALGOTECH** | Read-only until founder clears isolation gate. |
| **Supabase CLI (`npx supabase`)** | ALGOTECH account session | Org **`ALGOTECH`** (`pipbxaxsdpbhuhdfesdd`) → Project **`xmcakbwypqgccwrghjqd`** | **AUTHORIZED — ALGOTECH** | Read-only until `Approval B` *(never touch `Notesopedia` `txuyyazekegdiityhcwi` in org `Notsopedia`)*. |
| **Local Env Files** (`.env.local`, `.dev.vars`, `workers/.../wrangler.toml`) | `chetanaagle2007@gmail.com` | `https://xmcakbwypqgccwrghjqd.supabase.co`, `rzp_test_*`, `OUTBOUND_COMMUNICATIONS_PAUSED=true` | **AUTHORIZED — ALGOTECH** | Verified zero cross-project client refs. |
| **Razorpay Browser** (`dashboard.razorpay.com`) | `Chetan Aagle` (`Chetan Namdeo Agale`) | Merchant **`TVphy662FfnKUH`** (`acc_TVphy662FfnKUH`, Individual/Unregistered) | **AUTHORIZED — ALGOTECH** | Read-only inspection complete; no Live mutations without approval. |
| **Cloudflare MCP** (`cloudflare_cloudflare`) | `vsdesigns.classes@gmail.com` | Separate client account (**VS Designs**) | **MISMATCH — CLIENT ACCOUNT** | **HARD-BLOCKED — DO NOT USE FOR ALGOTECH.** |
| **Supabase MCP** (`supabase_mcp`) | `vsdesigns.classes@gmail.com` | Org `VS designs` (`jberqdvzygdbknhdnebd`) | **MISMATCH — CLIENT ACCOUNT** | **HARD-BLOCKED — DO NOT USE FOR ALGOTECH.** |
| **Cloudflare Browser** (`dash.cloudflare.com`) | `vsdesigns.classes@gmail.com` | Account `92ab2137b9789286d229c0bf735da483` (`VS Designs`) | **MISMATCH — CLIENT ACCOUNT** | **HARD-BLOCKED — Founder must switch browser profile.** |
| **Supabase Browser** (`supabase.com/dashboard`) | `vsdesigns.classes@gmail.com` | Org `VS designs` (`jberqdvzygdbknhdnebd`) | **MISMATCH — CLIENT ACCOUNT** | **HARD-BLOCKED — Founder must switch browser profile.** |

### Protected Projects (Zero Modifications Verified)
- **VS Intelligence** — Untouched.
- **VS Designs** (`vsdesigns.classes@gmail.com` / org `jberqdvzygdbknhdnebd` / Cloudflare `92ab2137b9789286d229c0bf735da483`) — Zero zones, projects, settings, or databases opened or modified.
- **Notesopedia** (`txuyyazekegdiityhcwi`, org `Notsopedia` `ikkgaltrwostshayispi`) — `ACTIVE_HEALTHY`, untouched.
- **Aarya Messenger** & all other unrelated projects — Untouched.
- Legacy inactive Supabase projects (`ddlqlpmjisrqafcjyjfi`, `asunyhgqmveyzrzezkbj`) — Untouched.

---

## 2. Service Readiness & Configuration Gaps

| Service | Status | Verified 25 Dec 2026 Findings | Remaining Actions |
| --- | --- | --- | --- |
| **GitHub** (`chetanaagle2007-sudo/ALGOTECH`) | `Partial / Verified` | CI workflow `CI` (`460336136`) active & green on `d1fc1b1` (`51724279142`, `35s`). **`main` branch protection = `404`**, **Dependabot alerts = `403` disabled**. | Founder enables branch protection on `main` & Dependabot/Secret scanning. |
| **Cloudflare Pages** (`algotech-website`) | `Verified (CLI) / Blocked (Browser/MCP)` | Production `8fc35c5` (`aaa7e129`) public-only; Preview `d1fc1b1` (`ac26c1d5`) behind Access (`302`). Preview Worker unsigned POST `401` / `GET /` `404`. | Switch browser/reconnect MCP to `chetanaagle2007@gmail.com` before UI edits; unbind Preview & populate Production envs at `Approval B`. |
| **Supabase** (`xmcakbwypqgccwrghjqd`) | `Verified (CLI) / Blocked (Browser/MCP)` | `ACTIVE_HEALTHY`, PG `17.12.0.002`, `15 MB`, `27/27` migs (`0028` pending), `33/33` forced RLS, `2` private buckets (`0` objects), `external.google: true`. At day 5 of 7-day auto-pause window. | Switch browser/reconnect MCP to org `ALGOTECH` (`pipbxaxsdpbhuhdfesdd`) before UI edits; execute `0028` + cutover at `Approval B`. |
| **Brevo** (Email API & SMTP) | `Partial / Blocked` | Prior Gate 3 emails (`2/2`) passed 19 Dec; `.dev.vars` `BREVO_API_KEY` returned `403 Forbidden` on `/v3/account` & `/v3/senders` (likely scoped key / IP restriction). | Verify active key scope & Production no-cost sender (`chetanaagle2007@gmail.com` / `*.brevosend.com` note) in Brevo Dashboard. |
| **Razorpay** (`TVphy662FfnKUH`) | `Verified (Identity & Test) / Blocked (Live Website)` | Owner `Chetan Aagle` (`Individual` / `Unregistered`, `T+2` settlement active). **KYC approved on `easy.razorpay.com`, BUT Dashboard shows `Account Access: Limited` because `"Add your Website and App links"` was `Skipped`!** **`+ Generate Key` is DISABLED until `https://algotech-website.pages.dev` is submitted & approved.** Live webhooks: `0`. Test webhook `UDvWQF0J8A6KwC`: `Enabled` (7 events). Ticket `#22458275`: **`Closed / Resolved`**. | 1. Submit `https://algotech-website.pages.dev` under **Business website detail** for Razorpay Live approval. 2. Approve 1 fresh Test Mode payment + immediate refund (before `T+2` settlement) to close Gate 4. |

## Environment Isolation Policy
- Never transfer credentials or configuration between ALGOTECH and client projects.
- Never use `cloudflare_cloudflare` MCP or `supabase_mcp` for ALGOTECH until reconnected under `chetanaagle2007@gmail.com` / org `ALGOTECH`.
- Keep all Cloudflare and Supabase **mutations suspended** until the founder confirms account isolation readiness.
