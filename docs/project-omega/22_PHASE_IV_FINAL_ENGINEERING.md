# Phase IV final engineering

**6 December 2026 update.** The new candidate uses the existing platform and migration chain. Server, browser, proposal and billing corrections are listed in the handover. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

| Area | Implemented |
| --- | --- |
| Client directory | Phone-width records keep details visible, desktop retains the table, and failed reads can retry. The filter identifies its scope as loaded records. |
| Projects, proposals and invoices | Create forms use keyboard-operable disclosures, opening automatically for linked workflows. This leaves the existing records easier to reach. Proposal and project action failures are visible. An invoice submission is protected from concurrent activation and confirms that the record is in the workspace. |
| Payments | The review queue and ledger reload after reconciliation. Read failures show a retry instead of empty operational data. No reservation or reconciliation logic changed. |
| Settings and audit | Billing defaults cannot be submitted after a failed settings read. Billing and audit reload are exposed, and the outbound pause has an explicit operational indicator. |
| Client profile and notifications | The signed-in password form sends the current password to Supabase through the installed SDK. The recovery form keeps its existing separate path. Notification failures expose a read retry. |
| Enquiries, messaging, documents, work plans and overview | Existing Phase III layouts and Phase II actions are preserved and covered by the local browser scenarios. No further bespoke layout was implemented for each module. |

## Outbound safeguards

`CLIENT_INVITATIONS_ENABLED=false`, `PAYMENT_EMAIL_DISPATCH_ENABLED=false`, and `ENQUIRY_EMAIL_DISPATCH_ENABLED=false` block their invitations and outbox dispatch operations before reservation or claim. The test proves all three also stay blocked when explicitly enabled alongside `OUTBOUND_COMMUNICATIONS_PAUSED=true`. That optional server-only pause additionally skips direct transactional messages and the legacy delivery/webhook helper. Durable intake, in-app records and outbox rows are still recorded. Existing behavior remains the default until the server-only pause is configured.

Other paths include Supabase Auth signup confirmation, password recovery, email-change/security notices and any external Auth hook or database webhook. Those are independent of Pages settings. Existing direct English-language email notices originate from invoice issuance, proposal publication and decisions, project creation and updates, and new messages. `/api/submit` currently feeds durable enquiry recording. Its legacy delivery helper remains covered by the pause.

For authorized Preview testing, verify project, origin, database and traffic isolation, all three explicit false flags and the Pages pause first. Check Auth SMTP, templates, hooks, triggers and webhooks separately. Use only disposable actors and a controlled inbox. After owner approval, open a dedicated window for one provider path. The Pages master pause must be inactive for application email or invitations, so isolate all unrelated write paths and verify the sender, recipient, latest outbox status, and exact operation before sending. Record provider acceptance separately from inbox receipt and reinstate the paused configuration at the end. Hold ambiguous deliveries for reconciliation. Never use live Razorpay credentials in Preview.

No database migration, provider setting, deployment or real communications were performed.

## Final local evidence

The final Chrome matrices rendered 24 public and authentication routes plus 19 signed-in scenarios at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px. There were no measured overflow or render findings. The private mock recorded no unexpected routes. The browser checked current-password submission, ledger refresh, directory retry and billing protection. The representative workspace screenshots were visually inspected.

- [Admin operations and monitoring](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iv/admin-operations.png)
- [Admin delivery and billing](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iv/admin-delivery.png)
- [Client workspace](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iv/client-workspace.png)
- [Mobile actions](../../ALGOTECH_RELEASE_EVIDENCE/omega-phase-iv/mobile-actions.png)

The evidence tree holds 129 original screenshots at 320, 768 and 1440 px plus these four review sheets. Workspace records are synthetic. This review used small fixtures and does not cover dense customer records or hosted endpoints.

## Repeatable browser timing

Chrome headless on Windows, 1280 × 950, cache disabled, loopback transport, with no explicit CPU or network throttle. Three distinct navigations per route. Public timing uses the production build. Workspace timing uses a mock API and synthetic Auth. First contentful paint can reflect the initial shell before data has rendered.

| Page | FCP samples (ms) | Median (ms) |
| --- | --- | ---: |
| Home | 132, 132, 472 | 132 |
| Services | 76, 456, 96 | 96 |
| Client dashboard | 112, 72, 68 | 72 |
| Admin enquiries | 96, 84, 100 | 96 |

Variable samples should be expected in this local setup. They do not establish a production speedup or production Web Vitals.
