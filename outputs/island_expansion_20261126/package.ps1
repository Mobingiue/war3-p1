$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$tool=Join-Path $root '工具/w3x2lni'
$map=Join-Path $root 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'
$candidate=Join-Path $PSScriptRoot 'candidate.w3x'
Copy-Item -LiteralPath $map -Destination $candidate -Force
$entries=@('war3map.w3e','war3map.wpm','war3map.shd','war3map.w3i','war3map.mmp','war3mapMap.blp','war3mapPreview.tga')
Push-Location $tool
try {
 foreach($entry in $entries){
  $source=Join-Path $PSScriptRoot ('new_'+$entry)
  $log=Join-Path $PSScriptRoot ('put_'+$entry+'.log')
  & './w2l.exe' putfile $candidate $entry $source $log
  if($LASTEXITCODE -ne 0){throw "putfile failed: $entry"}
  $readback=Join-Path $PSScriptRoot ('readback_'+$entry)
  & './w2l.exe' mpqget $candidate $entry $readback
  if($LASTEXITCODE -ne 0 -or -not(Test-Path -LiteralPath $readback)){throw "readback failed: $entry"}
  if((Get-FileHash -LiteralPath $readback -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash){throw "readback mismatch: $entry"}
 }
} finally {Pop-Location}
Write-Output "PACKAGED $candidate"
