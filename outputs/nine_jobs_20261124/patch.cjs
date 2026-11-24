const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert');
const root=path.resolve(__dirname,'../..');
const dir=__dirname;
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const file=n=>path.join(dir,n);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(args)=>cp.execFileSync(w2l,args,{cwd:path.dirname(w2l),encoding:'utf8'});
assert.equal(hash(map),hash(release),'working and release maps differ');
run(['mpqget',map,'war3map.j',file('fresh.j')]);
assert([hash(file('current.j')),hash(file('patched.j'))].includes(hash(file('fresh.j'))),'map script changed outside this patch');
let source=fs.readFileSync(file('current.j'),'utf8').replace(/\r?\n/g,'\r\n');
const nl='\r\n';
const globals=[
 'hashtable JPX_nine_hash=null','trigger JPX_nine_damageTrigger=null','trigger JPX_nine_hurtTrigger=null',
 'boolean JPX_nine_extraDamage=false','boolean JPX_nine_giantActive=false','integer JPX_nine_tickCount=0',
 'integer array JPX_nine_push','integer array JPX_nine_sit','integer array JPX_nine_squat','integer array JPX_nine_run',
 'integer array JPX_nine_attackCount','integer array JPX_nine_hurtCount','integer array JPX_nine_switchCount',
 'real array JPX_nine_distance','real array JPX_nine_lastX','real array JPX_nine_lastY',
 'integer array JPX_nine_brand','integer array JPX_nine_basic','integer array JPX_nine_techMask',
 'unit array JPX_nine_lastUnit','boolean array JPX_nine_waltzInvul','real array JPX_nine_waltzSpeed'
].join(nl)+nl;
assert(source.includes('globals'+nl));
source=source.replace('globals'+nl,'globals'+nl+globals);
const jobs=[
 {id:145,desc:'|cffffcc00你是一位史前生物研究员，受邀来到侏罗纪公园调查古生物。营地失联后，你只能带着亲手照料的幼年猛犸象，在这片险地寻找归路。',effect:"call CreateUnit(Player(tkz_z15),'n00S',GetUnitX(tkz_000[tkz_z15]),GetUnitY(tkz_000[tkz_z15]),270.)"},
 {id:146,desc:'|cffffcc00你是一位北极科考队成员，追踪异常气候来到这座岛屿。与你一同幸存的幼年北极熊，或许能帮你们熬过公园里的第一个夜晚。',effect:"call CreateUnit(Player(tkz_z15),'n00I',GetUnitX(tkz_000[tkz_z15]),GetUnitY(tkz_000[tkz_z15]),270.)"},
 {id:147,desc:'|cffffcc00你是一个路过的光头。来到侏罗纪公园后，你仍坚持每天的训练：俯卧撑、仰卧起坐、深蹲和长跑。只要不断重复，强大的力量终会成为你的生存本领。',effect:'call JPX_NineApply(tkz_z15)'},
 {id:148,desc:'|cffffcc00你是一位铁甲战士，流落到侏罗纪公园时只剩一身战甲。你能以生命为代价，将手中的物资烙印为自身的力量。',effect:'call JPX_NineApply(tkz_z15)'},
 {id:149,desc:'|cffffcc00你是一位追踪者，持续追寻黑夜王的下落。族人遭到杀害后，你凭敏锐的第六感和剑术走过无数生死关头，决心在这座危机四伏的公园里继续追猎。',effect:'call JPX_NineApply(tkz_z15)'},
 {id:150,desc:'|cffffcc00你是一位阿斯塔特。即使迷失在史前巨兽横行的公园，你仍牢记誓言：为了帝皇！武道极境是你迎敌的根基。',effect:"call SetPlayerTechResearchedSwap('R02N',1,Player(tkz_z15))\ncall JPX_DojoMagicImmune(tkz_000[tkz_z15],true)"},
 {id:151,desc:'|cffffcc00你是一名资深游戏玩家，来到侏罗纪公园后，感觉自己获得了一点点游戏内的特性。你无法建造学院，却熟悉赏金与武馆的基本功；每十次狩猎都会带来新的突破。',effect:"call SetPlayerTechMaxAllowedSwap('h00Y',0,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R00Q',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R00S',1,Player(tkz_z15))\nset udg_BountyBonusResearch[tkz_z15+1]=2\ncall SetPlayerTechResearchedSwap('R01B',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R01C',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R01D',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R01E',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R01F',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R01G',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R01H',1,Player(tkz_z15))"},
 {id:152,desc:'|cffffcc00你是一名资深游戏玩家，来到侏罗纪公园后，感觉自己获得了一点点游戏内的特性。你能施展利刃华尔兹，在短暂的无敌身姿中以最快速度穿过险地。',effect:'call JPX_NineApply(tkz_z15)'},
 {id:153,desc:'|cffffcc00你是一名资深游戏玩家，来到侏罗纪公园后，感觉自己获得了一点点游戏内的特性。你带着专为猎杀巨兽打造的利刃，越庞大的恐龙越难抵挡你的攻击。',effect:"set JPX_nine_giantActive=true\ncall UnitAddItemByIdSwapped('I4J0',tkz_000[tkz_z15])"}
];
const branch=jobs.map(j=>`if(GetRandomInt(1,84)==1)then${nl}return ${j.id}${nl}endif`).join(nl)+nl;
const rollAnchor=`if(GetRandomInt(1,84)==1)then${nl}return 52${nl}endif${nl}`;
assert(source.includes(rollAnchor));
source=source.replace(rollAnchor,rollAnchor+branch);
const previewAnchor=`if(choice==52)then${nl}return "|cffffcc00你是一位侦察特工，救援部队派出你出来确定幸存者们的位置，执行你的任务: 协助其他幸存者支持到救援到达为止吧。"${nl}endif${nl}`;
assert(source.includes(previewAnchor));
source=source.replace(previewAnchor,previewAnchor+jobs.map(j=>`if(choice==${j.id})then${nl}return "${j.desc}"${nl}endif`).join(nl)+nl);
const careerAnchor=`if(JPX_job_choice[tkz_z15]==53)then`;
assert(source.includes(careerAnchor));
const careers=jobs.map(j=>`if(JPX_job_choice[tkz_z15]==${j.id})then${nl}call JPX_NineInit()${nl}call tkz_save_your_job(tkz_z15,"${j.desc}")${nl}${j.effect.replace(/\n/g,nl)}${nl}call tkz_your_job(tkz_z15)${nl}return${nl}endif${nl}`).join('');
source=source.replace(careerAnchor,careers+careerAnchor);
const mechanics=fs.readFileSync(file('item_attack.j'),'utf8').replace(/\r?\n/g,nl)+nl+fs.readFileSync(file('nine_mechanics.j'),'utf8').replace(/\r?\n/g,nl)+nl;
const before='function tkz_Special_Survivors takes';
assert(source.includes(before));
source=source.replace(before,mechanics+before);
const runStart=source.indexOf('function Trig_Run_Actions takes');
const runEnd=source.indexOf('endfunction',runStart);
assert(runStart>=0 && runEnd>runStart);
let runAction=source.slice(runStart,runEnd);
const runOn='set udg_Running[GetConvertedPlayerId(GetOwningPlayer(u))]=true';
assert(runAction.includes(runOn));
runAction=runAction.replace(runOn,runOn+nl+'call JPX_NineToggle(u)');
source=source.slice(0,runStart)+runAction+source.slice(runEnd);
const stopStart=source.indexOf('function Trig_Stop_Running_Actions takes');
const stopEnd=source.indexOf('endfunction',stopStart);
assert(stopStart>=0 && stopEnd>stopStart);
let stopAction=source.slice(stopStart,stopEnd);
const stopOff='set udg_Running[GetConvertedPlayerId(GetOwningPlayer(GetTriggerUnit()))]=false';
assert(stopAction.includes(stopOff));
stopAction=stopAction.replace(stopOff,'if(udg_Running[GetConvertedPlayerId(GetOwningPlayer(GetTriggerUnit()))])then'+nl+'call JPX_NineToggle(GetTriggerUnit())'+nl+'endif'+nl+stopOff);
source=source.slice(0,stopStart)+stopAction+source.slice(stopEnd);
fs.writeFileSync(file('patched.j'),source);
console.log(JSON.stringify({jobs:jobs.map(j=>j.id),bytes:Buffer.byteLength(source),mapHash:hash(map)}));
