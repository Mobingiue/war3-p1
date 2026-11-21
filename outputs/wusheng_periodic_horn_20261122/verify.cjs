const assert=require('assert/strict'),vm=require('vm');
const functions=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
function translate(f){let lines=f.split(/\r?\n/);return 'function '+lines[0].split(' ')[1]+'(){\n'+lines.slice(1,-1).join('\n').replace(/\blocal (integer|group|rect|trigger|unit) (\w+)([^\n]*)/g,(_,t,n,x)=>'let '+n+(x||'=null')).replace(/\bfunction (\w+)/g,'$1').replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {')+'\n}';}
module.exports=function(before,after){
 const a=functions(after),b=functions(before);assert.equal(a.size,b.size+1);
 assert.deepEqual([...b.keys()].filter(n=>a.get(n)!==b.get(n)).sort(),['InitTrig_tkz_wave5min','Trig_Quest1_Actions'].sort());
 for(const n of ['tkz_wave5_horn','tkz_horn_cast','tkz_horn_manual_cast','tkz_horn_setup','tkz_horn_tick','tkz_egg_hatch_wave','Trig_tkz_wave5min_Actions'])assert.equal(a.get(n),b.get(n));
 let units=[],enumerated=null,casts=[],messages=0,groups=0,rects=0;
 const c={JPX_Wusheng:true,JPX_GameEnded:false,tkz_w_horn_n:0,tkz_w_horn_pick:null,CreateGroup:()=>{groups++;return [];},GetWorldBounds:()=>{rects++;return {};},GroupEnumUnitsInRect:g=>g.push(...units),RemoveRect:()=>rects--,DestroyGroup:()=>groups--,ForGroup:(g,f)=>g.forEach(u=>{enumerated=u;f();}),GetEnumUnit:()=>enumerated,GetOwningPlayer:u=>u.owner,GetPlayerId:p=>p,JPX_TID:id=>id,GetUnitTypeId:u=>u.id,GetUnitState:u=>u.life,UNIT_STATE_LIFE:0,GetRandomInt:(lo,hi)=>hi,tkz_horn_cast:u=>casts.push(u),GetPlayersAll:()=>[],DisplayTimedTextToForce:()=>messages++};
 vm.createContext(c);vm.runInContext(translate(a.get('tkz_wave5_horn_enum')),c);vm.runInContext(translate(a.get('JPX_WushengPeriodicHorn')),c);
 const tent={id:'h002',owner:0,life:100},other={id:'h000',owner:0,life:100};
 let cases=0;for(const mode of [false,true])for(const ended of [false,true])for(const roster of [[],[tent],[other],[{...tent,life:0}],[{...tent,owner:7}],[other,{...tent,owner:6},{...tent,owner:7}],Array.from({length:7},(_,owner)=>({...tent,owner}))]){
  c.JPX_Wusheng=mode;c.JPX_GameEnded=ended;units=roster;casts=[];messages=0;c.JPX_WushengPeriodicHorn();const eligible=roster.filter(u=>u.id==='h002'&&u.owner<=6&&u.life>0);assert.equal(casts.length,mode&&!ended&&eligible.length?1:0);if(casts.length)assert(eligible.includes(casts[0]));assert.equal(messages,casts.length);assert.equal(groups,0);assert.equal(rects,0);assert.equal(c.tkz_w_horn_pick,null);cases++;
 }
 // Extract and execute actual timer registration; fire the registered callback at periodic boundaries.
 const init=a.get('InitTrig_tkz_wave5min'),schedule=init.slice(init.indexOf('set horn=CreateTrigger()'),init.lastIndexOf('endfunction'));
 let period=null,callback=null;const timer={};c.CreateTrigger=()=>timer;c.TriggerRegisterTimerEventPeriodic=(t,p)=>{assert.equal(t,timer);period=p;};c.TriggerAddAction=(t,f)=>{assert.equal(t,timer);callback=f;};
 vm.runInContext(translate('function schedule takes nothing returns nothing\nlocal trigger horn=null\n'+schedule+'endfunction'),c);c.schedule();assert.equal(period,900);assert.equal(callback,c.JPX_WushengPeriodicHorn);
 c.JPX_Wusheng=true;c.JPX_GameEnded=false;units=[tent];casts=[];const times=[];for(let t=1;t<=3600;t++)if(t%period===0){callback();times.push(t);}assert.deepEqual(times,[900,1800,2700,3600]);assert.equal(casts.length,4);
 c.JPX_GameEnded=true;callback();assert.equal(casts.length,4);
 assert(a.get('Trig_Quest1_Actions').includes('每15分钟额外自动吹响一次号角'));
 return {passed:true,modeAndTargetScenarios:cases,periodSeconds:period,firstHourSeconds:times,oneRandomLivingPlayerTentPerTick:true,noTentSkipsTick:true,noEffectAfterGameEnded:true,manualAndExistingAutomaticHornsUnchanged:true,groupsAndRectsReleased:true,inGameTested:false};
};
