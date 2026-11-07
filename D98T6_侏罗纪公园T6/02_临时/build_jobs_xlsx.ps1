$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$jsonPath = Join-Path $PSScriptRoot 'jobs.json'
$jobs = Get-Content -Encoding UTF8 $jsonPath -Raw | ConvertFrom-Json

$names = @(
'新型武器测试员','丧尸病毒实验体','核子学研究员','还魂术高人','恐龙培育生物学家','私校教师','光学研究员','复制人研究学家','时空旅行者','黑暗怪物',
'军方基因实验军人','纳美人','便衣警探','武装组织成员','武术修行者','车手','美食品尝家','长跑好手','记者','生物学家（驯龙）',
'炮台设计师','伤者（双腿摔伤）','医生','传教士','被遗弃的复制人','前批救援队幸存者','富豪','猎人','寻宝家','念力师',
'吉普车设计师','机械人设计师','运油工人','传染病患者','寄生虫感染者','被困笼中者','修理技工','建筑大师','跌伤左腿的狗主','狗主',
'电流超能力者','吸血症患者','食人族后裔','大魔法师','茅山道士','木材收集商','复仇者','战车战斗员','飞行员','除虫公司职员',
'爆破专家','侦察特工','政府高层人物','老练幸存者（现成营地）','忍者','通天眼奇人','异形假人类','科学怪人','计算机专家','核子学专家',
'收藏家','公园饲养员','激光博士','携带家眷的幸存者','昏迷的幸存者','演员','催眠师','炼金术士','自燃者','钢铁人',
'玩具商商人','武器店商人','电墙技工','保险箱设计师','地洞建筑师','结界师','进阶医生','虚无修行者','瘫痪之术修行者','死灵法师',
'诅咒师','冰心派教徒','牧羊使徒','触手魔人','掷铅球运动员','布雷者','再生者','群体治疗特异功能者','灵敏侏儒','磁场特异功能者',
'饥荒幸存者','弹药分配员','防弹衣商人','探险公会人员','调酒师','甲虫爱好者','喷火表演者','蜘蛛侠','元素召唤师','傀儡控制者',
'恐龙治疗师','侏罗纪规划局人员','乐团鼓手','月之教徒','科技医师','遥控车好手','遥控飞机好手','车辆改装技师','药剂师','急冻人',
'职业杀手','绝地武士','巨人之术巫师','操魂者','化学家','灵视者','涂毒猎人','火焰猎手','骑士','幻术师',
'占星术士','乌鸦魔人','最高机密研究员（贤者之石）','天气研究员','物理学专家','幽灵','远古祭司','活尸','黑暗法师','吸魂者',
'自然之子','大力士','狙击手','炸弹魔','神狼','昏迷不醒的幸存者','丢失背包的幸存者','内功大师','不惧死亡的幸存者','侏罗纪公园导游',
'捡骨师','体味幸存者','异次元操纵者','森林妖精'
)

if ($jobs.Count -ne $names.Count) { throw "job count $($jobs.Count) != name count $($names.Count)" }

$totalHit = 0.0
foreach ($j in $jobs) { $totalHit += $j.prob }

$header = @('序号','职业名称','单轮命中概率','最终占比','随机判定','职业描述（原文）','初始物品','初始技能/能力','移除技能','技能等级提升','初始科技','可造单位/上限解锁','直接生成单位','特殊状态','备注')

$rows = New-Object System.Collections.ArrayList
$idStat = @{}
$i = 0
foreach ($j in $jobs) {
    $i++
    $name = $names[$i - 1]
    $cond = "1/$($j.n) 且随机数=$($j.k)"
    $note = ''
    if ($j.disabled) { $note = '已停用：技能使用后会掉线，但该随机分支仍保留在代码中' }
    $final = $j.prob / $totalHit
    $row = @($i, $name, ($j.prob / 100), $final, $cond, $j.desc, $j.items, $j.abilities, $j.removed, $j.inc, $j.tech, $j.allowed, $j.units, $j.extra, $note)
    $null = $rows.Add($row)
    $collect = { param($s, $type) if ($s) { foreach ($t in ($s -split ',')) { $t = ($t -replace '\s*x.*$', '').Trim(); if ($t -and $t -ne '-') { $k = "$type|$t"; if (-not $idStat.ContainsKey($k)) { $idStat[$k] = New-Object System.Collections.ArrayList }; if (-not $idStat[$k].Contains($name)) { $null = $idStat[$k].Add($name) } } } } }
    & $collect $j.items '物品'
    & $collect $j.abilities '技能'
    & $collect $j.tech '科技'
}

$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false
$xl.DisplayAlerts = $false
$wb = $xl.Workbooks.Add()
while ($wb.Worksheets.Count -gt 1) { $wb.Worksheets.Item($wb.Worksheets.Count).Delete() }
$ws = $wb.Worksheets.Item(1)
$ws.Name = '职业总览'

$nRows = $rows.Count + 1
$nCols = $header.Count
$arr = New-Object 'object[,]' $nRows, $nCols
for ($c = 0; $c -lt $nCols; $c++) { $arr[0, $c] = $header[$c] }
for ($r = 0; $r -lt $rows.Count; $r++) {
    $ri = $r + 1
    for ($c = 0; $c -lt $nCols; $c++) { $arr[$ri, $c] = $rows[$r][$c] }
}
$rng = $ws.Range($ws.Cells.Item(1, 1), $ws.Cells.Item($nRows, $nCols))
$rng.Value2 = $arr

$hdr = $ws.Range($ws.Cells.Item(1, 1), $ws.Cells.Item(1, $nCols))
$hdr.Font.Bold = $true
$hdr.Font.Size = 11
$hdr.Font.Color = 16777215
$hdr.Interior.Color = 6299648
$hdr.HorizontalAlignment = -4108
$hdr.VerticalAlignment = -4108
$hdr.WrapText = $true
$ws.Rows.Item(1).RowHeight = 30

$widths = @(6, 24, 12, 10, 16, 72, 26, 16, 10, 10, 20, 22, 26, 22, 30)
for ($c = 0; $c -lt $nCols; $c++) { $ws.Columns.Item($c + 1).ColumnWidth = $widths[$c] }
$ws.Columns.Item(3).NumberFormat = '0.000%'
$ws.Columns.Item(4).NumberFormat = '0.000%'

$body = $ws.Range($ws.Cells.Item(2, 1), $ws.Cells.Item($nRows, $nCols))
$body.WrapText = $true
$body.VerticalAlignment = -4160
$body.Font.Size = 10
$body.Borders.LineStyle = 1
$body.Borders.Weight = 2
$body.Borders.Color = 12632256
$hdr.Borders.LineStyle = 1
$hdr.Borders.Weight = 2
$hdr.Borders.Color = 12632256
$ws.Rows.AutoFit()
$ws.Range($ws.Cells.Item(1, 1), $ws.Cells.Item($nRows, $nCols)).AutoFilter() | Out-Null
$ws.Activate()
$xl.ActiveWindow.FreezePanes = $false
$ws.Range('A2').Select()
$xl.ActiveWindow.FreezePanes = $true

$ws2 = $wb.Worksheets.Add([System.Reflection.Missing]::Value, $wb.Worksheets.Item($wb.Worksheets.Count))
$ws2.Name = '说明'
$notes = @(
@('项目','内容'),
@('数据来源','D98T6_侏罗纪公园T6 / 01_工作图 / war3map.j 中的 tkz_Special_Survivors 函数'),
@('职业总数','144 个随机职业分支（含 1 个已停用分支）'),
@('发放对象','开局存活玩家 0~6 号，全部都会获得一个特殊职业'),
@('抽取机制','按代码顺序逐个判定 if(GetRandomInt(1,N)==k)，命中即授予职业并结束，未命中继续下一个分支'),
@('单轮命中概率','该分支在单次顺序判定中被命中的概率（= 当时剩余概率 / N），随判定顺序递减'),
@('最终占比','由于未命中的玩家会递归重抽直到命中，最终占比 = 单轮命中概率 / 全部命中概率之和，反映长期实际出现比例'),
@('未命中概率','全部 144 个分支都未命中的概率约为 14.28%，此时函数递归调用自身重新抽取'),
@('已停用分支','第 1 项「新型武器测试员」标注为停用（技能使用后会掉线），但随机分支仍在代码中生效'),
@('初始物品','物品原始 ID；后缀 x数字 表示 SetItemCharges 设置的数量，x7~210 表示随机数量区间'),
@('初始技能/能力','技能原始 ID（UnitAddAbilityBJ 添加）'),
@('移除技能','该职业会移除的原有技能 ID（UnitRemoveAbilityBJ）'),
@('技能等级提升','对该技能执行 IncUnitAbilityLevelSwapped 的次数（如 Ahrp 提升建造/修理能力）'),
@('初始科技','SetPlayerTechResearchedSwap 授予的科技及等级'),
@('可造单位/上限解锁','SetPlayerTechMaxAllowedSwap 放开建造上限的单位 ID 及数量'),
@('直接生成单位','开局直接创建的单位 ID，方括号内为数量表达式'),
@('特殊状态','体型缩放、单位染色、初始生命/魔法百分比、阵营加入等非物品/技能效果'),
@('备注','空表示无额外说明')
)
$arr2 = New-Object 'object[,]' $notes.Count, 2
for ($r = 0; $r -lt $notes.Count; $r++) { $arr2[$r, 0] = $notes[$r][0]; $arr2[$r, 1] = $notes[$r][1] }
$r2 = $ws2.Range($ws2.Cells.Item(1, 1), $ws2.Cells.Item($notes.Count, 2))
$r2.Value2 = $arr2
$ws2.Columns.Item(1).ColumnWidth = 20
$ws2.Columns.Item(2).ColumnWidth = 100
$h2 = $ws2.Range('A1:B1')
$h2.Font.Bold = $true
$h2.Interior.Color = 6299648
$h2.Font.Color = 16777215
$h2.HorizontalAlignment = -4108
$r2.WrapText = $true
$r2.VerticalAlignment = -4160
$r2.Borders.LineStyle = 1
$r2.Borders.Weight = 2
$ws2.Rows.AutoFit()

$ws3 = $wb.Worksheets.Add([System.Reflection.Missing]::Value, $wb.Worksheets.Item($wb.Worksheets.Count))
$ws3.Name = '资源ID统计'
$statRows = New-Object System.Collections.ArrayList
$null = $statRows.Add(@('类型','ID','涉及职业数','涉及职业'))
$sorted = $idStat.Keys | Sort-Object
foreach ($k in $sorted) {
    $parts = $k -split '\|'
    $null = $statRows.Add(@($parts[0], $parts[1], $idStat[$k].Count, ($idStat[$k] -join '、')))
}
$arr3 = New-Object 'object[,]' $statRows.Count, 4
for ($r = 0; $r -lt $statRows.Count; $r++) { for ($c = 0; $c -lt 4; $c++) { $arr3[$r, $c] = $statRows[$r][$c] } }
$r3 = $ws3.Range($ws3.Cells.Item(1, 1), $ws3.Cells.Item($statRows.Count, 4))
$r3.Value2 = $arr3
$ws3.Columns.Item(1).ColumnWidth = 10
$ws3.Columns.Item(2).ColumnWidth = 12
$ws3.Columns.Item(3).ColumnWidth = 12
$ws3.Columns.Item(4).ColumnWidth = 110
$h3 = $ws3.Range('A1:D1')
$h3.Font.Bold = $true
$h3.Interior.Color = 6299648
$h3.Font.Color = 16777215
$h3.HorizontalAlignment = -4108
$r3.WrapText = $true
$r3.VerticalAlignment = -4160
$r3.Borders.LineStyle = 1
$r3.Borders.Weight = 2
$ws3.Range($ws3.Cells.Item(1, 1), $ws3.Cells.Item($statRows.Count, 4)).AutoFilter() | Out-Null
$ws3.Rows.AutoFit()

$outPath = Join-Path $root '侏罗纪公园T6_职业清单.xlsx'
if (Test-Path -LiteralPath $outPath) { Remove-Item -LiteralPath $outPath -Force }
$wb.SaveAs($outPath, 51)
$wb.Close($false)
$xl.Quit()
Write-Output "saved: $outPath rows=$($rows.Count) statRows=$($statRows.Count) totalHit=$([math]::Round($totalHit,3))"
