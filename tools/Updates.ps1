#requires -Version 7.5
[CmdletBinding()]
param(
    [ValidateSet('Check','Fetch','Stage')][string]$Action='Check',
    [ValidatePattern('^[0-9a-f]{40}$')][string]$ACommit,
    [ValidatePattern('^[0-9a-f]{40}$')][string]$BCommit,
    [ValidatePattern('^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$')][string]$NextVersion,
    [string]$Directory,
    [string]$VendorDir,
    [switch]$Refetch
)
. "$PSScriptRoot/Archive.ps1"
$pin = Get-Content -LiteralPath "$PSScriptRoot/sources.lock.json" -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable
if ($pin.A.repo -cne 'mnlauaa/Pstack-Codex' -or $pin.B.repo -cne 'pattaraprach/pstack') { throw 'Unexpected repositories' }
function Get-PublicHead([string]$Repo) {
    # Read the Git server's public refs advertisement, independent of REST API rate limits.
    try {
        $reply = Invoke-WebRequest -Uri "https://github.com/$Repo.git/info/refs?service=git-upload-pack" -Headers @{'Git-Protocol'='version=0'} -MaximumRedirection 0 -TimeoutSec 30
        $text = if ($reply.Content -is [byte[]]) { [Text.Encoding]::ASCII.GetString($reply.Content) } else { $reply.Content }
        if ($text -cmatch '([0-9a-f]{40}) HEAD\x00') { return $Matches[1] }
    } catch { Write-Verbose "Public Git refs unavailable for $Repo" }
    return (Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/commits/HEAD" -MaximumRedirection 0 -TimeoutSec 30).sha
}
if ($Action -eq 'Check') {
    # No profile, token, writes, git fetch, remote build code or automatic updates.
    foreach ($side in 'A','B') {
        $repo = $pin[$side].repo
        $was = $pin[$side].commit
        $head = Get-PublicHead $repo
        if ($head -cnotmatch '^[0-9a-f]{40}$') { throw "No commit returned for $repo" }
        [PSCustomObject]@{source=$side; repository=$repo; locked=$was; head=$head; different=($was -cne $head)
            review="https://github.com/$repo/compare/$was...$head"}
    }
    return
}
if ($Action -eq 'Fetch') {
    if (!$Directory) { throw 'Fetch requires a fresh destination directory' }
    $dest = [IO.Path]::GetFullPath($Directory,$PWD.Path)
    if (Test-Path -LiteralPath $dest) { throw 'Use a fresh destination for verified upstream files' }
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    $archive = "$dest/A.zip"
    $commit = $pin.A.commit
    if ($commit -cnotmatch '^[0-9a-f]{40}$' -or $pin.B.commit -cnotmatch '^[0-9a-f]{40}$') { throw 'Invalid upstream commit' }
    Invoke-WebRequest -Uri "https://codeload.github.com/mnlauaa/Pstack-Codex/zip/$commit" -OutFile $archive -MaximumRedirection 0 -TimeoutSec 90
    $null = Read-CheckedZip $archive $commit $pin.A.archive_sha256
    foreach ($entry in $pin.B.files.Keys) {
        Assert-SafeName $entry
        $file = "$dest/B/$entry"
        [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($file)) | Out-Null
        Invoke-WebRequest -Uri "https://raw.githubusercontent.com/pattaraprach/pstack/$($pin.B.commit)/plugins/pstack/$entry" -OutFile $file -MaximumRedirection 0 -TimeoutSec 45
        if ((Get-ByteHash ([IO.File]::ReadAllBytes($file))) -cne $pin.B.files[$entry]) { throw "B hash mismatch $entry" }
    }
    return $dest
}
if (!$VendorDir) { throw 'Stage requires -VendorDir from a previous Fetch' }
$VendorDir = (Resolve-Path -LiteralPath $VendorDir).Path
if (!$Directory -or !$NextVersion -or [version]$NextVersion -le [version]$pin.version) {
    throw 'Stage requires a new directory and a higher local X.Y.Z version'
}
if (!$ACommit) { $ACommit=$pin.A.commit }
if (!$BCommit) { $BCommit=$pin.B.commit }
if ($ACommit -cnotmatch '^[0-9a-f]{40}$' -or $BCommit -cnotmatch '^[0-9a-f]{40}$') { throw 'Expected lowercase full Git commits' }
$dest = [IO.Path]::GetFullPath($Directory,$PWD.Path)
if (Test-Path -LiteralPath $dest) { throw 'Candidate destination already exists' }
$old = Read-CheckedZip "$VendorDir/A.zip" $pin.A.commit $pin.A.archive_sha256
$allow = @('hooks/session-start.ps1','hooks/codex-hooks.json','hooks/session-start-context.md',
           'hooks/session-start.sh','skills/setup-pstack/scripts/read-sheet.sh','LICENSE')
if (Compare-Object $allow @($pin.B.files.Keys) -CaseSensitive) { throw 'Review B file list first' }
foreach ($entry in $allow) {
    if ((Get-ByteHash ([IO.File]::ReadAllBytes("$VendorDir/B/$entry"))) -cne $pin.B.files[$entry]) {
        throw "Corrupt original B file $entry"
    }
}
[IO.Directory]::CreateDirectory("$dest/vendor/B") | Out-Null
$proposal = (ConvertTo-CanonicalJson $pin) | ConvertFrom-Json -AsHashtable
$proposal.version = $NextVersion
$proposal.A.commit = $ACommit
$proposal.B.commit = $BCommit
$archive = "$dest/vendor/A.zip"
if ($Refetch -or $ACommit -cne $pin.A.commit) {
    Invoke-WebRequest -Uri "https://codeload.github.com/mnlauaa/Pstack-Codex/zip/$ACommit" -OutFile $archive -MaximumRedirection 0 -TimeoutSec 90
} else {
    [IO.File]::Copy("$VendorDir/A.zip",$archive)
}
$proposal.A.archive_sha256 = (Get-FileHash -LiteralPath $archive).Hash.ToLowerInvariant()
$new = Read-CheckedZip $archive $ACommit $proposal.A.archive_sha256
$proposal.A.version = ($Utf8.GetString($new['plugin.json'].data) | ConvertFrom-Json).version
$proposal.A.cursor_pstack_commit = ($Utf8.GetString($new['UPSTREAM.json'].data) | ConvertFrom-Json -Depth 80).commit
$proposal.skills = @($new.Keys | ForEach-Object { if ($_ -cmatch '^skills/([a-z0-9-]+)/SKILL\.md$') { $Matches[1] } } | Sort-Object -CaseSensitive)
$changes = [Collections.Generic.List[object]]::new()
function Add-ReviewChange($Source,$Name,$Before,$After) {
    if ($Before -cne $After) {
        $changes.Add([ordered]@{source=$Source;path=$Name;before=$Before;after=$After})
    }
}
foreach ($name in (@($old.Keys)+@($new.Keys) | Sort-Object -Unique -CaseSensitive)) {
    $before = if ($old.Keys -ccontains $name) { (Get-ByteHash $old[$name].data)+' exec='+$old[$name].exec }
    $after  = if ($new.Keys -ccontains $name) { (Get-ByteHash $new[$name].data)+' exec='+$new[$name].exec }
    Add-ReviewChange A $name $before $after
}
foreach ($entry in $allow) {
    $outFile = "$dest/vendor/B/$entry"
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($outFile)) | Out-Null
    if ($Refetch -or $BCommit -cne $pin.B.commit) {
        Invoke-WebRequest -Uri "https://raw.githubusercontent.com/pattaraprach/pstack/$BCommit/plugins/pstack/$entry" -OutFile $outFile -MaximumRedirection 0 -TimeoutSec 45
    } else {
        [IO.File]::Copy("$VendorDir/B/$entry",$outFile)
    }
    $sha = (Get-FileHash -LiteralPath $outFile).Hash.ToLowerInvariant()
    $proposal.B.files[$entry] = $sha
    Add-ReviewChange B $entry $pin.B.files[$entry] $sha
}
$report = [ordered]@{
    approved=$false; originalVersion=$pin.version; candidate=$NextVersion
    oldA=$pin.A; newA=$proposal.A; oldB=$pin.B.commit; newB=$BCommit
    addedSkills=@($proposal.skills | Where-Object {$_ -cnotin $pin.skills})
    removedSkills=@($pin.skills | Where-Object {$_ -cnotin $proposal.skills})
    changes=$changes.ToArray()
}
[IO.File]::WriteAllText("$dest/review.json",(ConvertTo-CanonicalJson $report),$Utf8)
[IO.File]::WriteAllText("$dest/sources.proposed.json",(ConvertTo-CanonicalJson $proposal),$Utf8)
[PSCustomObject]@{candidate=$dest;version=$NextVersion;changedFiles=$changes.Count;skills=$proposal.skills.Count;approved=$false}
