$ErrorActionPreference='Stop'
$root=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$map=Join-Path $root 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'
$release=Join-Path $root '侏罗纪公园-始祖复苏.w3x'
$lock=Join-Path $root 'D98T6_侏罗纪公园T6/02_临时/.map_lock'
$tool=Join-Path $root '工具/w3x2lni'
$w2l=Join-Path $tool 'w2l.exe'
$lua=Join-Path $tool 'bin/w3x2lni-lua.exe'
$check=Join-Path $root '地图解码/scripts/check_jass_jpx.lua'
$ydwe='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe'
$compare=Join-Path $PSScriptRoot 'compare_maps.lua'
$manifest=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'manifest.json') -Encoding UTF8 -Raw | ConvertFrom-Json
function Hash($p){(Get-FileHash -LiteralPath $p -Algorithm MD5).Hash}
function Extract($p,$entry,$out){
 & $w2l mpqget $p $entry $out
 if($LASTEXITCODE -ne 0 -or -not(Test-Path -LiteralPath $out)){throw ('Extraction failed: '+$entry)}
}
function CheckJass($p,$log){
 $r=& $lua $check $p $freshLib
 $r | Set-Content -LiteralPath $log -Encoding UTF8
 $r | Write-Output
 if($LASTEXITCODE -ne 0 -or -not($r -match '^RESULT errors=0 warnings=2$')){throw 'JASS check failed'}
}
New-Item -ItemType Directory -Path $lock | Out-Null
$owner=Join-Path $lock 'owner.txt'
Set-Content -LiteralPath $owner -Value 'computer_breeding' -Encoding ASCII
Push-Location $tool
try{
 foreach($p in @($map,$release)){$h=[IO.File]::Open($p,'Open','ReadWrite','None');$h.Dispose()}
 $before=Hash $map;$releaseBefore=Hash $release
 if($before -ne '4E8B3E1FF3BBB83D553DD0ED3884728E' -or $releaseBefore -ne $before){throw 'Unexpected map version'}
 $backup=$map
 foreach($ext in @('j','w3u','w3q')){
  $fresh=Join-Path $PSScriptRoot ('locked_current.'+$ext)
  Extract $backup ('war3map.'+$ext) $fresh
  if((Hash $fresh) -ne (Hash (Join-Path $PSScriptRoot ('current.'+$ext)))){throw ('Concurrent change: '+$ext)}
 }
 $freshLib=Join-Path $PSScriptRoot 'locked_blizzard.j'
 Extract $backup 'scripts\blizzard.j' $freshLib
 if((Hash $freshLib) -ne (Hash (Join-Path $PSScriptRoot 'blizzard.j'))){throw 'Embedded library changed'}
 $classic='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe'
 $common='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/jass/24/common.j'
 CheckJass (Join-Path $PSScriptRoot 'current.j') (Join-Path $PSScriptRoot 'check_before.txt')
 $candidate=Join-Path $PSScriptRoot 'candidate.w3x'
 Copy-Item -LiteralPath $backup -Destination $candidate
 $i=0
 foreach($f in $manifest.files){
  & $w2l putfile $candidate $f.entry (Join-Path $PSScriptRoot $f.source) (Join-Path $PSScriptRoot ('putfile_'+$i+'.log'))
  if($LASTEXITCODE -ne 0){throw ('putfile failed: '+$f.entry)}
  $rb=Join-Path $PSScriptRoot ('readback_'+$i)
  Extract $candidate $f.entry $rb
  if((Hash $rb) -ne (Hash (Join-Path $PSScriptRoot $f.source))){throw ('Readback mismatch: '+$f.entry)}
  $i++
 }
 CheckJass (Join-Path $PSScriptRoot 'patched.j') (Join-Path $PSScriptRoot 'check_after.txt')
 $engine=& $classic $common $freshLib (Join-Path $PSScriptRoot 'patched.j')
 $engine | Tee-Object -FilePath (Join-Path $PSScriptRoot 'classic_check.txt')
 if($LASTEXITCODE -ne 0){throw 'Classic compiler failed'}
 $diff=& $ydwe $compare $backup $candidate
 $diff | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'archive_compare.txt') -Encoding UTF8
 $diff | Write-Output
 if($LASTEXITCODE -ne 0 -or -not($diff -match '^RESULT .* added=0 removed=0$')){throw 'Archive comparison failed'}
 foreach($l in $diff){
  if($l -match '^DIFF\s+(\S+)' -and $Matches[1] -notin @('war3map.j','war3map.w3u','war3map.w3q','(attributes)','(listfile)')){throw ('Unexpected change: '+$l)}
  if($l -match '^ADDED\s+(\S+)' -and $Matches[1] -notin @('war3mapImported\Giganotosaurus.mdx','m104546_texture_001.blp')){throw ('Unexpected addition: '+$l)}
 }
 $b=[IO.File]::ReadAllBytes($candidate)
 if([Text.Encoding]::ASCII.GetString($b,0,4) -ne 'HM3W' -or [BitConverter]::ToString($b,512,4) -ne '4D-50-51-1A'){throw 'Invalid map header'}
 if((Hash $map) -ne $before -or (Hash $release) -ne $releaseBefore){throw 'Concurrent map update; refusing publish'}
 Copy-Item -LiteralPath $candidate -Destination $map -Force
 Copy-Item -LiteralPath $candidate -Destination $release -Force
 $after=Hash $candidate
 if((Hash $map) -ne $after -or (Hash $release) -ne $after){throw 'Map copies differ'}
 $entryHashes=[ordered]@{};$i=0
 foreach($f in $manifest.files){
  $rb=Join-Path $PSScriptRoot ('working_readback_'+$i)
  Extract $map $f.entry $rb
  if((Hash $rb) -ne (Hash (Join-Path $PSScriptRoot $f.source))){throw ('Working map mismatch: '+$f.entry)}
  $entryHashes[$f.entry]=Hash $rb
  $i++
 }
 [ordered]@{workingBefore=$before;releaseBefore=$releaseBefore;after=$after;entryMD5=$entryHashes;units=$manifest.units;inGameTested=$false} | ConvertTo-Json -Depth 5 | Tee-Object -FilePath (Join-Path $PSScriptRoot 'deployment.json')
}finally{
 Pop-Location
 Remove-Item -LiteralPath $owner
 [IO.Directory]::Delete($lock)
}
