# ALGOTECH 2.0 — Sales Funnel & Privacy-Safe Conversion Spec

**Date:** 31 December 2026  
**GA4 Property:** Measurement ID `G-Y5QQELNQ26` (canonical host `algotech-website.pages.dev` ONLY)  
**Privacy Baseline:** Google Basic Consent Mode v2, `send_page_view: false`, `allow_google_signals: false`, `allow_ad_personalization_signals: false`, zero scripts before explicit `Accept Analytics`, excluded from all `/client/*`, `/admin/*`, `/workspace`, `/api/*`, `localhost`, and Preview hosts.

---

## 1. Complete Event Taxonomy (`src/lib/analytics.ts`)

| Event Name | Trigger Condition | Allowlisted Params (Non-PII Only) | Truth Rule |
|---|---|---|---|
| `page_view` | Manual SPA navigation on one of **37** canonical public routes (post-consent) | `page_path`, `page_location`, `page_title`, `page_referrer` | Strictly once per genuine public navigation (`lastTrackedPagePath` dedupe) |
| `service_view` | Visiting `/services/:slug` (post-consent) | `page_path`, `service_slug`, `service_group` | Once per consented service view |
| `portfolio_view` | Visiting `/projects` (post-consent) | `page_path` | Once per consented visit |
| `product_view` *(new)* | Visiting `/products/:slug` (post-consent) | `page_path`, `product_slug`, `product_stage` | Once per consented product view (`pre_revenue`, `live_demo`, `open_source_demo`) |
| `product_inquiry` *(new)* | Clicking `"Request product details"`, `"Ask about licensing"`, or `"Start a partnership brief"` | `page_path`, `product_slug`, `product_stage`, `cta_source` | **Intent click only — NOT a confirmed lead or sale** |
| `quote_start` | First edit on `/quote` form (post-consent) | `page_path`, `form_type`, `service_category` | Fires once per form session; zero field contents sent |
| `contact_start` | First edit on `/contact` form (post-consent) | `page_path`, `form_type` | Fires once per form session; zero field contents sent |
| `generate_lead` | **GA4 Key Event** — strictly inside `if (submissionResult.ok)` after server accepts enquiry | `page_path`, `form_type`, `service_category`, `currency` | **NEVER** fire on click, validation error, `503`, or `mailto:` fallback |
| `email_contact_click` | Clicking public `mailto:` link | `page_path`, `contact_location` | Click signal only (NOT a confirmed lead) |
| `project_demo_click` | Clicking live public demo link on `/projects` or `/products/:slug` | `page_path`, `project_slug`, `project_category`, `link_type` | Outbound demo engagement |

### Strictly Blocked Parameters
`fullName`, `email`, `phone`, `companyName`, `message`, `password`, `payment_id`, `invoice_id`, raw query URLs (`?product=...`, `?email=...`), client/admin route paths, or any string containing `@`, `?`, `#`, or 8+ consecutive digits.

## 2. Funnel Stage Mapping & Success Criteria

1. **Discovery** → GSC/Bing impressions & clicks (`UNKNOWN` until exported from consoles) + consented `page_view`s.
2. **Evaluation** → Consented `service_view`, `portfolio_view`, `product_view`, `project_demo_click`.
3. **Intent** → `product_inquiry`, `quote_start`, `contact_start`, `email_contact_click`.
4. **Confirmed Lead** → Actual accepted server submission (`generate_lead`) OR manually verified email/ticket received (e.g., Odys ticket `51187` = enquiry, **not** a sale).
5. **Proposal & Sale** → Written proposal issued → signed agreement → **actual received amount & currency** logged privately offline.

## 3. Private Local CSV Reporting Workflow (Zero Exposed Database)

Because protected portal/admin APIs remain fail-closed `503` on public Production:
1. Copy `docs/growth/SALES_PIPELINE_TEMPLATE.csv` to a **private local location outside Git** (never commit real prospect emails, notes, or client names to this repo).
2. Update rows weekly with: `official_business_channel`, `evidence`, `qualification`, `source`, `status`, `outreach_date`, `next_action`, `consent_opt_out_notes`, `proposed_value`, `received_amount`, `currency`, `stage`, and `follow_up_date`.
3. Record unavailable metrics (`GSC clicks`, `field LCP/INP/CLS`) honestly as **`UNKNOWN`**.
