$ErrorActionPreference = 'Stop'
$taskDir = $PSScriptRoot
$rootDir = [IO.Path]::GetFullPath((Join-Path $taskDir '../..'))
$utf8 = New-Object Text.UTF8Encoding($false)
$baseline = [IO.File]::ReadAllText((Join-Path $taskDir 'baseline.json'), $utf8) | ConvertFrom-Json
$validation = [IO.File]::ReadAllText((Join-Path $taskDir 'package_validation.json'), $utf8) | ConvertFrom-Json
$testResult = [IO.File]::ReadAllText((Join-Path $taskDir 'verification.json'), $utf8) | ConvertFrom-Json
if (!$testResult.passed) { throw 'Object verification failed' }
if (!([IO.File]::ReadAllText((Join-Path $taskDir 'effective_check.txt')).StartsWith('PASS:'))) { throw 'Effective data check failed' }
$candidate = [IO.File]::ReadAllBytes((Join-Path $taskDir 'candidate.w3x'))
function Hash-Bytes([byte[]]$data) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($sha.ComputeHash($data)).Replace('-','').ToLowerInvariant() }
    finally { $sha.Dispose() }
}
if ((Hash-Bytes $candidate) -ne $validation.after) { throw 'Candidate changed after validation' }
$streams = @()
$originals = @()
try {
    foreach ($map in $baseline.maps) {
        $resolved = [IO.Path]::GetFullPath($map)
        if (!$resolved.StartsWith($rootDir + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Map is outside workspace' }
        $stream = [IO.File]::Open($resolved, 'Open', 'ReadWrite', 'None')
        $streams += $stream
        $data = New-Object byte[] ([int]$stream.Length)
        $pos = 0
        while ($pos -lt $data.Length) { $n = $stream.Read($data,$pos,$data.Length-$pos); if ($n -eq 0) { throw 'Unexpected EOF' }; $pos += $n }
        if ((Hash-Bytes $data) -ne $baseline.sha256) { throw 'Live map changed; refusing overwrite' }
        $originals += ,$data
    }
    try {
        foreach ($stream in $streams) {
            $stream.Position=0
            $stream.Write($candidate,0,$candidate.Length)
            $stream.SetLength($candidate.Length)
            $stream.Flush($true)
            $stream.Position=0
            $sha = [Security.Cryptography.SHA256]::Create()
            try { $result = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant() } finally { $sha.Dispose() }
            if ($result -ne $validation.after) { throw 'Installed map hash mismatch' }
        }
    } catch {
        for ($i=0; $i -lt $streams.Count; $i++) {
            $streams[$i].Position=0
            $streams[$i].Write($originals[$i],0,$originals[$i].Length)
            $streams[$i].SetLength($originals[$i].Length)
            $streams[$i].Flush($true)
        }
        throw
    }
} finally { foreach ($stream in $streams) { $stream.Dispose() } }
$report = @{maps=$baseline.maps; before=$baseline.sha256; after=$validation.after; bothMapsMatch=$true; exclusiveLocks=$true; inGameTested=$false}
[IO.File]::WriteAllText((Join-Path $taskDir 'deployment.json'), ($report | ConvertTo-Json -Depth 4), $utf8)
Write-Output ($report | ConvertTo-Json -Depth 4)
