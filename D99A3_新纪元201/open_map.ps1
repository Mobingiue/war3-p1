$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$mapDir = Get-ChildItem -Path $root -Directory | Where-Object { $_.Name -like '01_*' } | Select-Object -First 1
$map = Get-ChildItem -Path $mapDir.FullName -Filter *.w3x -File | Where-Object { $_.Name -notlike '_*' } | Select-Object -First 1
$ydwe = 'C:\Users\mobingiue\Desktop\Games\War3_1.27a\YDWE_1.32.13\YDWE_1.32.13\YDWE.1.exe'
if (-not $map) { Write-Host 'map not found'; exit 1 }
if (-not (Test-Path $ydwe)) { Write-Host 'YDWE launcher not found'; exit 1 }
Start-Process -FilePath $ydwe -WorkingDirectory (Split-Path -Parent $ydwe) -ArgumentList @('-loadfile', ('"' + $map.FullName + '"'))
Write-Host ('opening: ' + $map.FullName)
