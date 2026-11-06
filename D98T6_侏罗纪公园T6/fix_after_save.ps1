$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$mapDir = Get-ChildItem -Path $root -Directory | Where-Object { $_.Name -like '01_*' } | Select-Object -First 1
$map = Get-ChildItem -Path $mapDir.FullName -Filter *.w3x -File | Where-Object { $_.Name -notlike '_*' } | Select-Object -First 1
$j = Join-Path $mapDir.FullName 'war3map.j'
$tempDir = Get-ChildItem -Path $root -Directory | Where-Object { $_.Name -like '02_*' } | Select-Object -First 1
$w2l = Get-ChildItem -Path (Split-Path -Parent $root) -Recurse -Filter w2l.exe -File | Select-Object -First 1
$log = Join-Path $tempDir.FullName 'postsave_log.txt'
if (-not $map) { Write-Host 'map not found'; exit 1 }
if (-not (Test-Path $j)) { Write-Host 'war3map.j not found'; exit 1 }
if (-not $w2l) { Write-Host 'w2l.exe not found'; exit 1 }
Push-Location $w2l.DirectoryName
& $w2l.FullName postsave $map.FullName $j $log
Pop-Location
Get-Content $log
