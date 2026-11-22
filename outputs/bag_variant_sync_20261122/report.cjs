const fs=require('fs'),path=require('path'),r=require('./verification.json');
const labels={ua1b:'基础攻击',ua1c:'攻击间隔',ua1d:'伤害骰数量',umvs:'移动速度',uhpm:'基础生命',udef:'基础护甲',umdl:'模型',ubld:'建造时间',uabi:'技能列表'};
const fmt=v=>typeof v==='number'?String(Math.round(v*1e6)/1e6):String(v).replace(/\|/g,'\\|');
const lines=['# 背包同步逐项清单','','本体数量 '+r.checkedBases+'，检查变体 '+r.checkedVariants+'，实际修改 '+r.changedVariants+' 个变体。剧情吞噬者保留原配置。','','| 单位 | 本体 | 变体 | 字段 | 原值 | 同步后 |','| --- | --- | --- | --- | --- | --- |'];
for(const c of r.changes)lines.push('| '+[c.name,c.base,c.variant,labels[c.field]||c.field,fmt(c.before),fmt(c.after)].join(' | ')+' |');
lines.push('','## 剧情吞噬者保留的差异','','| 本体 | 变体 | 字段 | 本体值 | 保留变体值 |','| --- | --- | --- | --- | --- |');
for(const c of r.preserved)lines.push('| '+[c.base,c.variant,labels[c.field]||c.field,fmt(c.baseValue),fmt(c.variantValue)].join(' | ')+' |');
fs.writeFileSync(path.join(__dirname,'changes.md'),lines.join('\n')+'\n');
