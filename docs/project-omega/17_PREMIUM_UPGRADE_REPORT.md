# Phase II product upgrade

**6 December 2026 update.** The current portfolio gallery supports keyboard expansion. Document failure feedback and the invoice retry control were verified in this pass. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

The public hero now pairs its main message with a technical illustration of intake, a private workspace and delivery handoff. Native FAQ controls answer common scoping questions. The public catalogue and homepage now lead to nine dedicated service pages. Each page describes concrete deliverables, intended use and design priorities and leads to a quote with the service selected. Every route ships as HTML with its own Service structured data and canonical URL.

The two independent portfolio demonstrations now explain the engineering problem and design approach and point to relevant services. Existing project provenance, technical details and conditional links remain intact. No new screenshots, client claims or outcomes were published.

The client dashboard can retry a partial summary failure. The administrator enquiry queue now pages through the real result count and distinguishes failures from empty results. Stable ordering uses the existing record ID as a tie-breaker. Search is explicitly limited to the current page. The administrator can inspect the latest 25 enquiry email attempts and see provider acceptance, a stated retry, or a manual review requirement through the existing read-only endpoint. No dispatch action was added.

Public forms now label confirmed database intake as receipt. In-flight duplicate prevention and an explicit unknown-confirmation state reduce the chance of repeat submissions after a network interruption. Public forms accept only same-origin API paths and refuse redirects. Profile verification clears stale roles on failures or inconsistent responses.

The Phase II changes add nine public routes, zero API endpoints, zero migrations and zero dependencies. There is no SQL or function-signature change. The existing email, payment, audit and Storage boundaries remain in effect. Full visual redesign, global enquiry search, deeper outbox reconciliation tooling and complete hosted customer lifecycle verification remain open. See the [functional matrix](18_DETAILED_FEATURE_MATRIX.md) and [release file manifest](16_RELEASE_FILE_MANIFEST.md).

New service paths under `/services/` use these slugs: `website-development`, `web-application-development`, `mobile-application-development`, `custom-software-development`, `ai-automation`, `ecommerce-development`, `ui-ux-design`, `cloud-database-solutions`, and `software-maintenance-support`.
