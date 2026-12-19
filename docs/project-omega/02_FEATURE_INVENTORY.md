# Feature inventory

**6 December 2026 update.** The existing custom software and AI service categories support scoped automation work. The private owner draft maps the contracting, delivery and billing records. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

The [Phase II functional matrix](18_DETAILED_FEATURE_MATRIX.md) covers actions, endpoints, database dependencies and their current evidence.

| Workspace | Existing implementation | Release evidence |
| --- | --- | --- |
| Public | About, service catalogue, project showcase, technology, enquiry and quote, legal routes | PASS for generated HTML. Form delivery is BLOCKED pending selected provider checks. |
| Entry | Role-aware `/workspace`, distinct client and administrator login, sign-out and recovery routes | PASS for static route output. Owner reported Preview administrator login and navigation passed. Full tenant and recovery flow BLOCKED. |
| Client | Dashboard, profile, proposals, projects, feedback, messages, documents/version history, invoices, payment, notifications and NDA | PASS for covered local fixtures. Full hosted workflow BLOCKED. |
| Administrator | Clients and onboarding, enquiries, proposals, project milestones/tasks/documents, messaging, invoicing, payment review and settings | Existing implementation preserved. End-to-end hosted verification BLOCKED. |
| Operations | Payment reservation/recovery, atomic writes, enquiry and payment outboxes, inventory and cleanup scripts | PASS in covered local SQL and API regression. Operator scheduling, recovery drill and inbox delivery BLOCKED. |
| Commercial | Existing service and portfolio copy, launch playbook | NOT TESTED for claims, portfolio publication rights and legal approval. |
| Optional | New paid systems and enabling live payment | NOT APPLICABLE for this local pass. |
