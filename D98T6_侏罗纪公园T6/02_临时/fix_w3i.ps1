$ErrorActionPreference = 'Stop'
$inFile = "$env:TEMP\w3t\w3i_work.bin"
$outFile = "$env:TEMP\w3t\w3i_fixed.bin"
$b = [IO.File]::ReadAllBytes($inFile)
$script:p = 0
function RInt {
    $v = [BitConverter]::ToInt32($b, $script:p)
    $script:p += 4
    return $v
}
function RStr {
    $s = $script:p
    while ($script:p -lt $b.Length -and $b[$script:p] -ne 0) { $script:p++ }
    $r = [Text.Encoding]::UTF8.GetString($b, $s, $script:p - $s)
    $script:p++
    return $r
}

$ver = RInt
$script:p += 8
for ($i = 0; $i -lt 4; $i++) { [void](RStr) }
$script:p += 48
[void](RInt)
[void](RInt)
$script:p += 5
if ($ver -ge 25) {
    [void](RInt)
    for ($i = 0; $i -lt 4; $i++) { [void](RStr) }
    [void](RInt)
    for ($i = 0; $i -lt 4; $i++) { [void](RStr) }
    [void](RInt)
    $script:p += 16
    $script:p += 4
    [void](RStr)
    $script:p += 5
}
$pc = RInt
"players=$pc version=$ver"
$fixOffsets = @()
for ($i = 0; $i -lt $pc; $i++) {
    [void](RInt)   # player number
    [void](RInt)   # type
    [void](RInt)   # race
    $fixOffsets += $script:p
    $fs = RInt
    $nm = RStr
    $x = [BitConverter]::ToSingle($b, $script:p); $script:p += 4
    $y = [BitConverter]::ToSingle($b, $script:p); $script:p += 4
    $script:p += 8
    "slot$($i+1): fixstart=$fs name='$nm' x=$x y=$y"
}
"end_offset=$($script:p) total=$($b.Length)"
$count = 0
foreach ($o in $fixOffsets) {
    if ([BitConverter]::ToInt32($b, $o) -eq 0) {
        $b[$o] = 1
        $b[$o+1] = 0
        $b[$o+2] = 0
        $b[$o+3] = 0
        $count++
    }
}
"changed=$count"
[IO.File]::WriteAllBytes($outFile, $b)
"written=$outFile"
