#requires -Version 7.5
[CmdletBinding()]
param([string]$Directory = (Join-Path $PSScriptRoot '..'))
# Windows-only discovery test. This does not approve hooks or send a model request.
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
if (!$IsWindows) { throw 'This CLI regression test is for Windows only' }
$cli = (Get-Command codex.exe -CommandType Application | Select-Object -First 1).Source
$root = [IO.Directory]::CreateTempSubdirectory('psh-catalog-').FullName
$profilePath = Join-Path $root 'profile'
$testHome = Join-Path $root 'home'
$project = Join-Path $root 'probe'
$marketPath = (Resolve-Path -LiteralPath $Directory).Path
$envMap = @{
    CODEX_HOME=$testHome; CODEX_SQLITE_HOME="$root\db"; USERPROFILE=$profilePath; HOME=$profilePath
    HOMEDRIVE=$profilePath.Substring(0,2); HOMEPATH=$profilePath.Substring(2)
    APPDATA="$profilePath\AppData\Roaming"; LOCALAPPDATA="$profilePath\AppData\Local"
    TMP="$root\tmp"; TEMP="$root\tmp"; TMPDIR="$root\tmp"; NO_COLOR='1'
    GIT_TERMINAL_PROMPT='0'; GIT_CONFIG_GLOBAL="$profilePath\.gitconfig"; OPENAI_BASE_URL='http://127.0.0.1:1/v1'
    HTTP_PROXY='http://127.0.0.1:1'; HTTPS_PROXY='http://127.0.0.1:1'; ALL_PROXY='http://127.0.0.1:1'
}
function Invoke-DiscoveryCLI([string[]]$CliArgs) {
    $psi = [Diagnostics.ProcessStartInfo]::new($cli)
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.WorkingDirectory = $project
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [Text.Encoding]::UTF8
    $psi.Environment.Clear()
    foreach ($key in 'SystemRoot','WINDIR','SystemDrive','ComSpec','OS','COMPUTERNAME','PROCESSOR_ARCHITECTURE',
             'NUMBER_OF_PROCESSORS','ProgramFiles','ProgramFiles(x86)','ProgramData','ProgramW6432','Path','PATHEXT','PSModulePath') {
        $value=[Environment]::GetEnvironmentVariable($key)
        if ($value) { $psi.Environment[$key]=$value }
    }
    foreach ($key in $envMap.Keys) { $psi.Environment[$key]=$envMap[$key] }
    $flags=@('-c','windows.sandbox="unelevated"','--disable','apps','--disable','remote_plugin','--disable','multi_agent',
        '-c','check_for_update_on_startup=false','-c','analytics.enabled=false','-c','web_search="disabled"',
        '-c','features.omit_skill_descriptions=false')
    foreach ($arg in ($flags+$CliArgs)) { $psi.ArgumentList.Add($arg) }
    $child=[Diagnostics.Process]::Start($psi)
    try {
        $stdout=$child.StandardOutput.ReadToEndAsync()
        $stderr=$child.StandardError.ReadToEndAsync()
        if (!$child.WaitForExit(45000)) { $child.Kill($true); throw 'CLI timeout' }
        if ($child.ExitCode -ne 0) { throw $stderr.Result }
        $stdout.Result | ConvertFrom-Json -Depth 100
    } finally { $child.Dispose() }
}
try {
    foreach ($d in $profilePath,$project,$testHome,$envMap.TMP,$envMap.CODEX_SQLITE_HOME) {
        [IO.Directory]::CreateDirectory($d) | Out-Null
    }
    $source = Join-Path $marketPath 'plugins/pstack-codex'
    $expected = (Get-Content -Raw -LiteralPath "$PSScriptRoot/sources.lock.json" | ConvertFrom-Json)
    $meta = Get-Content -LiteralPath "$source/plugin.json" -Raw | ConvertFrom-Json
    if ($meta.version -cne $expected.version) { throw 'Check version against sources.lock.json' }
    $m = Invoke-DiscoveryCLI @('plugin','marketplace','add',$marketPath,'--json')
    if ($m.marketplaceName -cne 'pstack-hybrid') { throw 'Wrong marketplace' }
    $p = Invoke-DiscoveryCLI @('plugin','add','pstack-codex@pstack-hybrid','--json')
    if (![IO.Path]::GetFullPath($p.installedPath).StartsWith("$testHome\",[StringComparison]::OrdinalIgnoreCase)) { throw 'Unexpected test home' }
    $all = @(Get-ChildItem -LiteralPath $p.installedPath -Recurse -Force -File)
    if ($all.Count -ne @(Get-ChildItem -LiteralPath $source -File -Force -Recurse).Count) { throw 'Cache file count changed' }
    foreach ($item in $all) {
        $rel = [IO.Path]::GetRelativePath($p.installedPath,$item.FullName)
        if ((Get-FileHash -LiteralPath $item.FullName).Hash -ne (Get-FileHash -LiteralPath (Join-Path $source $rel)).Hash) {
            throw "Cache drift $rel"
        }
    }
    $frames = Invoke-DiscoveryCLI @('debug','prompt-input')
    $names = @(foreach ($frame in $frames) {
        if (!$frame.PSObject.Properties['content']) { continue }
        foreach ($part in $frame.content) {
            if ($part.PSObject.Properties['text'] -and $part.text.StartsWith('<skills_instructions>')) {
                foreach ($line in $part.text.Split("`n")) {
                    if ($line -cmatch '^- pstack-codex:([^:]+): .+ \(file: .+/SKILL\.md\)') { $Matches[1] }
                }
            }
        }
    })
    if (!$names.Count -or (Compare-Object $expected.skills $names -CaseSensitive)) { throw 'Unexpected names or missing descriptions' }
    if (Test-Path -LiteralPath "$testHome/auth.json") { throw 'Unexpected credentials' }
    [PSCustomObject]@{version=$meta.version;files=$all.Count;skillsWithDescriptions=$names.Count;hookTrustedByTest=$false;modelCalls=0}
} finally {
    $path = [IO.Path]::GetFullPath($root)
    $parent = [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath([IO.Path]::GetTempPath()))
    if ([IO.Path]::GetDirectoryName($path) -ceq $parent -and [IO.Path]::GetFileName($path) -cmatch '^psh-catalog-[a-zA-Z0-9._-]+$' -and
        !((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -and
        !(Get-ChildItem -LiteralPath $path -Recurse -Force -Attributes ReparsePoint | Select-Object -First 1)) {
        Remove-Item -LiteralPath $path -Recurse -Force
    } else { Write-Warning "Unexpected path or link. Left test files at $root" }
}
