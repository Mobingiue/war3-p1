const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');
const here=name=>path.join(__dirname,name);
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const w=path.join(root,'工具/w3x2lni/w2l.exe');
const baseline='9b5d9947d2944f55f6a4a23a673298a1a817f0a7f71c7f441822e78a13517ffe';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a.slice(0,100));return s.replace(a,b)};
for(const map of maps)assert.equal(hash(map),baseline,map);
const temps=['before.j','war3map.j','candidate.w3x','readback.j','blizzard.j','put.log'];
try{
  run(w,['mpqget',maps[0],'war3map.j',here('before.j')],path.dirname(w));
  let j=fs.readFileSync(here('before.j'),'utf8');
  j=once(j,'integer JPX_dragon_n=0\n','integer JPX_dragon_n=0\ngroup JPX_CapturedPending=null\n');
  const capStart=j.indexOf('function JPX_SpawnCapHit takes');
  assert(capStart>0);
  const helper=`// Captured dinosaurs can remain owned by the wild faction until rescue completes.
function JPX_MarkCapturedDragon takes unit u returns nothing
    if u==null then
        return
    endif
    if JPX_CapturedPending==null then
        set JPX_CapturedPending=CreateGroup()
    endif
    call GroupAddUnit(JPX_CapturedPending,u)
    set JPX_cap_check_t=-999.0
endfunction

function JPX_IsWildDragonForCap takes unit u returns boolean
    local integer pid
    if u==null then
        return false
    endif
    set pid=GetPlayerId(GetOwningPlayer(u))
    if JPX_CapturedPending!=null and IsUnitInGroup(u,JPX_CapturedPending) then
        if pid<7 or pid>11 or not IsUnitAliveBJ(u) then
            call GroupRemoveUnit(JPX_CapturedPending,u)
        endif
        return false
    endif
    return pid>=7 and pid<=11 and IsUnitAliveBJ(u) and not IsUnitType(u,UNIT_TYPE_STRUCTURE)
endfunction

`;
  j=j.slice(0,capStart)+helper+j.slice(capStart);
  const oldCap=`        if(IsUnitAliveBJ(u))and(not IsUnitType(u,UNIT_TYPE_STRUCTURE))then
            if(GetPlayerId(GetOwningPlayer(u))>=7)and(GetPlayerId(GetOwningPlayer(u))<=11)then
                set n=n+1
            endif
        endif`;
  j=once(j,oldCap,'        if JPX_IsWildDragonForCap(u) then\n            set n=n+1\n        endif');
  const oldCount=`function JPX_IsLiveDragon takes unit u returns boolean
local integer pid
if(u==null)then
return false
endif
set pid=GetPlayerId(GetOwningPlayer(u))
if(pid<7)or(pid>11)then
return false
endif
if(IsUnitAliveBJ(u)==false)then
return false
endif
if(IsUnitType(u,UNIT_TYPE_STRUCTURE))then
return false
endif
return true
endfunction`;
  j=once(j,oldCount,'function JPX_IsLiveDragon takes unit u returns boolean\nreturn JPX_IsWildDragonForCap(u)\nendfunction');
  const rescue='call MakeUnitRescuableToForceBJ(GetSpellTargetUnit(),true,GetForceOfPlayer(GetTriggerPlayer()))';
  assert.equal(j.split(rescue).length,4);
  j=j.replaceAll(rescue,rescue+'\ncall JPX_MarkCapturedDragon(GetSpellTargetUnit())');
  assert.equal(j.split('call JPX_MarkCapturedDragon(GetSpellTargetUnit())').length,4);
  fs.writeFileSync(here('war3map.j'),j);
  fs.copyFileSync(maps[0],here('candidate.w3x'));
  run(w,['putfile',here('candidate.w3x'),'war3map.j',here('war3map.j'),here('put.log')],path.dirname(w));
  run(w,['mpqget',here('candidate.w3x'),'war3map.j',here('readback.j')],path.dirname(w));
  assert.equal(hash(here('readback.j')),hash(here('war3map.j')));
  run(w,['mpqget',maps[0],'scripts\\blizzard.j',here('blizzard.j')],path.dirname(w));
  const pjass='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
  const syntax=run(pjass,[path.join(root,'工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j'),here('blizzard.j'),here('war3map.j')]);
  assert(syntax.includes('Parse successful:')&&!syntax.includes('Parse failed:'),syntax);
  const lua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
  const diff=run(lua,[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],here('candidate.w3x')]);
  for(const line of diff.split(/\r?\n/)){
    if(line.startsWith('ADDED\t')||line.startsWith('REMOVED\t'))throw Error(line);
    if(line.startsWith('DIFF\t'))assert(['(attributes)','(listfile)','war3map.j'].includes(line.split('\t')[1]),line);
  }
  const report={passed:true,before:baseline,after:hash(here('candidate.w3x')),script:hash(here('war3map.j')),fix:'Exclude successfully captured dinosaurs awaiting rescue from both 250 and 200 wild spawn caps; invalidate cached 250-cap count.',captureSites:3,syntax:'pjass-classic passed',archiveDiff:diff.trim(),inGameTested:false};
  if(process.argv.includes('--deploy'))for(const map of maps){assert.equal(hash(map),baseline);fs.copyFileSync(here('candidate.w3x'),map);assert.equal(hash(map),report.after)}
  fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({deployed:process.argv.includes('--deploy'),after:report.after,diff:report.archiveDiff},null,2));
}finally{for(const name of temps)if(fs.existsSync(here(name)))fs.rmSync(here(name))}
