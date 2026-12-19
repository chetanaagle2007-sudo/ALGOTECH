# Production runbook

**19 December 2026 checkpoint.** Live Production on `main` is `0b191f9741b85388d5ac8b4232ade9176a76ddd6` (deployment `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`, legacy bindings only: `RESEND_API_KEY`, `CONTACT_SENDER_EMAIL`, `CONTACT_RECIPIENT_EMAIL`, `ENQUIRY_RATE_LIMIT_SECRET`). Previous Preview checkpoint is `676a4af` (deployment `9d5a5fc1-e8a0-4c7e-be2c-0e483d814bbf`). **Production promotion remains NO-GO.**

1. Approve a maintenance window, backup, and rollback target (`0b191f9` / `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`). Preserve verified PostgreSQL 17.12 and migration `0001–0026` installation receipts.
2. Phase II–IV require no new schema migrations beyond `0026`. Verify schema drift read-only before changing Production traffic.
3. Verify the pushed `preview/algotech-platform` candidate completes its Cloudflare Pages build with Access protection active on both branch and unique URLs, `OUTBOUND_COMMUNICATIONS_PAUSED=true`, and all three dispatch/invite flags `false`.
4. After owner unpauses `xmcakbwypqgccwrghjqd` and authorizes scoped provider tests, verify HTTPS Auth callbacks, Storage document/attachment downloads, Brevo inbox delivery, and Razorpay Test Mode webhook/reconciliation/refund.
5. Only after explicit owner **GO** approval, configure isolated Production env vars, promote via reviewed PR to `main`, confirm the exact deployed commit revision, check security headers/404/API routing, and run non-destructive smoke checks.

For the separately approved read-only hosted checkpoint in SQL Editor:

```sql
begin read only;
show server_version;
select to_regclass('supabase_migrations.schema_migrations') as cli_history_table;
select count(*) as public_base_tables,
       count(*) filter (where relrowsecurity and relforcerowsecurity) as forced_rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p');
select id, public from storage.buckets order by id;
rollback;
```

Confirm project ref before running even read-only queries. Compare with `tests/paymentPostInstall.sql` and `tests/platformPostInstall.sql` expectations before approving any schema change.
