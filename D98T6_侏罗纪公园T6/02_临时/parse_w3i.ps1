$ErrorActionPreference = 'Stop'
$f = "$env:TEMP\w3t\w3i.bin"
$b = [IO.File]::ReadAllBytes($f)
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
function RSkip($n) { $script:p += $n }

$ver = RInt
"version=$ver"
RSkip 8          # map_version, we_version
for ($i = 0; $i -lt 4; $i++) { $s = RStr; "map_str$i len=" + $s.Length }
RSkip 48         # 8 floats camera bounds + 4 ints complement
$w = RInt
$h = RInt
"size=$w x $h"
RSkip 5          # flags(4) + tileset(1)
if ($ver -ge 25) {
    $lsid = RInt
    for ($i = 0; $i -lt 4; $i++) { $s = RStr; "loading_str$i len=" + $s.Length }
    $gds = RInt
    "game_data_setting=$gds"
    for ($i = 0; $i -lt 4; $i++) { $s = RStr; "prologue_str$i len=" + $s.Length }
    $fogtype = RInt
    RSkip 16     # 3 floats + 4 bytes color
    RSkip 4      # weather c4
    $snd = RStr
    RSkip 5      # light(1) + water color(4)
    "fog_type=$fogtype sound_len=" + $snd.Length
}
$pc = RInt
"players=$pc offset=$($script:p)"
for ($i = 0; $i -lt $pc; $i++) {
    $pn = RInt
    $t = RInt
    $r = RInt
    $fx = RInt
    $nm = RStr
    $x = [BitConverter]::ToSingle($b, $script:p); $script:p += 4
    $y = [BitConverter]::ToSingle($b, $script:p); $script:p += 4
    $al = RInt
    $ah = RInt
    "player_slot$($i+1): num=$pn type=$t race=$r fixstart=$fx name='$nm' x=$([math]::Round($x,1)) y=$([math]::Round($y,1))"
}
"end_offset=$($script:p) total=$($b.Length)"
