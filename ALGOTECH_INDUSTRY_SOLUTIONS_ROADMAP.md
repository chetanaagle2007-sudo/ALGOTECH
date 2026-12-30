# ALGOTECH Technologies — Industry Solutions Roadmap

**Date:** 30 December 2026  
**Live Source of Truth:** `src/data/industries.ts`

---

## 1. Anti-Doorway Policy

Every published `/industries/:slug` page must deliver genuinely differentiated operational problems, proposed architecture patterns, modules, automation opportunities, security boundaries, integrations, visible FAQs, and honest delivery-status disclosures. Industries without sufficient domain differentiation remain transparently listed on the roadmap rather than creating thin placeholder URLs.

## 2. Published Priority Industry Pages (5 Live Routes)

| # | Slug / URL | Target Audience | Delivery Status Disclosure | Linked Verified Build |
|---|---|---|---|---|
| 1 | `/industries/education-and-training` | Coaching institutes, academies, learning teams | Independent build reference + proposed institute modules clearly labeled | `Notsopedia` |
| 2 | `/industries/engineering-and-manufacturing` | MIDC units, precision engineering, technical SMEs | Proposed architecture patterns + static file-triage reference | `PDF Malware Analysis Toolkit` |
| 3 | `/industries/retail-and-ecommerce` | Storefronts, multi-branch retail, B2B ordering | Proposed architecture patterns + payment reconciliation engineered/unit-tested | None (honest disclosure) |
| 4 | `/industries/professional-services` | CA firms, legal, architects, agencies, advisors | Proposed client-specific patterns + core portal patterns tested | None (honest disclosure) |
| 5 | `/industries/business-operations` | SMEs replacing spreadsheets with CRM/ERP/automation | Proposed architecture patterns tailored to internal workflows | None (honest disclosure) |

Each route emits:
- Unique `<title>` and `<=160`-char `<meta name="description">`
- Canonical URL (`https://algotech-website.pages.dev/industries/<slug>`)
- `@graph` JSON-LD (`Service`, `BreadcrumbList`, `FAQPage` matching visible FAQ text)
- Validated CTA prefill into `/quote?service=<service>&industry=<slug>`

## 3. Deferred / Roadmap Industries (7 Non-URL Entries)

| Industry | Planned Focus | Reason Kept on Roadmap (Not Published Yet) |
|---|---|---|
| **Startups & SaaS Businesses** | Multi-tenant MVPs, onboarding, billing, CI/CD | Covered today via `/solutions` and `/services/web-application-development`; dedicated page after commercial case studies |
| **Logistics & Operations** | Shipment portals, dispatch coordination, exceptions | Awaiting domain discovery or pilot scope before publishing |
| **Finance & Accounting Workflows** | Reconciliation dashboards, audit-safe ledgers, approvals | Ledger patterns covered under `/solutions`; deferred pending compliance-specific scope |
| **Real Estate** | Lead pipelines, property catalogs, booking workflows | Awaiting verified real-estate workflow requirements |
| **Hospitality** | Booking enquiry portals, guest ops scheduling | Planned after priority B2B & SME verticals |
| **Research Organizations** | Dataset libraries, review queues, reproducible tooling | Related patterns visible in existing builds; dedicated vertical page planned |
| **Healthcare Administration** | Non-clinical scheduling, intake forms, admin workflows | Carefully deferred — regulated health data demands specialized compliance & legal review |

## 4. Promotion Gate for Roadmap Industries

Promote a roadmap industry to a published URL only when:
1. At least 2 genuine discovery conversations, real prospect briefs, or verified GSC search impressions validate demand.
2. Complete, non-overlapping content exists for all 9 required fields in `IndustrySolution`.
3. Every reference to deployed work is strictly verified and publicly authorized.
