$src = Join-Path $PSScriptRoot 'jobs_block.txt'
$dst = Join-Path $PSScriptRoot 'jobs.json'
$lines = Get-Content -Encoding UTF8 $src
$blocks = @()
$cur = $null
$prev = ''
$closed = $true
foreach ($line in $lines) {
    if ($line -match 'if\(GetRandomInt\(1,(\d+)\)==(\d+)\)then' -and $closed) {
        if ($cur -ne $null) { $blocks += $cur }
        $cur = @{ n = [int]$Matches[1]; k = [int]$Matches[2]; raw = @() }
        $closed = $false
        $prev = $line
        continue
    }
    if ($line -match '^return\s*$') { $closed = $true }
    if ($line -match 'call tkz_your_job\(' ) { if ($cur -ne $null) { $cur.raw += $line } ; $prev = 'tkz_your_job'; continue }
    if ($cur -ne $null -and $line -match '^(if|call|set|else|endif|return|null)') { $cur.raw += $line }
    if ($line.Trim() -ne '') { $prev = $line.Trim() }
}
if ($cur -ne $null) { $blocks += $cur }

$out = New-Object System.Collections.ArrayList
$remain = 1.0
$idx = 0
foreach ($b in $blocks) {
    $idx++
    $p = $remain / $b.n
    $remain = $remain - $p
    $desc = New-Object System.Collections.ArrayList
    $items = New-Object System.Collections.ArrayList
    $abilities = New-Object System.Collections.ArrayList
    $removed = New-Object System.Collections.ArrayList
    $inc = New-Object System.Collections.ArrayList
    $tech = New-Object System.Collections.ArrayList
    $allowed = New-Object System.Collections.ArrayList
    $units = New-Object System.Collections.ArrayList
    $extra = New-Object System.Collections.ArrayList
    $lastItem = -1
    foreach ($l in $b.raw) {
        if ($l -match 'tkz_save_your_job\(tkz_z15,"(.*)"\)') {
            $t = $Matches[1] -replace '\|c[0-9a-fA-F]{8}', '' -replace '\|r', '' -replace '\\n', ' / '
            $null = $desc.Add($t)
            continue
        }
        if ($l -match "UnitAddItemByIdSwapped\('([^']+)'") { $null = $items.Add($Matches[1]); $lastItem = $items.Count - 1; continue }
        if ($l -match 'SetItemCharges\(GetLastCreatedItem\(\),(.+)\)' -and $lastItem -ge 0) {
            $q = $Matches[1]
            if ($q -match 'GetRandomInt\(([^)]+)\)') { $q = 'x' + ($Matches[1] -replace ',', '~') } else { $q = 'x' + $q }
            $items[$lastItem] = $items[$lastItem] + $q
            continue
        }
        if ($l -match 'SetPlayerTechResearchedSwap\(.([A-Za-z0-9]+).,(\d+)') { $null = $tech.Add("$($Matches[1])x$($Matches[2])"); continue }
        if ($l -match 'SetPlayerTechMaxAllowedSwap\(.([A-Za-z0-9]+).,(\d+)') { $null = $allowed.Add("$($Matches[1])x$($Matches[2])"); continue }
        if ($l -match 'UnitAddAbilityBJ\(.([A-Za-z0-9]+).,') { $null = $abilities.Add($Matches[1]); continue }
        if ($l -match 'UnitRemoveAbilityBJ\(.([A-Za-z0-9]+).,') { $null = $removed.Add($Matches[1]); continue }
        if ($l -match 'IncUnitAbilityLevelSwapped\(.([A-Za-z0-9]+).,') { $null = $inc.Add($Matches[1]); continue }
        if ($l -match "tkz_CreateNUnitsAtLoc\((.+?),'([^']+)'") { $null = $units.Add("$($Matches[2]) [$($Matches[1])]"); continue }
        if ($l -match 'SetUnitScalePercent\(tkz_000\[tkz_z15\],([\d.]+)') { $null = $extra.Add("体型$($Matches[1])%"); continue }
        if ($l -match 'SetUnitVertexColorBJ\(tkz_000\[tkz_z15\],([\d.]+),([\d.]+),([\d.]+)') { $null = $extra.Add("染色($($Matches[1]),$($Matches[2]),$($Matches[3]))"); continue }
        if ($l -match 'SetUnitLifePercentBJ\(tkz_000\[tkz_z15\],([\d.]+)') { $null = $extra.Add("初始生命$($Matches[1])%"); continue }
        if ($l -match 'SetUnitLifeBJ\(tkz_000\[tkz_z15\],([\d.]+)') { $null = $extra.Add("初始生命值$($Matches[1])"); continue }
        if ($l -match 'SetUnitManaPercentBJ\(tkz_000\[tkz_z15\],([\d.]+)') { $null = $extra.Add("初始魔法$($Matches[1])%"); continue }
        if ($l -match 'ForceAddPlayer\(tkz_Nocturnal_creatures_force,') { $null = $extra.Add("加入夜行生物阵营"); continue }
        if ($l -match "SetPlayerAbilityAvailableBJ\(true,'([A-Za-z0-9]+)'") { $null = $extra.Add("解锁技能$($Matches[1])"); continue }
        if ($l -match 'set tkz_acc_zombie\[tkz_z15\]=true') { $null = $extra.Add("无视低血护甲加成"); continue }
        if ($l -match 'SetUnitPathing\(' ) { $null = $extra.Add("单位无碰撞"); continue }
        if ($l -match 'UnitMakeAbilityPermanent' ) { $null = $extra.Add("技能永久化"); continue }
        if ($l -match 'TriggerSleepAction' ) { continue }
    }
    $obj = [ordered]@{
        no = $idx
        n = $b.n
        k = $b.k
        prob = [math]::Round($p * 100, 3)
        disabled = ($b.k -eq 0)
        desc = ($desc -join ' ')
        items = ($items -join ', ')
        abilities = ($abilities -join ', ')
        removed = ($removed -join ', ')
        inc = ($inc -join ', ')
        tech = ($tech -join ', ')
        allowed = ($allowed -join ', ')
        units = ($units -join ', ')
        extra = ($extra -join '；')
    }
    $null = $out.Add($obj)
}
$json = $out | ConvertTo-Json -Depth 5
[System.IO.File]::WriteAllText($dst, $json, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "blocks=$($out.Count) remain=$([math]::Round($remain*100,3))%"
