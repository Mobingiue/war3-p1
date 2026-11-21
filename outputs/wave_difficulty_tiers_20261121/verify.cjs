const assert=require('assert/strict'),vm=require('vm');
const ancient=require('./ancient_roster.json').map(x=>x.id),short=require('./acquisition_roster.json').map(x=>x.id);
const primordial=['oJXW',...'0123456789abcdefgh'.split('').map(c=>'oJZ'+c)];
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
function translate(f){
 const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1],params=lines[0].match(/ takes (.*?) returns /)[1];
 const args=params==='nothing'?'':params.split(',').map(p=>p.trim().split(/\s+/)[1]).join(',');
 let body=lines.slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'')
 .replace(/\blocal (integer|real|boolean|location|group|unit) (\w+)([^\n]*)/g,(_,t,n,tail)=>'let '+n+(tail||'=null'))
 .replace(/\bfunction (\w+)/g,'$1').replace(/\bset /g,'').replace(/\bcall /g,'')
 .replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||')
 .replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*elseif\s*(.*?)\s*then\s*$/gm,'} else if ($1) {')
 .replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {')
 .replace(/^\s*loop\s*$/gm,'while(true){').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*?)\s*$/gm,'if ($1) break;');
 return `function ${name}(${args}){\n${body}\n}`;
}
module.exports=function(before,after){
 const a=funcs(after),b=funcs(before),aliases=new Map();
 const bases=new Map([...after.matchAll(/set JPX_BagBase\[(\d+)\]='(....)'/g)].map(m=>[+m[1],m[2]]));
 for(const m of after.matchAll(/set JPX_BagVar\[(\d+)\]='(....)'/g))aliases.set(m[2],bases.get(Math.floor(+m[1]/3)));
 const tid=id=>aliases.get(id)||id;
 let seed=1,time=2400,room=200,scale=2,rarity=true,spawnOK=true,locationOK=true,draw=4,spawned=[],range=null;
 function context(map){
  const c={udg_DifLevel:8,JPX_Wusheng:false,udg_VelcoType:'o00N',krm_gametimer:1,bj_lastCreatedGroup:[],bj_UNIT_FACING:270,tkz_wave5_owner:7,tkz_wave5_common:[],tkz_wave5_safe_common:[],tkz_wave5_safe_count:0,tkz_land_dino:[],tkz_tooth_mid:[],tkz_tooth_all:[],JPX_TID:tid,
  GetRandomInt:(lo,hi)=>{if(lo===0&&hi===40)return draw;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return lo+(seed%(hi-lo+1));},TimerGetElapsed:()=>time,JPX_DragonCount:()=>200-room,JPX_ScaleSpawn:n=>n*scale,IMinBJ:Math.min,Player:p=>p,GroupClear:()=>{},CountUnitsInGroup:g=>g.length,
  tkz_wave5_pick:()=>locationOK?{}:null,tkz_wild_spawn_allowed_ex:()=>rarity,tkz_CreateNUnitsAtLocEx:(n,id,p)=>{if(!spawnOK)return [];spawned.push({id,p});return [id];},GetWorldBounds:()=>({}),CreateTrigger:()=>({}),TriggerRegisterTimerEventPeriodic:()=>{},TriggerAddAction:()=>{},Trig_tkz_wave5min_Actions:()=>{},GetUnitTypeId:u=>u.id,SetUnitAcquireRange:(u,r)=>{range=r;}};
  vm.createContext(c);
  for(const n of ['tkz_wave5_is_primordial','tkz_wave5_is_ancient','tkz_wave5_tier_allowed','tkz_wave5_tier_type','tkz_wave5_bonus_type','tkz_wave5_fire','InitTrig_tkz_wave5min','JPX_ShortAcquireType','JPX_SetDinoAcquireRange'])if(map.has(n))vm.runInContext(translate(map.get(n)),c);
  c.InitTrig_tkz_wave5min();return c;
 }
 const c=context(a),old=context(b);assert.equal(c.tkz_wave5_safe_count,103);
 assert(c.tkz_wave5_safe_common.every(id=>!ancient.includes(id)&&!primordial.includes(id)));
 const ids=[...new Set([...ancient,...primordial,...c.tkz_wave5_common,'o043',...aliases.keys()])];let classifications=0,waves=0;
 for(let d=1;d<=8;d++)for(const raw of ids){c.udg_DifLevel=d;const id=tid(raw);assert.equal(c.tkz_wave5_tier_allowed(raw),d>=8||(!primordial.includes(id)&&(d>=7||!ancient.includes(id))));classifications++;}
 // Force every draw path (early/late/bonus) to each selected type; execute real wave body.
 for(let d=1;d<=8;d++)for(const raw of [...ancient,...primordial,'o00N','o043'])for(const t of [600,1800,2400])for(const wn of [1,7])for(const gate of [true,false]){
  c.udg_DifLevel=d;c.udg_VelcoType=raw;c.tkz_tooth_mid=[raw];c.tkz_tooth_mid_count=1;c.tkz_tooth_all=[raw];c.tkz_tooth_all_count=1;c.tkz_land_dino=[raw];c.tkz_land_dino_count=1;
  time=t;rarity=gate;spawned=[];seed=waves+1;const count=c.tkz_wave5_fire(wn);assert.equal(count,spawned.length);
  for(const {id}of spawned)assert(d>=8||(!primordial.includes(id)&&(d>=7||!ancient.includes(id))),`${d}/${raw}/${t}/${wn} spawned ${id}`);
  assert(spawned.filter(x=>primordial.includes(x.id)).length<=1);waves++;
 }
 // Restored real pools: Nightmare and Wusheng must preserve random calls/results exactly.
 c.InitTrig_tkz_wave5min();c.udg_VelcoType='o00N';c.udg_DifLevel=8;rarity=true;let unchanged=0;
 for(const w of [false,true])for(const t of [600,1799,1800,2400])for(const wn of [1,6,7,10])for(let i=1;i<=20;i++){
  c.JPX_Wusheng=w;old.JPX_Wusheng=w;time=t;seed=i;c.tkz_wave5_owner=7;spawned=[];const n=c.tkz_wave5_fire(wn),got=JSON.stringify(spawned),endSeed=seed;
  seed=i;old.tkz_wave5_owner=7;spawned=[];assert.equal(old.tkz_wave5_fire(wn),n);assert.equal(JSON.stringify(spawned),got);assert.equal(seed,endSeed);unchanged++;
 }
 for(const capacity of [0,1,7]){room=capacity;spawned=[];assert(c.tkz_wave5_fire(7)<=capacity);}room=200;
 spawnOK=false;assert.equal(c.tkz_wave5_fire(7),0);spawnOK=true;locationOK=false;assert.equal(c.tkz_wave5_fire(7),0);locationOK=true;
 draw=0;assert.equal(c.tkz_wave5_fire(7),0);draw=4;
 let acquireCases=0;for(const id of [...ids,...short])for(const r of [100,300,500,2500,20000,1e9]){
  range=null;c.JPX_SetDinoAcquireRange({id},r);assert.equal(range,short.includes(tid(id))?Math.min(r,300):r);acquireCases++;
 }range=null;c.JPX_SetDinoAcquireRange(null,10000);assert.equal(range,null);
 // Only wave functions and existing acquisition setter calls may change.
 for(const [n,f]of b)if(!['tkz_wave5_fire','InitTrig_tkz_wave5min'].includes(n)){
  const expected=['tkz_long_fist_acquire','Tka_z75Z','Tka_Z79Z'].includes(n)?f:f.replace(/\bSetUnitAcquireRange(?:BJ)?\(/g,'JPX_SetDinoAcquireRange(');
  assert.equal(a.get(n),expected,n);
 }
 const fire=a.get('tkz_wave5_fire');assert(fire.indexOf('tkz_wave5_tier_type')>fire.indexOf('tkz_primordial_count>=1'));
 assert.equal((fire.match(/tkz_wave5_tier_type/g)||[]).length,1);
 return {passed:true,classifications,forcedWaveScenarios:waves,nightmareWushengIdenticalSeedScenarios:unchanged,acquisitionCases:acquireCases,safeCommonPool:103,capacityAndFailedSpawnVerified:true,unrelatedFunctionsPreserved:true};
};
