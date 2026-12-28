# Commercial and legal owner review

**6 December 2026 update.** The proposed AI automation offer and example engagement map are in AI_AUTOMATION_OWNER_DRAFT.md. Approve the contracting entity, access, scope and commercial terms before implementation. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

**Ready for owner review. Publication and production launch remain blocked.**

The public portfolio contains Notsopedia and PDF Malware Analysis Toolkit, both independent engineering projects. No portfolio asset or external project link was added. The agency location is Pune, Maharashtra, India. This update makes no registration, certification or trademark claim.

The owner confirms ALGOTECH Technologies, founded and solely owned by Chetan Aagle, based in Pune, Maharashtra, India. The customer support email approved for publication is chetanaagle2007@gmail.com. The website is https://algotech-website.pages.dev. Razorpay classification is Individual. GST registration has not been obtained. Confirm the full publishable business or correspondence address, exact contracting and invoice identity required for formal documents, and any required grievance contact designation. Ask legal and tax advisers to confirm applicable registration, supply and invoicing obligations, mandatory disclosures, and privacy notice and grievance requirements. [CBIC GST FAQ](https://cbic-gst.gov.in/aces/Documents/faq-on-gst.pdf#page=28).

Approve each policy's effective date and the actual retention periods, access/deletion verification process, grievance handling, backups and provider locations. Confirm deployment-specific Cloudflare, Supabase, Brevo and Razorpay settings. Confirm refund eligibility, treatment of approved costs, method, processing windows and escalation procedure. Approve SOW terms for scope, acceptance, IP and licensing, confidentiality, maintenance, termination, and any jurisdiction or dispute clause. No fixed refund deadline, delivery promise or automatic refund implementation is asserted. The current workflow records a signed-in client's proposal decision against a version and timestamp. No additional consent record or payment behavior was added.

Privacy timing and statutory obligations need owner legal review. No regulatory compliance determination was made. [MeitY rules and commencement materials](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa?pageTitle=Digit) · [India Code, Information Technology Act](https://www.indiacode.nic.in/indiacode/handle/123456789/1999?locale=en)

The owner-approved hosted gates from Phase IV still apply. M5.3 passed for recovery of the public archive. Auth records, Storage objects and managed configuration remain outside that recovery scope.

## Local verification

The production build produced 20 prerendered public routes, including `/refund-policy` and `/delivery-policy`, plus 25 private shells and the custom 404. Static checks verified the sitemap, titles, canonical URLs, portfolio allowlist and all four policy links. The 63-test suite passed. A targeted scan of 99 emitted HTML, JavaScript and XML files found no known privileged credential patterns or public mail links. A separate decoded JWT-role scan found no embedded legacy service-role JWTs. These checks are limited to the generated artifacts and patterns examined.

TypeScript, ESLint and both Git diff checks passed. Chrome rendered 26 public and authentication routes and 19 synthetic workspace scenarios at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px with no measured render or overflow findings. The refund contents link reached the request section, and the client invoice view exposed the refund policy link. No staged changes or historical migration diffs were introduced.

## Exact changed files in this pass

- Configuration and guidance: `.env.example`, `README.md`, `scripts/publicBuildEnv.ts`, `ALGOTECH_RELEASE_HANDOVER.md`.
- Release documents: `docs/project-omega/16_RELEASE_FILE_MANIFEST.md`, `docs/project-omega/26_COMMERCIAL_LEGAL_OWNER_REVIEW.md`.
- Routes and content: `src/data/publicRoutes.ts`, `src/data/site.ts`, `src/data/projects.ts`, `src/components/layout/Footer.tsx`, `src/components/layout/LegalPolicyPage.tsx`, `src/pages/AboutPage.tsx`, `src/pages/ProjectsPage.tsx`, `src/pages/PrivacyPolicyPage.tsx`, `src/pages/TermsPage.tsx`, `src/pages/RefundPolicyPage.tsx`, `src/pages/DeliveryPolicyPage.tsx`.
- Workspace links: `src/pages/client/ClientAuthPages.tsx`, `src/pages/client/ClientProposalsPage.tsx`, `src/pages/client/ClientInvoicesPage.tsx`.
- Checks: `tests/publicBuildEnv.test.ts`, `tests/prerenderOutput.check.mjs`, `tests/browserResponsive.mjs`.

## Decisions still requiring confirmation

| Who | Exact decision or evidence |
| --- | --- |
| Owner with legal review | Supply the complete publishable business or correspondence address. Confirm the exact contracting name, invoice issuer name and any applicable website disclosure or grievance-contact designation. Decide whether the approved support mailbox will also handle grievances and who handles escalations. |
| Owner with tax adviser | Confirm GST registration liability and relevant triggers for the actual turnover, services and customer locations, including interstate or export activity if applicable. Confirm invoice format, numbering, issuer/address fields and disclosures for the current unregistered status. Keep GST ID blank and GST charge zero while unregistered. |
| Owner with legal review | Set policy effective dates and approve cancellation/refund eligibility, milestone handling, approved costs, refund method, timing and escalation. Confirm statutory rights, complaints handling, delivery acceptance, licensing/confidentiality and dispute terms for the intended customer model. |
| Owner with privacy/legal review | Confirm actual categories, provider locations and retention periods for enquiry, project, payment and backups. Decide request verification, deletion/backup handling, grievance response, privacy notices and processor disclosures. Confirm which DPDP provisions apply and when. |
| Owner with privacy/legal review | Approve whether AI is offered and which providers/processes may access customer material. Set human approval boundaries, training/reuse permissions, retention, security and client-specific disclosures before enabling a workflow. |

[CBIC GST FAQ](https://cbic-gst.gov.in/aces/Documents/faq-on-gst.pdf#page=28) · [DPDP Rules and commencement](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf#page=24).
