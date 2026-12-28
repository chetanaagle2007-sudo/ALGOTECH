# Security verification

**19 December 2026 (Connected Provider Audit & Migration `0027`).** Verified hosted `xmcakbwypqgccwrghjqd` read-only and hardened all 3 mutable `search_path` trigger functions + 27 RLS `initplan` policies locally via forward-only migration `0027`.

- **Hosted `xmcakbwypqgccwrghjqd` (read-only):** `ACTIVE_HEALTHY` (PG `17.12.0.002`), **33/33** tables with RLS + `FORCE RLS`, **33/33** tables deny `anon` SELECT/INSERT/UPDATE/DELETE, **14/14** tested business RPCs deny `anon`, both buckets private (`10 MiB` / `20 MiB`, 0 objects), RESTRICTIVE Storage policies verified, `user_roles: [admin]` (0 customer rows).
- **Supabase Advisor disposition:**
  - `0011` (3 trigger functions missing `search_path`) & `0003` (27 bare `auth.uid()` RLS policies): **fixed in `0027_linter_hardening_and_rls_initplan.sql`** and locally verified (`LINTER_HARDENING_OK`, 9/9 SQL checks, 13/13 real-stack E2E).
  - `0029` (`public.is_admin(uuid)` executable by `authenticated`): **intentional** — checks `auth.uid()` internally, pins `search_path = pg_catalog, public`, required by RLS/Storage policies.
  - Leaked-password protection disabled: **Pro+ feature** (free-tier limit documented; no paid upgrade).
  - 8 `anon`-executable public functions: non-definer trigger-returning functions, not callable PostgREST RPCs.
- **Brevo & Razorpay read-only checks:** Local Brevo key is scoped (`403` on `/v3/account`). Local Razorpay key has `rzp_test_` prefix (`200`, 0 orders). Existing quote outbox row `ec66910a-d225-4d23-b7aa-ae5538caaf87` remains paused (`accepted_at: null`).
- **Dependencies:** `npm audit --omit=dev` **0 vulnerabilities**.
- **Remaining hosted gates:** Owner-approved backup + migration ledger repair + `0027` apply, Auth redirect/2-client HTTPS QA, Brevo controlled inbox receipt, Razorpay Dashboard KYC/brand name & Test Mode webhook HMAC verification.
