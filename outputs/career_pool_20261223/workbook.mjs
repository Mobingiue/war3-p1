import {SpreadsheetFile,Workbook} from '@oai/artifact-tool'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const newJobs=JSON.parse(fs.readFileSync('characters.json','utf8'))
const {list,rolls,stats}=JSON.parse(fs.readFileSync('snapshot.json','utf8'))
const wb=Workbook.create()
const names=['更新总览','新增职业','发育路线','输出对比','职业设计','职业概率','旧池推算','面板试算','击杀试算']
const [a,b,c,d,e,f,g,h,q]=names.map(x=>wb.worksheets.add(x))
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
const all=list.concat(newJobs.map(x=>[x[0],x[1],x[3],'【'+x[2]+'】'+x[17]+x[18]+x[4]+x[5]+x[7]+x[8]+' 冷却 '+x[9]+' 秒。']))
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
setup(b,'每人一招，击杀直接提升现有属性',[77,116,159,132,284,231,202,260],'普攻也能刷。满足条件的每次击杀都直接增加本局面板属性，不用接任务或练技能。黄色输入格和收益对比见「击杀试算」。',35)
tab(b,6,['编号','角色','唯一技能','冷却（秒）','职业预览','怎样刷','击杀奖励','技能如何变强'],newJobs.map(x=>[x[0],x[1],x[2],x[9],x[3],x[17],x[18],x[5]+x[15]]),99)
R(b,'C7:C12').format.font={...font,bold:true}
R(b,'E7:E12').format.fill='#E0EEF2'
right(b,'E7:E12')
band(b,14,'I','施放方式、冷却与上限')
tab(b,16,['编号','角色','作用方式','原冷却（秒）','新冷却（秒）','操作与触发','范围与代价','限制与结算'],newJobs.map(x=>[x[0],x[1],x[14],x[13]??'每天一发',null,x[4],x[7],x[8]+x[16]]),103)
R(b,'F17:F22').formulas=newJobs.map((_,i)=>['=E'+(i+7)])
R(b,'F17:F22').format.fill='#E0EEF2'
right(b,'E17:F22')
val(b,'B23','爆裂魔法按吟唱完成时的蓝量计算伤害与范围。爆炸击杀只改变下一发的面板。每次成功释放后至少间隔 180 秒。')
R(b,'B23').format.rowHeight=19
band(b,25,'I','技能特效')
tab(b,27,['编号','角色','技能','表现位置','播放时机','模型文件','何时清理','角色资料'],newJobs.map((x,i)=>[x[0],x[1],x[2],['本人和目标','本人','治疗目标','本人前方','指尖至射线末端','吟唱落点'][i],x[10],x[11].map(name=>name.split('\\').pop()).join('\n'),['斩击结束','受伤、死亡或四秒结束','治疗完成','一次挥拳后','光束消失后','引爆或吟唱中断'][i],x[1]+'资料']),59)
R(b,'I28:I33').format.font={...font,color:'#0966A0',underline:'single'}
val(b,'B35','技能数值和特效时机均为提案，未在游戏内测试。各职业的击杀收益见「击杀试算」，科技与草药影响见「面板试算」。')
R(b,'B35').format.rowHeight=18
setup(h,'现有面板能打多少伤害、回多少血',[155,118,116,112,114,116,110,350],'以普通幸存者为例。前三列样本对应不同研究组合，可修改黄色单元格，查看属性变化对技能的影响。伤害未扣减目标护甲与抗性。',46)
tab(h,6,['自身面板','初始','武馆强化','高阶强化','自定义','单位','属性来源','样本取值依据'],[
['生命上限',null,null,null,5000,'点','生命','初始 200。太极卸劲加 1000，极限战斗强化再加 150。'],
['基础攻击',0,null,null,1000,'点','主武器','取主武器基础值与已生效的攻击科技。排除骰子、装备绿字、暴击和额外伤害。'],
['法力上限',100,null,null,500,'点','法力','内功呼吸法增加 200。示例未加入人类基因工程的百分比加成。'],
['剩余法力比例',1,1,1,0.5,'占上限','施法时','惠惠按吟唱完成时的实际法力结算。其他角色用法力上限。'],
['实际法力',null,null,null,null,'点','当前法力','法力比例为零时不能发动爆裂魔法。'],
['目标生命上限',200,1200,2500,25000,'点','治疗目标','以队友或任意驯龙为例，可单独改变目标血量。'],
['目标缺血比例',.5,.5,.5,.5,'占上限','治疗目标','只结算实际缺失的血量。']
],(_,i)=>i===1||i===2||i===0?34:31)
fx(h,'C7',"='输出对比'!D9")
fx(h,'D7','=C7+$D$35');fx(h,'E7','=D7+$D$38')
fx(h,'D8','=C8+$E$34');fx(h,'E8','=D8+SUM($E$37:$E$39)')
fx(h,'D9','=C9+$F$36');fx(h,'E9','=D9')
R(h,'C11:F11').formulas=[['=C9*C10','=D9*D10','=E9*E10','=F9*F10']]
for(const range of ['F7:F9','C10:F10','C12:F12','C13:F13']){
 R(h,range).format.fill='#FFF1BF'
 R(h,range).dataValidation={rule:/10:|13:/.test(range)?{type:'decimal',operator:'between',formula1:0,formula2:1}:{type:'whole',operator:'greaterThanOrEqual',formula1:0}}
}

fmt(h,'C7:F13','#,##0.0');fmt(h,'C10:F10','0%');fmt(h,'C13:F13','0%');right(h,'C7:F13')
band(h,15,'I','单次效果试算')
const samples=[
['两仪式','伤害','单体','出刀只结算一次。无视护甲，不能直接处决首领。','MIN(@7*35%+@8*1.6,@7*110%)'],
['五河琴里','回复','四秒合计','低血触发后能完整脱战四秒才有此回复量。','MIN(@7*8%,@9*40%)'],
['温蒂','治疗','单个目标','同时受自身面板、目标血量上限和实际缺血限制。','MIN(@7*6%+@9*30%,@12*8%,@12*@13)'],
['拉克萨斯','伤害','每个目标','扇形内最多五名敌人。','MIN(@7*20%+@8*1.2,@7*80%)'],
['御坂美琴','伤害','首目标','先按法力和基础攻击计算，再限制单次上限。','MIN(@9*80%+@8*1.5,@9*4)'],
['御坂美琴','伤害','后续每人','仅后续最多四人按首目标面板伤害的 70% 结算。','@22*70%'],
['惠惠','伤害','每个目标','零法力不能发动。每个目标最高受到 2400 点伤害。','MIN(@11*4,2400)'],
['惠惠','范围','爆炸半径','实际耗蓝越多范围越大。满 600 点耗蓝时达到最大半径 550。','IF(@11>0,MIN(550,250+@11/2),0)']]
tab(h,17,['角色','初始','武馆强化','高阶强化','自定义','效果','口径','计算条件'],samples.map(([n,u,k,desc])=>[n,null,null,null,null,u,k,desc]),32)
const required=[[7,8],[7,9],[7,9,12,13],[7,8],[8,9],[22],[9,10],[9,10]]
R(h,'C18:F25').formulas=samples.map((row,i)=>['C','D','E','F'].map(k=>'=IF(COUNT('+required[i].map(n=>k+n).join(',')+')<'+required[i].length+',"待填写",'+row[4].replaceAll('@',k)+')'))
fmt(h,'C18:F24','#,##0.0');right(h,'C18:F24')
R(h,'F18:F25').format.fill='#DFEDF4'
band(h,26,'I','五河琴里受击测试')
tab(h,28,['同一生命上限','初始','武馆强化','高阶强化','自定义','单位','恢复时间','假设已满足触发条件'],[
['旧案最高回复',null,null,null,null,'点','六秒','旧案最高可恢复生命上限的 50%。'],
['新案完整回复',null,null,null,null,'点','四秒','触发后每秒一次，完整恢复也不超过生命上限的 8%。'],
['刚回一次又受伤',null,null,null,null,'点','一秒','第二次回血前受伤，后续三次全部取消。'],
['一秒内再次受伤',0,0,0,0,'点','未恢复','首次回复前受伤，本次不回血，仍然消耗冷却。']
],30)
for(const k of ['C','D','E','F']){
 fx(h,k+'29','=IF(COUNT('+k+'7)<1,"待填写",'+k+'7*50%)')
 fx(h,k+'30','='+k+'19')
 fx(h,k+'31','=IF(COUNT('+k+'30)<1,"待填写",'+k+'30/4)')
}
fmt(h,'C29:F32','#,##0.0');right(h,'C29:F32')
tab(h,33,['科技或来源','编号','生命加值','攻击加值','法力加值','单位','样本','依据'],[
['基础武馆攻击','四项',0,null,0,'点','武馆强化','基本战斗技巧、进阶战斗技巧、空手道、中国功夫。'],
['太极卸劲','R3TC',1000,0,0,'点','武馆强化','研究后由脚本增加生命上限，同一幸存者只加一次。'],
['内功呼吸法','R01M',0,0,200,'点','武馆强化','研究后增加幸存者法力上限。'],
['百家武术与电流神拳','两项',0,null,0,'点','高阶强化','两项研究各加 30 攻击。'],
['极限战斗强化','R01W',150,50,0,'点','高阶强化','高阶学院研究。'],
['武道极境','R02N',0,400,0,'点','高阶强化','只计本体攻击加值，魔法免疫不折算成伤害。']
],32)
fx(h,'E34','=4+5+10+5');fx(h,'E37','=30+30')
right(h,'D34:F39')
val(h,'B41','依据当前地图的单位与科技数据、太极卸劲结算脚本和草药使用脚本。研究组合用于比较，实际强度以生效后的面板为准。')
val(h,'B42','主动刷取掉落的草药，服用后随机增加 10 至 40 攻击、50 至 150 生命或 5 至 30 护甲。护甲只提高生存能力。')
val(h,'B43','样本均为数值推演。初始攻击栏使用主武器基础值 0，第一武器另有一点骰子伤害。')
val(h,'B44','例如两仪式在武馆强化后服用草药，若获得 30 点攻击，刀伤增加 48 点。若获得 100 点生命，刀伤增加 35 点。两次计算均未触及上限。')
val(h,'B45','琴里在武馆强化后继续堆生命，法力上限保持 300 时，整次回复最多 120 点。温蒂救助高血量驯龙时同样受自身面板限制。')
R(h,'B41:I45').format.rowHeight=16
h.freezePanes.freezeRows(6)
setup(q,'击杀后，面板和技能一起变强',[125,125,116,103,114,120,122,120,210],'黄色格可改。每行单独模拟一名角色，从普通幸存者的初始面板开始。击杀数只用于试算，游戏中每次直接加属性。',41)
tab(q,6,['角色','增长属性','有效击杀数','每只增加','加成上限','实际加成','击杀前','击杀后','触发方式'],newJobs.map((x,i)=>[x[1],x[19],50,x[20],x[21],null,null,null,x[17]]),51)
const statRows=[8,7,9,8,9,9]
const base=n=>"'面板试算'!$C$"+n
for(let i=0;i<6;i++){
 const n=i+7
 fx(q,'G'+n,'=IF(COUNT(D'+n+')<1,"待填写",MIN(E'+n+'*D'+n+',F'+n+'))')
 fx(q,'H'+n,'='+base(statRows[i]))
 fx(q,'I'+n,'=IF(COUNT(G'+n+')<1,"待填写",H'+n+'+G'+n+')')
}
band(q,14,'J','同样的招式，击杀前后效果对比')
tab(q,15,['角色','单次效果','击杀前','击杀后','增加量','覆盖方式','原距离','新距离','试算条件'],newJobs.map((x,i)=>[x[1],['斩击伤害','总回复','单体治疗','每人伤害','首击伤害','每人伤害'][i],null,null,null,['贴身距离','自身','施法距离','扇形半径','贯穿长度','爆炸半径'][i],null,null,['固定贴身距离，不随攻击增加。','连续四秒没有受伤，回复才能吃满。','目标生命及缺血比例取「面板试算」武馆强化列。','扇形角度不变，最多命中五人。','其余目标各受首击的七成伤害。','按满蓝计算。缺蓝时看下方试算。'][i]]),43)
for(let i=0;i<6;i++){
 const n=i+16,m=i+7
 for(const [attr,result,area] of [['H','D','H'],['I','E','I']]){
  const cell=attr+m
  const at=row=>row===statRows[i]?cell:row===11?cell:row>11?"'面板试算'!$D$"+row:base(row)
  const expr=samples[[0,1,2,3,4,6][i]][4].replace(/@(\d+)/g,(_,r)=>at(+r))
  const span=['180','','MIN(850,500+'+cell+'/2)','MIN(500,300+'+cell+'/4)','MIN(1500,900+'+cell+')','MIN(550,250+'+cell+'/2)'][i]
  const guard='=IF(COUNT('+cell+(i===2?','+at(12)+','+at(13):'')+')<'+(i===2?3:1)+',"待填写",'
  fx(q,result+n,guard+expr+')')
  if(span)fx(q,area+n,guard+span+')')
  else val(q,area+n,'自身')
 }
 fx(q,'F'+n,'=IF(COUNT(D'+n+':E'+n+')<2,"待填写",E'+n+'-D'+n+')')
}
band(q,23,'J','惠惠每次击杀直接加蓝，爆炸威力和半径看引爆时消耗的蓝量')
tab(q,25,['此前击杀','法力上限','已耗法力','引爆耗蓝','每人伤害','爆炸半径','本次击杀','爆后余蓝','爆后法力上限'],[0,25,50,100,150,50,50].map((v,i)=>[v,null,[0,0,0,0,0,80,200][i],null,null,null,10,null,null]),22)
for(let n=26;n<=32;n++){
 const guard=(inputs,num,expr)=>'=IF(COUNT('+inputs+')<'+num+',"待填写",'+expr+')'
 fx(q,'C'+n,guard('B'+n,1,'$H$12+MIN($F$12,B'+n+'*$E$12)'))
 fx(q,'E'+n,guard('C'+n+':D'+n,2,'MAX(0,C'+n+'-D'+n+')'))
 fx(q,'F'+n,guard('E'+n,1,'MIN(2400,4*E'+n+')'))
 fx(q,'G'+n,guard('E'+n,1,'IF(E'+n+'>0,MIN(550,250+E'+n+'/2),0)'))
 fx(q,'I'+n,guard('C'+n+',E'+n+',H'+n,3,'IF(E'+n+'>0,MIN($H$12+$F$12-C'+n+',H'+n+'*$E$12),0)'))
 fx(q,'J'+n,guard('C'+n+',I'+n,2,'C'+n+'+I'+n))
}
for(const s of ['D7:D12','B26:B32','D26:D32','H26:H32']){
 R(q,s).format.fill='#FFF1BF'
 R(q,s).dataValidation={rule:{type:'whole',operator:'greaterThanOrEqual',formula1:0}}
}
for(const s of ['I7:I12','E16:E21','I16:I21','F26:G32'])R(q,s).format.fill='#DFEDF4'
for(const s of ['D7:I12','D16:F21','H16:I21','B26:J32'])right(q,s)
for(const s of ['D16:F21','H16:I21','G26:G32'])fmt(q,s,'#,##0.0')
val(q,'B33','每行独立试算。已耗法力指引爆前缺少的法力。本次击杀是假设值，只影响爆后的两列。空蓝无法引爆，本次击杀按零处理。')
band(q,35,'J','哪些击杀计入成长')
val(q,'B37','沿用普通生存模式的恐龙击杀判定，只计敌对野怪。排除友军、自有单位、召唤物、建筑和转赠的杀敌点。每只敌怪死亡只结算一次。')
val(q,'B38','角色本人须存活。默认限本体普攻或技能完成击杀。温蒂可以带龙参战，美琴可以和自己的塔配合，具体条件见上表。')
val(q,'B39','加成只在本局保留。武馆、学院和草药照常叠加，不占用职业加成上限。增加生命或法力上限时不补当前值，只有惠惠同时回蓝。')
val(q,'B40','同一次范围攻击先锁定面板、目标和范围，再结算死亡与加成。食人模式另有击杀加攻规则，叠加表现需要单独实测。')
val(q,'B41','参考地图脚本中的 Trig_SurvivorKills_Actions、JPX_JXGiveKills 和 JPX_CannibalOnKill。新增的属性奖励、上限和技能系数均为提案。')
q.freezePanes.freezeRows(6)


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
['先预览后发放','玩家先读职业背景。选定时间与模式后，有 5 秒可按一次 Tab。','最终确定后给通用匕首，再按编号发职业特性。职业说明写进任务栏。','预览说明身份与招式。选定后列出冷却、面板系数和使用限制。'],
['专业经历带来技术','3号核聚变研究员掌握核子学和电磁知识，能建职业限定设施。','同一条建塔路线中，职业可以改变科技门槛或终点。','美琴打伤目标后，由自己的塔在 5 秒内击杀也能加法力。法力越高，电磁炮射得越远。'],
['工作经历带来物资','20号驯龙生物学家有网、恐龙饮食三级和训练科技。','开局就能尝试捕捉，还能更早让龙承担采集或战斗。','温蒂随自己的驯龙出战，附近驯龙击杀也能增加她的法力上限，提升治疗量与施法距离。'],
['意外经历改变身体','2号丧尸病毒实验体在逃出实验室后受感染，获得体质与低血量机制。','危险状态能触发特性，鼓励在战斗和退场之间做决定。','两仪式需要贴身出刀。琴里触发火焰羽衣后要撤出战斗，再次受伤会失去后续回复。'],
['角色能力融入岛上规则','98 号蜘蛛侠获得蛛丝与武馆第一页。155 号尤里可控制单位，始祖和终局首领除外。','保留容易辨认的招牌动作，并针对首领和地图胜利条件设限。','采用蓝染的写法，直接交代角色身份和核心能力。两仪式不直接处决首领。'],
['个人成长','147 号路过的光头训练四项体能。148 号烙印消耗首格物品和生命换永久攻击。','触发器记录训练过程或消耗资源，让职业在开局后持续影响打法。','击杀直接增长攻击、生命或法力。惠惠每杀一只加 2 点法力上限并回 2 点蓝，下一发更强、范围更大。'],
['限制与补偿','151号把基础学院上限设为零，换取赏金、武馆基础研究和十杀成长。','物理、生物、火力、工程等分院共用入口。锁学院会让中途改路线更困难。','只暂停这一编号。152 的利刃华尔兹与 153 的巨人杀手保持可用。']
],62)
setup(a,'侏罗纪公园：始祖复苏职业更新提案',[185,178,184,365,315],'本版按击杀直接增加属性，详见「新增职业」与「击杀试算」。职业调整尚未写入地图。',23)
tab(a,6,['项目','当前','拟调整后','改动内容','对玩家的影响'],[
['随机池职业数',null,null,'保留原有停用项，暂停 151，增加 156 至 161。','净增五个可抽职业。原有职业编号不变。'],
['最低首抽概率',null,null,'旧池按顺序判定。任一职业命中就停止，整轮未命中才重来。','原本最难出现的是 140、143、144 号。'],
['最高首抽概率',null,null,'每个启用职业仅保留一份，直接等概率抽取。','原先最常出现的 6 号私校教师将与其他职业等概率。'],
['Tab 重随','排除当前职业','排除当前职业','保持一次机会和 5 秒选择时间。重随时其余职业等概率。','首抽和固定重随一次的最终分布均匀。按喜好选择是否重随会改变实际保留率。'],
['151 资深游戏玩家','可抽到','暂时禁用','同时排除首抽、Tab 和测试指定。保留旧逻辑，方便恢复。','保留同背景的 152 和 153，避免误禁。'],
['新增职业','无','每人一招','两仪式、五河琴里、温蒂、拉克萨斯、御坂美琴与惠惠，均使用角色本名。','击杀直接加属性。看「新增职业」了解刷法，改「击杀试算」黄色格比较收益。']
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
// Exercise caps, interrupted recovery, no missing health and depleted mana before export.
const saved=R(h,'F7:F10').values
const missing=R(h,'F13').values
R(h,'F7:F10').values=[[200],[1000],[100],[0]]
val(h,'F13',0)
wb.recalculate()
for (const [i,v] of [220,16,0,160,400,280,0,0].entries()) assert.ok(Math.abs(R(h,'F'+(18+i)).values[0][0]-v)<1e-7)
assert.equal(R(h,'F31').values[0][0],4)
R(h,'F7:F10').values=saved
R(h,'F13').values=missing
wb.recalculate()
console.log((await wb.inspect({kind:'region',sheetId:a.name,range:'B6:D9',maxChars:650})).ndjson)
console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!',options:{useRegex:true,maxResults:4}})).ndjson)
console.log(R(a,'C7:D9').values,R(f,'E168:G168').values)
await (await SpreadsheetFile.exportXlsx(wb)).save('始祖复苏职业更新提案-击杀成长版.xlsx')
for(let [i,s] of [a,b,c,d,e,f,g,b,h,h,q,q].entries()){ if([2,3,6,7,9].includes(i)) continue
let range=['A1:F22','A1:I23','A1:G14','A1:N17','A1:E13','A161:I167','A1:J12','A25:I35','A1:I25','A26:I45','A1:J22','A23:J41'][i]
fs.writeFileSync('preview'+i+'.png',new Uint8Array(await (await wb.render({sheetName:s.name,range,scale:.85,format:'png'})).arrayBuffer()))
}
