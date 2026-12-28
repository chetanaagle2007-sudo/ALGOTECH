# ALGOTECH Technologies — Infrastructure Cost & Free-Tier Limits Report

**Updated:** 25 December 2026  
**Approved Launch Budget:** **`$0/month` (`$0/year`) fixed recurring cost**  
**Expenditure Status:** Zero paid subscriptions, domains, or upgrades active or authorized without explicit founder approval.

---

## 1. Current Launch Stack — Verified Fixed Costs

| Provider / Component | Plan | Monthly Cost | Annual Cost | Variable / Usage Cost | Verified Quota / Constraint (25 Dec 2026) |
| --- | --- | --- | --- | --- | --- |
| **Supabase** (`xmcakbwypqgccwrghjqd`, `Notesopedia` protected) | **Free** | **`$0.00`** | **`$0.00`** | `$0` | **2/2 active Free slots used**, `15 MB` / `500 MB` DB, `1 GB` Storage, `5 GB` egress/mo, **7-day inactivity auto-pause** *(5 days idle on 25 Dec)*, no daily backups/PITR/HIBP. |
| **Cloudflare Pages + Functions** (`algotech-website`) | **Free** | **`$0.00`** | **`$0.00`** | `$0` | Unlimited static bandwidth, `500` builds/mo, `100,000` req/day. |
| **Cloudflare Workers** (`algotech-razorpay-webhook-preview`) | **Free** | **`$0.00`** | **`$0.00`** | `$0` | `100,000` req/day shared *(retire Preview Worker at conversion)*. |
| **Cloudflare Zero Trust Access** | **Free** | **`$0.00`** | **`$0.00`** | `$0` | Up to `50` seats free. |
| **Brevo** (Transactional API & SMTP) | **Free** | **`$0.00`** | **`$0.00`** | `$0` | `300` emails/day (`~9,000/mo`); `@gmail.com` rewrites envelope to `*.brevosend.com`. |
| **Razorpay** (Standard) | **Standard** | **`$0.00`** | **`$0.00`** | **~`2%` + GST per domestic txn** *(verified Test fee: `INR 2.00` on `INR 100.00`)* | Zero cost when live revenue = `$0`. |
| **GitHub** (Repo & Actions CI) | **Free** | **`$0.00`** | **`$0.00`** | `$0` | `2,000` CI mins/mo (private) / unlimited (public); `ci.yml` ~`54s`/run. |
| **Local Dev & QA** (Docker Supabase + Mailpit) | **Local** | **`$0.00`** | **`$0.00`** | `$0` | Local hardware only. |
| **TOTAL FIXED** | — | **`$0.00/mo`** | **`$0.00/yr`** | **Only Razorpay % on live revenue** | — |

---

## 2. Estimated Operating Cost by Client Volume *(Estimates — Taxes Excluded)*

| Stage / Active Clients | Monthly Fixed Est. | Annual Fixed Est. | Trigger / Notes |
| --- | --- | --- | --- |
| **Launch (`0–3` clients, low traffic)** | **`$0/mo`** *(verified)* | **`$0/yr`** *(verified)* | Keep Free tier + weekly manual encrypted backup + periodic login keepalive. |
| **Early Commercial (`3–10` clients, branded email)** | **`~$1/mo` amortized** *(est.)* | **`~$10–$15/yr`** *(est.)* | Add custom domain (`.com`/`.in`) for SPF/DKIM/DMARC & `@yourdomain` routing. |
| **SLA / Recurring Portal (`10–30+` clients)** | **`~$26–$35/mo`** *(est.)* | **`~$312–$420/yr`** *(est.)* | Upgrade **Supabase Pro (`$25/mo`)** (no auto-pause, daily backups, HIBP) + custom domain + optional **Cloudflare Workers Paid (`$5/mo`)** / **Brevo Starter (`~$9/mo`)** if volume requires. |

*(Razorpay domestic MDR ~`2%` + `18%` GST is purely revenue-proportional at every stage — e.g. `₹1,00,000` collected ≈ `₹2,360` gateway fee.)*

---

## 3. Free-Tier Risks Requiring Active Mitigation
1. **7-day Supabase auto-pause** (`xmcakbwypqgccwrghjqd` is 5 days since 20 Dec activity).
2. **Zero automated daily backups / PITR** (mitigate via weekly manual `.tar.gz.age` off-device snapshots).
3. **Zero HIBP leaked-password protection** (mitigate via 8+ char minimum & admin TOTP MFA).
4. **No hosted staging DB slot** (use local Docker Supabase exclusively for QA after conversion).
5. **No custom domain** (`*.brevosend.com` envelope caveat on Brevo).
