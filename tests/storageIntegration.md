# ALGOTECH real Storage integration runbook

**Stop before the first hosted request.** This harness is prepared locally
for hosted project `xmcakbwypqgccwrghjqd` after migrations `0001`–`0006`.
Local tests exercise the harness with synthetic inputs. They do not verify
Supabase, Storage, or Cloudflare Pages. Provisioning identities and fixtures,
running the HTTP cases, and cleaning up hosted data require explicit owner
approval and an isolated maintenance window.

## Separate responsibilities

| Component | Responsibility |
|---|---|
| `storageIntegration.ps1` | Exercise HTTP cases and capture redacted evidence. No automatic setup or retry of writes. |
| `storageIntegrationFixtures.sql` | Create narrowly scoped application rows around already approved synthetic Auth identities. |
| `storageIntegrationCleanup.sql` | Check dependencies and remove run-owned application rows by exact identifiers. |
| Storage and Auth administration | Use supported APIs or dashboard actions under separate approval. Delete only exact fixture objects and synthetic identities. |
| `storageIntegrationOffline.test.ts` | Exercise harness safeguards locally without network requests. |

## Before approving the run

1. Capture the existing admin and bootstrap audit baselines before provisioning
   any identity. Save application counts and row fingerprints, the two bucket
   settings and object counts, and policy and trigger fingerprints. Use the
   [hosted authorization baseline queries](documentAuthorizationHosted.md#baseline-and-post-rollback-verification).
2. Confirm maintenance isolation for the portal, direct write paths, Auth
   signups, and scheduled and inbound jobs that can touch the fixture. Review
   Auth hooks, database webhooks, Realtime consumers, and email delivery.
   Disable outbound email and payment integrations on the **test runtime** or
   use an approved sink. If any global hook or notification can affect the
   real administrator or external systems, leave the affected case blocked.
3. Approve the exact application origin and working-tree revision. An approved
   loopback Vite target can exercise the handlers against real Storage. A
   gated, separately approved Pages preview is necessary to verify Cloudflare
   streaming, runtime compatibility and cancellation. Never fall back to the
   production route or to an unapproved preview. Record the preview's
   compatibility date and flags and verify subrequest `cache: 'no-store'`,
   a standard `TransformStream`, and incoming `Request.signal` behavior.
   [Cloudflare compatibility flags](https://developers.cloudflare.com/workers/configuration/compatibility-flags/)
4. Confirm the backend service credential is server-side only. Browser-role
   requests use the project public key plus the respective synthetic session.
   Confirm `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` point to the approved
   project in the trusted backend. The browser uses `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`. An anonymous request uses the public key where
   the Storage API requires it, without a user session. The synthetic
   administrator still uses an ordinary browser JWT for negative direct
   Storage requests.
5. Approve an exact cleanup manifest and responsible operator **before** issuing
   a signed upload. Save it and the redacted evidence outside the repository.
   Record exact bucket keys and row IDs, capability issue and expiry times,
   and pending requests. Keep passwords, service keys, authorization headers,
   access/refresh tokens, signed URLs, and raw session responses out of files
   and transcripts.

The owner-approved identities are a synthetic admin, the assigned synthetic
client, and an unrelated synthetic client. Use supported Supabase Auth
administration. Never repeat administrator bootstrap, update the real admin,
or write directly to an Auth or Storage catalog table.

## Windows commands

Run these commands in Windows PowerShell 5.1 from the repository. The first
two actions are local and do not connect. Use a private, writable directory
outside the repository for the manifest and evidence.

```powershell
Set-Location -LiteralPath 'D:\Projects\software-agency'
$runner = '.\tests\storageIntegration.ps1'
& $runner -Action Offline
$runtime = 'http://127.0.0.1:5173'
$manifest = Read-Host 'Absolute path for a new manifest outside the repository'
& $runner -Action NewManifest -RuntimeOrigin $runtime -ManifestPath $manifest
```

For a separately approved Pages test, replace `$runtime` before making the
manifest with the exact deployment-hash origin under
`algotech-website.pages.dev`. The runner will not substitute a loopback
origin for a gated Pages preview.

### Hosted approvals and credentials

The remaining commands are **for a later owner-approved maintenance run**.
Provision the three fixture Auth accounts through the separately approved
Supabase Auth dashboard or admin API workflow. Use the exact run-scoped
addresses `<runId>-admin@example.invalid`, `<runId>-owner@example.invalid`,
and `<runId>-other@example.invalid`. Plan this as a no-invitation workflow
with a private credential prompt and no outbound mail. Each identity starts
with the ordinary `client` application role generated by the Auth trigger.
Fill the manifest's `adminId`, `ownerId`, and `otherId` with the exact
returned UUIDs. Retain the generated run and application IDs. The fixture
SQL verifies the synthetic addresses and UUIDs, then promotes only the
synthetic admin during `seed`. Keep all credentials outside this JSON.

Prompt for any secrets privately when the runner requests them. Use distinct
JWTs for the three synthetic sessions. Before accepting a credential, confirm
that it is issued for the approved project and intended role. Keep service
credentials exclusively in the trusted operator context. Do not paste them
into command lines, output streams, or debug traces.

```powershell
$live = @{
    Live = $true
    OwnerApproved = $true
    MaintenanceConfirmed = $true
    EmailAndPaymentsIsolated = $true
    ProjectRef = 'xmcakbwypqgccwrghjqd'
    RuntimeOrigin = $runtime
    ApprovedRuntime = $runtime
    ManifestPath = $manifest
}
```

These switches record an approval and maintenance decision made outside the
script. They do not grant approval by themselves.

### Operator SQL invocation

Use the project's approved Direct endpoint or **Session pooler** from the
Supabase dashboard. Use the existing `psql.exe`, TLS with certificate and
hostname verification, and its hidden password prompt. These commands
refuse a different project hostname or pooler username. Do not pass a
connection URI containing a password or put a password in the environment.
Do not use transaction-pooling mode.

The helper below sends the compact manifest via a temporary psql input file
outside the repository. Windows PowerShell 5.1 can strip JSON quotes from
direct native arguments. Keep the manifest limited to the runner's
structured fields. Stop on any validation, TLS or SQL error.

```powershell
$dbHost = Read-Host 'Approved Direct or Session pooler hostname only'
$dbUser = Read-Host 'Approved database username only'
$rootCert = Read-Host 'Absolute path to the approved PostgreSQL root certificate'
$direct = $dbHost -ceq 'db.xmcakbwypqgccwrghjqd.supabase.co' -and $dbUser -ceq 'postgres'
$session = $dbHost -cmatch '^[a-z0-9.-]+\.pooler\.supabase\.com$' -and
    $dbUser -ceq 'postgres.xmcakbwypqgccwrghjqd'
if ((-not $direct -and -not $session) -or -not (Test-Path -LiteralPath $rootCert -PathType Leaf)) {
    throw 'Approved project endpoint, database identity or certificate is missing.'
}

function Invoke-StorageFixtureSql {
    param(
        [Parameter(Mandatory=$true)][ValidateSet('Fixtures','Cleanup')][string]$Script,
        [Parameter(Mandatory=$true)][ValidateSet('seed','layout','grant','revoke','inspect','apply')][string]$Phase,
        [switch]$StorageVerifiedAbsent
    )
    if ($Phase -eq 'apply' -and -not $StorageVerifiedAbsent) {
        throw 'Exact Storage absence must be verified before application-row cleanup.'
    }
    $psql = (Get-Command psql -CommandType Application -ErrorAction Stop).Source
    $sqlFile = (Resolve-Path -LiteralPath ".\tests\storageIntegration$Script.sql").Path
    $json = Get-Content -LiteralPath $manifest -Raw |
        ConvertFrom-Json | ConvertTo-Json -Depth 12 -Compress
    if ($json -match "['\\\r\n]") {
        throw 'Manifest contains characters outside the psql handoff format.'
    }
    $inputDirectory = Split-Path -Parent $manifest
    $inputFile = Join-Path $inputDirectory ("psql-input-{0}.sql" -f [guid]::NewGuid())
    $previousMode = $env:PGSSLMODE
    $previousCert = $env:PGSSLROOTCERT
    try {
        [IO.File]::WriteAllText($inputFile, "\set fixture_manifest '$json'" + [Environment]::NewLine,
            [Text.UTF8Encoding]::new($false))
        $env:PGSSLMODE = 'verify-full'
        $env:PGSSLROOTCERT = $rootCert
        $argsForPsql = @('-X', '-W', '-h', $dbHost, '-p', '5432', '-d', 'postgres', '-U', $dbUser,
            '-v', 'ON_ERROR_STOP=1', '-v', "phase=$Phase", '-v', 'owner_approved=on',
            '-v', 'maintenance_confirmed=on', '-f', $inputFile, '-f', $sqlFile)
        if ($StorageVerifiedAbsent) {
            $argsForPsql = @('-v', 'storage_verified_absent=on') + $argsForPsql
        }
        & $psql @argsForPsql
        if ($LASTEXITCODE -ne 0) { throw 'psql failed. Stop and reconcile this phase.' }
    } finally {
        $env:PGSSLMODE = $previousMode
        $env:PGSSLROOTCERT = $previousCert
        if (Test-Path -LiteralPath $inputFile -PathType Leaf) {
            Remove-Item -LiteralPath $inputFile
        }
    }
}
```

### Run order and boundaries

Run one line at a time. Review the preceding result and compare the updated
manifest before continuing. Stop on the first failure. If a write's outcome
is uncertain, reconcile it before making any other write.

```powershell
Invoke-StorageFixtureSql -Script Fixtures -Phase seed
& $runner -Action Prepare @live
Invoke-StorageFixtureSql -Script Fixtures -Phase layout
& $runner -Action Run @live
Invoke-StorageFixtureSql -Script Fixtures -Phase grant
& $runner -Action VerifyGranted @live
Invoke-StorageFixtureSql -Script Fixtures -Phase revoke
& $runner -Action VerifyRevoked @live
```

`seed` creates the two synthetic projects, folder tree and conversation
around the three preexisting synthetic identities. `Prepare` requests the
application upload capabilities and records generated object keys before
writing bytes. `layout` assigns the registered documents and historical
row. The assigned client's visible restricted document starts without a
grant. The later `grant` and `revoke` phases bracket distinct authorization
checks.

For cleanup, first close test traffic and reconcile every pending request
against the manifest. Inspect exact references before deleting anything.
Add the two verification switches below only after completing their
respective operator checks.

```powershell
Invoke-StorageFixtureSql -Script Cleanup -Phase inspect
# Review dependency and exact-reference evidence. Wait for upload expiry.
& $runner -Action CleanupStorage @live -ReferencesVerified
# Verify exact-key absence. Proceed only after successful Storage cleanup.
Invoke-StorageFixtureSql -Script Cleanup -Phase apply -StorageVerifiedAbsent
# Verify application fixture rows and references are gone before Auth cleanup.
& $runner -Action CleanupAuth @live -DatabaseCleanupVerified
```

Never use the cleanup flags to skip verification. If a signed upload may
still be usable, leave the evidence and manifest intact and keep cleanup
open. A later check must verify that the exact keys remain absent.
The runner records an issuance deadline at least two hours and five minutes
after receipt of the token, extended if the token specifies a later expiry.
If `pendingIssue` remains after an interruption, the runner stops cleanup.
An operator must reconcile the exact fixture scope and account for the
capability window from `pendingIssueAt` before recording a reviewed resolution.
Do not clear the marker to bypass cleanup checks or retry a write.

### Cleanup feasibility

Seed disposable application projects with the approved fixture, rather than
the normal admin project creation endpoint. That endpoint writes immutable
project activity and audit records, creates a notification, and may send
email. Project deletion can fail on immutable activity, and an immutable
audit actor can prevent deletion of a synthetic Auth user. Document
registration writes its own linked activity instead. Its notification is
after the database transaction. The fixture and cleanup scripts leave existing
triggers and permissions in place.

For an attachment case, an admin-to-synthetic-client message is the only
safe direction. A client-to-admin message can notify every administrator,
including the real one. An unsuccessful attachment insert can still leave
its message row. Record the message and attachment state independently.
If an immutable record, non-fixture reference, or real-account side effect
appears, stop and escalate. Do not disable a trigger to complete cleanup.

## Coverage and interpretation

A healthy authenticated positive control and a confirmed existing object are
required to interpret an authorization denial. A wrong project, missing
object, expired token, connection error, redirect, or HTTP 500 is not an
authorization pass. A denied response containing file bytes or a usable
capability stops the run.

| Case | Evidence to collect |
|---|---|
| 01 Admin upload and registration | Signed upload to the generated fixture key, successful registration, one version 1 and one linked activity. A non-admin cannot get the admin capability. |
| 02 Private bucket | Verify both bucket settings and a denied public-style read for an existing test object. |
| 03 Authorized client | Assigned client receives expected bytes from the application. |
| 04 Anonymous | The known application project rejects no-session requests with `401`, without bytes or a capability. |
| 05 Unrelated client | Valid unrelated client is denied on the assigned project. Their own fixture project serves as a positive control. |
| 06 Hidden hierarchy | Deny an assigned client for a hidden folder and a visible child of a hidden ancestor. Include a hidden restricted document with a grant. |
| 07 Restricted grants | Denial without a grant, permission with it, and denial after the approved grant change. |
| 08 Admin-only | Synthetic admin can use the backend. Assigned client cannot receive bytes. |
| 09 Direct Storage read | Confirm the key exists, then deny direct read under anonymous, owner, unrelated and admin browser credentials. |
| 10 Direct download signing | Confirm the key exists, then deny signed-download issuance under browser roles. The intended signed **upload** is a different capability. |
| 11 Streaming | Verify completion across multiple bounded binary reads. Label Vite results separately from actual Pages results. Disconnect timing requires separate observation and remains blocked in the runner. |
| 12 File integrity | Compare byte count and SHA-256 of raw bytes against the original fixture. |
| 13 Headers | Expect a safe attachment filename, expected MIME, private no-store cache policy, no sniffing, sandbox CSP, and a correlation ID. No response may redirect to a signed Storage URL. A stream may omit `Content-Length`. |
| 14 Size and MIME | Check upload intent for unsupported MIME, empty data, and above-limit size. Check actual signed uploads at exactly 20 MiB, above the limit, and with an unsupported content type. Require registration to reject a stored size mismatch, a stored MIME mismatch, and a missing object separately. |
| 15 Revocation | Verify ordinary denial after a grant or visibility change. The in-flight case is **BLOCKED** without an approved deterministic pause after Storage opens and before the final check. Bytes already released cannot be recalled. |
| 16 Atomic failure | Use a synthetic historical version path that is not a current document path to provoke a version uniqueness conflict. Verify no attempted document, version, activity, or success notification persists. Keep the seeded historical row intact. |
| 17 Orphan reconciliation | Record and reconcile a separate uploaded key with registration intentionally omitted. Remove it through the Storage API and verify absence again after capability expiry. |
| 18 Message attachments | Synthetic admin sends to the assigned synthetic client. Verify authorized attachment bytes and denied unrelated access with external mail isolated. No messages to or notifications for the real admin. |
| 19 Historical protection | Privileged confirmation that both objects exist, direct read/signing denial for both keys, and backend bytes matching the current object's hash. The app has no historical download endpoint. |
| 20 Exact cleanup | All manifested Storage keys, application rows and synthetic Auth identities are absent after the upload window closes. The real administrator, bootstrap audit, and policy/trigger fingerprints match baseline. |

Record cases that require a missing runtime, owner-operated setup step, or
cleanup capability as **BLOCKED**. Keep the M-01 assertion evidence and the
unverified in-flight revocation race visible as separate results.

## Recovery and final acceptance

1. Stop further writes on an unexpected result or interrupted request. Reconcile
   the affected exact key, application rows, and evidence first. A timeout does
   not tell you whether a write succeeded. Never retry a hosted write
   automatically.
2. Check that every object matches the run manifest and that no non-fixture
   document, version or attachment refers to it. Delete only those exact keys
   using the supported Storage API. Do not delete by prefix, reset buckets, or
   write into `storage.objects`.
3. Apply the reviewed application cleanup as a separate operator step. Confirm
   that only synthetic IDs are involved and that policies and triggers were
   preserved. Verify remaining Auth dependencies, end synthetic access, then
   remove the three exact synthetic identities through supported Auth
   administration. Preserve the real administrator and bootstrap audit record.
4. Recheck every issued upload key after the actual capability expiry, even if
   the object was previously deleted. Until then, cleanup remains
   **INCOMPLETE**, since an outstanding signed upload could recreate bytes.
   Database rollback does not undo Storage bytes, issued links, caches,
   Auth events, webhooks, logs, or delivered email. Do not rotate project
   signing keys or change production configuration as fixture cleanup.
5. Compare the read-only baseline about existing records, both Storage buckets,
   policies, and triggers. If any fixture or unexpected change remains, keep
   test traffic gated and stop for review.
