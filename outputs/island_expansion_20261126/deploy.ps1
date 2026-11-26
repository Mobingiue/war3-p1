$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$working=Join-Path $root 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'
$release=Join-Path $root '侏罗纪公园-始祖复苏.w3x'
$candidate=Join-Path $PSScriptRoot 'candidate.w3x'
$expected='DE9F6EA14B5754D011D21B64F5F77385F3B92EDAC58C2CBD6C0DBEE8AF23A696'
foreach($file in @($working,$release)){
 if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $expected){throw "Map changed since analysis: $file"}
}
$newHash=(Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash
Copy-Item -LiteralPath $candidate -Destination $working -Force
Copy-Item -LiteralPath $candidate -Destination $release -Force
foreach($file in @($working,$release)){
 if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $newHash){throw "Published map hash mismatch: $file"}
}
Write-Output "PUBLISHED SHA256=$newHash"
