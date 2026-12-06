const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const obj=require('../aizen_yuri_jobs_20261202/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before,'maps differ');
for(const [entry,name] of [['war3map.j','current.j'],['war3map.w3a','current.w3a'],['scripts\\blizzard.j','blizzard.j']])run(w2l,['mpqget',work,entry,here(name)]);
const parsed=obj.load(here('current.w3a'),8);assert(parsed.exact);
const all=[...parsed.model.original,...parsed.model.custom],used=new Set(all.map(x=>x.newId));
const specs=[['A1N0','AIsx','Isx1',2,lv=>3*lv/100,'暗夜之力：攻击速度'],['A1N1','AIat','Iatt',0,lv=>3*lv,'暗夜之力：攻击'],['A1N2','AIl1','Ilif',0,lv=>10*lv,'暗夜之力：生命'],['A1N3','Arel','Ihpr',0,lv=>Math.round(30*lv/100),'暗夜之力：生命恢复']];
for(const [id,base,field,type,calc,name] of specs){
 assert(!used.has(id),id);used.add(id);
 const mod=(key,t,level,value)=>({id:key,type:t,level,levelRaw:null,value,end:0});
 const mods=[mod('alev',0,0,100),mod('anam',3,0,Buffer.from(name,'utf8').toString('latin1')),mod('aart',3,0,''),mod('arac',3,0,'')];
 for(let lv=1;lv<=100;lv++)mods.push(mod(field,type,lv,calc(lv)));
 parsed.model.custom.push({oldId:base,newId:id,mods});
}
fs.writeFileSync(here('patched.w3a'),obj.serialize(parsed.model));assert(obj.load(here('patched.w3a'),8).exact);
let j=fs.readFileSync(here('current.j'),'utf8');
function replaceOnce(a,b){assert.equal(j.split(a).length,2,'missing/duplicate marker: '+a.slice(0,80));j=j.replace(a,b)}
const oldDesc='你是一只刚诞生的黑暗怪物，在夜间是你猎杀时间，你有极强的再生能力但是一但到了早上，你便受到严重的烧伤即使你的再生能力也跟不上，你发现在这岛上的人类满有趣的，你便化身为人类的样子和他们混在一起了。';
const newDesc='你是一只化身为人类的黑暗怪物。太阳落山后，你的力量随着午夜临近逐渐增强；午夜最多获得300%攻击速度、300点攻击、1000点额外生命和每秒30点生命恢复。黎明时力量归零，你必须利用黑夜在侏罗纪公园生存。';
assert.equal(j.split(oldDesc).length,3,'preview and career description');j=j.split(oldDesc).join(newDesc);
const start=j.indexOf('function tkz_Nocturnal_creatures_ability_action takes nothing returns nothing');
const end=j.indexOf('function tkz_night_action takes nothing returns nothing',start);assert(start>0&&end>start);
const oldNight=j.slice(start,end);assert(oldNight.includes("UnitAddAbilityBJ('A0J3'")&&oldNight.includes("UnitAddAbilityBJ('A0B6'"));
const night=`function JPX_DarkNightLevel takes real hour returns integer
local real power=0.0
if(hour>=18.0)then
set power=(hour-18.0)/6.0
elseif(hour<6.0)then
set power=(6.0-hour)/6.0
endif
return R2I(power*100.0+0.5)
endfunction
function JPX_DarkApply takes unit u,integer level returns nothing
local real ratio
local real maxhp
if(u==null or GetWidgetLife(u)<=0.405)then
return
endif
if(GetUnitAbilityLevel(u,'A1N0')==level and GetUnitAbilityLevel(u,'A1N1')==level and GetUnitAbilityLevel(u,'A1N2')==level and GetUnitAbilityLevel(u,'A1N3')==level)then
return
endif
set maxhp=GetUnitState(u,UNIT_STATE_MAX_LIFE)
set ratio=GetUnitState(u,UNIT_STATE_LIFE)/RMaxBJ(1.0,maxhp)
call UnitRemoveAbility(u,'A1N0')
call UnitRemoveAbility(u,'A1N1')
call UnitRemoveAbility(u,'A1N2')
call UnitRemoveAbility(u,'A1N3')
if(level>0)then
call UnitAddAbility(u,'A1N0')
call UnitAddAbility(u,'A1N1')
call UnitAddAbility(u,'A1N2')
call UnitAddAbility(u,'A1N3')
call SetUnitAbilityLevel(u,'A1N0',level)
call SetUnitAbilityLevel(u,'A1N1',level)
call SetUnitAbilityLevel(u,'A1N2',level)
call SetUnitAbilityLevel(u,'A1N3',level)
endif
call SetUnitState(u,UNIT_STATE_LIFE,RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE)*ratio))
endfunction
function tkz_Nocturnal_creatures_ability_action takes nothing returns nothing
local integer pid=GetPlayerId(GetEnumPlayer())
call JPX_DarkApply(tkz_000[pid],JPX_DarkNightLevel(GetTimeOfDay()))
endfunction
`;
j=j.slice(0,start)+night+j.slice(end);
const oldKill=`//黑暗怪物夜间击杀回血5%
if(k!=null)then
set pid=GetPlayerId(GetOwningPlayer(k))
if(pid<7)and(IsPlayerInForce(GetOwningPlayer(k),tkz_Nocturnal_creatures_force))then
if(GetTimeOfDay()>=18)or(GetTimeOfDay()<6)then
call SetUnitState(k,UNIT_STATE_LIFE,RMinBJ(GetUnitState(k,UNIT_STATE_MAX_LIFE),GetUnitState(k,UNIT_STATE_LIFE)+GetUnitState(k,UNIT_STATE_MAX_LIFE)*0.05))
endif
endif
endif
`;
replaceOnce(oldKill,'');
fs.writeFileSync(here('patched.j'),j);
const level=h=>h>=18?Math.round((h-18)*100/6):h<6?Math.round((6-h)*100/6):0;
const samples=[[6,0],[12,0],[17.99,0],[18,0],[19,17],[21,50],[23,83],[0,100],[1,83],[3,50],[5,17],[6,0]];
for(const [h,want] of samples)assert.equal(level(h),want,`hour ${h}`);
for(const [id,,field,,calc] of specs){const a=parsed.model.custom.find(x=>x.newId===id);for(const lv of [1,17,50,83,100])assert.equal(a.mods.find(x=>x.id===field&&x.level===lv).value,calc(lv))}
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('candidate.w3x');fs.copyFileSync(work,candidate);
for(const [entry,name] of [['war3map.j','patched.j'],['war3map.w3a','patched.w3a']]){run(w2l,['putfile',candidate,entry,here(name),here('put.log')]);const back=here('readback_'+name);run(w2l,['mpqget',candidate,entry,back]);assert.equal(sha(back),sha(here(name)),entry);fs.unlinkSync(back)}
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','war3map.w3a','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,career:10,abilities:specs.map(x=>({id:x[0],base:x[1],field:x[2],midnight:x[4](100)})),samples:samples.map(([hour,lv])=>({hour,level:lv,attackSpeedPercent:lv*3,attack:lv*3,life:lv*10,regen:Math.round(lv*0.3)})),removedDayAura:true,removedNightKillHeal:true,checks:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({after,applied,abilities:report.abilities,samples:report.samples,checks:report.checks,pjass:report.pjass,archiveDiff:report.archiveDiff},null,2));
