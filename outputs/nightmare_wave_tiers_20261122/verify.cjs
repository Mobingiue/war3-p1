const assert=require('assert/strict'),vm=require('vm');
const ancient=require('../wave_difficulty_tiers_20261121/ancient_roster.json').map(x=>x.id);
const primordial=['oJXW',...'0123456789abcdefgh'.split('').map(c=>'oJZ'+c)];
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
function translate(f){
 const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1],params=lines[0].match(/ takes (.*?) returns /)[1];
 const args=params==='nothing'?'':params.split(',').map(p=>p.trim().split(/\s+/)[1]).join(',');
 const body=lines.slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'')
 .replace(/\blocal (integer|real|boolean|location|group|unit|trigger) (\w+)([^\n]*)/g,(_,t,n,tail)=>'let '+n+(tail||'=null'))
 .replace(/\bfunction (\w+)/g,'$1').replace(/\bset /g,'').replace(/\bcall /g,'')
 .replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||')
 .replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*elseif\s*(.*?)\s*then\s*$/gm,'} else if ($1) {')
 .replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {')
 .replace(/^\s*loop\s*$/gm,'while(true){').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*?)\s*$/gm,'if ($1) break;');
 return `function ${name}(${args}){\n${body}\n}`;
}
module.exports=function(before,after){
 const a=funcs(after),b=funcs(before),changed=['tkz_wave5_tier_allowed','tkz_wave5_tier_type','Trig_Quest1_Actions'];assert.equal(a.size,b.size);
 assert.deepEqual([...b.keys()].filter(n=>a.get(n)!==b.get(n)).sort(),changed.slice().sort());
 assert.equal(a.get('Trig_Quest1_Actions'),b.get('Trig_Quest1_Actions')
  .replace('地狱野龙潮不生成始祖，地狱以下野龙潮不生成远古和始祖。','噩梦及以下的五分钟龙潮和蛋附加龙潮均不生成远古、始祖；无生保留原规则。')
  .replace('地狱难度的野龙潮不生成始祖；地狱以下不生成远古和始祖。该限制针对野龙潮，不是对剧情、龙巢或蛋Boss的统一禁刷。','噩梦及以下：每五分钟龙潮和蛋触发的附加龙潮均不生成远古、始祖，以普通龙补位。无生保留原规则；剧情、龙巢及蛋Boss不受此限制。'));
 let strippedA=after,strippedB=before;for(const name of changed){strippedA=strippedA.replace(a.get(name),'');strippedB=strippedB.replace(b.get(name),'');}assert.equal(strippedA,strippedB);
 const bases=new Map([...a.get('JPX_BagInit').matchAll(/set JPX_BagBase\[(\d+)\]='(....)'/g)].map(m=>[+m[1],m[2]])),aliases=new Map();
 for(const m of a.get('JPX_BagInit').matchAll(/set JPX_BagVar\[(\d+)\]='(....)'/g))aliases.set(m[2],bases.get(Math.floor(+m[1]/3)));
 const tid=id=>id==='oC35'?'o035':aliases.get(id)||id,forbidden=id=>ancient.includes(tid(id))||primordial.includes(tid(id));
 let seed=1,time=2400,room=200,rarity=true,spawnOK=true,locationOK=true,draw=4,spawned=[];
 function context(map){
  const c={udg_DifLevel:8,JPX_Wusheng:false,JPX_GameEnded:false,udg_VelcoType:'o00N',krm_gametimer:1,bj_lastCreatedGroup:[],bj_UNIT_FACING:270,tkz_wave5_owner:7,tkz_wave5_n:0,tkz_wave5_common:[],tkz_wave5_safe_common:[],tkz_wave5_safe_count:0,tkz_land_dino:[],tkz_tooth_mid:[],tkz_tooth_all:[],JPX_TID:tid,
   GetRandomInt:(lo,hi)=>{if(lo===0&&hi===40)return draw;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return lo+(seed%(hi-lo+1));},TimerGetElapsed:()=>time,JPX_DragonCount:()=>200-room,JPX_ScaleSpawn:n=>n*2,IMinBJ:Math.min,IMaxBJ:Math.max,Player:p=>p,GroupClear:()=>{},CountUnitsInGroup:g=>g.length,
   tkz_wave5_pick:()=>locationOK?{}:null,tkz_wild_spawn_allowed_ex:()=>rarity,tkz_CreateNUnitsAtLocEx:(n,id,p)=>{if(!spawnOK)return [];spawned.push({id,p});return [id];},GetWorldBounds:()=>({}),CreateTrigger:()=>({}),TriggerRegisterTimerEventPeriodic:()=>{},TriggerAddAction:()=>{},JPX_WushengPeriodicHorn:()=>{},tkz_wave5_horn:()=>{}};
  vm.createContext(c);
  for(const n of ['tkz_wave5_is_primordial','tkz_wave5_is_ancient','tkz_wave5_tier_allowed','tkz_wave5_tier_type','tkz_wave5_bonus_type','tkz_wave5_fire','Trig_tkz_wave5min_Actions','tkz_egg_hatch_wave','InitTrig_tkz_wave5min'])vm.runInContext(translate(map.get(n)),c);
  c.InitTrig_tkz_wave5min();return c;
 }
 const c=context(a),old=context(b);assert.equal(c.tkz_wave5_safe_count,103);assert(c.tkz_wave5_safe_common.every(id=>!forbidden(id)));
 const ids=[...new Set([...ancient,...primordial,...c.tkz_wave5_common,'o043',...aliases.keys()])];let classifications=0,waves=0,callerCases=0,unchanged=0;
 for(let d=1;d<=8;d++)for(const raw of ids){c.udg_DifLevel=d;c.JPX_Wusheng=false;assert.equal(c.tkz_wave5_tier_allowed(raw),!forbidden(raw));classifications++;}
 c.JPX_Wusheng=true;c.udg_DifLevel=8;for(const raw of ids){assert(c.tkz_wave5_tier_allowed(raw));assert.equal(c.tkz_wave5_tier_type(raw),raw);classifications++;}c.JPX_Wusheng=false;
 // Force all selection pools, including difficulty bonus slots, to every banned base type.
 for(let d=1;d<=8;d++)for(const raw of [...ancient,...primordial,'o00N','o043'])for(const t of [600,1800,2400])for(const wn of [1,7])for(const gate of [true,false]){
  c.udg_DifLevel=d;c.udg_VelcoType=raw;c.tkz_tooth_mid=[raw];c.tkz_tooth_mid_count=1;c.tkz_tooth_all=[raw];c.tkz_tooth_all_count=1;c.tkz_land_dino=[raw];c.tkz_land_dino_count=1;
  time=t;rarity=gate;spawned=[];seed=waves+1;assert.equal(c.tkz_wave5_fire(wn),spawned.length);assert(spawned.every(x=>!forbidden(x.id)));if(t>=1800)assert.equal(spawned.length,draw*2);waves++;
 }
 // Execute the two real callers as well as the common body.
 for(const name of ['Trig_tkz_wave5min_Actions','tkz_egg_hatch_wave'])for(let d=1;d<=8;d++)for(const t of [600,2400]){
  c.udg_DifLevel=d;c.tkz_wave5_n=8;c.udg_VelcoType='oJZ0';c.tkz_tooth_mid=['oJZ0'];c.tkz_tooth_all=['oJZ0'];c.tkz_land_dino=['oJZ0'];time=t;rarity=true;spawned=[];c[name]();assert.equal(spawned.length,draw*2);assert(spawned.every(x=>!forbidden(x.id)));callerCases++;
 }
 // Real pools and identical random seeds: Wusheng and previously restricted levels 1-6 remain identical.
 c.InitTrig_tkz_wave5min();c.udg_VelcoType='o00N';rarity=true;
 for(const d of [1,2,3,4,5,6,8])for(const t of [600,1799,1800,2400])for(const wn of [1,6,7,10])for(let i=1;i<=20;i++){
  c.udg_DifLevel=old.udg_DifLevel=d;c.JPX_Wusheng=old.JPX_Wusheng=d===8;time=t;seed=i;c.tkz_wave5_owner=7;spawned=[];const n=c.tkz_wave5_fire(wn),got=JSON.stringify(spawned),endSeed=seed;
  seed=i;old.tkz_wave5_owner=7;spawned=[];assert.equal(old.tkz_wave5_fire(wn),n);assert.equal(JSON.stringify(spawned),got);assert.equal(seed,endSeed);unchanged++;
 }
 c.JPX_Wusheng=false;c.udg_DifLevel=8;c.tkz_wave5_safe_count=0;assert.equal(c.tkz_wave5_tier_type('oJZ0'),'o00N');c.InitTrig_tkz_wave5min();
 for(const capacity of [0,1,7]){room=capacity;spawned=[];assert(c.tkz_wave5_fire(7)<=capacity);}room=200;
 spawnOK=false;assert.equal(c.tkz_wave5_fire(7),0);spawnOK=true;locationOK=false;assert.equal(c.tkz_wave5_fire(7),0);locationOK=true;draw=0;assert.equal(c.tkz_wave5_fire(7),0);
 return {passed:true,classifications,forcedWaveScenarios:waves,periodicAndEggCallerCases:callerCases,unchangedSeedScenarios:unchanged,safePool:103,changedFunctions:changed,otherScriptBytesIdentical:true,inGameTested:false};
};
