const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before,'maps differ');
run(w2l,['mpqget',work,'war3map.j',here('current.j')]);run(w2l,['mpqget',work,'scripts\\blizzard.j',here('blizzard.j')]);
let script=fs.readFileSync(here('current.j'),'utf8');
function once(a,b){assert.equal(script.split(a).length,2,'missing/duplicate marker '+a.slice(0,80));script=script.replace(a,b)}
const oldDesc='你是一只化身为人类的黑暗怪物。太阳落山后，你的力量随着午夜临近逐渐增强；午夜最多获得300%攻击速度、300点攻击、1000点额外生命和每秒30点生命恢复。黎明时力量归零，你必须利用黑夜在侏罗纪公园生存。';
const newDesc='你是一只化身为人类的黑暗怪物。太阳落山后，原有的夜间能力会苏醒，你的力量也随着午夜临近逐渐增强。天亮后力量消退，你必须利用黑夜在侏罗纪公园生存。';
assert.equal(script.split(oldDesc).length,3,'preview and starting description');script=script.split(oldDesc).join(newDesc);
const oldAction=`function tkz_Nocturnal_creatures_ability_action takes nothing returns nothing
local integer pid=GetPlayerId(GetEnumPlayer())
call JPX_DarkApply(tkz_000[pid],JPX_DarkNightLevel(GetTimeOfDay()))
endfunction`;
const newAction=`function tkz_Nocturnal_creatures_ability_action takes nothing returns nothing
local integer pid=GetPlayerId(GetEnumPlayer())
local unit u=tkz_000[pid]
local real hour=GetTimeOfDay()
local integer level=JPX_DarkNightLevel(hour)
local real ratio
if(u==null or GetWidgetLife(u)<=0.405)then
set u=null
return
endif
set ratio=GetUnitState(u,UNIT_STATE_LIFE)/RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE))
if(hour>=18.0 or hour<6.0)then
if(GetUnitAbilityLevel(u,'A0ZX')==0)then
call UnitAddAbility(u,'A0ZT')
call UnitAddAbility(u,'A0B6')
call UnitAddAbility(u,'A0ZX')
call UnitAddAbility(u,'A0ZU')
call UnitAddAbility(u,'A0ZV')
endif
else
if(GetUnitAbilityLevel(u,'A0ZX')>0)then
call UnitRemoveAbility(u,'A0ZX')
call UnitRemoveAbility(u,'A0ZU')
call UnitRemoveAbility(u,'A0ZV')
call UnitRemoveAbility(u,'A0B6')
call UnitRemoveAbility(u,'A0ZT')
endif
endif
call JPX_DarkApply(u,level)
call SetUnitState(u,UNIT_STATE_LIFE,RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE)*ratio))
set u=null
endfunction`;
once(oldAction,newAction);
const oldDeath=`call SaveReal(tkz_jpx_hash,4,id,0.0)
endif
set d=null
set k=null
endfunction`;
const newDeath=`call SaveReal(tkz_jpx_hash,4,id,0.0)
endif
// 黑暗怪物在夜间击杀回复最大生命的 5%
if(k!=null)then
set pid=GetPlayerId(GetOwningPlayer(k))
if(pid<7 and IsPlayerInForce(GetOwningPlayer(k),tkz_Nocturnal_creatures_force))then
if(GetTimeOfDay()>=18.0 or GetTimeOfDay()<6.0)then
call SetUnitState(k,UNIT_STATE_LIFE,RMinBJ(GetUnitState(k,UNIT_STATE_MAX_LIFE),GetUnitState(k,UNIT_STATE_LIFE)+GetUnitState(k,UNIT_STATE_MAX_LIFE)*0.05))
endif
endif
endif
set d=null
set k=null
endfunction`;
once(oldDeath,newDeath);
assert(!script.includes("UnitAddAbilityBJ('A0J3',tkz_000[tkz_z15])"),'day aura returned');
assert(!script.includes("UnitAddAbilityBJ('A0J4',tkz_000[tkz_z15])"),'day damage penalty returned');
fs.writeFileSync(here('patched.j'),script);
const level=h=>h>=18?Math.round((h-18)*100/6):h<6?Math.round((6-h)*100/6):0;
for(const [h,n,old] of [[6,0,false],[12,0,false],[18,0,true],[21,50,true],[0,100,true],[3,50,true],[5,17,true]]){assert.equal(level(h),n,`level at ${h}`);assert.equal(h>=18||h<6,old,`old ability at ${h}`)}
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('candidate.w3x');fs.copyFileSync(work,candidate);run(w2l,['putfile',candidate,'war3map.j',here('patched.j'),here('put.log')]);
run(w2l,['mpqget',candidate,'war3map.j',here('readback.j')]);assert.equal(sha(here('readback.j')),sha(here('patched.j')));
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff),diff);for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,oldNightAbilities:['A0ZT','A0B6','A0ZX','A0ZU','A0ZV'],restoredNightKillHealPercent:5,midnightAbilities:['A1N0','A1N1','A1N2','A1N3'],visibleOriginalIcon:'A0ZX',dayAuraRemoved:true,descriptionHidesValues:true,jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
