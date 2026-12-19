# Phase III visual transformation

**6 December 2026 update.** Existing portfolio work was preserved and tested across the responsive matrix. No public AI copy was changed. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

## Page and workflow changes

| Page or workspace | Shipped change |
| --- | --- |
| Homepage | Rebalanced the main headline and actions around a three-stage HTML diagram. Replaced the grid of seven similar process cards with a numbered vertical timeline. The closing section uses a solid surface and a clear pair of action links. |
| Navigation and footer | Selected routes have an underline or edge marker. The mobile menu keeps the two sign-in routes and quote action accessible. Footer service links go directly to detail pages and unpublished social placeholders are absent. |
| About and technology | Separated long engineering copy into a narrow reading column. Technology categories distinguish each tool and its role with a divided list. |
| Services and nine detail pages | The catalogue has an icon-and-name index. Detail pages use a technical grid and deliverables panel that keeps the quote action accessible on phones. |
| Portfolio | Each independent case study has its own full-width editorial row with a technical illustration, problem statement and a clear link into its existing architecture dialog. |
| Contact and quote | Contact now presents the form first in both visual and keyboard order. Shared field boundaries and focus indicators are clearer. Quote introduces separate contact and requirements sections with supporting guidance beside the form on desktop. |
| Authentication, legal and 404 | Client and administrator sign-in, registration and recovery use an aligned split panel. Legal pages use a shared introduction and labelled contents, with constrained reading width. The 404 retains working paths back to services, contact and the home page. |
| Client dashboard and projects | Outstanding proposals and invoices appear as next actions. Project detail, trust, proposals, profile and notifications inherit the grouped workspace navigation, layout and component styles. |
| Client invoices | A phone-width card shows status, figures, due date and the PDF action together. Desktop keeps the labelled, focusable table. Checkout state is described without displaying runtime variable names to clients. |
| Messaging | Messages have a distinct reading surface, labelled composer and subject field, and announced submission errors. Shared across client and administrator roles. |
| Administrator | Grouped Operations, Finance and Administration navigation. The overview distinguishes the work queue, verified ledger and audit activity. Enquiries, clients, proposals, projects/documents, invoices, payment recovery, notifications and settings inherit the common shell, status markers, forms and tables. No business logic or permission changes. |

## Accessibility review

Real keyboard checks covered the first public skip link and its focus destination, restoration after dismissing the mobile navigation and portfolio dialog, mobile PDF action visibility, and desktop invoice table focus. The fixture checked that the CSS honours reduced motion. Sample contrast calculations give 6.75:1 for Slate on the shared card, 7.22:1 for the selected workspace link and 7.49:1 for primary button text. The field border moved from 2.44:1 to 3.39:1 against its field fill. These samples do not certify WCAG 2.2 AA.

Full browser zoom, screen-reader testing, forced-colours support, production font delivery and non-Chromium browsers remain unverified. Larger and more realistic data samples are still needed for the densest administrative views, in particular invoices, long document names, and payment event identifiers. No fully bespoke redesign was completed for every admin record screen.

## Browser evidence

Both build states were rendered in Chrome on Windows across 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px. Each matrix covered 24 public and authentication routes and 19 signed-in scenarios. The final matrix had no measured horizontal overflow, render failures or unexpected mock requests. Signed-in screenshots use synthetic identities and mock data.

The evidence directory holds 258 original viewport screenshots at 320, 768 and 1440 px and six before/after comparison sheets. The comparison sheets were visually reviewed. Captures show initial viewports, not every interaction or the full scroll length.

- [Public mobile](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iii/public-mobile-comparison.png) and [workspace mobile](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iii/workspace-mobile-comparison.png)
- [Public tablet](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iii/public-tablet-comparison.png) and [workspace tablet](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iii/workspace-tablet-comparison.png)
- [Public desktop](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iii/public-desktop-comparison.png) and [workspace desktop](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iii/workspace-desktop-comparison.png)

Mobile review caught a clipped invoice action even though document-level overflow checks passed. The later browser run verified that PDF is visible at phone widths and that the desktop invoice table still receives focus. The field-border contrast was also adjusted after review.

## Verification and measurements

All 59 automated tests passed, with typecheck, lint, build, static artifact checks and both Git diff checks. Static output includes 18 public pages, 25 private shells, sitemap and 404. Migrations 0001–0026 have no tracked diff and the staged hash matches the empty baseline.

| Gzip bytes, measured from actual build files | Before | After |
| --- | ---: | ---: |
| Homepage document | 11,749 | 11,862 |
| CSS | 10,161 | 10,983 |
| Entry JavaScript | 23,364 | 23,343 |
| Homepage route JavaScript | 5,612 | 5,551 |

Headless Chrome on Windows used loopback with no explicit CPU or network throttling. Single-run homepage first contentful paint was 232 → 208 ms at 320 px and 84 → 108 ms at 1440 px. These timings vary with local scheduling and cache state. They establish neither a sustained speedup nor production Core Web Vitals. The redesign adds CSS and makes a small reduction in homepage JavaScript. Font and vendor loading were retained.

No package, backend endpoint, hosted configuration or database migration changed in Phase III. Production launch continues to require the independently documented hosted gates.
