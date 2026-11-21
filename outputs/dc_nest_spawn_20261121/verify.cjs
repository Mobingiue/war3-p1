const assert=require('assert/strict'),vm=require('vm');
module.exports=function(before,after){
 const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
 const a=funcs(after),b=funcs(before);
 const actions=['Trig_VelociraptorNestAttackedNormal_Actions','Trig_VelociraptorNestAttackedSpells_Actions',...Array.from({length:5},(_,i)=>'Trig_VelociraptorNestAtteckedNest'+(i+1)+'_Actions')];
 const expected=['tkz_CreateNUnitsAtLocEx','tkz_003',...actions];
 const changed=[...b.keys()].filter(n=>a.get(n)!==b.get(n));assert.deepEqual(changed,expected);assert.equal(a.size,b.size+2);
 const outside=s=>s.replace(/^function \w+ takes[\s\S]*?^endfunction/gm,'').replace(/\s/g,'');assert(outside(after)===outside(before),'Changes outside function bodies');
 function translate(f){
  const lines=f.split(/\r?\n/),head=lines[0].match(/^function (\w+) takes (.*?) returns/);const args=head[2]==='nothing'?'':head[2].split(',').map(x=>x.trim().split(/\s+/)[1]).join(',');
  let body=lines.slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'');
  body=body.replace(/\blocal (integer|real|boolean|unit|group|location) /g,'let ').replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {').replace(/^\s*loop\s*$/gm,'while (true) {').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*)$/gm,'if ($1) break;');
  return 'function '+head[1]+'('+args+'){\n'+body+'\n}';
 }
 let cap=false,badLoc=false,allVisible=false,life=1000,time=250,activeNest=1,rare=true;
 let rerolls=0,created=[],removed=[],ranges=[],last={stale:true};
 const ctx={tkz_dinosaur_create_in_home:false,udg_Dinosaurs_Player:99,Tka_z1Z:Array(7).fill(false),krm_gametimer:{},gg_rct_Rain:{},bj_lastCreatedGroup:[],UNIT_STATE_LIFE:0,bj_UNIT_FACING:270,udg_VelcoType:'o042',udg_ExtraVelco:2,udg_VelcoExited:0,udg_VelcNumberInNest:[],udg_VelcoNestArray:Array.from({length:6},(_,id)=>({id,visible:true})),Player:i=>i,GetPlayerId:i=>i,tkz_wild_spawn_allowed:()=>rare,JPX_SpawnCapHit:()=>cap,JPX_RecheckSpawnLoc:l=>{if(badLoc){removed.push(l);return null}return l},CreateUnit:()=>({life}),GetUnitState:u=>u.life,RemoveUnit:()=>{},TimerGetElapsed:()=>time,IsLocationVisibleToPlayer:(l,p)=>p===0&&l.visible,RemoveLocation:l=>removed.push(l),GroupClear:g=>g.length=0,JPX_PathableLocInRect:()=>({reroll:++rerolls,visible:allVisible}),CreateNUnitsAtLoc:(n,id,p,l)=>{ctx.bj_lastCreatedGroup.length=0;for(let i=0;i<n;i++){last={id,p,l};created.push(last);ctx.bj_lastCreatedGroup.push(last)}},CountUnitsInGroup:g=>g.length,GetRandomInt:()=>3,JPX_ScaleSpawn:n=>n*3,IMinBJ:Math.min,GetUnitLoc:n=>n,GetLastCreatedUnit:()=>last,SetUnitAcquireRangeBJ:(u,r)=>ranges.push([u,r]),DisableTrigger:()=>{},GetTriggeringTrigger:()=>null,ConditionalTriggerExecute:()=>{}};
 for(const kind of ['Normal','Spells'])for(let i=1;i<=5;i++)ctx['Trig_VelociraptorNestAttacked'+kind+'_Func00'+(i+3)+'C']=()=>activeNest===i;
 for(let i=1;i<=5;i++){ctx['Trig_VelociraptorNestAtteckedNest'+i+'_Func003C']=()=>true;ctx['gg_trg_VelociraptorReactivatorNest'+i]=null;}
 for(const n of ['VelociraptorNestAttackedNormal','VelociraptorNestAttackedSpells','VelociraptorReactivator'])ctx['gg_trg_'+n]=null;
 vm.createContext(ctx);
 for(const n of ['tkz_CreateNUnitsAtLocPolicy','tkz_CreateNUnitsAtLocEx','tkz_CreateNUnitsAtLoc','tkz_CreateNestUnitsAtLoc',...actions])vm.runInContext(translate(a.get(n)),ctx);
 vm.runInContext(translate(b.get('tkz_CreateNUnitsAtLocEx').replace('function tkz_CreateNUnitsAtLocEx','function oldSpawn')),ctx);
 function reset(){cap=false;badLoc=false;allVisible=false;rare=true;rerolls=0;created=[];removed=[];ranges=[];ctx.bj_lastCreatedGroup=[{stale:true}];ctx.udg_VelcNumberInNest=Array(6).fill(2);}
 // Reproduce the old bug: visible nest location is replaced by a random world location under -dc.
 reset();ctx.tkz_dinosaur_create_in_home=false;ctx.oldSpawn(2,'o042',10,ctx.udg_VelcoNestArray[1],270,true);assert.equal(rerolls,1);assert.equal(created[0].l.reroll,1);
 let scenarios=0;
 for(const name of actions)for(const dc of [false,true])for(const hp of [1000,5000])for(const fail of ['none','cap','terrain','rarity']){
  const indices=/Nest\d_Actions/.test(name)?[+name.match(/Nest(\d)_Actions/)[1]]:[1,2,3,4,5];
  for(const i of indices){reset();activeNest=i;ctx.tkz_dinosaur_create_in_home=!dc;life=hp;allVisible=true;cap=fail==='cap';badLoc=fail==='terrain';rare=fail!=='rarity';ctx[name]();
   assert.equal(rerolls,0);assert.equal(created.length,fail==='none'?2:0);assert.equal(ctx.udg_VelcNumberInNest[i],fail==='none'?0:2);
   if(created.length)assert(created.every(u=>u.l===ctx.udg_VelcoNestArray[i]));else assert.equal(ranges.length,0);
   scenarios++;
  }
 }
 // Wild spawn keeps the visibility rule; all-visible maps terminate after 32 checked locations.
 reset();life=1000;ctx.tkz_dinosaur_create_in_home=false;ctx.tkz_CreateNUnitsAtLoc(2,'o004',9,{visible:true},270);assert.equal(rerolls,1);assert.equal(created.length,2);assert.equal(created[0].l.visible,false);
 reset();allVisible=true;ctx.tkz_CreateNUnitsAtLoc(2,'o004',9,{visible:true},270);assert.equal(rerolls,31);assert.equal(created.length,0);assert.equal(ctx.bj_lastCreatedGroup.length,0);assert.equal(removed.length,32);
 reset();ctx.tkz_dinosaur_create_in_home=true;life=1000;ctx.tkz_CreateNUnitsAtLoc(2,'o004',9,{visible:true},270);assert.equal(rerolls,0);assert.equal(created.length,2);
 reset();ctx.tkz_dinosaur_create_in_home=false;time=100;ctx.tkz_CreateNUnitsAtLoc(2,'o004',9,{visible:true},270);assert.equal(rerolls,0);assert.equal(created.length,2);
 return {passed:true,oldVisibleNestRelocationReproduced:true,nestScenarios:scenarios,nestSpawnSites:15,nestBypassesOnlyVisibility:true,stockDebitedOnlyForCreatedUnits:true,failedSpawnsDoNotChangeStaleUnitAcquireRange:true,wildVisibilityRulePreserved:true,wildVisibilityAttemptsLimited:32,otherTimeAndCountRulesPreserved:true,inGameTested:false};
};
