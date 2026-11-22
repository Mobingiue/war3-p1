# 远古雷克斯基础生命增加 23000

按用户要求，远古超级狂暴霸王雷克斯暴龙 oJX1 及其背包形态 j030、j031、j032 的基础生命从 110000 增至 133000。科技、技能和物品生命加成另计。

输入基线 `06edb52`，两图 MD5 `9da7d3f4e52aa4c9ba02e01ff03ef245`。输出哈希和逐项结果见 verification.json。

只改四个对象的 uhpm；反向撤销后物编与原始字节一致。写回重新提取一致，MPQ 304 条目无增删，仅 war3map.w3u 和 attributes 改变。工作区两图同步，未游戏内实测。

执行 `node outputs/ancient_rex_health_23000_20261122/patch.cjs --apply`，仅接受上述输入基线，不可重复执行。
