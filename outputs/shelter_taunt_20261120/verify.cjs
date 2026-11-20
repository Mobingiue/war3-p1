const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'taunt.j'),'utf8');
const js=source.split(/\r?\n/).map(l=>{
 l=l.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!').replace(/\bfunction (tkz_shelter_\w+)(?=\))/g,'$1');
 if(l.startsWith('function ')){const m=l.match(/^function (\w+) takes (.*?) returns \w+$/);assert(m,l);return 'function '+m[1]+'('+(m[2]==='nothing'?'':m[2].split(',').map(p=>p.trim().split(' ')[1]).join(','))+'){';}
 if(l==='endfunction'||l==='endif'||l==='endloop')return '}';
 if(l==='loop')return 'while(true){';
 if(l.startsWith('exitwhen '))return 'if('+l.slice(9)+')break;';
 if(l.startsWith('elseif '))return '} else if('+l.slice(7,-5)+'){';
 if(l.startsWith('if '))return 'if('+l.slice(3,-5)+'){';
 if(l==='else')return '} else {';
 if(l.startsWith('local '))return l.replace(/^local \w+ /,'let ')+';';
 return l.replace(/^(set |call )/,'')+';';
}).join('\n');
let hid=0,event={},expired,world=[],timers=[],orders=[];
const ctx={tkz_shelter_taunt_hash:new Map(),UNIT_TYPE_STRUCTURE:'structure',EVENT_PLAYER_UNIT_LOADED:'load',JPX_TID:id=>id,GetHandleId:o=>o?.id||0,GetUnitTypeId:u=>u?.type||0,GetWidgetLife:u=>u?.life||0,GetOwningPlayer:u=>u.owner,GetTransportUnit:()=>event.building,GetLoadedUnit:()=>event.passenger,GetExpiredTimer:()=>expired,GetUnitX:u=>u.x||0,GetUnitY:u=>u.y||0,IsUnitInTransport:(u,b)=>u.transport===b,IsUnitPaused:u=>!!u.paused,IsUnitHidden:u=>!!u.hidden,IsUnitLoaded:u=>!!u.transport,IsUnitType:(u,t)=>!!u[t],IsUnitEnemy:(u,p)=>u.owner!==p,GetUnitAbilityLevel:u=>u.locust?1:0,
 CreateGroup:()=>new Set(),GroupAddUnit:(g,u)=>g.add(u),GroupRemoveUnit:(g,u)=>g.delete(u),FirstOfGroup:g=>g.values().next().value||null,GroupAddGroup:(a,b)=>a.forEach(u=>b.add(u)),DestroyGroup:g=>g.clear(),GroupEnumUnitsInRange:(g,x,y,r)=>world.filter(u=>Math.hypot((u.x||0)-x,(u.y||0)-y)<=r).forEach(u=>g.add(u)),
 CreateTimer:()=>{const t={id:++hid};timers.push(t);return t;},TimerStart:(t,seconds,repeat,fn)=>{assert.equal(seconds,5);assert.equal(repeat,true);t.fn=fn;},PauseTimer:()=>{},DestroyTimer:t=>t.destroyed=true,
 SaveGroupHandle:(h,k,c,v)=>h.set(k+':'+c,v),LoadGroupHandle:(h,k,c)=>h.get(k+':'+c)||null,SaveUnitHandle:(h,k,c,v)=>h.set(k+':'+c,v),LoadUnitHandle:(h,k,c)=>h.get(k+':'+c)||null,FlushChildHashtable:(h,k)=>{for(const p of h.keys())if(p.startsWith(k+':'))h.delete(p);},IssueTargetOrder:(u,order,b)=>{assert.equal(order,'attack');orders.push([u,b]);return true;},AddSpecialEffectTarget:()=>({}),DestroyEffect:()=>{}};
vm.createContext(ctx);vm.runInContext(js,ctx);
const unit=(type='h000',extra={})=>({id:++hid,type,life:100,owner:1,...extra});
const load=(building,passenger)=>{passenger.transport=building;event={building,passenger};ctx.tkz_shelter_taunt_load();};
const tick=t=>{assert(!t.destroyed);expired=t;t.fn();};
world=[unit('dino',{owner:8})];
const a=unit('o02O'),p=unit(),q=unit();load(a,p);load(a,q);assert.equal(timers.length,1);assert.equal(orders.length,0);tick(timers[0]);assert.equal(orders.length,1);
p.transport=null;tick(timers[0]);assert.equal(orders.length,2);q.transport=unit('o0RF');tick(timers[0]);assert(timers[0].destroyed);assert.equal(orders.length,2);assert.equal(ctx.tkz_shelter_taunt_hash.size,0);
const lower=unit('o003');load(lower,p);const t2=timers.at(-1);tick(t2);assert.equal(orders.length,2);lower.type='o02O';tick(t2);assert.equal(orders.length,3);lower.type='o0RF';tick(t2);assert.equal(orders.length,4);lower.life=0;tick(t2);assert(t2.destroyed);assert.equal(orders.length,4);
const fort=unit('o0RF');load(fort,q);const t3=timers.at(-1);q.life=0;tick(t3);assert(t3.destroyed);assert.equal(orders.length,4);
const n=timers.length;load(unit('h011'),unit());assert.equal(timers.length,n);
world=[unit('ally'),unit('dead',{owner:8,life:0}),unit('hidden',{owner:8,hidden:true}),unit('loaded',{owner:8,transport:a}),unit('structure',{owner:8,structure:true}),unit('far',{owner:8,x:451}),unit('locust',{owner:8,locust:true}),...Array.from({length:15},()=>unit('enemy',{owner:8}))];orders=[];ctx.tkz_shelter_taunt_cast(fort);assert.equal(orders.length,10);assert(orders.every(([u,b])=>u.type==='enemy'&&b===fort));
const j=fs.readFileSync(path.join(__dirname,'patched.j'),'utf8');assert(j.indexOf('native UnitAlive')<j.indexOf('function tkz_shelter_taunt_cast'));
const report={singleTimerForMultiplePassengers:true,emptyUnloadedTransferredDeadStop:true,occupiedUpgradeSupported:true,onlyTwoFinalTiersTaunt:true,enemyRangeAndCap:true,intervalSeconds:5,radius:450,targetCap:10,inGameTested:false};
fs.writeFileSync(path.join(__dirname,'verification.json'),JSON.stringify(report,null,2));console.log(report);
