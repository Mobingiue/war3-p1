const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const tmpl=fs.readFileSync(path.join(__dirname,'../aquatic_expansion_20261128/verify.cjs'),'utf8'),translate=vm.runInNewContext('('+tmpl.slice(tmpl.indexOf('function translate('),tmpl.indexOf('const names='))+')');
const src=fs.readFileSync(f('war3map.j'),'utf8'),body=n=>src.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))[0],compiled=names=>names.map(n=>translate(body(n))).join('\n').replace(/packed\/1024/g,'Math.trunc(packed/1024)');
let checks=0;
function landing(opts={}){let moves=0,checksAt=0,workers=0,groups=0,destroyed=0;
 const u={id:'h000',x:40,y:50},neighbors=opts.neighbors||[],c={tkz_OpeningShallowUnit:null,tkz_OpeningShallowPlayer:null,tkz_OpeningShallowPlaced:false,JPX_MosaN:opts.empty?0:1,JPX_MosaP:[116788],PLAYER_SLOT_STATE_PLAYING:1,
 GetUnitTypeId:u=>u?.id||0,GetRandomInt:(a,b)=>a===1?(opts.roll||1):0,GetUnitX:u=>u.x,GetUnitY:u=>u.y,
 tkz_SpawnSpotOk:(id,x,y,main,shallow)=>{assert(main&&shallow);checksAt++;return opts.badPre?false:opts.badPost?checksAt%2===1:true;},
 tkz_SpawnRoom:(id,x,y,self)=>!opts.occupied,CreateGroup:()=>{groups++;return [...neighbors];},GroupEnumUnitsInRange:()=>{},FirstOfGroup:g=>g[0]||null,GroupRemoveUnit:(g,u)=>g.splice(g.indexOf(u),1),DestroyGroup:()=>destroyed++,IsUnitAliveBJ:u=>u.alive!==false,GetUnitAbilityLevel:u=>u.locust?1:0,IsUnitEnemy:u=>!!u.enemy,
 SetUnitPosition:(u,x,y)=>{moves++;u.x=x+(opts.displaced&&x!==40?64:0);u.y=y;}};
 vm.createContext(c);vm.runInContext(compiled(['tkz_OpeningShallowWorker','tkz_TryOpeningShallow']),c);c.ExecuteFunc=n=>{workers++;c[n]();};
 const result=c.tkz_TryOpeningShallow(opts.nullUnit?null:u,0);assert.equal(groups,destroyed);assert.equal(c.tkz_OpeningShallowUnit,null);assert.equal(c.tkz_OpeningShallowPlayer,null);return {result,u,moves,workers};
}
for(const opts of [{roll:2},{roll:3},{empty:true},{nullUnit:true}]){const r=landing(opts);assert(!r.result);assert.equal(r.workers,0);checks++;}
for(const opts of [{},{neighbors:[{enemy:false}]},{neighbors:[{enemy:true,alive:false}]},{neighbors:[{enemy:true,locust:true}]}]){const r=landing(opts);assert(r.result);assert.equal(r.workers,1);assert.equal(r.u.x,Math.floor(116788/1024)*32-22512);assert.equal(r.u.y,116788%1024*32-18928);checks++;}
for(const opts of [{badPre:true},{occupied:true},{neighbors:[{enemy:true}]},{neighbors:Array.from({length:130},()=>({enemy:false}))},{badPost:true},{displaced:true}]){const r=landing(opts);assert(!r.result);assert.equal(r.workers,24);assert.equal(r.u.x,40);assert.equal(r.u.y,50);checks++;}
const rewardCode=compiled(['Trig_VelociraptorNestDestroyed_Conditions','Trig_VelociraptorNestDestroyed_Func012Func001C','Trig_VelociraptorNestDestroyed_Actions']);
for(const id of ['o00H','aqN0'])for(let difficulty=1;difficulty<=9;difficulty++){
 const items=[],nest={id},killer={owner:0};let raptors=0,sharks=0;
 const c={udg_DifLevel:difficulty,bj_forLoopAIndex:0,bj_forLoopAIndexEnd:0,JPX_TID:x=>x,GetUnitTypeId:u=>u.id,GetDyingUnit:()=>nest,GetTriggerUnit:()=>nest,GetKillingUnit:()=>killer,GetOwningPlayer:u=>u.owner,GetUnitLoc:u=>u,GetUnitX:()=>0,GetUnitY:()=>0,tkz_AngleBetweenCoords:()=>0,tkz_CreateItemLoc:id=>items.push(id),tkz_CreateNUnitsAtLoc:(n,id)=>{assert.equal(n,1);assert.equal(id,'o008');raptors++;},tkz_SharkNestGift:(n,k)=>{assert.equal(n,nest);assert.equal(k,killer);sharks++;}};
 vm.createContext(c);vm.runInContext(rewardCode,c);c.GetForLoopIndexA=()=>c.bj_forLoopAIndex;assert(c.Trig_VelociraptorNestDestroyed_Conditions());c.Trig_VelociraptorNestDestroyed_Actions();assert.equal(items.filter(x=>x==='I00Y').length,4+Math.min(5,difficulty-1));assert.equal(items.filter(x=>x==='I004').length,4);assert.equal(sharks,id==='aqN0'?1:0);assert.equal(raptors,id==='o00H'?1:0);checks++;
}
function gift(owner=0){let createdTimers=0,destroyed=0,spawned=0,tries=0;const db=new Map(),nest={x:-1000,y:2000},killer={owner},t={h:77},key=(h,a,b)=>a+':'+b;
 const c={tkz_aqHash:1,JPX_GameEnded:false,PLAYER_SLOT_STATE_PLAYING:1,bj_DEGTORAD:Math.PI/180,GetOwningPlayer:u=>u.owner,GetPlayerId:p=>p,SetUnitPathing:(u,v)=>u.path=v,CreateTimer:()=>{createdTimers++;return t;},GetHandleId:t=>t.h,SavePlayerHandle:(h,a,b,v)=>db.set(key(h,a,b),v),SaveReal:(h,a,b,v)=>db.set(key(h,a,b),v),LoadPlayerHandle:(h,a,b)=>db.has(key(h,a,b))?db.get(key(h,a,b)):null,LoadReal:(h,a,b)=>db.get(key(h,a,b))||0,GetUnitX:u=>u.x,GetUnitY:u=>u.y,TimerStart:()=>{},GetExpiredTimer:()=>t,GetPlayerSlotState:()=>1,FlushChildHashtable:()=>db.clear(),PauseTimer:()=>{},DestroyTimer:()=>destroyed++,I2R:x=>x,Cos:Math.cos,Sin:Math.sin,allow:true,
 tkz_SpawnAt:(p,id,x,y,face,main,shallow)=>{tries++;assert.equal(p,owner);assert.equal(id,'w009');assert(main&&shallow);if(c.allow){spawned++;return {x,y};}return null;}};
 vm.createContext(c);vm.runInContext(compiled(['tkz_SharkNestGiftTick','tkz_SharkNestGift']),c);return {c,nest,killer,get:()=>({createdTimers,destroyed,spawned,tries,pending:db.size})};
}
{const g=gift();g.c.tkz_SharkNestGift(g.nest,g.killer);g.c.tkz_SharkNestGiftTick();assert.equal(g.get().spawned,1);assert.equal(g.get().destroyed,1);assert.equal(g.get().pending,0);checks++;}
{const g=gift();g.c.tkz_SharkNestGift(g.nest,g.killer);g.c.allow=false;g.c.tkz_SharkNestGiftTick();assert.equal(g.get().tries,16);assert.equal(g.get().destroyed,0);g.c.allow=true;g.c.tkz_SharkNestGiftTick();assert.equal(g.get().spawned,1);assert.equal(g.get().destroyed,1);checks++;}
for(const owner of [7,9,12]){const g=gift(owner);g.c.tkz_SharkNestGift(g.nest,g.killer);assert.equal(g.get().createdTimers,0);checks++;}
{const g=gift();g.c.tkz_SharkNestGift(g.nest,null);assert.equal(g.get().createdTimers,0);checks++;}
for(const reason of ['gameEnded','playerLeft']){const g=gift();g.c.tkz_SharkNestGift(g.nest,g.killer);if(reason==='gameEnded')g.c.JPX_GameEnded=true;else g.c.GetPlayerSlotState=()=>0;g.c.tkz_SharkNestGiftTick();assert.equal(g.get().spawned,0);assert.equal(g.get().destroyed,1);assert.equal(g.get().pending,0);checks++;}
const report={passed:true,scenarios:checks,openingChance:'1/3',openingPool:201,raptorLootPreserved:true,sharkGift:'w009',safeRetryAndCleanup:true,inGameTested:false};fs.writeFileSync(f('verification.json'),JSON.stringify(report,null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: opening placement/fallback and both nest reward branches verified with blocked-position and cleanup cases.\n');console.log(report);
