#Requires -Version 5.1
[CmdletBinding()]
param(
    [ValidateSet('Offline','NewManifest','Prepare','Run','VerifyGranted','VerifyRevoked','CleanupStorage','CleanupAuth')]
    [string]$Action = 'Offline',
    [switch]$Live, [switch]$OwnerApproved, [switch]$MaintenanceConfirmed,
    [switch]$EmailAndPaymentsIsolated, [switch]$ReferencesVerified, [switch]$DatabaseCleanupVerified,
    [string]$ProjectRef, [string]$RuntimeOrigin, [string]$ApprovedRuntime, [string]$ManifestPath
)

$script:StorageProject = 'xmcakbwypqgccwrghjqd'
$script:StorageOrigin = "https://$script:StorageProject.supabase.co"
$script:StorageRepo = Split-Path -Parent $PSScriptRoot
$script:Actors = @('admin','owner','other')
$script:DocKinds = @('visible','hidden','ancestor','restricted','admin-only')
$script:Kinds = $script:DocKinds + @('history','orphan','attachment','metadata-gap','boundary','oversize','mime-rejected')
$script:IdFields = @('adminId','ownerId','otherId','projectId','otherProjectId','visibleFolderId',
    'hiddenFolderId','hiddenChildFolderId','conversationId','grantId','hiddenGrantId','historyVersionId')
$script:FileLimit = 20 * 1024 * 1024

function Test-FixtureUuid([string]$Value) {
    return $Value -cmatch '^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$' -and
        $Value -cne '00000000-0000-0000-0000-000000000000'
}

function Test-ApprovedOrigin([string]$Value) {
    return $Value -cmatch '^http://(127\.0\.0\.1|localhost):5173$' -or
        $Value -cmatch '^https://[a-f0-9]{6,32}\.algotech-website\.pages\.dev$'
}

function Assert-LiveGate {
    param([switch]$Live,[switch]$OwnerApproved,[switch]$MaintenanceConfirmed,
        [string]$ProjectRef,[string]$RuntimeOrigin,[string]$ApprovedRuntime)
    if (-not ($Live -and $OwnerApproved -and $MaintenanceConfirmed)) { throw 'Live, owner approval and maintenance gates are required.' }
    if ($ProjectRef -cne $script:StorageProject) { throw 'Unexpected Supabase project.' }
    if (-not (Test-ApprovedOrigin $RuntimeOrigin) -or $RuntimeOrigin -cne $ApprovedRuntime) { throw 'Runtime origin is not approved.' }
}

function New-FixtureManifest {
    param([string]$RuntimeOrigin)
    if (-not (Test-ApprovedOrigin $RuntimeOrigin)) { throw 'Runtime origin is not allowed.' }
    $m = [ordered]@{
        projectRef=$script:StorageProject; runtimeOrigin=$RuntimeOrigin
        runId=('algotech-t09-' + [guid]::NewGuid().ToString('N'))
        adminId=$null; ownerId=$null; otherId=$null; objects=@(); documents=@()
        historyObjectKey=$null; historySizeBytes=$null; messageId=$null; pendingIssue=$null; pendingIssueAt=$null; phase='new'
    }
    foreach ($field in $script:IdFields | Select-Object -Skip 3) { $m[$field] = [guid]::NewGuid().ToString() }
    return [pscustomobject]$m
}

function Assert-KeyShape($Manifest,[string]$Bucket,[string]$Key,[string]$Kind) {
    if ($Kind -cnotin $script:Kinds) { throw 'Unexpected fixture object kind.' }
    $parent = if ($Kind -ceq 'attachment') { $Manifest.conversationId } else { $Manifest.projectId }
    $expectedBucket = if ($Kind -ceq 'attachment') { 'message-attachments' } else { 'project-documents' }
    $prefix = [regex]::Escape("$($Manifest.ownerId)/$parent/")
    $suffix = [regex]::Escape("-$($Manifest.runId)-$Kind.txt")
    if ($Bucket -cne $expectedBucket -or $Key -cnotmatch ('^'+$prefix+'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}'+$suffix+'$')) {
        throw 'Object is outside the approved synthetic key shape.'
    }
}

function Assert-FixtureKey {
    param($Manifest,[string]$Bucket,[string]$Key)
    $exact = @($Manifest.objects | Where-Object { $_.bucket -ceq $Bucket -and $_.key -ceq $Key })
    if ($exact.Count -ne 1) { throw 'Object is missing from the exact fixture ledger or duplicated.' }
    Assert-KeyShape $Manifest $Bucket $Key $exact[0].kind
}

function Assert-FixtureManifest {
    param($Manifest)
    if ($null -eq $Manifest -or $Manifest.projectRef -cne $script:StorageProject -or
        $Manifest.runId -cnotmatch '^algotech-t09-[0-9a-f]{32}$' -or -not (Test-ApprovedOrigin $Manifest.runtimeOrigin)) {
        throw 'Fixture identity or project is invalid.'
    }
    $ids = @($script:IdFields | ForEach-Object { $Manifest.$_ })
    if (@($ids | Where-Object { -not (Test-FixtureUuid $_) }).Count -or @($ids | Select-Object -Unique).Count -ne $ids.Count) {
        throw 'Fixture UUIDs must be present and distinct.'
    }
    $fields=$script:IdFields + @('projectRef','runtimeOrigin','runId','objects','documents','historyObjectKey',
        'historySizeBytes','messageId','pendingIssue','pendingIssueAt','phase')
    if (@($Manifest.PSObject.Properties.Name | Where-Object { $_ -cnotin $fields }).Count) { throw 'Unexpected manifest field.' }
    $keys = @{}
    foreach ($o in $Manifest.objects) {
        if ($null -eq $o -or $o.state -cnotin @('issued','uploaded','deleted') -or $keys.ContainsKey([string]$o.kind) -or
            @($o.PSObject.Properties.Name | Where-Object { $_ -cnotin @('kind','bucket','key','state','issuedAt','expiresAt') }).Count) {
            throw 'Invalid or duplicate object entry.'
        }
        Assert-KeyShape $Manifest $o.bucket $o.key $o.kind
        [DateTimeOffset]$expiry = [DateTimeOffset]::MinValue
        if (-not [DateTimeOffset]::TryParse([string]$o.expiresAt,[ref]$expiry)) { throw 'Invalid capability expiry.' }
        $keys[$o.kind] = $o.key
    }
    $variants = @{}
    foreach ($d in $Manifest.documents) {
        if ($null -eq $d -or $d.variant -cnotin $script:DocKinds -or $variants.ContainsKey([string]$d.variant) -or
            -not (Test-FixtureUuid $d.id) -or $d.id -in $ids -or -not $keys.ContainsKey($d.variant) -or
            $d.objectKey -cne $keys[$d.variant] -or $d.sizeBytes -lt 1 -or $d.sizeBytes -gt $script:FileLimit -or
            @($d.PSObject.Properties.Name | Where-Object { $_ -cnotin @('variant','id','objectKey','sizeBytes') }).Count) {
            throw 'Invalid, duplicate, or out-of-scope document.'
        }
        $variants[$d.variant] = $true
        $ids += $d.id
    }
    if ($Manifest.historyObjectKey -and ($Manifest.historyObjectKey -cne $keys['history'] -or
        $Manifest.historySizeBytes -lt 1 -or $Manifest.historySizeBytes -gt $script:FileLimit)) { throw 'Invalid historical object entry.' }
    if ($Manifest.messageId -and (-not (Test-FixtureUuid $Manifest.messageId) -or $Manifest.messageId -in $ids -or
        -not $keys.ContainsKey('attachment'))) { throw 'Invalid fixture message.' }
    [DateTimeOffset]$pendingAt = [DateTimeOffset]::MinValue
    if ($Manifest.pendingIssue -and ($Manifest.pendingIssue -cnotin $script:Kinds -or
        -not [DateTimeOffset]::TryParse([string]$Manifest.pendingIssueAt,[ref]$pendingAt))) {
        throw 'Invalid pending issuance marker.'
    }
    if (-not $Manifest.pendingIssue -and $Manifest.pendingIssueAt) { throw 'Unexpected pending issuance timestamp.' }
    if ($Manifest.phase -cnotin @('new','preparing','prepared','running','ran','granted','revoked','storage-clean','complete')) {
        throw 'Invalid fixture phase.'
    }
}

function Get-SafeEvidence {
    param([string]$CaseId,[string]$Outcome,[int]$Status,[string]$Code)
    $known = @('UNAUTHORIZED','FORBIDDEN','PROJECT_NOT_FOUND','DOCUMENT_NOT_FOUND','INVALID_DOCUMENT',
        'VALIDATION_ERROR','DOCUMENT_REGISTER_FAILED','DOCUMENT_RETRIEVAL_FAILED','not_found','EntityTooLarge')
    return [pscustomobject]@{
        caseId = if ($CaseId -cmatch '^(0[1-9]|1[0-9]|20)(\.[a-z0-9-]{1,24})?$') { $CaseId } else { 'REDACTED' }
        outcome = if ($Outcome -cin @('PASS','FAIL','BLOCKED','OBSERVED')) { $Outcome } else { 'REDACTED' }
        status = if ($Status -ge 100 -and $Status -le 599) { $Status } else { $null }
        code = if ($Code -cin $known) { $Code } elseif ($Code) { 'REDACTED' } else { $null }
    }
}

function Get-BinarySha256 {
    param([byte[]]$Bytes)
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash($Bytes))).Replace('-','').ToLowerInvariant() }
    finally { $sha.Dispose() }
}

function Get-HttpOutcome {
    param([int]$Status,[switch]$ExpectDenial,[switch]$PositiveControl,[switch]$Disclosed)
    if ($Disclosed) { throw 'Security failure: response disclosed protected content.' }
    if (-not $ExpectDenial) {
        if ($Status -ge 200 -and $Status -lt 300) { return 'PASS' }
        return 'FAIL'
    }
    if ($Status -ge 500 -or $Status -lt 100 -or ($Status -ge 200 -and $Status -lt 400)) { return 'FAIL' }
    if (-not $PositiveControl) { return 'BLOCKED' }
    if ($Status -in @(400,401,403,404)) { return 'PASS' }
    return 'FAIL'
}

function Get-CaseOutcome {
    param([switch]$Ready)
    if ($Ready) { return 'READY' }
    return 'BLOCKED'
}

function Require-Condition([bool]$Condition,[string]$Reason) {
    if (-not $Condition) { throw $Reason }
}

function Resolve-ExternalManifest([string]$Path) {
    if ($Path -notmatch '^[A-Za-z]:[\\/]' -or $Path -notmatch '\.json$') { throw 'Use an absolute local JSON path.' }
    $full = [IO.Path]::GetFullPath($Path)
    $root = [IO.Path]::GetFullPath($script:StorageRepo).TrimEnd('\') + '\'
    if ($full.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)) { throw 'Use a restricted directory outside the repository.' }
    if (-not [IO.Directory]::Exists([IO.Path]::GetDirectoryName($full))) { throw 'The external directory must exist.' }
    $p = $full
    while ($p) {
        if ((Test-Path -LiteralPath $p) -and ((Get-Item -LiteralPath $p -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw 'Manifest paths cannot traverse reparse points.'
        }
        $p = [IO.Path]::GetDirectoryName($p)
    }
    return $full
}

function Save-Manifest {
    $temp = $manifestFile + '.' + [guid]::NewGuid().ToString('N') + '.tmp'
    try {
        [IO.File]::WriteAllText($temp,(ConvertTo-Json -InputObject $manifest -Depth 10))
        if ([IO.File]::Exists($manifestFile)) { [IO.File]::Replace($temp,$manifestFile,$null) }
        else { [IO.File]::Move($temp,$manifestFile) }
    } finally { if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) } }
}

function Write-Evidence([string]$CaseId,[string]$Outcome,[int]$Status = 0,[string]$Code) {
    $line = ConvertTo-Json -Compress -InputObject (Get-SafeEvidence -CaseId $CaseId -Outcome $Outcome -Status $Status -Code $Code)
    [IO.File]::AppendAllText($evidenceFile,$line + [Environment]::NewLine)
    Write-Host $line
}

function Read-Secret([string]$Prompt) {
    $secure = Read-Host -AsSecureString $Prompt
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
}

function Get-JwtClaims([string]$Token) {
    $claims = $null
    try {
        $parts = $Token.Split('.')
        if ($parts.Count -eq 3) {
            $encoded = $parts[1].Replace('-','+').Replace('_','/')
            $encoded = $encoded.PadRight([int]([Math]::Ceiling($encoded.Length / 4.0) * 4),'=')
            $claims = ConvertFrom-Json -InputObject ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($encoded)))
        }
    } catch { }
    return $claims
}

function Assert-LegacyServiceRole([string]$Token) {
    $claims=Get-JwtClaims $Token
    if ($null -eq $claims -or $claims.ref -cne $script:StorageProject -or $claims.role -cne 'service_role') {
        throw 'The service credential must be a legacy service-role JWT for the exact approved project.'
    }
}

function Assert-PublicKey([string]$Key) {
    if ($Key -cmatch '^sb_publishable_[A-Za-z0-9_-]+$') { return }
    $claims=Get-JwtClaims $Key
    Require-Condition ($null -ne $claims -and $claims.ref -ceq $script:StorageProject -and
        $claims.role -ceq 'anon') 'Use a publishable key or legacy anon JWT for the approved project.'
}

function Invoke-SafeHttp {
    param([string]$Method,[string]$Url,[string]$Actor = 'anonymous',$Json,[byte[]]$Bytes,
        [string]$Mime = 'application/octet-stream',[switch]$Signed)
    $uri = [uri]$Url
    $origin = $uri.GetLeftPart([UriPartial]::Authority)
    if ($origin -cnotin @($RuntimeOrigin,$script:StorageOrigin) -or $uri.UserInfo -or $uri.Fragment -or
        ($Signed -and $origin -cne $script:StorageOrigin) -or
        ($Actor -ceq 'service' -and $origin -cne $script:StorageOrigin)) { throw 'Unsafe HTTP destination.' }
    $request = [Net.Http.HttpRequestMessage]::new([Net.Http.HttpMethod]::new($Method),$uri)
    $response = $null
    $buffer = $null
    try {
        if (-not $Signed) {
            if ($origin -ceq $script:StorageOrigin) {
                $key = if ($Actor -ceq 'service') { $serviceKey } else { $publicKey }
                $request.Headers.Add('apikey',$key)
            }
            if ($Actor -cne 'anonymous') {
                $token = if ($Actor -ceq 'service') { $serviceKey } else { $actorTokens[$Actor] }
                $request.Headers.Authorization = [Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$token)
            }
        }
        if ($null -ne $Json) {
            $request.Content = [Net.Http.StringContent]::new((ConvertTo-Json -Compress -Depth 8 -InputObject $Json),[Text.Encoding]::UTF8,'application/json')
        } elseif ($null -ne $Bytes) {
            $request.Content = [Net.Http.ByteArrayContent]::new($Bytes)
            $request.Content.Headers.ContentType = [Net.Http.Headers.MediaTypeHeaderValue]::new($Mime)
        }
        $response = $http.SendAsync($request,[Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
        $headers = @{}
        foreach ($header in $response.Headers) { $headers[$header.Key] = $header.Value -join ', ' }
        foreach ($header in $response.Content.Headers) { $headers[$header.Key] = $header.Value -join ', ' }
        $reader = $response.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
        $buffer = [IO.MemoryStream]::new()
        $chunk = New-Object byte[] 65536
        $deadline = [DateTime]::UtcNow.AddSeconds(90)
        $reads = 0
        while ($true) {
            $read = $reader.ReadAsync($chunk,0,$chunk.Length)
            if (-not $read.Wait([Math]::Max(1,[int]($deadline - [DateTime]::UtcNow).TotalMilliseconds))) { throw 'Response timed out.' }
            $n = $read.GetAwaiter().GetResult()
            if ($n -eq 0) { break }
            if ($buffer.Length + $n -gt ($script:FileLimit + 1024)) { throw 'Response exceeded test bounds.' }
            $buffer.Write($chunk,0,$n)
            $reads++
        }
        $payload = $buffer.ToArray()
        $parsed = $null
        if ($headers['Content-Type'] -match '[/+]json\b' -and $payload.Length -le 1MB) {
            try { $parsed = ConvertFrom-Json -InputObject ([Text.Encoding]::UTF8.GetString($payload)) } catch { }
        }
        return [pscustomobject]@{Status=[int]$response.StatusCode; Headers=$headers; Json=$parsed; Bytes=$payload; Reads=$reads}
    } catch {
        # Raw exceptions can contain request secrets.
        throw 'HTTP transport or bounded response handling failed. Reconcile writes before any retry.'
    } finally {
        if ($buffer) { $buffer.Dispose() }
        if ($response) { $response.Dispose() }
        $request.Dispose()
    }
}

function Get-ReplyCode($Response) {
    if ($Response.Json.error_code) { return [string]$Response.Json.error_code }
    if ($Response.Json.code) { return [string]$Response.Json.code }
    return [string]$Response.Json.error
}

function Get-Entry([string]$Kind) {
    $rows = @($manifest.objects | Where-Object { $_.kind -ceq $Kind })
    Require-Condition ($rows.Count -eq 1) 'Required fixture object is absent.'
    return $rows[0]
}

function Get-Document([string]$Kind) {
    $rows = @($manifest.documents | Where-Object { $_.variant -ceq $Kind })
    Require-Condition ($rows.Count -eq 1) 'Required fixture document is absent.'
    return $rows[0]
}

function Get-FixtureBytes([string]$Kind) {
    $content = "$($manifest.runId) $Kind"+[char]10
    if ($Kind -ceq 'visible') { $content += 'a' * (256 * 1024) }
    return ,([Text.Encoding]::UTF8.GetBytes($content))
}

function Get-ObjectResponse($Entry) {
    Assert-FixtureKey $manifest $Entry.bucket $Entry.key
    return Invoke-SafeHttp -Method GET -Actor service -Url "$script:StorageOrigin/storage/v1/object/authenticated/$($Entry.bucket)/$($Entry.key)"
}

function Assert-ObjectExists($Entry) {
    $r = Get-ObjectResponse $Entry
    Require-Condition ($r.Status -eq 200 -and $r.Bytes.Length -gt 0) 'Known object positive control failed.'
    return $r
}

function Assert-ActorIdentity([string]$Actor) {
    if ($Actor -ceq 'anonymous') { return }
    $r = Invoke-SafeHttp -Method GET -Actor $Actor -Url "$script:StorageOrigin/auth/v1/user"
    $id = $manifest.($Actor + 'Id')
    Require-Condition ($r.Status -eq 200 -and $r.Json.id -ceq $id -and
        $r.Json.email -ceq "$($manifest.runId)-$Actor@example.invalid") 'Synthetic session identity could not be verified.'
}

function Invoke-Denial {
    param([string]$CaseId,[string]$Method,[string]$Url,[string]$Actor,$Json,$Entry,[int]$ExpectedStatus,[string]$ExpectedCode)
    if ($Entry) { $null = Assert-ObjectExists $Entry }
    Assert-ActorIdentity $Actor
    $r = Invoke-SafeHttp -Method $Method -Url $Url -Actor $Actor -Json $Json
    $code = Get-ReplyCode $r
    $body = [Text.Encoding]::UTF8.GetString($r.Bytes).Replace('\/','/')
    $disclosed = $r.Json.signedUrl -or $r.Json.signedURL -or $r.Json.signedUploadUrl -or $r.Json.token -or
        $r.Headers['Location'] -or $r.Headers['Content-Disposition'] -or
        ($body -match '(?i)/storage/v1/object/(?:upload/)?sign/[^\s"]+\?token=') -or
        ($r.Bytes.Length -gt 0 -and $r.Headers['Content-Type'] -notmatch 'json|text/(plain|html)') -or
        ($Entry -and $body.Contains("$($manifest.runId) $($Entry.kind)"))
    if ($disclosed) { Write-Evidence $CaseId 'FAIL' $r.Status }
    $outcome = Get-HttpOutcome -Status $r.Status -ExpectDenial -PositiveControl -Disclosed:([bool]$disclosed)
    if (($ExpectedStatus -and $ExpectedStatus -ne $r.Status) -or ($ExpectedCode -and $ExpectedCode -cne $code)) { $outcome = 'FAIL' }
    if ($outcome -ceq 'PASS') { Assert-ActorIdentity $Actor }
    Write-Evidence $CaseId $outcome $r.Status $code
    Require-Condition ($outcome -ceq 'PASS') 'Authorization check failed. Stop and reconcile.'
}

function Assert-SignedUrl([string]$Url,$Entry,[switch]$Upload) {
    $u = [uri]$Url
    $mode = if ($Upload) { 'upload/sign' } else { 'sign' }
    Require-Condition ($u.GetLeftPart([UriPartial]::Authority) -ceq $script:StorageOrigin -and
        -not $u.UserInfo -and -not $u.Fragment -and $u.AbsolutePath -ceq "/storage/v1/object/$mode/$($Entry.bucket)/$($Entry.key)" -and
        $u.Query -match '^\?token=[A-Za-z0-9_.~-]+$') 'Unexpected signed capability destination.'
}

function Send-FixtureUpload([string]$Kind,[byte[]]$Bytes,[int]$DeclaredSize,[string]$Mime = 'text/plain') {
    $attachment = $Kind -ceq 'attachment'
    $bucket = if ($attachment) { 'message-attachments' } else { 'project-documents' }
    Require-Condition (-not $manifest.pendingIssue -and
        @($manifest.objects | Where-Object { $_.kind -ceq $Kind }).Count -eq 0) 'Upload issuance cannot be retried.'
    Assert-ActorIdentity admin
    $manifest.pendingIssue = $Kind
    $manifest.pendingIssueAt = [DateTimeOffset]::UtcNow.ToString('o')
    Save-Manifest
    $j = @{fileName="$($manifest.runId)-$Kind.txt";mimeType='text/plain';sizeBytes=$DeclaredSize}
    if ($attachment) {
        $j.action='upload-url'; $j.conversationId=$manifest.conversationId
        $intent = Invoke-SafeHttp -Method POST -Actor admin -Url "$RuntimeOrigin/api/messages/attachments" -Json $j
    } else {
        $j.action='document_upload_url'
        $intent = Invoke-SafeHttp -Method PATCH -Actor admin -Url $adminProjectUrl -Json $j
    }
    Require-Condition ($intent.Status -eq 200 -and $intent.Json.signedUploadUrl) 'Upload intent failed or was interrupted.'
    $issuedAt=[DateTimeOffset]::UtcNow
    $entry = [pscustomobject]@{
        kind=$Kind; bucket=$bucket; key=[string]$intent.Json.objectPath
        issuedAt=$issuedAt.ToString('o'); expiresAt=$issuedAt.AddHours(2).AddMinutes(5).ToString('o'); state='issued'
    }
    Assert-KeyShape $manifest $entry.bucket $entry.key $entry.kind
    Assert-SignedUrl $intent.Json.signedUploadUrl $entry -Upload
    $tokenClaims=Get-JwtClaims (([uri]$intent.Json.signedUploadUrl).Query.Substring(7))
    Require-Condition ($null -ne $tokenClaims -and $tokenClaims.exp -is [ValueType]) 'Upload capability expiry could not be established.'
    $providerExpiry=[DateTimeOffset]::Parse('1970-01-01T00:00:00Z').AddSeconds([long]$tokenClaims.exp).AddMinutes(5)
    if ($providerExpiry -gt [DateTimeOffset]::Parse($entry.expiresAt)) { $entry.expiresAt=$providerExpiry.ToString('o') }
    $manifest.objects += $entry
    $manifest.pendingIssue = $null
    $manifest.pendingIssueAt = $null
    Save-Manifest
    $result = Invoke-SafeHttp -Method PUT -Url $intent.Json.signedUploadUrl -Bytes $Bytes -Mime $Mime -Signed
    if ($Kind -ceq 'oversize') {
        $errorCode=Get-ReplyCode $result
        $sizeError=$errorCode -in @('EntityTooLarge','PayloadTooLarge','entity_too_large','payload_too_large','413') -or
            $result.Json.message -match '(?i)(maximum|exceeded|too large).*(size|limit)|size.*(limit|exceed)'
        Require-Condition ($result.Status -eq 413 -or ($result.Status -in @(400,422) -and $sizeError)) 'Storage did not produce an identifiable size rejection.'
        return $entry
    }
    if ($Kind -ceq 'mime-rejected') {
        Require-Condition ($result.Status -eq 415 -or ($result.Status -in @(400,422) -and
            ((Get-ReplyCode $result) -in @('InvalidMimeType','invalid_mime_type') -or
             $result.Json.message -match '(?i)mime type'))) 'Storage did not produce an identifiable MIME rejection.'
        return $entry
    }
    Require-Condition ($result.Status -ge 200 -and $result.Status -lt 300) 'Signed upload failed. Reconcile the recorded key.'
    $entry.state='uploaded'
    Save-Manifest
    $stored = Assert-ObjectExists $entry
    Require-Condition ((Get-BinarySha256 $stored.Bytes) -ceq (Get-BinarySha256 $Bytes)) 'Storage bytes differ from the fixture.'
    return $entry
}

function Register-Document($Entry,[int]$Size,[string]$Mime,[bool]$ClientVisible) {
    return Invoke-SafeHttp -Method PATCH -Actor admin -Url $adminProjectUrl -Json @{
        action='register_document';title="$($manifest.runId) $($Entry.kind)";category='deliverable'
        objectPath=$Entry.key;mimeType=$Mime;sizeBytes=$Size;clientVisible=$ClientVisible
    }
}

function Get-Rows([string]$Table,[string]$Filter) {
    $allowed = @('projects','conversations','project_documents','project_document_versions',
        'project_document_activity','notifications','message_attachments','messages','user_roles','profiles')
    Require-Condition ($Table -cin $allowed) 'Unexpected verification table.'
    $r = Invoke-SafeHttp -Method GET -Actor service -Url ("{0}/rest/v1/{1}?{2}" -f $script:StorageOrigin,$Table,$Filter)
    Require-Condition ($r.Status -eq 200 -and $r.Headers['Content-Type'] -match 'json') 'Fixture observation failed.'
    foreach ($row in @($r.Json)) { if ($null -ne $row) { $row } }
}

function Assert-AppControls {
    foreach ($actor in $script:Actors) { Assert-ActorIdentity $actor }
    foreach ($pair in @(@($manifest.projectId,$manifest.ownerId),@($manifest.otherProjectId,$manifest.otherId))) {
        $p=@(Get-Rows 'projects' "select=id,client_id,title&id=eq.$($pair[0])")
        Require-Condition ($p.Count -eq 1 -and $p[0].client_id -ceq $pair[1] -and
            $p[0].title.StartsWith($manifest.runId)) 'Project ownership is outside the approved fixture.'
    }
    $role=@(Get-Rows 'user_roles' "select=role,assigned_by&user_id=eq.$($manifest.adminId)")
    Require-Condition ($role.Count -eq 1 -and $role[0].role -ceq 'admin' -and
        $role[0].assigned_by -ceq $manifest.adminId) 'Synthetic administrator must be promoted by fixture setup.'
    foreach ($actor in $script:Actors) {
        $url = if ($actor -ceq 'other') { "$RuntimeOrigin/api/projects/$($manifest.otherProjectId)/documents" } else { $docsUrl }
        $r = Invoke-SafeHttp -Actor $actor -Method GET -Url $url
        Require-Condition ($r.Status -eq 200 -and $r.Json.ok -eq $true) 'Runtime did not verify the synthetic project and session.'
    }
}

function Invoke-Prepare {
    Require-Condition ($manifest.phase -ceq 'new' -and @($manifest.objects).Count -eq 0) 'Prepare cannot be replayed.'
    Assert-AppControls
    $manifest.phase='preparing'
    Save-Manifest
    $intent=@{action='document_upload_url';fileName="$($manifest.runId)-visible.txt";mimeType='text/plain';sizeBytes=16}
    foreach ($kind in $script:DocKinds) {
        [byte[]]$bytes=Get-FixtureBytes $kind
        $entry=Send-FixtureUpload $kind $bytes $bytes.Length
        if ($kind -ceq 'visible') {
            foreach ($actor in @('anonymous','owner','other')) {
                $p=@{CaseId="01.$actor";Method='PATCH';Url=$adminProjectUrl;Actor=$actor;Json=$intent;Entry=$entry}
                if ($actor -ceq 'anonymous') { $p.ExpectedStatus=401; $p.ExpectedCode='UNAUTHORIZED' }
                else { $p.ExpectedStatus=403; $p.ExpectedCode='FORBIDDEN' }
                Invoke-Denial @p
            }
        }
        $r=Register-Document $entry $bytes.Length 'text/plain' ($kind -ceq 'visible')
        Require-Condition ($r.Status -eq 201 -and (Test-FixtureUuid $r.Json.document.id) -and
            $r.Json.document.project_id -ceq $manifest.projectId -and $r.Json.document.object_path -ceq $entry.key) 'Registration did not return the exact fixture document.'
        $manifest.documents += [pscustomobject]@{variant=$kind;id=$r.Json.document.id;objectKey=$entry.key;sizeBytes=$bytes.Length}
        Save-Manifest
        $doc=$r.Json.document.id
        $v=@(Get-Rows 'project_document_versions' "select=version_number,object_path&document_id=eq.$doc")
        $a=@(Get-Rows 'project_document_activity' "select=id&document_id=eq.$doc&event_type=eq.uploaded")
        Require-Condition ($v.Count -eq 1 -and $v[0].version_number -eq 1 -and $v[0].object_path -ceq $entry.key -and $a.Count -eq 1) 'Registration did not create the expected version and activity.'
    }
    [byte[]]$bytes=Get-FixtureBytes 'history'
    $history=Send-FixtureUpload 'history' $bytes $bytes.Length
    $manifest.historyObjectKey=$history.key
    $manifest.historySizeBytes=$bytes.Length
    [byte[]]$bytes=Get-FixtureBytes 'orphan'
    $null=Send-FixtureUpload 'orphan' $bytes $bytes.Length
    $manifest.phase='prepared'
    Save-Manifest
    Write-Evidence '01' 'PASS' 201
}

function Assert-DocDenied([string]$Case,[string]$Actor,$Document,[int]$Status,[string]$Code) {
    $req=@{CaseId=$Case;Actor=$Actor;Method='POST';Url=$docsUrl;Json=@{documentId=$Document.id}
        Entry=(Get-Entry $Document.variant);ExpectedStatus=$Status;ExpectedCode=$Code}
    Invoke-Denial @req
}

function Read-Document([string]$Actor,$Document) {
    Assert-ActorIdentity $Actor
    $r=Invoke-SafeHttp -Method POST -Actor $Actor -Url $docsUrl -Json @{documentId=$Document.id}
    Require-Condition ($r.Status -eq 200 -and $r.Bytes.Length -gt 0 -and -not $r.Headers['Location'] -and
        $null -eq $r.Json) 'Expected a binary server-mediated response.'
    return $r
}

function Assert-DirectStorage($Entry,[string]$Case) {
    $base="$script:StorageOrigin/storage/v1/object"
    foreach ($actor in @('anonymous','owner','other','admin')) {
        if ($Case -in @('09','19')) {
            Invoke-Denial -CaseId "$Case.read-$actor" -Method GET -Actor $actor -Url "$base/authenticated/$($Entry.bucket)/$($Entry.key)" -Entry $Entry
        }
        if ($Case -in @('10','19')) {
            Invoke-Denial -CaseId "$Case.sign-$actor" -Method POST -Actor $actor -Url "$base/sign/$($Entry.bucket)/$($Entry.key)" -Entry $Entry -Json @{expiresIn=60}
        }
    }
}

function Assert-AbsentObject($Entry) {
    $r=Get-ObjectResponse $Entry
    $code=Get-ReplyCode $r
    Require-Condition ($r.Status -in @(400,404) -and
        ($code -in @('not_found','NoSuchKey','ObjectNotFound','404') -or $r.Json.message -ceq 'Object not found')) 'Exact object absence could not be verified.'
}

function Invoke-SizeChecks {
    $cases=@(
        @{tag='empty';size=0;mime='text/plain'},
        @{tag='over-limit';size=($script:FileLimit+1);mime='text/plain'},
        @{tag='mime';size=32;mime='application/x-algotech-unsupported'}
    )
    foreach ($check in $cases) {
        $j=@{action='document_upload_url';fileName="$($manifest.runId)-invalid.txt";mimeType=$check.mime;sizeBytes=$check.size}
        Invoke-Denial -CaseId "14.$($check.tag)" -Method PATCH -Actor admin -Url $adminProjectUrl -Json $j -Entry (Get-Entry visible) -ExpectedStatus 400 -ExpectedCode 'INVALID_DOCUMENT'
    }
    [byte[]]$boundary=New-Object byte[] $script:FileLimit
    $textBlock=[Text.Encoding]::ASCII.GetBytes('a' * 65536)
    for ($offset=0; $offset -lt $boundary.Length; $offset+=$textBlock.Length) {
        [Array]::Copy($textBlock,0,$boundary,$offset,$textBlock.Length)
    }
    $null=Send-FixtureUpload 'boundary' $boundary $boundary.Length
    Write-Evidence '14.bucket-limit' 'PASS'
    [byte[]]$tooLarge=New-Object byte[] ($script:FileLimit+1)
    [Array]::Copy($boundary,$tooLarge,$boundary.Length)
    $tooLarge[$boundary.Length]=97
    $oversize=Send-FixtureUpload 'oversize' $tooLarge $script:FileLimit
    Assert-AbsentObject $oversize
    Write-Evidence '14.bucket-size' 'PASS'

    [byte[]]$mimeBytes=Get-FixtureBytes 'mime-rejected'
    $rejectedMime=Send-FixtureUpload 'mime-rejected' $mimeBytes $mimeBytes.Length 'application/x-algotech-unsupported'
    Assert-AbsentObject $rejectedMime
    Write-Evidence '14.bucket-mime' 'PASS'

    [byte[]]$gapBytes=Get-FixtureBytes 'metadata-gap'
    $gap=Send-FixtureUpload 'metadata-gap' $gapBytes $gapBytes.Length
    $storedGap=Assert-ObjectExists $gap
    Require-Condition ($storedGap.Bytes.Length -eq $gapBytes.Length -and
        $storedGap.Headers['Content-Type'] -match '^text/plain(?:;|$)') 'M-01 control could not confirm the actual content type and size.'
    Assert-ActorIdentity admin
    $r=Register-Document $gap ($gapBytes.Length+1) 'text/plain' $false
    Require-Condition ($r.Status -eq 400 -and (Get-ReplyCode $r) -ceq 'DOCUMENT_METADATA_MISMATCH') 'Registration did not reject the stored size mismatch. Reconcile before continuing.'
    Write-Evidence '14.m01-size' 'PASS' $r.Status (Get-ReplyCode $r)
    $r=Register-Document $gap $gapBytes.Length 'application/pdf' $false
    Require-Condition ($r.Status -eq 400 -and (Get-ReplyCode $r) -ceq 'DOCUMENT_METADATA_MISMATCH') 'Registration did not reject the stored MIME mismatch. Reconcile before continuing.'
    Write-Evidence '14.m01-mime' 'PASS' $r.Status (Get-ReplyCode $r)
    $r=Register-Document $oversize $gapBytes.Length 'text/plain' $false
    Require-Condition ($r.Status -eq 400 -and (Get-ReplyCode $r) -ceq 'DOCUMENT_NOT_UPLOADED') 'Registration did not reject a missing exact object. Reconcile before continuing.'
    Write-Evidence '14.m01-missing' 'PASS' $r.Status (Get-ReplyCode $r)
}

function Invoke-AtomicCheck {
    $history=Get-Entry history
    $null=Assert-ObjectExists $history
    $p=[uri]::EscapeDataString($history.key)
    $before=@(Get-Rows 'project_document_versions' "select=id,document_id,version_number&object_path=eq.$p")
    Require-Condition ($before.Count -eq 1 -and $before[0].id -ceq $manifest.historyVersionId -and
        $before[0].document_id -ceq (Get-Document visible).id -and $before[0].version_number -eq 1 -and
        @(Get-Rows 'project_documents' "select=id&object_path=eq.$p").Count -eq 0) 'Historical collision precondition failed.'
    $activities="select=id&project_id=eq.$($manifest.projectId)&order=id"
    $notices="select=id&entity_id=eq.$($manifest.projectId)&user_id=eq.$($manifest.ownerId)&order=id"
    $a=@(Get-Rows 'project_document_activity' $activities | ForEach-Object id) -join ','
    $n=@(Get-Rows 'notifications' $notices | ForEach-Object id) -join ','
    Assert-ActorIdentity admin
    $r=Register-Document $history $manifest.historySizeBytes 'text/plain' $true
    Require-Condition ($r.Status -eq 500 -and (Get-ReplyCode $r) -ceq 'DOCUMENT_REGISTER_FAILED') 'Expected registration conflict was not observed.'
    $after=@(Get-Rows 'project_document_versions' "select=id,document_id,version_number&object_path=eq.$p")
    Require-Condition (@(Get-Rows 'project_documents' "select=id&object_path=eq.$p").Count -eq 0 -and
        $after.Count -eq 1 -and $after[0].id -ceq $before[0].id -and $after[0].document_id -ceq $before[0].document_id -and
        (@(Get-Rows 'project_document_activity' $activities | ForEach-Object id) -join ',') -ceq $a -and
        (@(Get-Rows 'notifications' $notices | ForEach-Object id) -join ',') -ceq $n) 'Partial registration or notification persisted.'
    Write-Evidence '16' 'PASS' $r.Status (Get-ReplyCode $r)
}

function Assert-FixtureConversation {
    $c=@(Get-Rows 'conversations' "select=id,client_id,project_id,created_by,subject&id=eq.$($manifest.conversationId)")
    Require-Condition ($c.Count -eq 1 -and $c[0].client_id -ceq $manifest.ownerId -and
        $c[0].project_id -ceq $manifest.projectId -and $c[0].created_by -ceq $manifest.adminId -and
        $c[0].subject.StartsWith($manifest.runId)) 'Conversation is outside the synthetic fixture.'
}

function Invoke-MessageCheck {
    Assert-FixtureConversation
    [byte[]]$bytes=Get-FixtureBytes 'attachment'
    $entry=Send-FixtureUpload -Kind attachment -Bytes $bytes -DeclaredSize $bytes.Length -Attachment
    Assert-FixtureConversation
    Assert-ActorIdentity admin
    $j=@{conversationId=$manifest.conversationId;body="$($manifest.runId) attachment";
        attachments=@(@{objectPath=$entry.key;fileName="$($manifest.runId)-attachment.txt";mimeType='text/plain';sizeBytes=$bytes.Length})}
    $r=Invoke-SafeHttp -Method POST -Actor admin -Url "$RuntimeOrigin/api/messages" -Json $j
    Require-Condition ($r.Status -eq 201 -and (Test-FixtureUuid $r.Json.message.id)) 'Message may be partial. Reconcile the exact conversation and attachment key.'
    $manifest.messageId=$r.Json.message.id
    Save-Manifest
    $argsForDownload=@{action='download-url';conversationId=$manifest.conversationId;objectPath=$entry.key}
    $endpoint="$RuntimeOrigin/api/messages/attachments"
    Invoke-Denial -CaseId '18.unrelated' -Method POST -Url $endpoint -Actor other -Json $argsForDownload -Entry $entry -ExpectedStatus 403 -ExpectedCode 'FORBIDDEN'
    Assert-ActorIdentity owner
    $signed=Invoke-SafeHttp -Method POST -Actor owner -Url $endpoint -Json $argsForDownload
    Require-Condition ($signed.Status -eq 200 -and $signed.Json.signedUrl) 'Participant signing failed.'
    Assert-SignedUrl $signed.Json.signedUrl $entry
    $read=Invoke-SafeHttp -Method GET -Url $signed.Json.signedUrl -Signed
    Require-Condition ($read.Status -eq 200 -and (Get-BinarySha256 $read.Bytes) -ceq (Get-BinarySha256 $bytes)) 'Attachment bytes differ.'
    Write-Evidence '18' 'PASS' 200
}

function Invoke-Run {
    Require-Condition ($manifest.phase -ceq 'prepared') 'Run requires Prepare and approved SQL layout.'
    Assert-AppControls
    $doc=Get-Document visible
    $entry=Get-Entry visible
    $history=Get-Entry history
    $versions=@(Get-Rows 'project_document_versions' "select=id,object_path,version_number&document_id=eq.$($doc.id)")
    Require-Condition ($versions.Count -eq 2 -and @($versions | Where-Object {
        $_.id -ceq $manifest.historyVersionId -and $_.object_path -ceq $history.key -and $_.version_number -eq 1
    }).Count -eq 1) 'SQL history layout is not verified.'
    $manifest.phase='running'
    Save-Manifest

    foreach ($bucket in @('project-documents','message-attachments')) {
        $r=Invoke-SafeHttp -Method GET -Actor service -Url "$script:StorageOrigin/storage/v1/bucket/$bucket"
        $limit=if ($bucket -ceq 'project-documents') { $script:FileLimit } else { 10 * 1024 * 1024 }
        Require-Condition ($r.Status -eq 200 -and $r.Json.id -ceq $bucket -and $r.Json.public -is [bool] -and
            $r.Json.public -eq $false -and $r.Json.file_size_limit -eq $limit -and
            'text/plain' -cin @($r.Json.allowed_mime_types)) 'Private bucket configuration check failed.'
    }
    $publicPath="$script:StorageOrigin/storage/v1/object/public/project-documents/$($entry.key)"
    Invoke-Denial -CaseId '02.public' -Method GET -Actor anonymous -Url $publicPath -Entry $entry
    $r=Read-Document owner $doc
    Write-Evidence '03' 'PASS' 200
    Assert-DocDenied '04' anonymous $doc 401 'UNAUTHORIZED'
    Assert-DocDenied '05' other $doc 403 'FORBIDDEN'

    $l=Invoke-SafeHttp -Method GET -Actor owner -Url $docsUrl
    Require-Condition ($l.Status -eq 200 -and @($l.Json.documents | Where-Object id -CEQ $doc.id).Count -eq 1) 'Visible listing control failed.'
    Require-Condition (@($l.Json.documents | Where-Object {
        $_.PSObject.Properties.Name -contains 'object_path' -or $_.PSObject.Properties.Name -contains 'admin_notes'
    }).Count -eq 0) 'Security failure: listing disclosed private metadata.'
    foreach ($kind in @('hidden','ancestor','restricted','admin-only')) {
        $protected=Get-Document $kind
        Require-Condition (@($l.Json.documents | Where-Object id -CEQ $protected.id).Count -eq 0) 'Security failure: protected document appeared in client list.'
        $case=switch ($kind) { 'restricted' {'07.no-grant'} 'admin-only' {'08'} default {"06.$kind"} }
        Assert-DocDenied $case owner $protected 404 'DOCUMENT_NOT_FOUND'
        if ($kind -cne 'restricted') {
            $adminRead=Read-Document admin $protected
            Require-Condition ((Get-BinarySha256 $adminRead.Bytes) -ceq (Get-BinarySha256 (Get-FixtureBytes $kind))) 'Authorized admin bytes differ.'
        }
    }
    Assert-DirectStorage $entry '09'
    Assert-DirectStorage $entry '10'
    Require-Condition ($r.Reads -gt 1) 'Expected a completed binary response with multiple bounded reads.'
    Write-Evidence '11.stream' 'PASS' 200
    if ($RuntimeOrigin.StartsWith('https://')) { Write-Evidence '11.pages-stream' 'PASS' 200 }
    else { Write-Evidence '11.pages-stream' 'BLOCKED' }
    Write-Evidence '11.disconnect' (Get-CaseOutcome)
    Require-Condition ($r.Bytes.Length -eq $doc.sizeBytes -and
        (Get-BinarySha256 $r.Bytes) -ceq (Get-BinarySha256 (Get-FixtureBytes 'visible'))) 'Document hash or length differs.'
    Write-Evidence '12' 'PASS' 200
    $cache=@($r.Headers['Cache-Control'] -split ',' | ForEach-Object { $_.Trim() })
    Require-Condition ('private' -in $cache -and 'no-store' -in $cache -and 'max-age=0' -in $cache -and
        'public' -notin $cache -and $r.Headers['Content-Type'] -ceq 'text/plain' -and
        $r.Headers['Content-Disposition'] -ceq ('attachment; filename="'+$manifest.runId+'-visible.txt"') -and
        $r.Headers['X-Content-Type-Options'] -ceq 'nosniff' -and $r.Headers['Content-Security-Policy'] -match 'sandbox' -and
        (Test-FixtureUuid $r.Headers['X-Correlation-Id'])) 'Private download headers do not match.'
    Write-Evidence '13' 'PASS' 200
    Invoke-SizeChecks
    Invoke-AtomicCheck
    $orphan=Get-Entry orphan
    $null=Assert-ObjectExists $orphan
    $path=[uri]::EscapeDataString($orphan.key)
    Require-Condition (@(Get-Rows 'project_documents' "select=id&object_path=eq.$path").Count -eq 0 -and
        @(Get-Rows 'project_document_versions' "select=id&object_path=eq.$path").Count -eq 0) 'Expected orphan has document references.'
    Write-Evidence '17.observed' 'OBSERVED'
    Invoke-MessageCheck
    Require-Condition ((Get-BinarySha256 (Assert-ObjectExists $history).Bytes) -ceq
        (Get-BinarySha256 (Get-FixtureBytes 'history'))) 'Historical fixture bytes differ.'
    Assert-DirectStorage $history '19'
    Write-Evidence '19' 'PASS'
    $manifest.phase='ran'
    Save-Manifest
}

function Assert-ExactReferences($Entry) {
    Assert-FixtureKey $manifest $Entry.bucket $Entry.key
    $key=[uri]::EscapeDataString($Entry.key)
    foreach ($d in @(Get-Rows 'project_documents' "select=id,project_id,uploaded_by,bucket_id,title&object_path=eq.$key")) {
        Require-Condition ($Entry.bucket -ceq 'project-documents' -and $d.bucket_id -ceq $Entry.bucket -and
            $d.project_id -ceq $manifest.projectId -and $d.uploaded_by -ceq $manifest.adminId -and
            $d.title.StartsWith($manifest.runId)) 'Object is referenced by a non-fixture document.'
    }
    foreach ($v in @(Get-Rows 'project_document_versions' "select=document_id,project_id,uploaded_by&object_path=eq.$key")) {
        $d=@(Get-Rows 'project_documents' "select=id,project_id,uploaded_by,bucket_id,title&id=eq.$($v.document_id)")
        Require-Condition ($Entry.bucket -ceq 'project-documents' -and $v.project_id -ceq $manifest.projectId -and
            $v.uploaded_by -ceq $manifest.adminId -and $d.Count -eq 1 -and $d[0].project_id -ceq $manifest.projectId -and
            $d[0].uploaded_by -ceq $manifest.adminId -and $d[0].bucket_id -ceq $Entry.bucket -and
            $d[0].title.StartsWith($manifest.runId)) 'Object is referenced by a non-fixture version.'
    }
    foreach ($a in @(Get-Rows 'message_attachments' "select=message_id,conversation_id,uploader_id,bucket_id&object_path=eq.$key")) {
        Assert-FixtureConversation
        $m=@(Get-Rows 'messages' "select=sender_id,body,conversation_id&id=eq.$($a.message_id)")
        Require-Condition ($Entry.bucket -ceq 'message-attachments' -and $a.bucket_id -ceq $Entry.bucket -and
            $a.conversation_id -ceq $manifest.conversationId -and $a.uploader_id -ceq $manifest.adminId -and $m.Count -eq 1 -and
            $m[0].sender_id -ceq $manifest.adminId -and $m[0].conversation_id -ceq $manifest.conversationId -and
            $m[0].body -ceq "$($manifest.runId) attachment") 'Object is referenced by a non-fixture attachment.'
    }
}

function Assert-CapabilitiesExpired {
    Require-Condition (-not $manifest.pendingIssue) 'Interrupted upload issuance requires operator reconciliation.'
    foreach ($entry in $manifest.objects) {
        [DateTimeOffset]$issued = [DateTimeOffset]::MinValue
        $validIssued = [DateTimeOffset]::TryParse([string]$entry.issuedAt,[ref]$issued)
        $expiry = [DateTimeOffset]::Parse([string]$entry.expiresAt)
        Require-Condition ($validIssued -and $expiry -ge $issued.AddHours(2).AddMinutes(5) -and
            [DateTimeOffset]::UtcNow -gt $expiry) 'Wait until every recorded upload capability expires.'
    }
}

function Invoke-CleanupStorage {
    Require-Condition ([bool]$ReferencesVerified) 'Complete the approved SQL reference inspection first.'
    Assert-CapabilitiesExpired
    foreach ($entry in $manifest.objects) { Assert-ExactReferences $entry }
    foreach ($entry in $manifest.objects) {
        $r=Get-ObjectResponse $entry
        if ($r.Status -eq 200) {
            $delete=Invoke-SafeHttp -Method DELETE -Actor service -Url "$script:StorageOrigin/storage/v1/object/$($entry.bucket)" -Json @{
                prefixes=@($entry.key)
            }
            Require-Condition ($delete.Status -ge 200 -and $delete.Status -lt 300) 'Exact-key removal failed. Reconcile without retry.'
        }
        Assert-AbsentObject $entry
        $entry.state='deleted'
        Save-Manifest
    }
    if (@($manifest.objects | Where-Object kind -CEQ 'orphan').Count -eq 1) {
        Write-Evidence '17.cleaned' 'PASS'
    }
    $manifest.phase='storage-clean'
    Save-Manifest
    Write-Evidence '20.storage' 'PASS'
}

function Invoke-CleanupAuth {
    Require-Condition ($DatabaseCleanupVerified -and $manifest.phase -cin @('storage-clean','complete')) 'Confirm approved database cleanup first.'
    Assert-CapabilitiesExpired
    foreach ($entry in $manifest.objects) { Assert-AbsentObject $entry }
    foreach ($id in @($manifest.projectId,$manifest.otherProjectId)) {
        Require-Condition (@(Get-Rows 'projects' "select=id&id=eq.$id").Count -eq 0) 'An application fixture project remains.'
    }
    Require-Condition (@(Get-Rows 'conversations' "select=id&id=eq.$($manifest.conversationId)").Count -eq 0) 'Fixture conversation remains.'

    $present=@()
    foreach ($actor in $script:Actors) {
        $id=$manifest.($actor+'Id')
        $roles=@(Get-Rows 'user_roles' "select=role&user_id=eq.$id")
        Require-Condition (@($roles | Where-Object role -CNE 'client').Count -eq 0) 'An Auth cleanup target is privileged.'
        $r=Invoke-SafeHttp -Method GET -Actor service -Url "$script:StorageOrigin/auth/v1/admin/users/$id"
        if ($r.Status -eq 404 -and (Get-ReplyCode $r) -ceq 'user_not_found') { continue }
        $user=if ($r.Json.user) { $r.Json.user } else { $r.Json }
        Require-Condition ($r.Status -eq 200 -and $user.id -ceq $id -and
            $user.email -ceq "$($manifest.runId)-$actor@example.invalid") 'Auth cleanup target cannot be verified as synthetic.'
        $present += $id
    }
    foreach ($id in $present) {
        $r=Invoke-SafeHttp -Method DELETE -Actor service -Url "$script:StorageOrigin/auth/v1/admin/users/$id"
        Require-Condition ($r.Status -ge 200 -and $r.Status -lt 300) 'Auth removal failed. Inspect exact identity before retry.'
    }
    foreach ($actor in $script:Actors) {
        $id=$manifest.($actor+'Id')
        $r=Invoke-SafeHttp -Method GET -Actor service -Url "$script:StorageOrigin/auth/v1/admin/users/$id"
        Require-Condition ($r.Status -eq 404 -and (Get-ReplyCode $r) -ceq 'user_not_found' -and
            @(Get-Rows 'profiles' "select=id&id=eq.$id").Count -eq 0 -and
            @(Get-Rows 'user_roles' "select=user_id&user_id=eq.$id").Count -eq 0) 'Synthetic identity absence did not verify.'
    }
    $manifest.phase='complete'
    Save-Manifest
    Write-Evidence '20' 'PASS'
}

function Invoke-IntegrationMain {
    $ErrorActionPreference='Stop'
    if ($Action -ceq 'Offline') {
        Write-Output 'Offline only. No network requests or fixture files were created.'
        return
    }
    $manifestFile=Resolve-ExternalManifest $ManifestPath
    $evidenceFile=$manifestFile+'.evidence.jsonl'
    $lockFile=$manifestFile+'.lock'
    foreach ($file in @($evidenceFile,$lockFile)) {
        if ((Test-Path -LiteralPath $file) -and
            ((Get-Item -LiteralPath $file -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw 'Evidence and lock files cannot be links.'
        }
    }
    if ($Action -ceq 'NewManifest') {
        $manifest=New-FixtureManifest -RuntimeOrigin $RuntimeOrigin
        $stream=[IO.File]::Open($manifestFile,[IO.FileMode]::CreateNew)
        try {
            $payload=[Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject $manifest -Depth 10))
            $stream.Write($payload,0,$payload.Length)
        } finally { $stream.Dispose() }
        Write-Output 'Offline manifest created. No hosted connection was made.'
        return
    }
    Assert-LiveGate -Live:$Live -OwnerApproved:$OwnerApproved -MaintenanceConfirmed:$MaintenanceConfirmed -ProjectRef $ProjectRef -RuntimeOrigin $RuntimeOrigin -ApprovedRuntime $ApprovedRuntime
    Require-Condition ([bool]$EmailAndPaymentsIsolated) 'Confirm email and payment isolation.'
    if ($Action -ceq 'CleanupStorage') { Require-Condition ([bool]$ReferencesVerified) 'Confirm read-only reference inspection.' }
    if ($Action -ceq 'CleanupAuth') { Require-Condition ([bool]$DatabaseCleanupVerified) 'Confirm verified database cleanup.' }

    $lock=[IO.File]::Open($lockFile,[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
    $http=$null
    try {
        $manifest=ConvertFrom-Json -InputObject ([IO.File]::ReadAllText($manifestFile))
        Assert-FixtureManifest $manifest
        Require-Condition ($manifest.runtimeOrigin -ceq $RuntimeOrigin) 'Runtime differs from the fixture ledger.'
        if ($Action -cin @('CleanupStorage','CleanupAuth')) { Assert-CapabilitiesExpired }
        $serviceKey=Read-Secret 'Legacy service-role JWT for the approved project'
        Assert-LegacyServiceRole $serviceKey
        $publicKey=$null
        $actorTokens=@{}
        if ($Action -cnotin @('CleanupStorage','CleanupAuth')) {
            $publicKey=Read-Secret 'Supabase public API key'
            Assert-PublicKey $publicKey
            foreach ($actor in $script:Actors) { $actorTokens[$actor]=Read-Secret "Access token for synthetic $actor" }
            Require-Condition (@($actorTokens.Values | Where-Object { $_ -and $_ -cne $serviceKey } | Select-Object -Unique).Count -eq 3) 'Three distinct synthetic sessions are required.'
        }
        Add-Type -AssemblyName System.Net.Http
        $handler=[Net.Http.HttpClientHandler]::new()
        $handler.AllowAutoRedirect=$false
        $handler.UseCookies=$false
        $http=[Net.Http.HttpClient]::new($handler)
        $http.Timeout=[TimeSpan]::FromSeconds(90)
        $adminProjectUrl="$RuntimeOrigin/api/admin/projects/$($manifest.projectId)"
        $docsUrl="$RuntimeOrigin/api/projects/$($manifest.projectId)/documents"

        switch ($Action) {
            'Prepare' { Invoke-Prepare }
            'Run' { Invoke-Run }
            'VerifyGranted' { Invoke-GrantCheck }
            'VerifyRevoked' { Invoke-GrantCheck -Revoked }
            'CleanupStorage' { Invoke-CleanupStorage }
            'CleanupAuth' { Invoke-CleanupAuth }
        }
    } finally {
        if ($http) { $http.Dispose() }
        $lock.Dispose()
    }
}

function Invoke-GrantCheck([switch]$Revoked) {
    $required=if ($Revoked) { 'granted' } else { 'ran' }
    Require-Condition ($manifest.phase -ceq $required) 'Grant phase is out of order.'
    Assert-AppControls
    $doc=Get-Document restricted
    if ($Revoked) {
        Assert-DocDenied '07.revoked' owner $doc 404 'DOCUMENT_NOT_FOUND'
        Write-Evidence '15.new-request' 'PASS' 404
        Write-Evidence '15.in-flight-race' (Get-CaseOutcome)
        $manifest.phase='revoked'
    } else {
        $r=Read-Document owner $doc
        Require-Condition ((Get-BinarySha256 $r.Bytes) -ceq (Get-BinarySha256 (Get-FixtureBytes restricted))) 'Granted download bytes differ.'
        Write-Evidence '07.granted' 'PASS' 200
        $manifest.phase='granted'
    }
    Save-Manifest
}

if ($MyInvocation.InvocationName -ne '.') {
    try { Invoke-IntegrationMain }
    catch {
        [Console]::Error.WriteLine('Integration action stopped. Review redacted evidence and reconcile the fixture ledger before any retry.')
        exit 1
    }
}
