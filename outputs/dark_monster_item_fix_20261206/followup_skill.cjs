const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before);
run(w2l,['mpqget',work,'war3map.j',here('skill_before.j')]);
let j=fs.readFileSync(here('skill_before.j'),'utf8');
const replaceOnce=(from,to)=>{assert.equal(j.split(from).length,2,`missing or duplicate: ${from.slice(0,80)}`);j=j.replace(from,to)};
replaceOnce('unit array JPX_DarkTracked','unit array JPX_DarkTracked\ngroup JPX_DarkSkillGroup=CreateGroup()');
replaceOnce("call UnitAddAbility(u,'A0ZX')\ncall UnitAddAbility(u,'A0ZU')","call UnitAddAbility(u,'A0ZX')\ncall GroupAddUnit(JPX_DarkSkillGroup,u)\ncall UnitAddAbility(u,'A0ZU')");
replaceOnce('local integer level=JPX_DarkNightLevel(hour)\nlocal real ratio','local real ratio');
replaceOnce('call JPX_DarkApply(u,pid,level)\nif(GetUnitState(u,UNIT_STATE_MAX_LIFE)!=maxhp)then','if(GetUnitState(u,UNIT_STATE_MAX_LIFE)!=maxhp)then');
const anchor='function tkz_night_action takes nothing returns nothing';
const added=`function JPX_DarkSkillRefresh takes nothing returns nothing
local unit u=GetEnumUnit()
local integer pid=GetPlayerId(GetOwningPlayer(u))
local integer level=0
local real maxhp
local real ratio
if(u==null or GetWidgetLife(u)<=0.405)then
call GroupRemoveUnit(JPX_DarkSkillGroup,u)
set u=null
return
endif
if(GetUnitAbilityLevel(u,'A0ZX')>0)then
set level=JPX_DarkNightLevel(GetTimeOfDay())
endif
set maxhp=GetUnitState(u,UNIT_STATE_MAX_LIFE)
set ratio=GetUnitState(u,UNIT_STATE_LIFE)/RMaxBJ(1.0,maxhp)
call JPX_DarkApply(u,pid,level)
if(GetUnitState(u,UNIT_STATE_MAX_LIFE)!=maxhp)then
call SetUnitState(u,UNIT_STATE_LIFE,RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE)*ratio))
endif
if(GetUnitAbilityLevel(u,'A0ZX')==0)then
call GroupRemoveUnit(JPX_DarkSkillGroup,u)
endif
set u=null
endfunction
`;
replaceOnce(anchor,added+anchor);
replaceOnce('call ForForce(tkz_Nocturnal_creatures_force,function tkz_Nocturnal_creatures_ability_action)\nif(tkz_night)then',`call ForForce(tkz_Nocturnal_creatures_force,function tkz_Nocturnal_creatures_ability_action)
loop
exitwhen tkz_z15>=7
if(tkz_000[tkz_z15]!=null and GetUnitAbilityLevel(tkz_000[tkz_z15],'A0ZX')>0)then
call GroupAddUnit(JPX_DarkSkillGroup,tkz_000[tkz_z15])
endif
set tkz_z15=tkz_z15+1
endloop
call ForGroup(JPX_DarkSkillGroup,function JPX_DarkSkillRefresh)
if(tkz_night)then`);
assert.equal((j.match(/call JPX_DarkApply\(/g)||[]).length,1);
assert(j.includes("if(GetUnitAbilityLevel(u,'A0ZX')>0)then\nset level=JPX_DarkNightLevel(GetTimeOfDay())"));
fs.writeFileSync(here('skill_patched.j'),j);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('skill_patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('skill_patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('skill_candidate.w3x');fs.copyFileSync(work,candidate);
run(w2l,['putfile',candidate,'war3map.j',here('skill_patched.j'),here('put.log')]);
run(w2l,['mpqget',candidate,'war3map.j',here('skill_readback.j')]);assert.equal(sha(here('skill_readback.j')),sha(here('skill_patched.j')));fs.unlinkSync(here('skill_readback.j'));
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff));for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,bonusCondition:"GetUnitAbilityLevel(unit,'A0ZX')>0",professionForceUsedOnlyForOriginalNightPackage:true,skillHoldersRefreshedEverySecond:true,currentGameTimeUsed:true,oldSkillIconKept:true,jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(here('skill_verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({after,applied,condition:report.bonusCondition,jass:report.jass,pjass:report.pjass,archiveDiff:report.archiveDiff},null,2));
