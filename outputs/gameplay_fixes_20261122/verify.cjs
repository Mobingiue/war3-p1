const assert=require('assert/strict'),vm=require('vm');
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
function translate(f){const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1],params=lines[0].match(/ takes (.*?) returns /)[1],args=params==='nothing'?'':params.split(',').map(p=>p.trim().split(/\s+/)[1]).join(',');return `function ${name}(${args}){\n`+lines.slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'').replace(/\blocal (integer|real|boolean|unit|item|player|group) (\w+)([^\n]*)/g,(_,t,n,v)=>'let '+n+(v||'=null')).replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*elseif\s*(.*?)\s*then\s*$/gm,'} else if ($1) {').replace(/^\s*else\s*$/gm,'} else {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*loop\s*$/gm,'while(true){').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*?)\s*$/gm,'if ($1) break;')+'\n}';}
module.exports=function(before,after){
 const a=funcs(after),b=funcs(before),added=[...a.keys()].filter(n=>!b.has(n)),changed=[...b.keys()].filter(n=>a.get(n)!==b.get(n));
 assert.deepEqual(added.slice().sort(),['JPX_TryRandomSupply','tkz_cannibal_meat_attack','tkz_devour_magic_guard'].sort());
 const expected=['JPX_GiveRandomSupply','JPX_DOnItemUse','Trig_S61_Actions','JPX_DOnCast','tkz_forage_meat_settle_ex','JPX_Start','JPX_Devour'];
 const jobs=[...b.keys()].filter(n=>b.get(n).includes('吞食尸体能让你变得更加强壮，但你无法研究人类基因工程'));assert.equal(jobs.length,1);expected.push(jobs[0]);assert.deepEqual(changed.slice().sort(),expected.slice().sort());
 let strippedA=after,strippedB=before;for(const n of changed){strippedA=strippedA.replace(a.get(n),'');strippedB=strippedB.replace(b.get(n),'');}for(const n of added)strippedA=strippedA.replace(a.get(n)+'\n','');assert.equal(strippedA,strippedB);
 const prizes=[...b.get('JPX_GiveRandomSupply').matchAll(/UnitAddItemByIdSwapped\('(....)'/g)].map(m=>m[1]);assert.equal(prizes.length,33);assert.deepEqual([...a.get('JPX_GiveRandomSupply').matchAll(/set id='(....)'/g)].map(m=>m[1]),prizes);
 let supplyCases=0;
 for(let roll=1;roll<=33;roll++)for(const free of [0,1,6])for(const credits of [0,99,100,200])for(const fail of [false,true]){
  const u={x:100,y:200,p:0},ticket={id:'I0AA',data:0,removed:false};let items=[],ground=[],inventory=[],money=[0,credits],freeSlots=free;
  const c={GetRandomInt:()=>roll,GetUnitX:u=>u.x,GetUnitY:u=>u.y,GetOwningPlayer:u=>u.p,GetConvertedPlayerId:p=>p+1,GetItemTypeId:i=>i&&!i.removed?i.id:0,GetItemUserData:i=>i.data,SetItemUserData:(i,d)=>i.data=d,udg_QPP_AllPlayer:money,tkz_JurassicPark_mb:0,I2S:String,MultiboardSetItemValueBJ:()=>{},DisplayTextToPlayer:()=>{},
   CreateItem:(id,x,y)=>{if(fail)return null;const i={id,x,y};items.push(i);return i;},RemoveItem:i=>{assert(!i.removed);i.removed=true;},UnitAddItem:(u,i)=>{if(freeSlots===0)return false;freeSlots--;inventory.push(i);return true;},SetItemPosition:(i,x,y)=>{assert.equal(x,u.x);assert.equal(y,u.y);ground.push(i);}};
  vm.createContext(c);for(const n of ['JPX_GiveRandomSupply','JPX_TryRandomSupply'])vm.runInContext(translate(a.get(n)),c);
  const ok=c.JPX_TryRandomSupply(u,ticket);assert.equal(ok,credits>=100&&!fail);
  if(ok){assert.equal(money[1],credits-100);assert(ticket.removed);assert.equal(items.length,1);assert.equal(items[0].id,prizes[roll-1]);assert.equal(ground.length,free===0?1:0);assert.equal(inventory.length,free===0?0:1);assert.equal(c.JPX_TryRandomSupply(u,ticket),false);assert.equal(items.length,1);assert.equal(money[1],credits-100);}
  else{assert.equal(money[1],credits);assert(!ticket.removed);assert.equal(items.length,0);}
  supplyCases++;
 }
 // The sale/use callbacks must delegate to the same transaction; no old direct deduction remains for I0AA.
 assert(a.get('JPX_DOnItemUse').includes('call JPX_TryRandomSupply(u,it)'));assert(a.get('Trig_S61_Actions').includes('call JPX_TryRandomSupply(GetBuyingUnit(),GetSoldItem())'));
 assert(!a.get('JPX_DOnItemUse').includes('udg_QPP_AllPlayer[jpx_pid]-100'));assert(!a.get('Trig_S61_Actions').includes('udg_QPP_AllPlayer[udg_a]-100'));
 let guardCases=0;for(const aid of ['A1A8','A0GG'])for(const immune of [false,true])for(const hasTarget of [false,true]){
  let stops=0;const caster={},target=hasTarget?{immune}:null,c={GetTriggerUnit:()=>caster,GetSpellTargetUnit:()=>target,GetSpellAbilityId:()=>aid,UNIT_TYPE_MAGIC_IMMUNE:99,IsUnitType:u=>u.immune,IssueImmediateOrder:(u,order)=>{assert.equal(u,caster);assert.equal(order,'stop');stops++;},GetOwningPlayer:()=>0,DisplayTextToPlayer:()=>{}};
  vm.createContext(c);vm.runInContext(translate(a.get('tkz_devour_magic_guard')),c);c.tkz_devour_magic_guard();assert.equal(stops,aid==='A1A8'&&immune&&hasTarget?1:0);guardCases++;
 }
 assert(a.get('JPX_Devour').includes('(not IsUnitType(u,UNIT_TYPE_MAGIC_IMMUNE))'));
 for(const event of ['SPELL_CHANNEL','SPELL_CAST'])assert(a.get('JPX_Start').includes('TriggerRegisterAnyUnitEventBJ(devourGuard,EVENT_PLAYER_UNIT_'+event+')'));
 let foodCases=0;for(const cannibal of [false,true])for(const alive of [false,true])for(const id of [0,'h000'])for(const fail of [false,true]){
  const u={id,alive,atk:1};let items=[];const c={GetUnitTypeId:u=>u.id,IsUnitAliveBJ:u=>u.alive,GetUnitAbilityLevel:()=>cannibal?1:0,GetUnitX:()=>0,GetUnitY:()=>0,CreateItem:(id)=>{assert.equal(id,'I1CM');if(fail)return null;const i={id,removed:false};items.push(i);return i;},UnitAddItem:(u,i)=>{u.atk++;i.removed=true;return true;},GetItemTypeId:i=>i.removed?0:i.id,RemoveItem:i=>{assert(!i.removed);i.removed=true;}};
  vm.createContext(c);vm.runInContext(translate(a.get('tkz_cannibal_meat_attack')),c);for(let i=0;i<150;i++)c.tkz_cannibal_meat_attack(u);
  assert.equal(u.atk,1+(cannibal&&alive&&id!==0&&!fail?150:0));assert(items.every(i=>i.removed));foodCases++;
 }
 assert(!a.get('JPX_DOnCast').includes("SetUnitAbilityLevel(u,'A0J0',lv+1)"));assert.equal((a.get('tkz_forage_meat_settle_ex').match(/call tkz_cannibal_meat_attack/g)||[]).length,1);
 assert(a.get('tkz_forage_meat_settle_ex').indexOf('call tkz_cannibal_meat_attack')>a.get('tkz_forage_meat_settle_ex').indexOf('tkz_forage_ai_meat_gate'));
 return {passed:true,changedFunctions:changed,addedFunctions:added,supplyCases,devourGuardCases:guardCases,foodGrowthCases:foodCases,prizePoolUnchanged:33,foodNativeEffectSimulatedNotEngineTested:true,allOtherScriptBytesIdentical:true,inGameTested:false};
};
