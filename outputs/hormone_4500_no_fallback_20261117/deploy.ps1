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
$compare='C:/Users/Mobingiue/AppData/Local/Temp/w3t/runref_20261117/compare_maps.lua'
function Hash($p){(Get-FileHash -LiteralPath $p -Algorithm MD5).Hash}
function Extract($p,$out){
 & $w2l mpqget $p 'war3map.j' $out
 if($LASTEXITCODE -ne 0 -or -not(Test-Path -LiteralPath $out)){throw 'Extraction failed'}
}
function Check($p,$log){
 $r=& $lua $check $p
 $r | Set-Content -LiteralPath $log -Encoding UTF8
 $r | Write-Output
 if($LASTEXITCODE -ne 0 -or -not($r -match '^RESULT errors=0 warnings=2$')){throw 'JASS check failed'}
}
New-Item -ItemType Directory -Path $lock | Out-Null
$owner=Join-Path $lock 'owner.txt'
Set-Content -LiteralPath $owner -Value 'hormone_4500_no_expansion' -Encoding ASCII
Push-Location $tool
try{
 foreach($p in @($map,$release)){$h=[IO.File]::Open($p,'Open','ReadWrite','None');$h.Dispose()}
 $before=Hash $map;$releaseBefore=Hash $release
 $backup=Join-Path $PSScriptRoot 'working_before.w3x'
 $releaseBackup=Join-Path $PSScriptRoot 'release_before.w3x'
 if((Test-Path -LiteralPath $backup) -or (Test-Path -LiteralPath $releaseBackup)){throw 'Backup exists; refusing overwrite'}
 Copy-Item -LiteralPath $map -Destination $backup
 Copy-Item -LiteralPath $release -Destination $releaseBackup
 $fresh=Join-Path $PSScriptRoot 'locked_current.j'
 Extract $backup $fresh
 if((Hash $fresh) -ne (Hash (Join-Path $PSScriptRoot 'current.j'))){throw 'Concurrent script change; rebuild patch'}
 $patch=Join-Path $PSScriptRoot 'patched.j'
 Check $patch (Join-Path $PSScriptRoot 'check_before.txt')
 $candidate=Join-Path $PSScriptRoot 'candidate.w3x'
 Copy-Item -LiteralPath $backup -Destination $candidate
 & $w2l putfile $candidate 'war3map.j' $patch (Join-Path $PSScriptRoot 'putfile.log')
 if($LASTEXITCODE -ne 0){throw 'putfile failed'}
 $rb=Join-Path $PSScriptRoot 'readback.j'
 Extract $candidate $rb
 if((Hash $rb) -ne (Hash $patch)){throw 'Readback mismatch'}
 Check $rb (Join-Path $PSScriptRoot 'check_after.txt')
 $diff=& $ydwe $compare $backup $candidate
 $diff | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'archive_compare.txt') -Encoding UTF8
 $diff | Write-Output
 if($LASTEXITCODE -ne 0 -or -not($diff -match '^RESULT .* missing=0$')){throw 'Archive comparison failed'}
 foreach($l in $diff){if($l -match '^DIFF\s+(\S+)' -and $Matches[1] -notin @('war3map.j','(attributes)','(listfile)')){throw ('Unexpected change: '+$l)}}
 $b=[IO.File]::ReadAllBytes($candidate)
 if([Text.Encoding]::ASCII.GetString($b,0,4) -ne 'HM3W' -or [BitConverter]::ToString($b,512,4) -ne '4D-50-51-1A'){throw 'Invalid map header'}
 if((Hash $map) -ne $before -or (Hash $release) -ne $releaseBefore){throw 'Concurrent map update; refusing publish'}
 Copy-Item -LiteralPath $candidate -Destination $map -Force
 Copy-Item -LiteralPath $candidate -Destination $release -Force
 $after=Hash $candidate
 if((Hash $map) -ne $after -or (Hash $release) -ne $after){throw 'Map copies differ'}
 Extract $map (Join-Path $PSScriptRoot 'working_readback.j')
 if((Hash (Join-Path $PSScriptRoot 'working_readback.j')) -ne (Hash $patch)){throw 'Working map readback mismatch'}
 [ordered]@{workingBefore=$before;releaseBefore=$releaseBefore;after=$after;scriptMD5=(Hash $patch);changes=@('Hormone search and jitter bounded by 4500 units','No expansion; no visible fallback; cancel on 40 failed attempts')} | ConvertTo-Json | Tee-Object -FilePath (Join-Path $PSScriptRoot 'deployment.json')
}finally{
 Pop-Location
 Remove-Item -LiteralPath $owner
 [IO.Directory]::Delete($lock)
}
