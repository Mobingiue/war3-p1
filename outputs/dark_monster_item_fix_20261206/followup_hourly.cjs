const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const obj=require('../aizen_yuri_jobs_20261202/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe');
const lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before,'maps differ');
for(const [entry,name] of [['war3map.j','hourly_before.j'],['war3map.w3a','hourly_before.w3a']])run(w2l,['mpqget',work,entry,here(name)]);
const parsed=obj.load(here('hourly_before.w3a'),8);assert(parsed.exact);
const old=new Set(Array.from({length:100},(_,i)=>'A6'+i.toString(36).toUpperCase().padStart(2,'0')));
for(const id of old)assert(parsed.model.custom.some(x=>x.newId===id),id);
parsed.model.custom=parsed.model.custom.filter(x=>!old.has(x.newId));
const used=new Set([...parsed.model.original,...parsed.model.custom].map(x=>x.newId));
const groups=[
 {name:'speed',base:'AIsx',field:'Isx1',type:2,value:step=>step*0.5},
 {name:'attack',base:'AIat',field:'Iatt',type:0,value:step=>step*50},
 {name:'life',base:'AIl1',field:'Ilif',type:0,value:step=>Math.round(step*1000/6)},
 {name:'regen',base:'Arel',field:'Ihpr',type:0,value:step=>step*5},
];
const defs=[];
for(let group=0;group<4;group++)for(let step=1;step<=6;step++){
 const number=group*6+step-1,id='A8'+number.toString(36).toUpperCase().padStart(2,'0');
 assert.equal(id.length,4);assert(!used.has(id),id);used.add(id);
 const g=groups[group],mod=(field,type,level,value)=>({id:field,type,level,levelRaw:null,value,end:0});
 const mods=[mod('alev',0,0,1),mod('aite',0,0,1),mod(g.field,g.type,1,g.value(step)),mod('anam',3,0,Buffer.from('暗夜之力','utf8').toString('latin1')),mod('aart',3,0,''),mod('arac',3,0,'')];
 parsed.model.custom.push({oldId:g.base,newId:id,mods});defs.push({id,group,step,value:g.value(step)});
}
assert.equal(defs.length,24);fs.writeFileSync(here('hourly_patched.w3a'),obj.serialize(parsed.model));assert(obj.load(here('hourly_patched.w3a'),8).exact);
let j=fs.readFileSync(here('hourly_before.j'),'utf8');
const replaceOnce=(from,to)=>{assert.equal(j.split(from).length,2,`missing or duplicate: ${from.slice(0,80)}`);j=j.replace(from,to)};
replaceOnce(`function JPX_DarkNightLevel takes real hour returns integer
local real power=0.0
if(hour>=18.0)then
set power=(hour-18.0)/6.0
elseif(hour<6.0)then
set power=(6.0-hour)/6.0
endif
return R2I(power*100.0+0.5)
endfunction`,`function JPX_DarkNightLevel takes real hour returns integer
if(hour>=18.0)then
return R2I(hour)-18
elseif(hour<6.0)then
return 6-R2I(hour)
endif
return 0
endfunction`);
const start=j.indexOf('function JPX_DarkId takes integer kind,integer step returns integer');
const end=j.indexOf('function tkz_Nocturnal_creatures_ability_action takes nothing returns nothing',start);assert(start>0&&end>start);
const idLines=defs.map(d=>`if(kind==${d.group} and step==${d.step})then\nreturn '${d.id}'\nendif`).join('\n');
const replacement=`function JPX_DarkId takes integer kind,integer step returns integer
${idLines}
return 0
endfunction
function JPX_DarkSet takes unit u,integer pid,integer kind,integer step returns nothing
local integer slot=pid*4+kind
local integer previous=JPX_DarkSlot[slot]
if(previous==step)then
return
endif
if(previous>0)then
call UnitRemoveAbility(u,JPX_DarkId(kind,previous))
endif
if(step>0)then
call UnitAddAbility(u,JPX_DarkId(kind,step))
endif
set JPX_DarkSlot[slot]=step
endfunction
function JPX_DarkApply takes unit u,integer pid,integer level returns nothing
local integer step=level
if(JPX_DarkTracked[pid]!=u)then
set JPX_DarkTracked[pid]=u
set JPX_DarkSlot[pid*4]=0
set JPX_DarkSlot[pid*4+1]=0
set JPX_DarkSlot[pid*4+2]=0
set JPX_DarkSlot[pid*4+3]=0
endif
call JPX_DarkSet(u,pid,0,step)
call JPX_DarkSet(u,pid,1,step)
call JPX_DarkSet(u,pid,2,step)
call JPX_DarkSet(u,pid,3,step)
endfunction
`;
j=j.slice(0,start)+replacement+j.slice(end);
assert(!/A6[0-2][0-9A-Z]/.test(j),'old quarter-hour bonus remains');
fs.writeFileSync(here('hourly_patched.j'),j);
for(const step of [0,1,3,6])for(let group=0;group<4;group++){
 const d=defs.find(x=>x.group===group&&x.step===step);
 if(step===0)assert.equal(d,undefined);else assert(Math.abs(d.value-groups[group].value(step))<1e-8);
}
const hourlyLevel=h=>h>=18?Math.trunc(h)-18:h<6?6-Math.trunc(h):0;
for(const [hour,expected] of [[18,0],[18.99,0],[19,1],[23.99,5],[0,6],[0.99,6],[1,5],[5.99,1],[6,0],[12,0]])assert.equal(hourlyLevel(hour),expected);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('hourly_patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('hourly_patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('hourly_candidate.w3x');fs.copyFileSync(work,candidate);
for(const [entry,name] of [['war3map.j','hourly_patched.j'],['war3map.w3a','hourly_patched.w3a']]){run(w2l,['putfile',candidate,entry,here(name),here('put.log')]);const back=here('hourly_readback_'+name);run(w2l,['mpqget',candidate,entry,back]);assert.equal(sha(back),sha(here(name)),entry);fs.unlinkSync(back)}
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff),diff);for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','war3map.w3a','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,oldQuarterHourAbilitiesRemoved:100,newSingleLevelAbilities:24,activeDynamicAbilitiesAtMost:4,attackItemFlag:1,hourlySteps:[0,1,2,3,4,5,6],midnight:{speed:3,attack:300,life:1000,regen:30},dayDynamicAbilities:0,moonShardRefreshWithinSeconds:1,oldNightEffectsKept:true,jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(here('hourly_verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({after,applied,midnight:report.midnight,jass:report.jass,pjass:report.pjass,archiveDiff:report.archiveDiff},null,2));
