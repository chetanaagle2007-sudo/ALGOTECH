# Launch checklist

**6 December 2026 real-stack update.** Local Auth, private Storage, tenant separation, document integrity and persisted workflows passed. Hosted Preview and production gates remain pending. [Integration evidence and current release gates](COMMERCIAL_LAUNCH_HANDOVER.md)

- [x] Local automated and generated-output checks.
- [x] Local npm vulnerability check.
- [x] Hosted 0026, matching historical checksums and PostgreSQL 17.12 compatibility reported verified by the owner.
- [ ] Authorized restore drill.
- [ ] Protected Preview with correct Cloudflare config and safe outbound-provider isolation.
- [ ] Synthetic Auth lifecycle and cross-client negative tests.
- [ ] Private Storage integrity, revocation and exact cleanup.
- [ ] Razorpay Test Mode lifecycle including held and duplicate events, and Brevo acceptance plus inbox delivery.
- [ ] Hosted response headers, canonical URLs, accessibility and performance. Commercial and legal owner review.
- [ ] Explicit owner production authorization followed by post-deployment smoke checks.
