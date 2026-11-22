const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm');
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[^]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
function translate(f){const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1],params=lines[0].match(/ takes (.*?) returns /)[1],args=params==='nothing'?'':params.split(',').map(p=>p.trim().split(/\s+/)[1]).join(',');return `function ${name}(${args}){\n`+lines.slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'').replace(/\blocal (integer|real|boolean|unit|item|player|group) (\w+)([^\n]*)/g,(_,t,n,v)=>'let '+n+(v||'=null')).replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*elseif\s*(.*?)\s*then\s*$/gm,'} else if ($1) {').replace(/^\s*else\s*$/gm,'} else {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*loop\s*$/gm,'while(true){').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*?)\s*$/gm,'if ($1) break;')+'\n}';}
module.exports=function(before,after){
 const a=funcs(after),b=funcs(before),changed=[...b.keys()].filter(n=>b.get(n)!==a.get(n)),added=[...a.keys()].filter(n=>!b.has(n));
 assert.deepEqual(changed.sort(),['Trig_S38_Actions','Trig_S38_Conditions']);assert.deepEqual(added,['tkz_player_helicopter_start']);
 const helper=a.get(added[0]);assert(!/udg_HasBoarded|udg_N_SurvRescued|udg_Timer5min|tkz_escape_|ShowUnit|RescueUnit|SetUnitInvulnerable|EnableTrigger/.test(helper));
 assert(a.get('Trig_S38_Actions').indexOf('call tkz_player_helicopter_start')<a.get('Trig_S38_Actions').indexOf('set udg_a=0'));
 for(const n of ['Trig_EnterHelicopter_Conditions','Trig_EnterHelicopter_Actions','Trig_WinCheck_Actions','tkz_escape_begin','Trig_Five_Minutes_Left_Actions','Trig_airflyreadytowin_Actions','Trig_airflyoilreadyout_Actions'])assert.equal(a.get(n),b.get(n),n);
 let cases=0;
 for(let fuel=0;fuel<=6;fuel++)for(const hasTech of [false,true])for(const createFail of [false,true])for(const addFail of [false,true]){
  const craft={type:'h045',p:0,alive:true,x:100,y:200,life:2500,max:5000,inv:Array.from({length:6},(_,i)=>({type:i<fuel?'I03P':'item'+i}))},driver={type:'h000',p:0,alive:true,hidden:false,loaded:false},items=craft.inv.slice();let plane=null,orders=0,drops=0;
  const c={UNIT_STATE_LIFE:'life',UNIT_STATE_MAX_LIFE:'max',tkz_000:[driver],GetOwningPlayer:u=>u?.p??13,GetPlayerId:p=>p,GetUnitTypeId:u=>u?.type??0,IsUnitAliveBJ:u=>u.alive,IsUnitLoaded:u=>u.loaded,IsUnitHidden:u=>u.hidden,IsUnitAlly:()=>true,GetPlayerTechCountSimple:()=>hasTech?1:0,DisplayTextToPlayer:()=>{},UnitItemInSlot:(u,i)=>u.inv[i],GetItemTypeId:it=>it?.removed?0:it?.type??0,GetUnitX:u=>u.x,GetUnitY:u=>u.y,GetUnitFacing:()=>90,CreateUnit:(p,type,x,y)=>{if(createFail)return null;plane={p,type,x,y,max:5000,life:5000,inv:[]};return plane;},GetUnitState:(u,k)=>u[k],SetUnitState:(u,k,v)=>u[k]=v,RemoveItem:it=>{assert(!it.removed);it.removed=true;craft.inv[craft.inv.indexOf(it)]=null;},UnitRemoveItem:(u,it)=>{u.inv[u.inv.indexOf(it)]=null;},UnitAddItem:(u,it)=>{if(addFail)return false;u.inv.push(it);return true;},SetItemPosition:(it,x,y)=>{assert.equal(x,100);assert.equal(y,200);drops++;},RemoveUnit:u=>u.removed=true,IssueTargetOrder:(u,order,d)=>{assert.equal(u,plane);assert.equal(order,'load');assert.equal(d,driver);orders++;return true;},SelectUnitForPlayerSingle:()=>{}};
  vm.createContext(c);vm.runInContext(translate(helper),c);c.tkz_player_helicopter_start(craft,driver);
  const ok=fuel>=3&&hasTech&&!createFail;
  assert.equal(!!craft.removed,ok);assert.equal(items.filter(it=>it.removed).length,ok?3:0);assert.equal(orders,ok?1:0);assert(!driver.hidden&&!driver.loaded&&driver.p===0);
  if(ok){assert.equal(plane.type,'h1PF');assert.equal(plane.life,2500);assert.equal(plane.inv.length+drops,3);assert.equal(plane.inv.filter(it=>it.type==='I03P').length,addFail?0:fuel-3);}
  else assert.equal(craft.inv.filter(Boolean).length,6);
  cases++;
 }
 // Reject wrong craft ownership/type, non-survivors, dead/loaded/hidden pilots and missing pilots before touching inventory.
 for(const variant of ['npc','wrongCraft','deadCraft','noDriver','deadDriver','loaded','hidden','notMain','enemy','npcDriver']){
  const craft={type:variant==='wrongCraft'?'h025':'h045',p:variant==='npc'?13:0,alive:variant!=='deadCraft'},driver=variant==='noDriver'?null:{p:variant==='npcDriver'?13:0,alive:variant!=='deadDriver'};
  const c={GetOwningPlayer:u=>u?.p??13,GetPlayerId:p=>p,GetUnitTypeId:u=>u?.type??0,IsUnitAliveBJ:u=>u.alive,IsUnitLoaded:()=>variant==='loaded',IsUnitHidden:()=>variant==='hidden',IsUnitAlly:()=>variant!=='enemy',GetPlayerTechCountSimple:()=>1,tkz_000:[variant==='notMain'?{}:driver],DisplayTextToPlayer:()=>{},UnitItemInSlot:()=>{throw Error('invalid input reached fuel mutation');}};
  vm.createContext(c);vm.runInContext(translate(helper),c);c.tkz_player_helicopter_start(craft,driver);cases++;
 }
 return {passed:true,changedFunctions:changed,addedFunctions:added,simulatedStartupCases:cases,rescueHandlersUnchanged:true,nativeCargoRequiresInGameTest:true};
};
