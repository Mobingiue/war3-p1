const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const original=read('current.j'),patched=read('patched.j');
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
const before=funcs(original),after=funcs(patched);
assert.deepEqual([...before].filter(([n,s])=>after.get(n)!==s).map(([n])=>n).sort(),['tkz_forage_ai_eat_off','tkz_forage_order_action'].sort());
function convert(s){return s.split(/\r?\n/).map(l=>{
 l=l.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!').replace(/\bfunction (\w+)(?=\))/g,'$1');
 if(l.startsWith('function ')){const m=l.match(/^function (\w+) takes (.*?) returns \w+$/);return 'function '+m[1]+'('+(m[2]==='nothing'?'':m[2].split(',').map(x=>x.trim().split(' ')[1]).join(','))+'){';}
 if(l==='endfunction'||l==='endif')return '}';
 const condition=l.match(/^if\s*(.*?)\s*then$/);if(condition)return 'if('+condition[1]+'){';
 if(l==='else')return '} else {';
 if(l.startsWith('local '))return l.replace(/^local \w+ /,'let ')+';';
 return l.replace(/^(set |call )/,'')+';';
}).join('\n');}
function harness(map){
 let next=1,event={},depth=0,expired=null;const timers=[],commands=[],toggles=[];
 const ctx={tkz_forage_order_guard:null,tkz_forage_internal:false,GetTriggerUnit:()=>event.u,GetIssuedOrderId:()=>event.order,GetHandleId:u=>u?.id||0,GetUnitTypeId:u=>u?.type||0,GetWidgetLife:u=>u?.life||0,GetOwningPlayer:u=>u.owner,GetPlayerId:p=>p,IsUnitLoaded:u=>!!u.loaded,GetUnitAbilityLevel:(u,id)=>u.ability?1:0,GetUnitCurrentOrder:u=>u.order,OrderId:s=>s,String2OrderIdBJ:s=>s,InitHashtable:()=>new Map(),GetExpiredTimer:()=>expired,CreateTimer:()=>{const t={id:++next};timers.push(t);return t;},TimerStart:(t,seconds,repeating,fn)=>{assert.equal(seconds,0.01);assert.equal(repeating,false);t.fn=fn;},DestroyTimer:t=>t.dead=true,SaveUnitHandle:(h,k,c,v)=>h.set(k+':'+c,v),LoadUnitHandle:(h,k,c)=>h.get(k+':'+c)||null,SaveTimerHandle:(h,k,c,v)=>h.set(k+':'+c,v),HaveSavedHandle:(h,k,c)=>h.has(k+':'+c),RemoveSavedHandle:(h,k,c)=>h.delete(k+':'+c),FlushChildHashtable:(h,k)=>{for(const p of h.keys())if(p.startsWith(k+':'))h.delete(p);},tkz_meat_toggle:(u,on)=>toggles.push(on),tkz_meat_find_corpse:()=>null,DisplayTimedTextToPlayer:()=>{},tkz_meat_start:()=>{}};
 function fire(u,order){const prev=event;event={u,order};depth++;try{ctx.tkz_forage_order_action();}finally{depth--;event=prev;}}
 ctx.IssueImmediateOrder=(u,order)=>{assert.equal(depth,0,'unsafe native replacement order inside issued-order event');commands.push(order);if(order==='stop')u.order='stop';fire(u,order);return true;};
 vm.createContext(ctx);
 for(const name of ['tkz_forage_owner_is_player','tkz_forage_ai_eat_off_tick','tkz_forage_ai_eat_off','tkz_forage_order_action'])if(map.has(name))vm.runInContext(convert(map.get(name)),ctx);
 return {ctx,timers,commands,toggles,fire,unit:(extra={})=>({id:++next,type:'dino',life:100,owner:10,ability:true,order:'raisedead',...extra}),flush:()=>{for(const t of [...timers])if(!t.dead){expired=t;t.fn();}}};
}
let h=harness(before);assert.throws(()=>h.fire(h.unit(),'raisedead'),/unsafe native replacement/);
h=harness(after);let u=h.unit();for(let i=0;i<100;i++)h.fire(u,'raisedead');assert.equal(h.commands.length,0);assert.equal(h.timers.length,1);h.flush();assert.deepEqual(h.commands,['raisedeadoff','stop']);assert.equal(h.ctx.tkz_forage_order_guard.size,0);assert.equal(h.ctx.tkz_forage_internal,false);
h=harness(after);u=h.unit();h.fire(u,'raisedead');u.order='attack';h.flush();assert.deepEqual(h.commands,['raisedeadoff']);assert.equal(u.order,'attack');
for(const update of [{type:0},{life:0},{owner:0},{loaded:true}]){h=harness(after);u=h.unit();h.fire(u,'raisedeadon');Object.assign(u,update);h.flush();assert.equal(h.commands.length,0);assert.equal(h.ctx.tkz_forage_order_guard.size,0);}
h=harness(after);u=h.unit({ability:false,order:'eattree'});h.fire(u,'eattree');assert.equal(h.commands.length,0);h.flush();assert.deepEqual(h.commands,['stop']);
h=harness(after);u=h.unit({owner:0});h.fire(u,'raisedeadon');h.fire(u,'raisedeadoff');assert.deepEqual(h.toggles,[true,false]);assert.equal(h.timers.length,0);
h=harness(after);u=h.unit();h.ctx.tkz_forage_internal=true;h.fire(u,'eattree');assert.equal(h.timers.length,0);
const report={oldSynchronousOrderHazardDemonstrated:true,deferredNativeOrders:true,duplicate100RequestsCoalesced:true,newAttackOrderPreserved:true,deadRemovedTransferredLoadedUnitsSkipped:true,aiTreeOrdersAlsoDeferred:true,playerAutoEatingPreserved:true,inGameCrashReproduced:false};
fs.writeFileSync(path.join(__dirname,'verification.json'),JSON.stringify(report,null,2));console.log(report);
