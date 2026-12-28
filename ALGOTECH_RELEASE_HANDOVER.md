# ALGOTECH release handover

The public archive recovery rehearsal passed on local PostgreSQL 17.12. The [commercial and legal owner review](docs/project-omega/26_COMMERCIAL_LEGAL_OWNER_REVIEW.md) lists the specific publication decisions still pending.

**Release decision:** Owner-controlled preview verification only. Production launch remains gated on hosted compatibility, security and provider checks.

The [Phase II owner handover](docs/project-omega/20_MANUAL_EXECUTION_HANDOVER.md) supersedes the earlier installation checkpoint and reports the latest local changes and outstanding hosted checks.

## Implemented scope

- Public site and client/admin portals with a shared visual system. The public pages have route-specific introductions or legal navigation. The portal has a responsive workspace header, keyboard-operable sidebar, scrollable invoice/client/pricing tables, and responsive document and payment controls.
- Durable enquiry intake, client onboarding, linked proposals, version-bound proposal responses, projects, milestones, tasks, feedback, invoices, payment reservation/recovery and in-app notification workflows.
- Private project documents with nested folders, client grants, version history, server-mediated downloads and upload verification. NDA acknowledgements preserve existing signatures and register new notifications atomically.

## Evidence and release blockers

The automated suite passed 56 tests. TypeScript, ESLint, the production build and both Git diff checks passed. The Fast Refresh warning was resolved by separating the context hook from the React provider. The registry audit reported zero dependency vulnerabilities. The PostgreSQL 18 loopback harness applied migrations 0001–0026 and passed concurrent reservation, rollback, role isolation, document and NDA checks. The sitemap contains nine public canonical URLs, robots reference that sitemap, and the social preview is 1200×630.

Chrome and Edge covered 15 public/sign-in and 19 signed-in route entries across 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px. The completed matrices found no measured horizontal overflow or failed renders. Interaction probes exercised keyboard focus restoration, proposal acceptance, invoice table focus, message submission, version history, expandable milestone editing, test-mode recovery form submission, notification status, dashboard errors and client denial from the admin shell. The final Edge run also submitted the confidentiality acknowledgement form. Signed-in scenarios use loopback fixtures. They establish interface behavior only.

Representative screenshots from the local Chrome run are available below. The portal screenshots contain synthetic data. The browser harness also writes a JSON findings file in its printed temporary folder.

- Public home [320 px](ALGOTECH_RELEASE_EVIDENCE/home-320.png) and [1440 px](ALGOTECH_RELEASE_EVIDENCE/home-1440.png)
- [Payment recovery at 320 px](ALGOTECH_RELEASE_EVIDENCE/admin-payments-320.png)
- [Client project at 768 px](ALGOTECH_RELEASE_EVIDENCE/client-projects-768.png)
- [Operations overview at 1440 px](ALGOTECH_RELEASE_EVIDENCE/admin-dashboard-1440.png)

The browser and accessibility checks are targeted smoke tests. Production performance, deployed headers and CSP, and real provider integration remain release gates.

| Gate | Owner-controlled acceptance |
| --- | --- |
| PostgreSQL 17.12 | Owner verified hosted version and the 17.12 compatibility harness. |
| Hosted schema | Owner confirmed 0001–0026 installed with matching historical checksums. Phase II adds no migration. |
| Auth and Storage | In an isolated preview, verify invitation, confirmation, reset, sign-in and logout with synthetic accounts. Test client separation, grant revocation, historical document download, SHA-256 upload check and exact Storage cleanup. |
| Razorpay | Use test credentials in the protected runtime. Check checkout reservation, duplicate webhook processing, accepted recovery and no replacement for unresolved orders. Reconcile amounts, receipts, invoices and outbox rows. |
| Brevo | Use an approved test sender and recipient. Exercise one outbox job, verify provider acceptance and inbox receipt separately, and reconcile ambiguous results without automatically resending. Keep production toggles disabled. |
| Cloudflare Pages | Check the approved build and runtime secrets, CSP and cache headers, SPA deep links, provider network requests, actual signed-in journeys and browser performance. Allow redirects only to approved Auth destinations. |

## Exact execution references

The [release runbook](ALGOTECH_RELEASE_RUNBOOK.md) contains the complete 0009–0026 order, permissions, backup baseline, preflight, post-install evidence, isolation, recovery and provider smoke procedures. The [staging review](ALGOTECH_RELEASE_FILES.md) enumerates candidate files and excludes generated state, credentials, logs and temporary evidence. The [launch playbook](ALGOTECH_LAUNCH_PLAYBOOK.md) contains drafts for approval.

## Owner approval checklist

- [ ] Approve the release diff and exact file list. Confirm which changes belong in the release commit.
- [ ] Approve backup scope, maintenance window, recovery thresholds, and the hosted preflight.
- [ ] Approve preparation of synthetic hosted accounts and files. Verify automatic emails, Hooks, webhooks and provider credentials are safely isolated before execution.
- [ ] Approve the migration sequence after the compatibility and ledger checks pass. Record each successful migration and verify the catalog before opening writes.
- [ ] Approve the protected Pages preview and provider test-mode runs. Preserve evidence and remove only exact synthetic records and Storage objects.
- [ ] Review all failures and the rollback decision. Approve production deployment and public communications separately, when eligible.

## Post-launch backlog

- Broader performance and accessibility monitoring on production traffic, additional browser-engine coverage and per-page design refinement based on feedback.
- Operator tooling for deeper historical pagination, approved orphan cleanup and outbox reconciliation.
- Changes to business terms that require a policy version rollover and a separate re-acknowledgement flow.
