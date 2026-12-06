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
const gone=new Set(['A1N0','A1N1','A1N2','A1N3']);for(const id of gone)assert(parsed.model.custom.some(x=>x.newId===id),id);
parsed.model.custom=parsed.model.custom.filter(x=>!gone.has(x.newId));
const used=new Set([...parsed.model.original,...parsed.model.custom].map(x=>x.newId));
const groups=[
 {name:'speed',base:'AIsx',field:'Isx1',type:2,bits:7,amount:bit=>0.03*bit},
 {name:'attack',base:'AIat',field:'Iatt',type:0,bits:7,amount:bit=>3*bit},
 {name:'life',base:'AIl1',field:'Ilif',type:0,bits:7,amount:bit=>10*bit},
 {name:'regen',base:'Arel',field:'Ihpr',type:0,bits:5,amount:bit=>bit},
];
const defs=[];let nextId=0;
for(const g of groups)for(let i=0;i<g.bits;i++){
 const bit=2**i,id='A1P'+(nextId++).toString(36).toUpperCase();assert(!used.has(id),id);used.add(id);
 const mod=(field,type,level,value)=>({id:field,type,level,levelRaw:null,value,end:0});
 const mods=[mod('alev',0,0,1),mod(g.field,g.type,1,g.amount(bit)),mod('anam',3,0,Buffer.from('暗夜之力','utf8').toString('latin1')),mod('aart',3,0,''),mod('arac',3,0,'')];
 parsed.model.custom.push({oldId:g.base,newId:id,mods});defs.push({id,group:g.name,bit,value:g.amount(bit)});
}
assert.equal(defs.length,26);fs.writeFileSync(here('patched.w3a'),obj.serialize(parsed.model));assert(obj.load(here('patched.w3a'),8).exact);
let j=fs.readFileSync(here('current.j'),'utf8');
const replaceOnce=(from,to)=>{assert.equal(j.split(from).length,2,`missing or duplicate: ${from.slice(0,80)}`);j=j.replace(from,to)};
replaceOnce('force tkz_Nocturnal_creatures_force=CreateForce()', 'force tkz_Nocturnal_creatures_force=CreateForce()\nreal JPX_DarkMoonUntil=0.0');
replaceOnce('function JPX_DarkNightLevel takes real hour returns integer',`function JPX_DarkEffectiveHour takes nothing returns real
if(TimerGetElapsed(krm_gametimer)<JPX_DarkMoonUntil)then
return 0.0
endif
return GetTimeOfDay()
endfunction
function JPX_DarkNightLevel takes real hour returns integer`);
replaceOnce('local real hour=GetTimeOfDay()\nlocal integer level=JPX_DarkNightLevel(hour)','local real hour=JPX_DarkEffectiveHour()\nlocal integer level=JPX_DarkNightLevel(hour)');
replaceOnce("set tkz_Z75=GetItemTypeId(GetManipulatedItem())\nif(tkz_Z75=='IZZY')then", "set tkz_Z75=GetItemTypeId(GetManipulatedItem())\nif(tkz_Z75=='I02L')then\nset JPX_DarkMoonUntil=TimerGetElapsed(krm_gametimer)+35.0\ncall ForForce(tkz_Nocturnal_creatures_force,function tkz_Nocturnal_creatures_ability_action)\nendif\nif(tkz_Z75=='IZZY')then");
replaceOnce('if(GetTimeOfDay()>=18.0 or GetTimeOfDay()<6.0)then','if(JPX_DarkEffectiveHour()>=18.0 or JPX_DarkEffectiveHour()<6.0)then');
const start=j.indexOf('function JPX_DarkApply takes unit u,integer level returns nothing');
const end=j.indexOf('function tkz_Nocturnal_creatures_ability_action takes nothing returns nothing',start);assert(start>0&&end>start);
const old=j.slice(start,end);assert(old.includes("SetUnitAbilityLevel(u,'A1N0',level)"));
const calls=[];for(const d of defs){const value=d.group==='regen'?'regen':'level';calls.push(`call JPX_DarkBit(u,'${d.id}',${value},${d.bit})`)}
const replacement=`function JPX_DarkBit takes unit u,integer abilityId,integer value,integer bit returns nothing
if(ModuloInteger(value/bit,2)==1)then
if(GetUnitAbilityLevel(u,abilityId)==0)then
call UnitAddAbility(u,abilityId)
endif
elseif(GetUnitAbilityLevel(u,abilityId)>0)then
call UnitRemoveAbility(u,abilityId)
endif
endfunction
function JPX_DarkApply takes unit u,integer level returns nothing
local integer regen=R2I(I2R(level)*0.3+0.5)
${calls.join('\n')}
endfunction
`;
j=j.slice(0,start)+replacement+j.slice(end);
const oldAction='call JPX_DarkApply(u,level)\ncall SetUnitState(u,UNIT_STATE_LIFE,RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE)*ratio))';
assert.equal(j.split(oldAction).length,2);
j=j.replace(oldAction,'call JPX_DarkApply(u,level)\nif(GetUnitState(u,UNIT_STATE_MAX_LIFE)!=maxhp)then\ncall SetUnitState(u,UNIT_STATE_LIFE,RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE)*ratio))\nendif');
const oldLocal='local integer level=JPX_DarkNightLevel(hour)\nlocal real ratio';assert.equal(j.split(oldLocal).length,2);j=j.replace(oldLocal,oldLocal+'\nlocal real maxhp');
const oldRatio='set ratio=GetUnitState(u,UNIT_STATE_LIFE)/RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE))';assert.equal(j.split(oldRatio).length,2);j=j.replace(oldRatio,'set maxhp=GetUnitState(u,UNIT_STATE_MAX_LIFE)\nset ratio=GetUnitState(u,UNIT_STATE_LIFE)/RMaxBJ(1.0,maxhp)');
assert(!/A1N[0-3]/.test(j),'old 100-level ability remains in script');
fs.writeFileSync(here('patched.j'),j);
const samples=[];for(const level of [0,1,17,50,83,100]){
 const regen=Math.round(level*0.3),totals={speed:0,attack:0,life:0,regen:0},active=[];
 for(const d of defs){const v=d.group==='regen'?regen:level;if(Math.floor(v/d.bit)%2){totals[d.group]+=d.value;active.push(d.id)}}
 assert(Math.abs(totals.speed-level*0.03)<1e-9);assert.equal(totals.attack,level*3);assert.equal(totals.life,level*10);assert.equal(totals.regen,regen);samples.push({level,totals,activeCount:active.length});
}
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('candidate.w3x');fs.copyFileSync(work,candidate);
for(const [entry,name] of [['war3map.j','patched.j'],['war3map.w3a','patched.w3a']]){run(w2l,['putfile',candidate,entry,here(name),here('put.log')]);const back=here('readback_'+name);run(w2l,['mpqget',candidate,entry,back]);assert.equal(sha(back),sha(here(name)),entry);fs.unlinkSync(back)}
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff),diff);for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','war3map.w3a','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,removedHundredLevelAbilities:[...gone],newSingleLevelAbilities:defs.length,samples,oldNightEffectsKept:true,dayZeroKept:true,moonShardDurationSeconds:35,moonShardEventSetsMidnight:true,moonShardRefreshesBuffImmediately:true,jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({after,applied,samples,jass:report.jass,pjass:report.pjass,archiveDiff:report.archiveDiff},null,2));
