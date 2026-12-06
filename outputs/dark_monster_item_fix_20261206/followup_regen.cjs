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
for(const [entry,name] of [['war3map.j','regen_before.j'],['war3map.w3a','regen_before.w3a']])run(w2l,['mpqget',work,entry,here(name)]);
const parsed=obj.load(here('regen_before.w3a'),8);assert(parsed.exact);
const original=parsed.model.custom.find(x=>x.newId==='A0ZU');assert(original&&original.oldId==='Arel');
assert.equal(original.mods.find(x=>x.id==='Ihpr'&&x.level===1).value,12);
const ids=['A0ZU','AZR1','AZR2','AZR3','AZR4','AZR5','AZR6'];
for(let level=1;level<=6;level++){
  assert(!parsed.model.custom.some(x=>x.newId===ids[level]),ids[level]);
  const copy=structuredClone(original);copy.newId=ids[level];
  copy.mods.find(x=>x.id==='Ihpr'&&x.level===1).value=12+level*5;
  parsed.model.custom.push(copy);
}
fs.writeFileSync(here('regen_patched.w3a'),obj.serialize(parsed.model));assert(obj.load(here('regen_patched.w3a'),8).exact);
let j=fs.readFileSync(here('regen_before.j'),'utf8');
const replaceOnce=(from,to)=>{assert.equal(j.split(from).length,2,from.slice(0,100));j=j.replace(from,to)};
const start=j.indexOf('function JPX_DarkApply takes unit u,integer pid,integer level returns nothing');
const end=j.indexOf('function tkz_Nocturnal_creatures_ability_action takes nothing returns nothing',start);assert(start>0&&end>start);
const block=j.slice(start,end);
const healStart=block.indexOf('set last=LoadReal(JPX_DarkStatHash,id,1)');assert(healStart>0);
const fixed=block.slice(0,healStart).replace('local real now=TimerGetElapsed(krm_gametimer)\n','').replace('local real last\n','')+'endfunction\n';
const mapping=ids.map((id,i)=>i===0?`if(level==0)then\nreturn '${id}'\nendif`:`if(level==${i})then\nreturn '${id}'\nendif`).join('\n');
const funcs=`function JPX_DarkRegenId takes integer level returns integer
${mapping}
return 0
endfunction
function JPX_DarkSetRegen takes unit u,integer level returns nothing
local integer id=GetHandleId(u)
local integer old=LoadInteger(JPX_DarkStatHash,id,2)
local integer wanted=JPX_DarkRegenId(level)
if(old!=wanted)then
if(old!=0)then
call UnitRemoveAbility(u,old)
endif
if(wanted!=0)then
call UnitAddAbility(u,wanted)
endif
call SaveInteger(JPX_DarkStatHash,id,2,wanted)
elseif(wanted!=0 and GetUnitAbilityLevel(u,wanted)==0)then
call UnitAddAbility(u,wanted)
endif
endfunction
${fixed}`;
j=j.slice(0,start)+funcs+j.slice(end);
replaceOnce("call UnitAddAbility(u,'A0ZU')","call JPX_DarkSetRegen(u,0)");
replaceOnce("call UnitRemoveAbility(u,'A0ZU')","call JPX_DarkSetRegen(u,-1)");
replaceOnce('call JPX_DarkApply(u,pid,level)','call JPX_DarkApply(u,pid,level)\nif(GetUnitAbilityLevel(u,\'A0ZX\')>0)then\ncall JPX_DarkSetRegen(u,level)\nendif');
assert(!j.includes('local real now=TimerGetElapsed(krm_gametimer)\nlocal real maxhp'));
fs.writeFileSync(here('regen_patched.j'),j);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('regen_patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('regen_patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('regen_candidate.w3x');fs.copyFileSync(work,candidate);
for(const [entry,name] of [['war3map.j','regen_patched.j'],['war3map.w3a','regen_patched.w3a']]){
  run(w2l,['putfile',candidate,entry,here(name),here('put.log')]);
  const back=here('regen_readback_'+name);run(w2l,['mpqget',candidate,entry,back]);assert.equal(sha(back),sha(here(name)),entry);fs.unlinkSync(back);
}
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff));
for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','war3map.w3a','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');
if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,regenMechanism:'Arel fixed regeneration ability, one hourly variant active',hourlyRegen:ids.map((id,level)=>({level,id,regenPerSecond:12+level*5})),directHealingRemoved:true,jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(here('regen_verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
