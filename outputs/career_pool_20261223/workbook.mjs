import {SpreadsheetFile,Workbook} from '@oai/artifact-tool'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const newJobs=JSON.parse(fs.readFileSync('characters.json','utf8'))
const {list,rolls,stats}=JSON.parse(fs.readFileSync('snapshot.json','utf8'))
const wb=Workbook.create()
const names=['更新总览','新增职业','发育路线','输出对比','职业设计','职业概率','旧池推算']
const [a,b,c,d,e,f,g]=names.map(x=>wb.worksheets.add(x))
const ink='#233B50',blue='#336B87',font={name:'Helvetica Neue',size:10,color:ink}
const L=i=>String.fromCharCode(i+65),R=(s,r)=>s.getRange(r)
const val=(s,r,v)=>R(s,r).values=[[v]]
const fx=(s,r,v)=>R(s,r).formulas=[[v]]
const fmt=(s,r,n)=>R(s,r).setNumberFormat(n)
const flag=(s,i)=>{val(s,'A'+i,'x');R(s,'A'+i).format.font={...font,color:'#CED9E0'}}
function setup(s,title,widths,note,end){
 const last=L(widths.length)
 s.showGridLines=false
 R(s,'A1:'+last+end).format={font,verticalAlignment:'center'}
 R(s,'A1').format.columnWidth=2.83203125
 widths.forEach((w,i)=>R(s,L(i+1)+'2').format.columnWidthPx=w)
 val(s,'B2',title);val(s,'B3',s.name);val(s,'B5',note)
 R(s,'B2:'+last+'2').format.borders={bottom:{style:'thin',color:'#94B3C5'}}
 R(s,'B2').format.font={...font,size:14,bold:true}
 R(s,'B2').format.rowHeight=24
 R(s,'B3').format.font={...font,color:blue,bold:true}
 R(s,'B5').format.font={...font,italic:true,color:blue}
 R(s,'B5').format.rowHeight=19

}
function tab(s,row,headers,rows,heights=14){
 let last=L(headers.length)
 const area=R(s,'B'+row+':'+last+(row+rows.length))
 area.values=[headers,...rows]
 area.format.rowHeight=14
 const h=R(s,'B'+row+':'+last+row)
 h.format={font:{...font,bold:true},fill:'#F2F2F2',horizontalAlignment:'center',verticalAlignment:'center',rowHeight:14}
 flag(s,row)
 for(let i=0;i<rows.length;i++){
 let n=i+row+1, rr=R(s,'B'+n+':'+last+n)
 if(i%2===1)rr.format.fill='#F1F6F9'
 const height=typeof heights==='function'?heights(rows[i],i):heights
 if(height>14){rr.format.wrapText=true;rr.format.rowHeight=height}
 }
}
function band(s,row,last,label){
 flag(s,row);val(s,'B'+row,label)
 R(s,'B'+row+':'+last+row).format={font:{...font,color:'#FFFFFF',bold:true},fill:ink,rowHeight:20,verticalAlignment:'center'}
 R(s,'B'+(row+1)).format.rowHeight=6
}
function right(s,r){R(s,r).format.horizontalAlignment='right'}
const pct='0.0000%;[Red](0.0000%);0.0000%'
setup(g,'当前版本如何抽到一个职业',[85,93,185,105,100,113,116,118,125],'依据 JPT6 中的 JPX_roll_job。按执行先后排列，一轮全部落空时从头再试。',164)
tab(g,6,['顺序','职业编号','职业简称','随机上限','命中值','条件概率','轮到该项','单轮命中','最终首抽'],rolls.map(([id,den,on],i)=>[i+1,id,list[id-1][1],den,on,null,null,null,null]))
R(g,'G7:J161').formulas=rolls.map((_,i)=>{let n=i+7;return ['=IFERROR(F'+n+'/E'+n+',"n.a.")',i?'=H'+(n-1)+'-I'+(n-1):'=1','=G'+n+'*H'+n,'=IFERROR(I'+n+'/$I$162,"n.a.")']})
val(g,'B162','合计');fx(g,'I162','=SUM(I7:I161)');fx(g,'J162','=SUM(J7:J161)')
val(g,'B163','全轮落空');fx(g,'I163','=1-I162')
fmt(g,'G7:J163',pct);right(g,'E7:J163')
g.freezePanes.freezeRows(6)
const act=rolls.filter(x=>x[2]).map(x=>x[0])
const all=list.concat(newJobs.map(([id,n,k,story,tip,,,,,stat])=>[id,n,story,'「'+k+'」'+tip+' 提升'+stat+'。']))
const lines=(v,w)=>Math.ceil(Array.from(v).reduce((a,c)=>a+(c.charCodeAt(0)>255?14:7.5),0)/(w-25))
setup(f,'每个职业的首抽概率与开局特性',[73,173,98,100,102,102,350,355],'现有职业按脚本编号列出。简称用于检索，右侧摘录职业预览并归纳发放内容。概率差为新值减旧值。',169)
tab(f,6,['编号','职业简称','拟定状态','旧首抽','新首抽','差值','开局特性或新技能','背景与预览'],all.map(([id,n,t,k])=>[id,n,id>155?'拟新增':id===151?'拟禁用':act.includes(id)?'保留':'原停用',null,null,null,k,t]),r=>Math.max(lines(r[6],350),lines(r[7],355),2)*16+3)
R(f,'E7:G167').formulas=all.map(([id],i)=>{let n=i+7;return [id>155?'=0':"='旧池推算'!J"+(rolls.findIndex(r=>r[0]===id)+7),'=IF(OR(D'+n+'="保留",D'+n+'="拟新增"),$F$169,0)','=F'+n+'-E'+n]})
val(f,'C168','首抽概率合计');fx(f,'E168','=SUM(E7:E167)');fx(f,'F168','=SUM(F7:F167)');fx(f,'G168','=ROUND(SUM(G7:G167),12)')
val(f,'C169','可抽数及单项概率');fx(f,'E169','=COUNTIF(D7:D167,"保留")+COUNTIF(D7:D167,"拟新增")');fx(f,'F169','=IFERROR(1/E169,"n.a.")')
fmt(f,'E7:G168',pct);fmt(f,'F169',pct);right(f,'E7:G169')
R(f,'B157:I157').format.fill='#FCE9D9';R(f,'B162:D167').format.fill='#DCEBF1'
const tbl=f.tables.add('B6:I167',true,'JobList');tbl.style='TableStyleLight1';tbl.showBandedRows=false;tbl.showFilterButton=true
f.freezePanes.freezeRows(6)
setup(b,'六名角色的招牌技能与成长目标',[74,118,154,183,265,238,193,248],'每人一招。只有完成对应的战斗目标才会成长。进度按玩家记录，达到门槛自动升级。',35)
tab(b,6,['编号','角色','唯一技能','发育方向','职业预览','怎么用','限制与代价','怎么练'],newJobs.map(x=>[x[0],x[1],x[2],x[6],x[3],x[7],x[8],x[4]]),88)
R(b,'C7:C12').format.font={...font,bold:true}
R(b,'I7:I12').format.fill='#E0EEF2'
band(b,14,'I','成长门槛与技能数值')
tab(b,16,['编号','角色','提高的属性','二、三、四级门槛','进度判定','一级至四级数值','计数方式','结算示例'],newJobs.map((x,i)=>[x[0],x[1],x[9],x[15].join(' / ')+' '+x[14],x[13],x[16].map(n=>i===1?Math.round(100*n)+'%':n).join(' / '),['不同种类去重','反杀累计','有效治疗累计','悬赏结算累计','额外贯穿累计','单发最高纪录'][i],x[17]]),63)
R(b,'E17:E22').format.fill='#E0EEF2'
val(b,'B23','只计真实敌对野怪和实际结算的战斗成果。空放、等待、攻击友方和重复刷召唤物均无效。达到门槛后的下一次技能使用新数值。')
R(b,'B23').format.rowHeight=19
band(b,25,'I','角色来源与特效安排')
tab(b,27,['编号','角色','作品','参考地图技能','特效时机与位置','对应模型','取舍','角色资料'],newJobs.map(x=>[x[0],x[1],x[5],x[18],x[10],x[11].map(name=>name.split('\\').pop()).join('\n'),x[19],x[1]+'官方资料']),68)
R(b,'I28:I33').format.font={...font,color:'#0966A0',underline:'single'}
val(b,'B35','模型和贴图已单独整理。技能数值与演出时机为本图提案，尚未在游戏内验证。')
R(b,'B35').format.rowHeight=18
setup(c,'从资源起步到后期输出',[154,248,262,242,258,230],'根据物编和触发器推演常规生存模式。缺少对局记录，无法判断各路线的使用率与胜率。',18)
tab(c,6,['路线','起步条件','中期投入','后期靠什么输出','平衡判断','同资源实测重点'],[
['共同起步','帐篷靠近化石挖掘地，采木并安排挖掘。','先保障供电、视野与退路，再让基础学院升级为所需分院。','悬赏、掉落和计算机设备可补收入，为主力路线供资。','禁建基础学院会同时切断多条研究线。151 的基础科技补偿无法替代后续选择。','记录首次稳定收入、首座分院和第一波守住的时间。'],
['武馆近战','匕首提供 12 攻击。建武馆后学基础战斗。','连击、铁布衫和空手道兼顾输出与生存。高阶研究可补 50 攻击和 50% 攻速。','武道极境需 3000 金和 3000 木，提供 400 攻击与魔法免疫。','150 开局就能拿到武道极境，降低了成型成本。相比之下，普通本体需要近身承伤。','分开测 150、普通职业和 156，比较相同投入下的首领击杀时间与受伤量。'],
['火力远程','在枪店买枪和弹药，到火力中心研究。','保养减少故障，精英战斗技术解锁双枪。','双枪配合攻速、装备和走位，维持远程火力。','弹药、物品栏和换位影响持续伤害。只比较单枪面板会低估双持，也会漏掉断火。','同一目标连续射击 60 秒，记录耗弹、伤害和停火秒数。'],
['捕捉与训练','用网捕龙。生物学院研究恐龙饮食和恐龙训练。','升级训练中心，饮食四级后可走基因计划，补背包、撕裂爪或抗晕。','巨噬迅猛龙、远古迅猛龙抹杀者等近战主力，可承伤并带装备。','单体上限高。成长分支存在随机判定，贴身时间和死亡损失会左右整局收益。','追踪捕捉次数、首次进化时间、阵亡重练成本和有效贴身时间。'],
['多龙协作','早期驯龙或职业发放随从，分担采木与战斗。','让前排接敌，其他龙合围。按用途选择恢复、背包或输出基因。','群体围攻和个体进化共同成长。龙模式另有招募、吞噬规则。','数量能放大群体增益，也会造成拥堵。温蒂一次只能救治一个目标，不能同时抬起整队血量。','同预算比较一只主龙和三只龙，记录卡位与有效治疗量。'],
['远程守塔','由基础小塔分支建枪塔或步哨枪，补实验室与供电。','物理学院解锁激光、火箭、共振。计算机设备和装填研究可辅助。','核子塔、全弹发射塔及部分职业可用的核聚变塔，结合智控核心。','高频塔从固定加攻中受益大。火箭兼顾射程与范围，共振可导电，不能只按单目标排位。','分别打单体与密集群怪，控制核心数量、目标护甲和进场距离。'],
['地洞与堡垒','特殊建筑物升级地洞，需要机械学会与供电。','升级避难所并驻人吸引敌军。工程学拒马可解锁反恐龙堡垒。','堡垒承压叠加攻击并多重射击，后方塔阵持续输出。','裸攻较低，承压时有嘲讽和多目标收益。驻军聚怪后，惠惠可选择落点集中清场。','对比空堡和驻军堡，记录拉怪数、波次耗时、维修成本与后排损失。'],
['机械和空中支援','通过火力或机械研究生产机械兵、改装载具。','未来战士和自造直升机承担机动火力、转运和救援。','部分单位能安装智控核心。自造战斗运输机与逃生直升机用途不同。','正面裸攻低于顶级龙和塔。机动、运输和救援不能折算成同等站桩伤害。','比较转场时间、运输收益与远程威胁下的存活率。']
],76)
setup(d,'同一颗智控核心对各单位的影响',[92,255,85,75,77,70,70,85,98,100,110,112,112],'地图物编及 1.27.1 默认数据。只计算第一武器的连续普攻，不含护甲、技能、科技、弹药、攻速上限与走位。',42)
val(d,'B6','单层攻击');val(d,'C6',100);val(d,'D6','攻速增幅');val(d,'E6',0.8);fmt(d,'E6','0%')
val(d,'F6','依据 A0SU、A1Z0 和 JPX_InstallZhikong。能安装指脚本允许的单位类型。')
tab(d,8,['单位代码','名称','生命','射程','基础攻','骰数','面数','间隔（秒）','平均单击','基础秒伤','能安装核心','一层秒伤','秒伤增量'],stats.map(r=>[...r.slice(0,8),null,null,r[8]?'是':'否',null,null]))
const end=stats.length+8
R(d,'J9:K'+end).formulas=stats.map((_,i)=>{let n=i+9;return ['=F'+n+'+G'+n+'*(H'+n+'+1)/2','=J'+n+'/I'+n]})
R(d,'M9:N'+end).formulas=stats.map((_,i)=>{let n=i+9;return ['=IF(L'+n+'="是",(J'+n+'+$C$6)*(1+$E$6)/I'+n+',"不适用")','=IF(L'+n+'="是",M'+n+'-K'+n+',"不适用")']})
fmt(d,'D9:H'+end,'#,##0');fmt(d,'I9:I'+end,'0.000');fmt(d,'J9:N'+end,'#,##0.0')
right(d,'D9:N'+end);R(d,'K9:K'+end).format.fill='#DFEAF1';R(d,'N9:N'+end).format.fill='#E0EEF2'
d.freezePanes.freezeRows(8)
val(d,'B41','普通幸存者只列裸身数值。全弹塔另有四项自动火力，堡垒有驻军和反击，巨兽以进化后的形态列示。')
val(d,'B42','一层秒伤按每击加 100、攻速加 80% 推算。极短间隔可能受到引擎限制，表中数据不能直接当实战伤害。')
setup(e,'职业背景如何决定玩家拿到的特性',[175,305,348,367],'现图依据 JPX_job_offer、JPX_job_finish、tkz_Special_Survivors 及各职业后续触发器。设计意图根据实际效果归纳。',20)
tab(e,6,['设计方式','原图案例','如何影响发育','新增时沿用的原则'],[
['先预览后发放','玩家先读职业背景。选定时间与模式后，有 5 秒可按一次 Tab。','最终确定后给通用匕首，再按编号发职业特性。职业说明写进任务栏。','预览说明职业靠什么触发。选定后列出冷却、上限和成长条件。'],
['专业经历带来技术','3号核聚变研究员掌握核子学和电磁知识，能建职业限定设施。','同一条建塔路线中，职业可以改变科技门槛或终点。','御坂美琴亲手发射代币。可以利用塔阵形成的狭道打出贯穿。'],
['工作经历带来物资','20号驯龙生物学家有网、恐龙饮食三级和训练科技。','开局就能尝试捕捉，还能更早让龙承担采集或战斗。','温蒂能救治驯龙。玩家仍要自己捕捉、训练，或与队友合作。'],
['意外经历改变身体','2号丧尸病毒实验体在逃出实验室后受感染，获得体质与低血量机制。','危险状态能触发特性，鼓励在战斗和退场之间做决定。','两仪式要抓住出刀收尾的时机，琴里则在低血量时争取反杀。'],
['角色能力融入岛上规则','98 号蜘蛛侠获得蛛丝与武馆第一页。155 号尤里可控制单位，始祖和终局首领除外。','保留容易辨认的招牌动作，并针对首领和地图胜利条件设限。','采用蓝染的写法，直接交代角色身份和核心能力。两仪式对首领只能造成普通技能伤害。'],
['个人成长','147 号路过的光头训练四项体能。148 号烙印消耗首格物品和生命换永久攻击。','触发器记录训练过程或消耗资源，让职业在开局后持续影响打法。','拉克萨斯交付悬赏，惠惠挑战单次击杀纪录。成长条件独立于施法次数。'],
['限制与补偿','151号把基础学院上限设为零，换取赏金、武馆基础研究和十杀成长。','物理、生物、火力、工程等分院共用入口。锁学院会让中途改路线更困难。','只暂停这一编号。152 的利刃华尔兹与 153 的巨人杀手保持可用。']
],62)
setup(a,'侏罗纪公园：始祖复苏职业更新提案',[185,178,184,365,315],'2026 年 12 月 23 日拟案。对照当前地图，职业调整尚未写入。',23)
tab(a,6,['项目','当前','拟调整后','改动内容','对玩家的影响'],[
['随机池职业数',null,null,'保留原有停用项，暂停 151，增加 156 至 161。','净增五个可抽职业。原有职业编号不变。'],
['最低首抽概率',null,null,'旧池按顺序判定。任一职业命中就停止，整轮未命中才重来。','原本最难出现的是 140、143、144 号。'],
['最高首抽概率',null,null,'每个启用职业仅保留一份，直接等概率抽取。','原先最常出现的 6 号私校教师将与其他职业等概率。'],
['Tab 重随','排除当前职业','排除当前职业','保持一次机会和 5 秒选择时间。重随时其余职业等概率。','首抽和固定重随一次的最终分布均匀。按喜好选择是否重随会改变实际保留率。'],
['151 资深游戏玩家','可抽到','暂时禁用','同时排除首抽、Tab 和测试指定。保留旧逻辑，方便恢复。','保留同背景的 152 和 153，避免误禁。'],
['新增职业','无','每人一招','两仪式、五河琴里、温蒂、拉克萨斯、御坂美琴与惠惠，均使用角色本名。','按战斗成果成长，保留学院。技能和对应特效见「新增职业」。']
],47)
fx(a,'C7',"=COUNTIF('职业概率'!E7:E167,\">0\")");fx(a,'D7',"='职业概率'!E169")
fx(a,'C8',"=SMALL('职业概率'!E7:E167,COUNT('职业概率'!E7:E167)-C7+1)");fx(a,'C9',"=MAX('职业概率'!E7:E167)")
fx(a,'D8',"='职业概率'!F169");fx(a,'D9',"='职业概率'!F169")
fmt(a,'C8:D9',pct);right(a,'C7:D9')
R(a,'D7:D9').format.fill='#DCEBF1';R(a,'D7:D9').format.font={...font,bold:true}
band(a,14,'F','优先验证的平衡问题')
tab(a,16,['对象','风险来源','可能受益方','当前证据','建议'],[
['智控核心','固定攻击叠加攻速','高频塔与部分龙','脚本允许部分非塔单位安装。每层加 100 攻击和 80% 攻速，物品提示只写了攻击。','优先比较同预算下一层和三层的清场时间，再决定是否调整适用单位或收益。'],
['近战与驯龙','成型时间差异','150 号与早期强龙','武道极境可以开局发放，龙的高级形态有概率门槛。装备与基因会进一步拉开差距。','比较前期存活率、中期击杀速度和后期首领战。实测前保留原数值。'],
['守点与游猎','对局场景差异','堡垒与远程塔','驻军嘲讽与多重射击适合密集防守。固定阵地无法随队转场。','同难度下分别记录守点、野外狩猎和撤离表现。暂时无法据此认定各路线平衡。']
],54)
val(a,'B21','排除首抽后，指定的另一职业在 Tab 重随中的概率')
fx(a,'E21','=IFERROR(1/(D7-1),"n.a.")');fmt(a,'E21',pct)
val(a,'B22','抽一次并重随一次，看到某个指定职业的概率')
fx(a,'E22','=2*D8');fmt(a,'E22',pct)
for(const [s,r] of [[a,'B21:E22'],[g,'B162:J163'],[f,'B168:G169']])R(s,r).format.rowHeight=14;wb.recalculate()
console.log((await wb.inspect({kind:'region',sheetId:a.name,range:'B6:D9',maxChars:650})).ndjson)
console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!',options:{useRegex:true,maxResults:4}})).ndjson)
console.log(R(a,'C7:D9').values,R(f,'E168:G168').values)
await (await SpreadsheetFile.exportXlsx(wb)).save('始祖复苏职业更新提案-角色成长版.xlsx')
for(let [i,s] of [a,b,c,d,e,f,g,b].entries()){ if(i===3||i===6) continue
let range=['A1:F22','A1:I23','A1:G14','A1:N17','A1:E13','A161:I167','A1:J12','A25:I35'][i]
fs.writeFileSync('preview'+i+'.png',new Uint8Array(await (await wb.render({sheetName:s.name,range,scale:.85,format:'png'})).arrayBuffer()))
}
