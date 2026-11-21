const assert=require('assert/strict'),vm=require('vm');
module.exports=function(before,after){
 const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
 const a=funcs(after),b=funcs(before);
 const changed=[...b.keys()].filter(k=>a.get(k)!==b.get(k));
 assert.deepEqual(changed,['Trig_Initialization_Actions','Trig_DialogDetect1_Actions','Trig_Info_Actions','tkz_wave5_bonus_type','tkz_egg_hatch_wave','Tka_z09Z']);
 assert.equal(a.size,b.size);
 assert.equal(before.replace(/boolean JPX_Wusheng=false\n/,'').split('endglobals')[0]+'endglobals',after.split('endglobals')[0].replace('// Wusheng uses nightmare balance; only its early-wave selection differs.\nboolean JPX_Wusheng=false\n','')+'endglobals');
 function translate(source,name,args){
  let body=source.split(/\r?\n/).slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'');
  body=body.replace(/\blocal (integer|boolean) /g,'let ').replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s+(.+?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {');
  return 'function '+name+'('+args+'){\n'+body+'\n}';
 }
 const pool=[...after.matchAll(/set tkz_wave5_common\[\d+\]='([^']+)'/g)].map(m=>m[1]);
 assert.equal(pool.length,104);assert(pool.includes('o02W'));
 let time=0,idx=0,draws=0,waves=[],horns=0,count=0;
 const ctx={JPX_Wusheng:false,udg_VelcoType:'o042',krm_gametimer:{},TimerGetElapsed:()=>time,tkz_wave5_common:pool,tkz_wave5_common_count:pool.length,GetRandomInt:(lo,hi)=>{assert.equal(lo,0);assert.equal(hi,103);draws++;return idx},JPX_GameEnded:false,JPX_DragonCount:()=>count,tkz_wave5_horn:()=>horns++,tkz_wave5_fire:n=>waves.push(n),IMaxBJ:Math.max,tkz_wave5_n:0};
 vm.createContext(ctx);vm.runInContext(translate(a.get('tkz_wave5_bonus_type'),'pick','wn')+'\n'+translate(b.get('tkz_wave5_bonus_type'),'oldPick','wn')+'\n'+translate(a.get('tkz_egg_hatch_wave'),'egg',''),ctx);
 let cases=0;
 for(const mode of [false,true])for(time of [0,299,1799.99,1800,1800.01,2400])for(let wave=0;wave<=8;wave++)for(idx=0;idx<pool.length;idx++){
  ctx.JPX_Wusheng=mode;ctx.tkz_wave5_n=wave;
  const early=mode&&time<1800;
  const expected=wave<=6&&!early?'o042':pool[idx];assert.equal(ctx.pick(wave),expected);
  if(!early)assert.equal(ctx.pick(wave),ctx.oldPick(wave));
  waves=[];ctx.egg();assert.deepEqual(waves,[Math.max(early?7:1,wave)]);cases++;
 }
 for(const mode of [false,true]){ctx.JPX_Wusheng=mode;time=0;waves=[];count=200;ctx.egg();assert.deepEqual(waves,[]);count=0;ctx.JPX_GameEnded=true;ctx.egg();assert.deepEqual(waves,[]);ctx.JPX_GameEnded=false;}
 ctx.JPX_Wusheng=false;ctx.udg_VelcoType=0;assert.equal(ctx.pick(1),'o00N');
 // Execute the actual selection assignments: all balance readers keep level 8.
 const dialog=a.get('Trig_DialogDetect1_Actions');
 const assignments=dialog.match(/set JPX_Wusheng=.*\nset udg_DifLevel=[^\r\n]+/)[0].replace(/^set /gm,'');
 ctx.IMinBJ=Math.min;
 for(let selected=1;selected<=9;selected++){ctx.tkz_z15=selected;vm.runInContext(assignments,ctx);assert.equal(ctx.udg_DifLevel,Math.min(selected,8));assert.equal(ctx.JPX_Wusheng,selected===9);}
 assert.equal((after.match(/set JPX_Wusheng=/g)||[]).length,1);
 assert(after.includes('set tkz_Nest_protection[9]=tkz_Nest_protection[8]'));
 assert(after.includes('tkz_Difficulty[9]=DialogAddButtonBJ(udg_DiffChoose,"无生")'));
 assert(a.get('Trig_Info_Actions').includes('tkz_DifLevel_string[9]'));
 return {passed:true,changedFunctions:changed,selectorAndEggScenarios:cases,selectionCases:9,nightmareBalanceLevel:8,earlyWindowSeconds:1800,commonPoolCount:pool.length,post30MatchesNightmare:true,spawnCapsAndRarityGatesUnchanged:true};
};
