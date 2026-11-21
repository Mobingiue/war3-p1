const assert=require('assert/strict'),vm=require('vm');
module.exports=function(before,after){
 const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
 const a=funcs(after),b=funcs(before);
 const changed=[...b.keys()].filter(k=>a.get(k)!==b.get(k));
 assert.deepEqual(changed,['JPX_BossSlotOf','JPX_BossLoop','JPX_SpawnBoss','JPX_EggHatch','JPX_OnUnitDeath','JPX_TickActions']);
 assert.equal(a.size,b.size+1);
 const helper=a.get('JPX_SpawnWushengFinalPack');assert(helper);
 let remainder=after.replace('boolean JPX_WushengFinalPackSpawned=false\n','').replace(helper+'\n','');
 for(const name of changed)remainder=remainder.replace(a.get(name),b.get(name));
 assert.equal(remainder,before);
 function translate(source,name,args=''){
  let body=source.split(/\r?\n/).slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'');
  body=body.replace(/\blocal (integer|real|boolean|unit|location|string|group) /g,'let ').replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*elseif\s*(.+?)\s*then\s*$/gm,'} else if ($1) {').replace(/^\s*if\s*(.+?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {').replace(/^\s*loop\s*$/gm,'while (true) {').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*)$/gm,'if ($1) break;');
  return 'function '+name+'('+args+'){\n'+body+'\n}';
 }
 let locs=[],removed=[],spawned=[],opened=[],waves=0,ending=0,cleaned=[],dying=null,ai=[];
 const ctx={JPX_Wusheng:false,JPX_WushengFinalPackSpawned:false,JPX_GameEnded:false,JPX_FinalSpawned:false,JPX_FinalDefeated:false,JPX_EggUnit:null,JPX_EggHatched:false,JPX_EggHatchAt:0,JPX_EggFinal:false,JPX_EggCount:1,JPX_EggFirstFired:true,gg_rct_Rain:{},JPX_BossUnit:[],JPX_BossFinal:[],JPX_BossType:[],JPX_BossT1:[],JPX_BossT2:[],JPX_BossT3:[],tkz_escape_active:false,
  JPX_PathableLocInRect:r=>{assert.equal(r,ctx.gg_rct_Rain);const loc={n:locs.length};locs.push(loc);return loc},RemoveLocation:l=>removed.push(l),JPX_SpawnBoss:(slot,t,term,loc)=>{spawned.push({slot,t,term,loc});assert(slot>=21&&slot<=29);ctx.JPX_BossUnit[slot]={slot,alive:true};ctx.JPX_BossFinal[slot]=term;ctx.JPX_BossType[slot]=t;ctx.JPX_FinalSpawned=true},JPX_OpenEgg:(slot,term,loc)=>{opened.push({slot,term,loc});if(term)ctx.JPX_FinalSpawned=true},IsUnitAliveBJ:u=>!!u&&u.alive,GetUnitLoc:u=>({egg:u}),RemoveUnit:u=>u.alive=false,ExecuteFunc:name=>{assert.equal(name,'tkz_egg_hatch_wave');waves++},GetDyingUnit:()=>dying,JPX_CleanupBoss:i=>cleaned.push(i),DisplayTimedTextToForce:()=>{},GetPlayersAll:()=>null,GetUnitName:()=> 'Boss',JPX_BossName:t=>String(t),JPX_EndingPlay:()=>ending++,JPX_BossAI:i=>ai.push(i),JPX_DigestTick:()=>{}};
 vm.createContext(ctx);
 for(const [name,args] of [['JPX_SpawnWushengFinalPack',''],['JPX_EggHatch',''],['JPX_OnUnitDeath',''],['JPX_BossSlotOf','u'],['JPX_BossLoop','now']])vm.runInContext(translate(a.get(name),name,args),ctx);
 let scenarios=0;
 for(const mode of [false,true])for(const term of [false,true]){
  Object.assign(ctx,{JPX_Wusheng:mode,JPX_WushengFinalPackSpawned:false,JPX_FinalSpawned:false,JPX_EggFinal:term,JPX_EggHatched:false,JPX_EggUnit:{alive:true},JPX_BossUnit:[]});
  locs=[];removed=[];spawned=[];opened=[];waves=0;
  ctx.JPX_EggHatch();assert.equal(waves,1);assert.equal(opened.length,term?2:1);assert.equal(spawned.length,mode&&term?9:0);
  if(mode&&term){assert.deepEqual(spawned.map(x=>x.t),[0,1,2,3,4,5,6,7,8]);assert(spawned.every(x=>x.term));assert.equal(locs.length,9);assert.equal(new Set(spawned.map(x=>x.loc)).size,9);for(const l of locs)assert(removed.includes(l));}
  ctx.JPX_EggHatch();assert.equal(waves,1);const n=spawned.length;
  if(mode&&term){ctx.JPX_SpawnWushengFinalPack();assert.equal(spawned.length,n);}
  scenarios++;
 }
 // Dead eggs and finished games never generate the extra bosses or waves.
 for(const ended of [false,true]){ctx.JPX_GameEnded=ended;ctx.JPX_EggUnit={alive:false};spawned=[];waves=0;ctx.JPX_EggHatch();assert.equal(spawned.length,0);assert.equal(waves,0);}
 ctx.JPX_GameEnded=false;
 // Death cleanup and slot lookup cover all nine additions; neither they nor the original final boss wins Wusheng.
 for(const slot of [1,5,21,22,23,24,25,26,27,28,29])for(const escape of [false,true]){
  Object.assign(ctx,{JPX_Wusheng:true,JPX_BossUnit:Array(30).fill(null),JPX_EggUnit:null,JPX_FinalDefeated:false,tkz_escape_active:escape});
  dying={slot,alive:false};ctx.JPX_BossUnit[slot]=dying;ctx.JPX_BossFinal[slot]=true;ctx.JPX_BossType[slot]=0;ending=0;cleaned=[];
  assert.equal(ctx.JPX_BossSlotOf(dying),slot);ctx.JPX_OnUnitDeath();assert.equal(ending,0);assert.equal(ctx.JPX_GameEnded,false);assert.equal(ctx.JPX_FinalDefeated,false);assert.deepEqual(cleaned,[slot]);assert.equal(ctx.JPX_BossUnit[slot],null);scenarios++;
 }
 ctx.JPX_Wusheng=false;ctx.tkz_escape_active=false;dying={alive:false};ctx.JPX_BossUnit[1]=dying;ctx.JPX_BossFinal[1]=true;ending=0;ctx.JPX_OnUnitDeath();assert.equal(ending,1);assert.equal(ctx.JPX_FinalDefeated,true);
 for(const mode of [false,true]){ctx.JPX_Wusheng=mode;ai=[];ctx.JPX_BossUnit=Array.from({length:30},(_,slot)=>({slot,alive:true}));ctx.JPX_BossLoop(1000);assert.deepEqual(ai,Array.from({length:mode?29:20},(_,i)=>i+1));}
 assert.equal(a.get('tkz_egg_hatch_wave'),b.get('tkz_egg_hatch_wave'));
 assert.equal(a.get('Trig_WinCheck_Actions'),b.get('Trig_WinCheck_Actions'));
 assert(!/tkz_egg_hatch_wave|tkz_wave5_fire|JPX_OpenEgg/.test(helper));
 assert.equal((a.get('JPX_EggHatch').match(/ExecuteFunc\("tkz_egg_hatch_wave"\)/g)||[]).length,1);
 return {passed:true,changedFunctions:changed,extraFinalTypes:9,slots:[21,29],eggAndDeathScenarios:scenarios,oneWavePerEgg:true,extraBossesAddNoWaves:true,allTerminalDeathsDoNotWinWusheng:true,helicopterVictoryUnchanged:true,nightmareDeathStillWins:true,bossAIAndCleanupCoverAllNewSlots:true,inGameTested:false};
};
