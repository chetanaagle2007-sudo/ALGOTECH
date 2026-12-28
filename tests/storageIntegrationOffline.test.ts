import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const runnerPath = fileURLToPath(new URL('./storageIntegration.ps1', import.meta.url));
const powerShell = process.platform === 'win32' ? 'powershell.exe' : 'pwsh';

function quotePowerShell(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function readOfflineResult<T>(body: string): T {
  // Any accidental HTTP request is a test failure. These tests only exercise
  // the local policy and data handling helpers with synthetic input.
  const command = String.raw`
$ErrorActionPreference = 'Stop'
function Invoke-WebRequest { throw 'Unexpected network request in offline test' }
function Invoke-RestMethod { throw 'Unexpected network request in offline test' }
$parseTokens = $null
$parseErrors = $null
$runnerAst = [System.Management.Automation.Language.Parser]::ParseFile(
  ${quotePowerShell(runnerPath)}, [ref]$parseTokens, [ref]$parseErrors)
if ($parseErrors.Count -ne 0) { throw ($parseErrors.Message -join [Environment]::NewLine) }
# The test process evaluates the parsed source in memory. It does not change
# the operator's Windows script execution policy.
$runnerScript = $runnerAst.GetScriptBlock()
. $runnerScript
function Get-TestOutcome([scriptblock] $Action) {
  try {
    $value = & $Action
    return @{ accepted = $true; value = $value }
  } catch {
    return @{ accepted = $false; message = $_.Exception.Message }
  }
}
$result = & {
  ${body}
}
$result | ConvertTo-Json -Depth 12 -Compress
`;
  const child = spawnSync(powerShell, [
    '-NoLogo', '-NoProfile', '-NonInteractive',
    '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64'),
  ], { encoding: 'utf8', timeout: 20_000, windowsHide: true });

  assert.ifError(child.error);
  assert.equal(child.status, 0, `PowerShell offline checks failed.\n${child.stderr}`);
  return JSON.parse(child.stdout.trim()) as T;
}

interface Outcome<T = unknown> {
  accepted: boolean;
  message?: string;
  value?: T;
}

const localhost = 'http://127.0.0.1:5173';
const validGate = `-Live -OwnerApproved -MaintenanceConfirmed -ProjectRef xmcakbwypqgccwrghjqd -RuntimeOrigin ${localhost} -ApprovedRuntime ${localhost}`;
const testManifest = String.raw`
$manifest = New-FixtureManifest -RuntimeOrigin '${localhost}'
$manifest.adminId = '550e8400-e29b-41d4-a716-446655440000'
$manifest.ownerId = '550e8400-e29b-41d4-a716-446655440001'
$manifest.otherId = '550e8400-e29b-41d4-a716-446655440002'
`;

describe('Storage integration harness offline checks', () => {
  it('defaults to an offline invocation and requires separate live approvals', () => {
    const offline = readOfflineResult<string>(`& $runnerScript *> $null; 'offline completed'`);
    assert.equal(offline, 'offline completed');
    const result = readOfflineResult<Record<string, Outcome>>(`
@{
  approved = Get-TestOutcome { Assert-LiveGate ${validGate} }
  missingOwner = Get-TestOutcome { Assert-LiveGate ${validGate.replace('-OwnerApproved ', '')} }
  missingMaintenance = Get-TestOutcome { Assert-LiveGate ${validGate.replace('-MaintenanceConfirmed ', '')} }
}
`);
    assert.equal(result.approved.accepted, true);
    assert.equal(result.missingOwner.accepted, false);
    assert.equal(result.missingMaintenance.accepted, false);
  });

  it('rejects an incorrect project and a runtime outside the approved origin', () => {
    const result = readOfflineResult<Record<string, Outcome>>(`
@{
  wrongProject = Get-TestOutcome { Assert-LiveGate ${validGate.replace('xmcakbwypqgccwrghjqd', 'abcdefghijklmnopqrst')} }
  wrongRuntime = Get-TestOutcome { Assert-LiveGate ${validGate.replace(`-RuntimeOrigin ${localhost}`, '-RuntimeOrigin https://fixture.invalid')} }
}
`);
    assert.equal(result.wrongProject.accepted, false);
    assert.equal(result.wrongRuntime.accepted, false);
  });

  it('validates synthetic manifests and refuses to reuse a fixture identity as a different role', () => {
    const result = readOfflineResult<Record<string, Outcome>>(`
${testManifest}
$valid = Get-TestOutcome { Assert-FixtureManifest -Manifest $manifest }
$manifest.otherId = $manifest.ownerId
$duplicate = Get-TestOutcome { Assert-FixtureManifest -Manifest $manifest }
$manifest.otherId = '550e8400-e29b-41d4-a716-446655440002'
$manifest.runId = 'unrelated-run'
$wrongScope = Get-TestOutcome { Assert-FixtureManifest -Manifest $manifest }
@{ valid = $valid; duplicate = $duplicate; wrongScope = $wrongScope }
`);
    assert.equal(result.valid.accepted, true);
    assert.equal(result.duplicate.accepted, false);
    assert.equal(result.wrongScope.accepted, false);
  });

  it('authorizes only exact manifested cleanup keys in the fixture scope', () => {
    const result = readOfflineResult<Record<string, Outcome>>(String.raw`
${testManifest}
$fileId = '550e8400-e29b-41d4-a716-446655440003'
$otherFile = '550e8400-e29b-41d4-a716-446655440004'
$key = "$($manifest.ownerId)/$($manifest.projectId)/$fileId-$($manifest.runId)-visible.txt"
$unlisted = "$($manifest.ownerId)/$($manifest.projectId)/$otherFile-$($manifest.runId)-visible.txt"
$foreign = "$($manifest.otherId)/$($manifest.otherProjectId)/$fileId-$($manifest.runId)-visible.txt"
$manifest.objects = @([pscustomobject]@{
  kind = 'visible'; bucket = 'project-documents'; key = $key
  expiresAt = [DateTime]::UtcNow.AddHours(2).ToString('o'); state = 'issued'
})
$recordedKey = Get-TestOutcome { Assert-FixtureKey -Manifest $manifest -Bucket 'project-documents' -Key $key }
$unknownKey = Get-TestOutcome { Assert-FixtureKey -Manifest $manifest -Bucket 'project-documents' -Key $unlisted }
$wrongBucket = Get-TestOutcome { Assert-FixtureKey -Manifest $manifest -Bucket 'message-attachments' -Key $key }
$manifest.objects[0].key = $foreign
$foreignManifestEntry = Get-TestOutcome { Assert-FixtureKey -Manifest $manifest -Bucket 'project-documents' -Key $foreign }
@{ recordedKey = $recordedKey; unknownKey = $unknownKey; wrongBucket = $wrongBucket; foreignManifestEntry = $foreignManifestEntry }
`);
    assert.equal(result.recordedKey.accepted, true);
    assert.equal(result.unknownKey.accepted, false);
    assert.equal(result.wrongBucket.accepted, false);
    assert.equal(result.foreignManifestEntry.accepted, false);
  });

  it('keeps recognized evidence while filtering raw capability and authentication data', () => {
    const evidence = readOfflineResult<Record<string, unknown>>(`
@{
  expected = Get-SafeEvidence -CaseId '04' -Outcome 'FAIL' -Status 401 -Code 'FORBIDDEN'
  capability = Get-SafeEvidence -CaseId '04' -Outcome 'FAIL' -Status 401 -Code 'https://fixture.invalid/sign?token=synthetic-secret-capability'
  authorization = Get-SafeEvidence -CaseId '04' -Outcome 'FAIL' -Status 401 -Code 'Bearer synthetic-secret-auth'
  codeShapedSecret = Get-SafeEvidence -CaseId '04' -Outcome 'FAIL' -Status 401 -Code 'SYNTHETIC_SECRET_CAPABILITY'
}
`);
    const result = JSON.stringify(evidence);
    assert.match(result, /FORBIDDEN/);
    assert.doesNotMatch(result, /fixture\.invalid|synthetic[-_]secret|Bearer/i);
  });

  it('hashes raw binary bytes and detects any content change', () => {
    const original = Buffer.from([0, 255, 13, 10, 128, 65]);
    const changed = Buffer.from([0, 255, 10, 10, 128, 65]);
    const hash = (value: Buffer) => createHash('sha256').update(value).digest('hex');
    const result = readOfflineResult<{ original: string; changed: string }>(`
@{
  original = Get-BinarySha256 -Bytes ([byte[]]@(${[...original].join(',')}))
  changed = Get-BinarySha256 -Bytes ([byte[]]@(${[...changed].join(',')}))
}
`);
    assert.equal(result.original.toLowerCase(), hash(original));
    assert.equal(result.changed.toLowerCase(), hash(changed));
    assert.notEqual(result.original, result.changed);
  });

  it('requires a positive control and never classifies errors or disclosure as denial passes', () => {
    const result = readOfflineResult<{
      denial: string; missingControl: string; expiredToken: string; serverError: string;
      disconnected: string; unexpectedSuccess: string; missingAuthUser: string; leaked: Outcome; continued: boolean;
    }>(`
$script:continued = $false
$leaked = Get-TestOutcome {
  Get-HttpOutcome -Status 200 -ExpectDenial -PositiveControl -Disclosed
  $script:continued = $true
}
@{
  denial = Get-HttpOutcome -Status 403 -ExpectDenial -PositiveControl
  missingControl = Get-HttpOutcome -Status 404 -ExpectDenial
  expiredToken = Get-HttpOutcome -Status 401 -ExpectDenial
  serverError = Get-HttpOutcome -Status 500 -ExpectDenial -PositiveControl
  disconnected = Get-HttpOutcome -Status 0 -ExpectDenial
  unexpectedSuccess = Get-HttpOutcome -Status 200 -ExpectDenial -PositiveControl
  missingAuthUser = Get-ReplyCode -Response @{ Json = @{ code = 404; error_code = 'user_not_found' } }
  leaked = $leaked
  continued = $script:continued
}
`);
    assert.equal(result.denial, 'PASS');
    assert.notEqual(result.missingControl, 'PASS');
    assert.notEqual(result.expiredToken, 'PASS');
    assert.equal(result.serverError, 'FAIL');
    assert.notEqual(result.disconnected, 'PASS');
    assert.equal(result.unexpectedSuccess, 'FAIL');
    assert.equal(result.missingAuthUser, 'user_not_found');
    assert.equal(result.leaked.accepted, false);
    assert.equal(result.continued, false);
  });

  it('keeps unavailable integration scenarios blocked instead of treating them as passes', () => {
    const result = readOfflineResult<{ unavailable: string; available: string }>(`
@{
  unavailable = Get-CaseOutcome
  available = Get-CaseOutcome -Ready
}
`);
    assert.deepEqual(result, { unavailable: 'BLOCKED', available: 'READY' });
  });
});
