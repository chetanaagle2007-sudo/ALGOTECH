# ALGOTECH hosted PostgreSQL runtime diagnostics

**Owner approval is required before any database connection or execution.** This
diagnostic copy is for Supabase project `xmcakbwypqgccwrghjqd` after migrations
`0001`–`0006`. It labels the execution of the existing hosted assertions to
locate the reported `42P01`. Its source fixture SHA-256 is
`2D8D2094B10E30BEAEB5F8AF033720BA319BEA5A39BB277FB1C9E9CA817F254D`.
Neither fixture has been executed as part of this task.

## How to read a failure

[The diagnostic SQL](documentAuthorizationDiagnostic.sql) numbers each source
statement within a stage. The label includes the original line in
[documentAuthorizationHosted.sql](documentAuthorizationHosted.sql).
Each instrumented statement is executed at that label under the current
role. The number stays the same if an installed trigger or routine fails
inside that statement. In that case, the PostgreSQL context identifies the
deeper call site.

An unexpected error is reraised with its original SQLSTATE. Its primary
message contains the stage and a JSON object with:

- `returned_sqlstate` and `message_text`
- `pg_exception_detail`, `pg_exception_hint`, and `pg_exception_context`
- `table_name` and `schema_name`

Some diagnostic fields can be empty. An unexpected error stops the run.
Original expected-failure handlers still verify those failures. Inside an
original PL/pgSQL block, use the captured context to distinguish its
individual statements. If the context lacks an inner statement or position,
report that gap.

Role entry and reset, transaction boundaries, timeout settings, and the final
success row remain outside the diagnostic wrappers. A failure in those
commands, or a parse error that prevents a diagnostic wrapper from running,
may produce only native PostgreSQL diagnostics. Use the psql file line and
the preceding stage marker for those cases. The wrapper uses dynamic SQL to
parse each statement at its marker. A successful diagnostic run would not
prove that submitting the original text as one SQL Editor query behaves
identically.

| Stage | Scope |
|---|---|
| 00 | Transaction timeout settings |
| 01 | Collision and operator checks |
| 02 | Fixture schema and helper setup |
| 03 | Synthetic Auth inserts, including the application signup trigger |
| 04 | Synthetic admin promotion following profile and role creation by the trigger |
| 05–10 | Projects, folders, documents, restricted grants, versions and activity |
| 11 | Hierarchy validation and expected failures |
| 12 | Service-role list and delivery authorization RPCs |
| 13–15 | Anonymous, authenticated client, and synthetic administrator assertions |
| 16 | Folder visibility changes and grant override checks |
| 17 | Document project ownership protection |
| 18 | Non-admin registration rejection and persistence check |
| 19 | Injected activity failure and atomic registration rollback |
| 20 | Successful registration with version and activity |
| 21 | Original success output and final rollback |

## Before either execution method

1. Obtain explicit owner approval and confirm maintenance isolation. Follow the
   [hosted fixture preflight and rollback checks](documentAuthorizationHosted.md).
   Keep the real administrator outside the test. Do not repeat bootstrap.
2. Confirm the existing hooks and webhooks on touched tables cannot send
   external requests in response to fixture writes. Confirm the operator can
   switch to all three fixture roles without changing grants or disabling RLS
   or triggers.
3. Save the read-only baseline privately. The diagnostic run uses the same
   reserved synthetic IDs, schema, and fault trigger name as the original.
   Check for collisions first. Do not run both fixtures concurrently.

## Recommended method — existing Windows psql client

The local machine has PostgreSQL 18's `psql.exe`. Running the file through
psql gives statement-by-statement submission, native file line numbers,
and verbose PostgreSQL diagnostics. Use the approved direct endpoint when
reachable, or the Session pooler from Supabase **Connect**. Keep one client
session for the entire file. Use the required TLS validation settings and
the project CA certificate. Do not paste a connection URI containing a
password, set `PGPASSWORD`, or store the password in a script or terminal
command. Type it at psql's hidden prompt.

Run the following only after approval, from
`D:\Projects\software-agency`. Enter the individual fields shown by
Supabase **Connect**. For `PGSSLROOTCERT`, use the path to the trusted root
certificate approved for the selected endpoint.

```powershell
Set-Location -LiteralPath 'D:\Projects\software-agency'
$psql = (Get-Command psql -CommandType Application -ErrorAction Stop).Source
$sqlFile = (Resolve-Path -LiteralPath 'tests/documentAuthorizationDiagnostic.sql').Path

$dbHost = Read-Host 'Database host only (no URI or password)'
$dbPort = Read-Host 'Database port'
$dbName = Read-Host 'Database name only'
$dbUser = Read-Host 'Database username only'
$rootCert = Read-Host 'Absolute path to the trusted PostgreSQL root certificate'

if ($dbHost -notmatch '^[A-Za-z0-9.-]+$' -or $dbPort -notmatch '^\d{1,5}$' -or
    $dbName -notmatch '^[A-Za-z0-9_-]+$' -or $dbUser -notmatch '^[A-Za-z0-9_.-]+$' -or
    -not [System.IO.Path]::IsPathFullyQualified($rootCert) -or
    -not (Test-Path -LiteralPath $rootCert -PathType Leaf)) {
    throw 'Enter individual connection fields and a valid certificate path.'
}

$previousSslMode = $env:PGSSLMODE
$previousRootCert = $env:PGSSLROOTCERT
try {
    $env:PGSSLMODE = 'verify-full'
    $env:PGSSLROOTCERT = $rootCert
    & $psql -X -W -h $dbHost -p $dbPort -d $dbName -U $dbUser `
        -v ON_ERROR_STOP=1 -v VERBOSITY=verbose -v SHOW_CONTEXT=always `
        -f $sqlFile
    $fixtureExit = $LASTEXITCODE
    Write-Output "psql exit code: $fixtureExit"
} finally {
    $env:PGSSLMODE = $previousSslMode
    $env:PGSSLROOTCERT = $previousRootCert
}
```

Stop on a connection or certificate error. Do not relax TLS verification to
make the run connect. Do not add `--single-transaction`. The fixture already
has its own transaction and ends in `ROLLBACK`. On a script failure,
`ON_ERROR_STOP` exits the client, closing the connection and discarding the
uncommitted transaction. Still verify rollback in a fresh session.

## SQL Editor alternative

Select the approved project and use a trusted editor role. Submit the
**complete diagnostic SQL file once** in one query, including the opening
`BEGIN` and closing `ROLLBACK`. Do not run a selection, split the file across
tabs, append a transaction ending, or rerun bootstrap. The editor can hide
notices, but the instrumented error includes the stage in its primary message.

## After either method

- On failure, save the first error, stage and substage, source line, SQLSTATE,
  and the available PostgreSQL context. Review the output privately and
  redact credentials, personal data, and custom trigger details before sharing.
  Do not retry automatically. If a SQL Editor session remains open in an
  aborted transaction, roll it back there.
- On success, expect the original assertion-success notice followed by
  `ROLLBACK`. A notice or a zero exit code alone is not evidence that the
  baseline is unchanged.
- Verify the administrator row markers, application and Storage fingerprints,
  policy and trigger fingerprints, and absence of synthetic accounts and
  fixture objects in a fresh read-only query. Keep traffic gated if the
  results differ. This fixture performs no Storage writes or policy changes.
