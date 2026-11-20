const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8'),source=read('patched.j');
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));const f=funcs(source);
function convert(s){return s.split(/\r?\n/).map(l=>{
 l=l.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!').replace(/\bfunction (\w+)(?=\))/g,'$1');
 if(l.startsWith('function ')){const m=l.match(/^function (\w+) takes (.*?) returns \w+$/);return 'function '+m[1]+'('+(m[2]==='nothing'?'':m[2].split(',').map(x=>x.trim().split(' ')[1]).join(','))+'){';}
 if(l==='endfunction'||l==='endif'||l==='endloop')return '}';if(l==='loop')return 'while(true){';if(l.startsWith('exitwhen '))return 'if('+l.slice(9)+')break;';
 const c=l.match(/^(if|elseif)\s*(.*?)\s*then$/);if(c)return (c[1]==='elseif'?'} else ':'')+'if('+c[2]+'){';
 if(l==='else')return '} else {';
 if(l.startsWith('local '))return l.replace(/^local \w+ /,'let ')+';';
 return l.replace(/^(set |call )/,'')+';';
}).join('\n');}
function setup(){
 let now=0,nextId=0,event=null,item=null;const world=[],items=[],timers=[],messages=[],removed=[];
 const ctx={tkz_ground_cleanup_count:0,tkz_ground_cleanup_corpses:0,tkz_ground_cleanup_enabled:true,tkz_ground_cleanup_warn_next:true,tkz_ground_cleanup_timer:null,tkz_ground_recent:null,tkz_ground_recent_hash:null,tkz_ground_recent_timer:null,tkz_ground_recent_active:false,tkz_forage_mcorpse:new Set(),tkz_000:Array(7).fill(null),krm_gametimer:{},UNIT_TYPE_DEAD:'dead',UNIT_TYPE_HERO:'hero',UNIT_TYPE_STRUCTURE:'structure',EVENT_PLAYER_UNIT_DEATH:0,
 GetTriggerUnit:()=>event,GetHandleId:u=>u?.id||0,GetUnitTypeId:u=>u?.removed?0:u?.type||0,GetWidgetLife:u=>u.life,UnitAlive:u=>!!u.alive,IsUnitType:(u,t)=>!!u[t],IsUnitHidden:u=>!!u.hidden,IsUnitLoaded:u=>!!u.loaded,IsUnitPaused:u=>!!u.paused,GetUnitAbilityLevel:u=>u.locust?1:0,GetEnumItem:()=>item,GetItemTypeId:i=>i.type,IsItemOwned:i=>!!i.carried,RemoveItem:i=>i.removed=true,RemoveUnit:u=>{assert(ctx.tkz_ground_corpse_safe(u));u.removed=true;removed.push(u);},
 CreateGroup:()=>new Set(),GroupAddGroup:(a,b)=>a.forEach(u=>b.add(u)),GroupAddUnit:(g,u)=>g.add(u),GroupRemoveUnit:(g,u)=>g.delete(u),FirstOfGroup:g=>g.values().next().value||null,DestroyGroup:g=>g.clear(),IsUnitInGroup:(u,g)=>g.has(u),GroupEnumUnitsInRect:(g)=>world.filter(u=>!u.removed).forEach(u=>g.add(u)),EnumItemsInRect:(r,filter,cb)=>{for(const i of items)if(!i.removed){item=i;cb();}},GetWorldBounds:()=>({}),RemoveRect:()=>{},
 InitHashtable:()=>new Map(),SaveReal:(h,k,c,v)=>h.set(k+':'+c,v),LoadReal:(h,k,c)=>h.get(k+':'+c)||0,FlushChildHashtable:(h,k)=>{for(const p of h.keys())if(p.startsWith(k+':'))h.delete(p);},TimerGetElapsed:()=>now,CreateTimer:()=>{const t={next:Infinity};timers.push(t);return t;},TimerStart:(t,sec,repeat,cb)=>Object.assign(t,{next:now+sec,sec,repeat,cb}),PauseTimer:t=>t.next=Infinity,CreateTrigger:()=>({}),TriggerRegisterAnyUnitEventBJ:()=>{},TriggerAddAction:()=>{},Player:i=>i,GetPlayersAll:()=>null,I2S:String,DisplayTimedTextToForce:(p,d,msg)=>messages.push({now,msg}),DisplayTimedTextToPlayer:(p,x,y,d,msg)=>messages.push({now,msg,p})};
 vm.createContext(ctx);for(const [name,body]of f)if(name.startsWith('tkz_ground_'))vm.runInContext(convert(body),ctx);ctx.tkz_ground_cleanup_init();
 const unit=extra=>{const u={id:++nextId,type:1,life:0,dead:true,...extra};world.push(u);return u;};
 const advance=target=>{let cap=10000;while(timers.some(t=>t.next<=target)){assert(cap-->0);const t=timers.filter(t=>t.next<=target).sort((a,b)=>a.next-b.next)[0];now=t.next;t.next=t.repeat?now+t.sec:Infinity;t.cb();}now=target;};
 return {ctx,unit,world,items,timers,messages,removed,advance,death:u=>{event=u;ctx.tkz_ground_recent_death();}};
}
let h=setup();const normal=h.unit({});
const skipped=[{type:0},{life:100,alive:true,dead:false},{life:-1},{life:NaN},{alive:true},{dead:false},{hero:true},{structure:true},{hidden:true},{loaded:true},{paused:true},{locust:true}].map(h.unit);
const reserved=h.unit({});h.ctx.tkz_forage_mcorpse.add(reserved);skipped.push(reserved);const survivor=h.unit({});h.ctx.tkz_000[0]=survivor;skipped.push(survivor);const recent=h.unit({});h.death(recent);skipped.push(recent);
h.items.push({type:1},{type:2,carried:true});h.ctx.tkz_ground_cleanup_run(1);assert(normal.removed);assert(skipped.every(u=>!u.removed));assert(h.items[0].removed);assert(!h.items[1].removed);assert.equal(h.ctx.tkz_ground_cleanup_corpses,1);
h.advance(6);assert.equal(h.ctx.tkz_ground_recent.size,0);assert.equal(h.ctx.tkz_ground_recent_hash.size,0);assert.equal(h.ctx.tkz_ground_recent_active,false);h.ctx.tkz_ground_cleanup_run(1);assert(recent.removed);
h=setup();h.advance(1769);assert.equal(h.messages.length,0);h.advance(1770);assert.equal(h.messages[0].msg,'自动清理即将开始，将会在30s后清理所有物品和尸体。');h.advance(2400);assert.deepEqual(h.messages.filter(x=>x.msg.includes('即将')).map(x=>x.now),[1770,2070,2370]);assert.deepEqual(h.messages.filter(x=>x.msg.includes('[自动清理]')).map(x=>x.now),[1800,2100,2400]);
h=setup();h.advance(1770);h.ctx.tkz_ground_cleanup_disable(1);assert(h.ctx.tkz_ground_cleanup_enabled);assert.equal(h.ctx.tkz_ground_cleanup_timer.next,1800);h.ctx.tkz_ground_cleanup_disable(0);assert(!h.ctx.tkz_ground_cleanup_enabled);assert.equal(h.ctx.tkz_ground_cleanup_timer.next,Infinity);h.advance(5000);assert(!h.messages.some(x=>x.msg.includes('[自动清理]')));const manual=h.unit({});h.ctx.tkz_ground_cleanup_run(1);assert(manual.removed);h.ctx.tkz_ground_cleanup_periodic();assert.equal(h.ctx.tkz_ground_cleanup_timer.next,Infinity);
assert(source.includes('"-bzqc",true'));assert(source.includes('if GetTriggerPlayer()==Player(0) then\ncall MoZ_Clean(GetTriggerPlayer())'));assert(!f.get('tkz_ground_cleanup_run').includes('KillUnit'));
const report={normalCorpsesAndDroppedItemsRemoved:true,inventoryRetained:true,invalidLivingHeroStructureHiddenLoadedPausedLocustReservedAndSurvivorUnitsSkipped:true,fiveSecondDeathGrace:true,recentDeathStateReleased:true,warningTimesSeconds:[1770,2070,2370],cleanupTimesSeconds:[1800,2100,2400],redOnlyAutomaticDisable:true,pendingCleanupCancelled:true,manualCommandsStillWork:true,inGameTested:false};fs.writeFileSync(path.join(__dirname,'verification.json'),JSON.stringify(report,null,2));console.log(report);
