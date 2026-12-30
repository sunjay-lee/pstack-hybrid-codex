#requires -Version 7.5
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$Utf8 = [Text.UTF8Encoding]::new($false, $true)

function Get-ByteHash([byte[]]$Bytes) {
    [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($Bytes)).ToLowerInvariant()
}

function ConvertTo-CanonicalJson($Value) {
    ($Value | ConvertTo-Json -Depth 20).Replace("`r`n","`n") + "`n"
}

function Assert-SafeName([string]$Name) {
    if (!$Name -or $Name.Length -gt 240 -or $Name -match '[\\:\x00-\x1f*?"<>|]') { throw "Invalid path $Name" }
    foreach ($p in $Name.Split('/')) {
        if (!$p -or $p -match '[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)|^(\.git|\.codex|\.aws)$') {
            throw "Unsafe component in $Name"
        }
    }
}

# Never extract upstream archives to the filesystem. Reject path aliases, links and large inputs.
function Read-CheckedZip([string]$File, [string]$Commit = '', [string]$Sha256 = '') {
    $stream = [IO.File]::OpenRead($File)
    try {
        if ($stream.Length -gt 64MB) { throw 'Compressed archive exceeds 64 MiB' }
        if ($Sha256) {
            $actual = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($stream))
            if ($actual -ne $Sha256) { throw 'Archive SHA-256 mismatch' }
            $stream.Position = 0
        }
        $zip = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Read, $true)
        try {
            $prefix = ''
            if ($Commit) {
                if ($Commit -cnotmatch '^[0-9a-f]{40}$' -or $zip.Comment -cne $Commit) { throw 'Unexpected A commit' }
                $prefix = "Pstack-Codex-$Commit/"
            }
            if (!$zip.Entries.Count -or $zip.Entries.Count -gt 3500) { throw 'Unexpected entry count' }
            $files = @{}
            $seen = @{}
            $total = 0L
            foreach ($e in $zip.Entries) {
                if (!$e.FullName.StartsWith($prefix, [StringComparison]::Ordinal)) { throw 'Unexpected ZIP root' }
                $name = $e.FullName.Substring($prefix.Length)
                if (!$name) { continue }
                $dir = $name.EndsWith('/')
                if ($dir) { $name = $name.Substring(0,$name.Length-1) }
                Assert-SafeName $name
                $kind = ($e.ExternalAttributes -shr 16) -band 0xf000
                if ($seen.ContainsKey($name) -or ($kind -notin 0,0x4000,0x8000) -or ($e.ExternalAttributes -band 1024)) {
                    throw "Duplicate path or non-regular entry $name"
                }
                $seen[$name] = $true
                if ($dir) { continue }
                $total += $e.Length
                if ($total -gt 80MB -or $e.Length -gt 24MB) { throw "Input size limit exceeded at $name" }
                $bytes = [byte[]]::new($e.Length)
                $inputStream = $e.Open()
                try {
                    $inputStream.ReadExactly($bytes,0,$bytes.Length)
                    if ($inputStream.ReadByte() -ne -1) { throw "Invalid size at $name" }
                } finally { $inputStream.Dispose() }
                $files[$name] = @{data=$bytes; exec=[bool](($e.ExternalAttributes -shr 16) -band 73)}
            }
            foreach ($name in $files.Keys) {
                $ancestor = $name
                while ($ancestor.Contains('/')) {
                    $ancestor = $ancestor.Substring(0,$ancestor.LastIndexOf('/'))
                    if ($files.ContainsKey($ancestor)) { throw "Path conflict at $ancestor" }
                }
            }
            return $files
        } finally { $zip.Dispose() }
    } finally { $stream.Dispose() }
}

function Write-FixedZip([hashtable]$Files, [string]$Destination) {
    $names = [string[]]$Files.Keys
    [Array]::Sort($names,[StringComparer]::Ordinal)
    $memory = [IO.MemoryStream]::new()
    try {
        $zip = [IO.Compression.ZipArchive]::new($memory,[IO.Compression.ZipArchiveMode]::Create,$true)
        try {
            foreach ($name in $names) {
                Assert-SafeName $name
                $entry = $zip.CreateEntry($name,[IO.Compression.CompressionLevel]::Optimal)
                $entry.LastWriteTime = [DateTimeOffset]::new(2000,1,1,0,0,0,[TimeSpan]::Zero)
                $entry.ExternalAttributes = if ($Files[$name].exec) { 0x81ed0000 } else { 0x81a40000 }
                $outputStream = $entry.Open()
                try { $outputStream.Write($Files[$name].data) } finally { $outputStream.Dispose() }
            }
        } finally { $zip.Dispose() }
        $outFile = [IO.File]::Open($Destination,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
        try { $memory.WriteTo($outFile) } finally { $outFile.Dispose() }
    } finally { $memory.Dispose() }
}
