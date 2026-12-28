[CmdletBinding()]
param(
    [string]$PostgresBin,
    [ValidateSet(17,18)][int]$ExpectedMajor = 18
)
$ErrorActionPreference = 'Stop'
$bin = if ($PostgresBin) { (Resolve-Path -LiteralPath $PostgresBin).Path } else { Split-Path (Get-Command postgres.exe).Source }
$serverVersion = & (Join-Path $bin postgres.exe) --version
if ($LASTEXITCODE -or $serverVersion -notmatch "\b$ExpectedMajor\.") { throw "PostgreSQL $ExpectedMajor binaries are required." }
$psql = Join-Path $bin psql.exe
$control = Join-Path $bin pg_ctl.exe
$workspace = Split-Path $PSScriptRoot
$cluster = Join-Path ([IO.Path]::GetTempPath()) ('algotech-payment-' + [guid]::NewGuid())
$port = Get-Random -Minimum 49152 -Maximum 65000
$dbArgs = @('-X', '-h', '127.0.0.1', '-p', "$port", '-U', 'fixture_owner', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1')
$started = $false
function Invoke-LocalSql([string]$Sql) {
    $output = & $psql @dbArgs -A -t -c $Sql
    if ($LASTEXITCODE) { throw 'Local payment SQL failed.' }
    $output
}
try {
    & (Join-Path $bin initdb.exe) -D $cluster -U fixture_owner -A trust --no-locale -E UTF8
    if ($LASTEXITCODE) { throw 'Could not initialize disposable local PostgreSQL.' }
    & $control -D $cluster -l (Join-Path $cluster server.log) -o "-h 127.0.0.1 -p $port" -w start
    if ($LASTEXITCODE) { throw 'Could not start disposable local PostgreSQL.' }
    $started = $true
    Invoke-LocalSql @'
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
CREATE SCHEMA storage;
CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$ SELECT string_to_array($1, '/') $$;
'@
    Get-ChildItem (Join-Path $workspace 'supabase/migrations') -Filter '*.sql' | Sort-Object Name | ForEach-Object {
        & $psql @dbArgs -q -f $_.FullName
        if ($LASTEXITCODE) { throw "Migration failed locally: $($_.Name)" }
    }
    & $psql @dbArgs -q -f (Join-Path $PSScriptRoot paymentRecoveryRollback.sql)
    if ($LASTEXITCODE) { throw 'Recovery rollback fixture failed.' }
    & $psql @dbArgs -q -f (Join-Path $PSScriptRoot messageDeliveryRollback.sql)
    if ($LASTEXITCODE) { throw 'Message rollback fixture failed.' }
    & $psql @dbArgs -q -f (Join-Path $PSScriptRoot proposalCreationRollback.sql)
    if ($LASTEXITCODE) { throw 'Proposal, invoice or project rollback fixture failed.' }
    & $psql @dbArgs -q -f (Join-Path $PSScriptRoot enquiryPersistence.sql)
    if ($LASTEXITCODE) { throw 'Enquiry persistence fixture failed.' }
    & $psql @dbArgs -q -f (Join-Path $PSScriptRoot draftInvoiceVisibility.sql)
    if ($LASTEXITCODE) { throw 'Draft invoice visibility fixture failed.' }
    & $psql @dbArgs -q -f (Join-Path $PSScriptRoot documentVersionDelivery.sql)
    if ($LASTEXITCODE) { throw 'Document version fixture failed.' }
    & $psql @dbArgs -q -f (Join-Path $PSScriptRoot projectWorkPlan.sql)
    if ($LASTEXITCODE) { throw 'Project work plan fixture failed.' }

    $actor = '97ab8288-51db-4afd-9847-d9badbf5fc8e'
    $invoice = '01711e01-0cbc-4593-9c54-ac3d94090ee3'
    Invoke-LocalSql "INSERT INTO auth.users(id,email) VALUES ('$actor','payment-fixture@example.invalid'); INSERT INTO public.invoices(id,invoice_number,client_id,created_by,subtotal_minor,total_minor,due_date) VALUES ('$invoice','FIX-CONCURRENCY','$actor','$actor',1000,1000,current_date);"
    $first = Start-Job -ArgumentList $psql,$port,$invoice,$actor -ScriptBlock {
        param($client,$localPort,$invoiceId,$actorId)
        & $client -X -h 127.0.0.1 -p $localPort -U fixture_owner -d postgres -v ON_ERROR_STOP=1 -A -t -c "BEGIN; SELECT public.reserve_razorpay_order('$invoiceId','$actorId',1000)->>'code'; SELECT pg_sleep(15); COMMIT;"
        if ($LASTEXITCODE) { throw 'First reservation session failed.' }
    }
    try {
        $deadline = (Get-Date).AddSeconds(12)
        do {
            $holding = Invoke-LocalSql "SELECT count(*) FROM pg_stat_activity WHERE wait_event='PgSleep' AND query LIKE '%reserve_razorpay_order%';"
            if ($holding -eq '1') { break }
            if ($first.State -in 'Failed','Completed' -or (Get-Date) -ge $deadline) { throw 'First reservation never held the row lock.' }
            Start-Sleep -Milliseconds 100
        } while ($true)
        $second = Invoke-LocalSql "SET statement_timeout='25s'; SELECT public.reserve_razorpay_order('$invoice','$actor',1000)->>'code';"
        $firstResult = Receive-Job $first -Wait
        if ($first.State -ne 'Completed' -or 'RESERVED' -notin $firstResult -or 'BUSY' -notin $second) {
            throw 'Concurrent reservations did not return RESERVED and BUSY.'
        }
        if ((Invoke-LocalSql "SELECT count(*) FROM public.payments WHERE invoice_id='$invoice';") -ne '1') {
            throw 'Expected exactly one durable reservation.'
        }
    } finally {
        Remove-Job $first -Force
    }
    Write-Output 'Local payment rollback and concurrent reservation checks passed.'
} finally {
    if ($started) { & $control -D $cluster -m fast -w stop }
    Write-Output "Disposable PostgreSQL files retained for inspection at $cluster"
}
