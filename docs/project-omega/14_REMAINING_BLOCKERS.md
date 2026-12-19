# Remaining blockers

**19 December 2026 update (Connected Provider Audit & `0027` Hardening).** Read-only schema diff proved hosted `xmcakbwypqgccwrghjqd` matches local `0001–0026` (`33/33` tables, `0` column diffs, `31/31` RPCs). Forward-only migration `0027` fixes all 3 `search_path` + 27 RLS `initplan` linter warnings and passed 9/9 SQL + 13/13 real-stack E2E locally. [Reconciliation plan](28_HOSTED_MIGRATION_RECONCILIATION.md) · [Owner checklist](MANUAL_OWNER_ACTIONS.md)

| Issue | Status | Clearance |
| --- | --- | --- |
| Hosted schema parity (`0001–0026`) | PASS_REAL (read-only) | `33/33` tables, `0` column diffs, `31/31` RPCs, `33/33` forced RLS, both buckets private. |
| Hosted migration ledger (`schema_migrations`) | BLOCKED (absent) | Needs private off-site backup + read-only `tests/hostedMigrationReconciliation.sql` (26/26 `t`) + owner-approved `migration repair`. |
| Linter warnings (`0011` ×3, `0003` ×27) | PASS_REAL (local `0027`) / BLOCKED (hosted) | `0027_linter_hardening_and_rls_initplan.sql` verified locally; awaiting owner approval for hosted apply. |
| Leaked-password protection | DEFERRED (free-tier Pro+ limit) | Documented; enforce strong passwords & future MFA without paid upgrade. |
| Hosted 2-client tenant HTTPS QA & Auth redirects | BLOCKED | Only 1 admin user observed on hosted DB; confirm redirect allowlist & provision 2 synthetic clients. |
| Brevo inbox delivery | BLOCKED | Key is scoped (`403` on `/v3/account`); outbox job `ec66910a` remains paused (`accepted_at: null`). Needs Dashboard check + scoped test window. |
| Razorpay KYC & Test Mode | BLOCKED | Local `.dev.vars` key is `rzp_test_` (`200`, 0 orders). Brand name (`Chetan Namdeo Agale` vs `ALGOTECH`), webhook, checkout & refund require Dashboard verification. |
| Commercial, legal & AI automation copy | BLOCKED | Owner sign-off required before enabling public claims. |
| Production promotion (`main`) | NO-GO | Untouched at `0b191f9` (`9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`). |
