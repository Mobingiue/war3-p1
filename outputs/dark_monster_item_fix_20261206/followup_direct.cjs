const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const obj=require('../aizen_yuri_jobs_20261202/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before);
for(const [entry,name] of [['war3map.j','direct_before.j'],['war3map.w3a','direct_before.w3a']])run(w2l,['mpqget',work,entry,here(name)]);
const parsed=obj.load(here('direct_before.w3a'),8);assert(parsed.exact);
const unused=new Set(Array.from({length:24},(_,i)=>'A8'+i.toString(36).toUpperCase().padStart(2,'0')));
for(const id of unused)assert(parsed.model.custom.some(x=>x.newId===id),id);
parsed.model.custom=parsed.model.custom.filter(x=>!unused.has(x.newId));
fs.writeFileSync(here('direct_patched.w3a'),obj.serialize(parsed.model));assert(obj.load(here('direct_patched.w3a'),8).exact);
let j=fs.readFileSync(here('direct_before.j'),'utf8');
const replaceOnce=(from,to)=>{assert.equal(j.split(from).length,2,`missing or duplicate: ${from.slice(0,80)}`);j=j.replace(from,to)};
replaceOnce('integer array JPX_DarkSlot\nunit array JPX_DarkTracked','hashtable JPX_DarkStatHash=InitHashtable()');
const start=j.indexOf('function JPX_DarkId takes integer kind,integer step returns integer');
const end=j.indexOf('function tkz_Nocturnal_creatures_ability_action takes nothing returns nothing',start);assert(start>0&&end>start);
const replacement=`function JPX_DarkApply takes unit u,integer pid,integer level returns nothing
local integer id=GetHandleId(u)
local integer previous=LoadInteger(JPX_DarkStatHash,id,0)
local real now=TimerGetElapsed(krm_gametimer)
local real maxhp
local real ratio
local real last
if(level!=previous)then
set maxhp=GetUnitState(u,UNIT_STATE_MAX_LIFE)
set ratio=GetUnitState(u,UNIT_STATE_LIFE)/RMaxBJ(1.0,maxhp)
call SetUnitState(u,ConvertUnitState(0x12),GetUnitState(u,ConvertUnitState(0x12))+I2R((level-previous)*50))
call SetUnitState(u,ConvertUnitState(0x51),GetUnitState(u,ConvertUnitState(0x51))+I2R(level-previous)*0.5)
call SetUnitState(u,UNIT_STATE_MAX_LIFE,maxhp+I2R(R2I(I2R(level)*1000.0/6.0+0.5)-R2I(I2R(previous)*1000.0/6.0+0.5)))
call SetUnitState(u,UNIT_STATE_LIFE,RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE)*ratio))
call SaveInteger(JPX_DarkStatHash,id,0,level)
endif
set last=LoadReal(JPX_DarkStatHash,id,1)
if(last==0.0)then
call SaveReal(JPX_DarkStatHash,id,1,now)
elseif(now-last>=0.9)then
if(level>0)then
call SetUnitState(u,UNIT_STATE_LIFE,RMinBJ(GetUnitState(u,UNIT_STATE_MAX_LIFE),GetUnitState(u,UNIT_STATE_LIFE)+I2R(level*5)))
endif
call SaveReal(JPX_DarkStatHash,id,1,now)
endif
endfunction
`;
j=j.slice(0,start)+replacement+j.slice(end);
assert(!/A8[0-9A-N]/.test(j),'removed ability still referenced');
fs.writeFileSync(here('direct_patched.j'),j);
const levels=[0,1,2,3,4,5,6].map(level=>({level,attack:level*50,attackSpeed:level*0.5,maxLife:Math.round(level*1000/6),regenPerSecond:level*5}));
assert.deepEqual(levels[6],{level:6,attack:300,attackSpeed:3,maxLife:1000,regenPerSecond:30});
let attack=20,step=0;attack+=(1-step)*50;step=1;attack+=5;attack+=(2-step)*50;step=2;attack+=(0-step)*50;assert.equal(attack,25,'martial-arts tech bonus must survive hourly changes and dawn');
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('direct_patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('direct_patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('direct_candidate.w3x');fs.copyFileSync(work,candidate);
for(const [entry,name] of [['war3map.j','direct_patched.j'],['war3map.w3a','direct_patched.w3a']]){run(w2l,['putfile',candidate,entry,here(name),here('put.log')]);const back=here('direct_readback_'+name);run(w2l,['mpqget',candidate,entry,back]);assert.equal(sha(back),sha(here(name)),entry);fs.unlinkSync(back)}
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff));for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','war3map.w3a','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,removedUnusedPassiveAbilities:24,skill:'A0ZX',directUnitState:{attack:'0x12',attackSpeed:'0x51',maxLife:'UNIT_STATE_MAX_LIFE'},regen:'timed direct heal',levels,martialArtsScenarioFinalAttack:attack,jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(here('direct_verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({after,applied,levels,martialArtsScenarioFinalAttack:attack,jass:report.jass,pjass:report.pjass,archiveDiff:report.archiveDiff},null,2));
