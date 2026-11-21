const assert=require('assert/strict'),vm=require('vm');
module.exports=function(before,after){
 const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
 const a=funcs(after),b=funcs(before),changed=['tkz_003','Trig_Quest1A_Actions','Trig_Limits_Actions'];
 assert.deepEqual([...b.keys()].filter(n=>a.get(n)!==b.get(n)),changed);assert.equal(a.size,b.size);
 let rem=after.replace('boolean JPX_LimitsApplied=false\n','');for(const n of changed)rem=rem.replace(a.get(n),b.get(n));assert(rem===before);
 function translate(f){const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1];let body=lines.slice(1,-1).join('\n');body=body.replace(/\blocal (player|string|integer) (\w+)$/gm,'let $2=null').replace(/\bfunction (\w+)/g,'$1').replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {');return 'function '+name+'(){\n'+body+'\n}';}
 let command='-go',sender=0,enumerated=0,currentTrigger='chat',executions=[],destroyed=[],tech=[];
 const ctx={tkz_choose_mode_player:0,udg_Savethetrees:false,JPX_LimitsApplied:false,tkz_dinosaur_create_in_home:true,udg_MaxTurrets:Array(17).fill(7),gg_trg_Trees:'trees',gg_trg_Limits:'limits',Tka_Z1:10,GetEventPlayerChatString:()=>command,StringCase:s=>s.toLowerCase(),GetTriggerPlayer:()=>sender,GetPlayerId:p=>p,GetLocalPlayer:()=>0,DisplayTimedTextToPlayer:()=>{},GetPlayersAll:()=>Array.from({length:16},(_,i)=>i),GetEnumPlayer:()=>enumerated,GetConvertedPlayerId:p=>p+1,GetTriggeringTrigger:()=>currentTrigger,SubStringBJ:(s,a,b)=>s.slice(a-1,b),SetPlayerTechMaxAllowedSwap:(id,n,p)=>tech.push({id,n,p}),DestroyTrigger:t=>{assert.notEqual(t,'chat');destroyed.push(t)},ForForce:(players,fn)=>{for(const p of players){enumerated=p;fn()}}};
 ctx.TriggerExecute=t=>{assert(!destroyed.includes(t),'Executing a destroyed command trigger');executions.push(t);const saved=currentTrigger;currentTrigger=t;if(t==='trees')ctx.Trig_Trees_Actions();else if(t==='limits')ctx.Trig_Limits_Actions();else assert.fail(t);currentTrigger=saved};
 vm.createContext(ctx);for(const n of ['tkz_003','Trig_Trees_Actions','Trig_Limits_Actions','Trig_Limits_Func001002','Trig_Limits_Func002002','Trig_Limits_Func003002'])vm.runInContext(translate(a.get(n)),ctx);
 function reset(){ctx.udg_Savethetrees=false;ctx.JPX_LimitsApplied=false;ctx.tkz_dinosaur_create_in_home=true;ctx.udg_MaxTurrets=Array(17).fill(7);executions=[];destroyed=[];tech=[];currentTrigger='chat';}
 let cases=0;
 for(let host=0;host<=6;host++)for(let player=0;player<=6;player++)for(let mask=0;mask<8;mask++){
  reset();ctx.tkz_choose_mode_player=host;sender=player;command='-go';
  if(mask&1)ctx.TriggerExecute('trees');if(mask&2)ctx.TriggerExecute('limits');if(mask&4)ctx.tkz_dinosaur_create_in_home=false;
  const prior=executions.length;ctx.tkz_003();
  if(player===host){assert(ctx.udg_Savethetrees&&ctx.JPX_LimitsApplied&&!ctx.tkz_dinosaur_create_in_home);assert(ctx.udg_MaxTurrets.slice(1).every(n=>n===14));assert.equal(executions.filter(x=>x==='trees').length,1);assert.equal(executions.filter(x=>x==='limits').length,1);const num=executions.length;ctx.tkz_003();assert.equal(executions.length,num);assert(ctx.udg_MaxTurrets.slice(1).every(n=>n===14));}
  else{assert.equal(executions.length,prior);assert.equal(ctx.udg_Savethetrees,!!(mask&1));assert.equal(ctx.JPX_LimitsApplied,!!(mask&2));assert.equal(ctx.tkz_dinosaur_create_in_home,!(mask&4));}
  cases++;
 }
 for(const cmd of ['-GO','-Go','-go extra','-gopher']){reset();sender=0;ctx.tkz_choose_mode_player=0;command=cmd;ctx.tkz_003();assert.equal(ctx.JPX_LimitsApplied,cmd.toLowerCase()==='-go');}
 // Original individual commands before/after -go share the same one-shot effects.
 reset();ctx.tkz_choose_mode_player=0;sender=0;command='-go';ctx.tkz_003();const old=ctx.udg_MaxTurrets.slice();currentTrigger='limits';ctx.Trig_Limits_Actions();assert.deepEqual(ctx.udg_MaxTurrets,old);assert(!destroyed.includes('chat'));
 assert.equal(a.get('InitTrig_Trees'),b.get('InitTrig_Trees'));assert.equal(a.get('InitTrig_Limits'),b.get('InitTrig_Limits'));
 assert(a.get('Trig_Quest1A_Actions').includes('-go'));
 return {passed:true,hostAndExistingStateScenarios:cases,hostDefinition:'tkz_choose_mode_player (difficulty selector, first active human slot)',combinedEffects:['-stt','-limits','-dc'],repeatedGoDoesNotStackLimits:true,individualCommandsShareOneShotState:true,nonHostNoEffect:true,caseInsensitiveExactCommand:true,chatDispatcherNotDestroyed:true,originalCommandPermissionsUnchanged:true,inGameTested:false};
};
