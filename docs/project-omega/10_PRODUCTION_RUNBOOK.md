# Production runbook

1. Approve a maintenance window, backup and traffic isolation. Capture the deployed commit and preserve the owner’s verified 17.12 and 0001–0026 installation receipts.
2. Phase II requires no migrations. For read-only incident comparison, use the historical catalog and per-migration expectations in the [release runbook](../../ALGOTECH_RELEASE_RUNBOOK.md).
3. Approve and create the protected Preview from the reviewed branch only after its Git integration and destination are confirmed. Check response headers for API and static content, free-tier quotas, logs, route links and CSP.
4. Run the approved lifecycle and rollback checks. Clean up only exact synthetic records and Storage object keys. Require evidence of authorizations and real provider outcomes.
5. After the owner explicitly approves production, use the reviewed Preview-to-main PR. Confirm the deployed commit, public form acceptance, private deep links, TLS, SEO artifacts and the ability to halt the release. Hold or revert traffic on any access-control discrepancy, core write error or data mismatch.

For the separately approved read-only hosted checkpoint, start with the following in the SQL Editor:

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

If the history table exists, review only its migration version numbers and compare with owner installation receipts. Manually applied SQL can be present without a CLI entry. Compare the output of `tests/paymentPostInstall.sql` and `tests/platformPostInstall.sql` with the release expectations and examine any differences with the owner before approving a migration. Project selection and role privileges must be confirmed before running even the catalog checks.
