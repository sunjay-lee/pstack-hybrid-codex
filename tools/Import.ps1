#requires -Version 7.5
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$VendorDir,
    [Parameter(Mandatory)][string]$Destination,
    [string]$LockFile = (Join-Path $PSScriptRoot 'sources.lock.json')
)
$outPath = [IO.Path]::GetFullPath($Destination, $PWD.Path)
if (Test-Path -LiteralPath $outPath) { throw 'Choose a new empty destination path' }
$VendorDir = (Resolve-Path -LiteralPath $VendorDir).Path
. "$PSScriptRoot/Archive.ps1"
$lock = Get-Content -LiteralPath $LockFile -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable
if ($lock.format -ne 1 -or $lock.version -cnotmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$') { throw 'Invalid local release' }
if ($lock.A.repo -cne 'mnlauaa/Pstack-Codex' -or $lock.B.repo -cne 'pattaraprach/pstack' -or
    $lock.A.commit -cnotmatch '^[0-9a-f]{40}$' -or $lock.B.commit -cnotmatch '^[0-9a-f]{40}$' -or
    $lock.A.archive_sha256 -cnotmatch '^[0-9a-f]{64}$') { throw 'Review immutable pins' }
$files = Read-CheckedZip "$VendorDir/A.zip" $lock.A.commit $lock.A.archive_sha256
$originalCount = $files.Count
$manifest = $Utf8.GetString($files['plugin.json'].data) | ConvertFrom-Json -AsHashtable
$upstream = $Utf8.GetString($files['UPSTREAM.json'].data) | ConvertFrom-Json -AsHashtable -Depth 80
if ($manifest.name -cne 'pstack-codex' -or $manifest.version -cne $lock.A.version -or
    $manifest.'$schema' -cne 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json' -or
    $manifest.license -cne 'MIT' -or $upstream.commit -cne $lock.A.cursor_pstack_commit -or
    $upstream.local_version -cne $lock.A.version -or !$files.ContainsKey('LICENSE')) { throw 'A manifest drift' }
if (@($manifest.Keys | Where-Object { $_ -cnotin '$schema','name','version','description','author','license','keywords' }).Count) {
    throw 'New A manifest field. Review capabilities first.'
}
if (!$files.ContainsKey('.agents/plugins/marketplace.json')) { throw 'Review changed upstream layout' }
$files.Remove('.agents/plugins/marketplace.json')
foreach ($name in $files.Keys) {
    if ($name -match '^(\.agents/|\.claude-plugin/|\.codex-plugin/|hooks/|\.?mcp\.json$|\.?app\.json$|\.env($|\.)|auth\.json$|config\.toml$|HYBRID\.json$)') {
        throw "Unexpected plugin component $name"
    }
}
$names = @($files.Keys | ForEach-Object { if ($_ -cmatch '^skills/([a-z0-9-]+)/SKILL\.md$') { $Matches[1] } } | Sort-Object -CaseSensitive)
if ($names.Count -ne $lock.skills.Count -or (Compare-Object $names $lock.skills -CaseSensitive) -or
    @($files.Keys -match '^skills/[^/]+/SKILL\.md$').Count -ne $names.Count -or
    @($files.Keys -match '^skills/[^/]+/agents/openai\.yaml$').Count -ne $names.Count) { throw 'Review skill inventory change' }
$flips = 0
foreach ($name in $names) {
    $skill = $files["skills/$name/SKILL.md"].data
    if ($skill.Length -gt 8000 -or $Utf8.GetString($skill) -cnotmatch "\A---\nname: $name\ndescription: [^\r\n]+(?:\n +[^\r\n]+)*\n---\n") {
        throw "Check entry size/frontmatter for $name"
    }
    # Accept only the audited two-field YAML subset. Let Codex parse the final catalog in QA.
    $p = "skills/$name/agents/openai.yaml"
    $policy = $Utf8.GetString($files[$p].data)
    if ($policy -cnotmatch '\Apolicy:\n  allow_implicit_invocation: (false|true)\n?\z') { throw "Review YAML for $name" }
    if ($Matches[1] -eq 'false') { $flips++ }
    $files[$p].data = $Utf8.GetBytes($policy.Replace('invocation: false','invocation: true'))
}
$map = [ordered]@{
    'hooks/codex-hooks.json' = 'hooks/hooks.json'
    'hooks/session-start.ps1' = 'hooks/session-start.ps1'
    'hooks/session-start-context.md' = 'hooks/session-start-context.md'
    'hooks/session-start.sh' = 'hooks/session-start.sh'
    'skills/setup-pstack/scripts/read-sheet.sh' = 'skills/setup-pstack/scripts/read-sheet.sh'
    'LICENSE' = 'hooks/LICENSE'
}
if (Compare-Object @($map.Keys) @($lock.B.files.Keys) -CaseSensitive) { throw 'Review Hook inputs' }
foreach ($src in $map.Keys) {
    $dst = $map[$src]
    if ($files.ContainsKey($dst)) { throw "Overlay collision $dst" }
    $bytes = [IO.File]::ReadAllBytes("$VendorDir/B/$src")
    if ((Get-ByteHash $bytes) -cne $lock.B.files[$src]) { throw "B SHA-256 mismatch $src" }
    if ($src -eq 'hooks/session-start-context.md') {
        $context = $Utf8.GetString($bytes).Replace('pstack:','pstack-codex:')
        foreach ($s in 'poteto-mode','tdd','architect','how','why','arena','interrogate') {
            if (!$context.Contains("pstack-codex:$s") -or $s -cnotin $names) { throw "Review router target $s" }
        }
        if ($context.Contains('pstack:') -or !$context.Contains('User instructions') -or !$context.Contains('superpowers')) {
            throw 'Review routing precedence and scope'
        }
        $bytes = $Utf8.GetBytes($context)
    }
    $files[$dst] = @{data=$bytes; exec=$dst.EndsWith('.sh')}
}
$declaration = $Utf8.GetString($files['hooks/hooks.json'].data) | ConvertFrom-Json -AsHashtable
$hook = $declaration.hooks.SessionStart
if ($declaration.Count -ne 1 -or $declaration.hooks.Count -ne 1 -or $hook.Count -ne 1 -or $hook[0].hooks.Count -ne 1 -or
    $hook[0].matcher -cne 'startup|resume|clear|compact' -or $hook[0].hooks[0].type -cne 'command' -or
    $hook[0].hooks[0].commandWindows -cne 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${CLAUDE_PLUGIN_ROOT}/hooks/session-start.ps1"' -or
    $hook[0].hooks[0].command -cne '"${CLAUDE_PLUGIN_ROOT}/hooks/session-start.sh" codex') { throw 'Review changed hook command or events' }
$manifest.version = $lock.version
$manifest.extensions = @{'com.openai' = @{hooks='./hooks/hooks.json'}}
$manifest.description = 'Engineering workflows for Codex with a reviewable SessionStart routing hook.'
$manifest.author = @{name='Pstack Hybrid community maintainers'}
$manifest.extensions.'com.openai'.interface = @{
    displayName='Pstack Hybrid for Codex'
    shortDescription='Engineering skills and optional automatic routing'
}
$files['plugin.json'].data = $Utf8.GetBytes((ConvertTo-CanonicalJson $manifest))
$files['README.md'].data = [IO.File]::ReadAllBytes("$PSScriptRoot/plugin-readme.md.in")

# Keep runtime dependencies and the linked text guide. Raw logs, art, upstream
# installation instructions and unrelated repository files stay outside the package.
foreach ($name in @($files.Keys)) {
    if ($name -cmatch '^docs/guide/[^/]+\.md$') {
        $text = $Utf8.GetString($files[$name].data)
        $text = $text -creplace '(?m)^!\[[^\n]*\]\(\./images/[^\n]+\)\r?\n',''
        $files[$name].data = $Utf8.GetBytes($text)
    } elseif ($name -cnotmatch '^(skills/|agents/|automations/benny/|hooks/|LICENSE$|README\.md$|SKILL\.md$|plugin\.json$)') {
        $files.Remove($name)
    }
}
[IO.Directory]::CreateDirectory($outPath) | Out-Null
foreach ($name in $files.Keys) {
    Assert-SafeName $name
    $path = Join-Path $outPath $name
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($path)) | Out-Null
    [IO.File]::WriteAllBytes($path,$files[$name].data)
    if (!$IsWindows -and $files[$name].exec) { [IO.File]::SetUnixFileMode($path,[IO.UnixFileMode]493) }
}
[PSCustomObject]@{plugin=$outPath; version=$lock.version; files=$files.Count; skills=$names.Count; hooks=1}
