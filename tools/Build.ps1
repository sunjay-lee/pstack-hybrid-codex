#requires -Version 7.5
[CmdletBinding()]
param([string]$OutDir = (Join-Path $PSScriptRoot '../dist'))
. "$PSScriptRoot/Archive.ps1"
$root = (Resolve-Path -LiteralPath "$PSScriptRoot/..").Path
$pin = Get-Content -Raw -LiteralPath "$PSScriptRoot/sources.lock.json" | ConvertFrom-Json
$destination = [IO.Path]::GetFullPath($OutDir,$PWD.Path)
if (Test-Path -LiteralPath $destination) { throw 'Build into a new directory' }
node "$root/tests/validate.mjs"
if ($LASTEXITCODE) { throw 'Validation failed' }

# Package only the Git index. Ignore local logs, temporary files, and untracked content.
$paths = @('.agents/plugins/marketplace.json','plugins/pstack-codex','LICENSE',
           'THIRD_PARTY_NOTICES.md','docs/offline.md','tools/sources.lock.json')
$entries = @(git -C $root -c core.quotepath=false ls-files --stage -- @paths)
if ($LASTEXITCODE -or !$entries.Count) { throw 'A Git checkout with tracked plugin sources is required' }
$files = @{}
foreach ($entry in $entries) {
    if ($entry -cnotmatch '^(100644|100755) ([a-f0-9]{40}|[a-f0-9]{64}) 0\t(.+)$') { throw "Unexpected Git entry: $entry" }
    $exec = $Matches[1] -eq '100755'
    $oid = $Matches[2]
    $name = $Matches[3]
    Assert-SafeName $name
    $path = Join-Path $root $name
    if ((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Link: $name" }
    $data = [IO.File]::ReadAllBytes($path)
    $header = [Text.Encoding]::ASCII.GetBytes("blob $($data.Length)`0")
    $algorithm = if ($oid.Length -eq 40) { 'SHA1' } else { 'SHA256' }
    $hasher = [Security.Cryptography.IncrementalHash]::CreateHash($algorithm)
    try {
        $hasher.AppendData($header)
        $hasher.AppendData($data)
        if ([Convert]::ToHexString($hasher.GetHashAndReset()) -ne $oid) { throw "Stage changes before building: $name" }
    } finally { $hasher.Dispose() }
    if ($name -eq 'docs/offline.md') { $name='README.md' }
    $files[$name] = @{data=$data;exec=$exec}
}
foreach ($name in '.agents/plugins/marketplace.json','LICENSE','THIRD_PARTY_NOTICES.md','README.md',
                'plugins/pstack-codex/plugin.json','plugins/pstack-codex/LICENSE','plugins/pstack-codex/hooks/LICENSE','tools/sources.lock.json') {
    if (!$files.ContainsKey($name)) { throw "Missing $name" }
}
if (!$files['plugins/pstack-codex/hooks/session-start.sh'].exec) { throw 'Unix hook must be executable in Git' }
$tracked = @($files.Keys | Where-Object { $_.StartsWith('plugins/pstack-codex/') }).Count
if ($tracked -ne @(Get-ChildItem -LiteralPath "$root/plugins/pstack-codex" -Force -File -Recurse).Count) {
    throw 'Unexpected untracked files in the installable plugin'
}
[IO.Directory]::CreateDirectory($destination) | Out-Null
$name = "pstack-hybrid-$($pin.version).zip"
$archive = Join-Path $destination $name
Write-FixedZip $files $archive
$sha = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText("$destination/SHA256SUMS.txt","$sha  $name`n",$Utf8)
[PSCustomObject]@{archive=$archive;version=$pin.version;files=$files.Count;sha256=$sha}
