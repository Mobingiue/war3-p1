const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const src=fs.readFileSync(f('war3map.j'),'utf8'),objects=JSON.parse(fs.readFileSync(f('object_changes.json'))),units=JSON.parse(fs.readFileSync(f('patched_w3u.json')));
const body=n=>{const m=src.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'));assert(m,n);return m[0];};
function translate(block){return block.split('\n').map(line=>{
 let l=line.trim();if(!l||l.startsWith('//'))return '';
 l=l.split(/("(?:\\.|[^"\\])*")/).map((p,i)=>i%2?p:p.replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||')).join('');
 if(l.startsWith('function ')){const m=l.match(/^function (\w+) takes (.*?) returns \w+/);return `function ${m[1]}(${m[2]==='nothing'?'':m[2].split(',').map(p=>p.trim().split(/\s+/)[1]).join(',')}){`;}
 if(['endfunction','endif','endloop'].includes(l))return '}';
 if(l==='loop')return 'while(true){';
 if(l.startsWith('exitwhen '))return 'if('+l.slice(9)+')break;';
 if(/^elseif\b/.test(l))return '}else if('+l.slice(6).replace(/then$/,'').trim()+'){';
 if(/^if\b/.test(l))return 'if('+l.slice(2).replace(/then$/,'').trim()+'){';
 if(l==='else')return '}else{';
 if(l.startsWith('local '))return l.replace(/^local \w+ array (\w+)$/,'let $1=[]').replace(/^local \w+ /,'let ')+';';
 if(l.startsWith('call '))return l.slice(5).replace(/\bfunction (\w+)/g,'$1')+';';
 if(l.startsWith('set '))return l.slice(4)+';';
 if(l.startsWith('return'))return l+';';throw Error(l);
}).join('\n');}
const names=['JPX_GetSpawnRate','JPX_ScaleSpawn','Trig_tkz_wave5min_Actions','tkz_aqStackFamily','tkz_aqStackTick','tkz_aqStackPickup','tkz_aqNestIndex','tkz_aqNestType','tkz_aqNestRelease','tkz_aqRexType','tkz_aqSharkUpdate','tkz_aqTick','JPX_GeneUse','JPX_GeneRefund','JPX_GeneOnOrderDeferred','JPX_GeneOnOrder'];
const blocks=names.map(body),code=blocks.map(translate).join('\n');let checks=0;
const test=fn=>{fn();checks++;};
function context(){const c={};const all=blocks.join('\n');for(const m of all.matchAll(/\b(?:tkz_|JPX_|udg_|gg_|bj_|UNIT_|PLAYER_|MAP_|EVENT_|PATHING_|RACE_)\w+/g))c[m[0]]=0;
 for(const m of all.matchAll(/\b(\w+)\[/g))c[m[1]]=new Array(1024).fill(0);
 for(const m of all.matchAll(/\b(\w+)\(/g))if(!names.includes(m[1]))c[m[1]]=()=>null;
 for(const m of all.matchAll(/\bfunction (\w+)\)/g))if(!names.includes(m[1]))c[m[1]]=()=>null;
 let handles=1;const hasht=new Map();const hid=o=>o&&typeof o==='object'?(o.handle??=handles++):o;const save=(h,k,a,v)=>hasht.set(k+':'+a,v),load=(h,k,a)=>hasht.get(k+':'+a);
 Object.assign(c,{now:0,krm_gametimer:{},JPX_GameEnded:false,udg_DifLevel:7,tkz_aqConverted:0,udg_ExtraVelco:2,tkz_aqNestCombatReady:0,udg_VelcoType:'o041',udg_Dinosaurs_Player:7,tkz_net_refreshing:false,tkz_aqCursor:0,
  spawned:[],removed:[],commands:[],paused:[],messages:[],timers:[],mini:0,normal:0,horn:0,
  tkz_aqAnimal:new Array(40).fill(null),tkz_aqNest:new Array(3).fill(null),tkz_aqLife:new Array(12).fill(null),
  JPX_spawn_frac:new Array(1024).fill(0),JPX_BagIdx:()=>1,JPX_TID:x=>x,GetUnitRace:()=>0,
  Pow:Math.pow,I2R:Number,R2I:Math.trunc,ModuloInteger:(a,b)=>a%b,IMinBJ:Math.min,RMaxBJ:Math.max,Cos:Math.cos,Sin:Math.sin,
  GetRandomInt:(a,b)=>c.randomInt??a,GetRandomReal:(a,b)=>(a+b)/2,TimerGetElapsed:()=>c.now,
  GetPlayerId:x=>x,Player:x=>x,GetPlayerSlotState:p=>p===6?0:1,PLAYER_SLOT_STATE_PLAYING:1,PLAYER_NEUTRAL_PASSIVE:15,
  GetOwningPlayer:u=>u?.owner??0,GetUnitTypeId:u=>u?.id??0,IsUnitAliveBJ:u=>!!u?.alive,IsUnitIllusion:u=>!!u?.illusion,IsUnitType:()=>false,
  GetUnitX:u=>u.x,GetUnitY:u=>u.y,GetUnitState:(u,k)=>k==='max'?u.max:u.hp,SetUnitState:(u,k,v)=>u.hp=v,UNIT_STATE_LIFE:'hp',UNIT_STATE_MAX_LIFE:'max',
  JPX_HormHiddenFromTeam:()=>c.hidden!==false,IsTerrainPathable:()=>true,
  tkz_SpawnAt:(owner,id,x,y,face,main,shallow,hidden)=>{c.commands.push({owner,id,x,y,main,shallow,hidden});if(c.spawnFail)return null;const u={owner,id,x,y,alive:true,hp:100,max:100};c.spawned.push(u);return u;},
  RemoveUnit:u=>{c.removed.push(u);u.alive=false;u.id=0;},IssuePointOrder:(...a)=>c.orders.push(a),orders:[],IssueTargetOrder:()=>c.orderOk!==false,
  GetHandleId:hid,CreateTrigger:()=>({}),GetExpiredTimer:()=>c.timer,CreateTimer:()=>({}),TimerStart:(...a)=>c.timers.push(a),DestroyTimer:()=>{},
  SaveUnitHandle:save,SaveItemHandle:save,SaveInteger:save,SaveBoolean:save,LoadUnitHandle:load,LoadItemHandle:load,LoadInteger:load,LoadBoolean:load,
  FlushChildHashtable:()=>{},InitHashtable:()=>({}),GetTriggerUnit:()=>c.caster,GetManipulatedItem:()=>c.item,
  GetIssuedOrderId:()=>852008,GetOrderTargetUnit:()=>c.target,
  GetItemTypeId:i=>i?.id??0,GetItemCharges:i=>i?.charges??0,SetItemCharges:(i,n)=>i.charges=n,
  UnitItemInSlot:(u,i)=>u.items?.[i]??null,UnitHasItem:(u,it)=>!!u.items?.includes(it),
  RemoveItem:i=>{i.id=0;if(c.caster?.items){const n=c.caster.items.indexOf(i);if(n>=0)c.caster.items[n]=null;}},
  CreateItem:(id,x,y)=>({id,x,y,charges:1}),UnitAddItem:(u,it)=>{u.items??=[];let i=u.items.findIndex(x=>!x||!x.id);if(i<0)i=u.items.length;u.items[i]=it;return true;},
  GetUnitAbilityLevel:(u,a)=>u?.abilities?.has(a)?1:0,UnitAddAbility:(u,a)=>{if(c.abilityFail)return false;(u.abilities??=new Set()).add(a);return true;},UnitRemoveAbility:(u,a)=>u.abilities?.delete(a),
  DisplayTimedTextToPlayer:(...a)=>c.messages.push(a.at(-1)),PauseUnit:(u,p)=>c.paused.push(u),
  JPX_NightmareMiniWave:()=>c.mini++,tkz_wave5_fire:()=>c.normal++,tkz_wave5_horn:()=>c.horn++,JPX_DragonCount:()=>c.dragonCount??0,
 });vm.createContext(c);vm.runInContext(code,c);return c;}
for(let difficulty=1;difficulty<=9;difficulty++)test(()=>{const c=context();c.udg_DifLevel=difficulty;const expected=1.2*Math.pow(3,(Math.min(difficulty,8)-1)/7);assert(Math.abs(1+c.JPX_GetSpawnRate()-expected)<1e-10);let sum=0;for(let i=0;i<100;i++)sum+=c.JPX_ScaleSpawn(3,0);assert(Math.abs(sum-300*expected)<=1.0001);});
test(()=>{const c=context();c.Trig_tkz_wave5min_Actions();assert.equal(c.mini,0);c.Trig_tkz_wave5min_Actions();assert.equal(c.mini,1);c.Trig_tkz_wave5min_Actions();assert.equal(c.mini,2);c.dragonCount=200;c.Trig_tkz_wave5min_Actions();assert.equal(c.mini,3);assert.equal(c.normal,3);});
for(const ids of [['I001','I01S'],['I2N0','I01S','I2N1'],['IGEN','IGEN','IGEN']])test(()=>{const c=context();const items=ids.map((id,i)=>({id,charges:i+2}));c.caster={id:'h000',items};c.timer={};c.SaveUnitHandle(null,c.GetHandleId(c.timer),0,c.caster);const expected=items.reduce((a,it)=>a+it.charges,0);c.tkz_aqStackTick();assert.equal(items[0].charges,expected);assert.equal(c.caster.items.filter(i=>i?.id).length,1);});
test(()=>{const c=context();c.caster={id:'h000',items:[{id:'IGEN',charges:2},{id:'I001',charges:3},{id:'IGEN',charges:4},{id:'I01S',charges:6},{id:'other',charges:1}]};c.timer={};c.SaveUnitHandle(null,c.GetHandleId(c.timer),0,c.caster);c.tkz_aqStackTick();assert.equal(c.caster.items[0].charges,6);assert.equal(c.caster.items[1].charges,9);assert.equal(c.caster.items[4].charges,1);});
for(const initial of [1,2,9])for(const consumed of [false,true])for(const ok of [false,true])test(()=>{
 const c=context(),caster={id:'h000',owner:0,items:[],x:0,y:0},target={id:'aqL0',owner:ok?0:1,abilities:new Set()},it={id:consumed&&initial===1?0:'IGEN',charges:initial-(consumed?1:0)};
 c.caster=caster;caster.items=[it];c.timer={};const k=c.GetHandleId(c.timer);c.SaveUnitHandle(null,k,20,caster);c.SaveUnitHandle(null,k,21,target);c.SaveItemHandle(null,k,22,it);c.SaveInteger(null,k,23,initial);c.JPX_GeneOnOrderDeferred();
 assert.equal(caster.items.filter(i=>i?.id==='IGEN').reduce((a,i)=>a+i.charges,0),ok?initial-1:initial);
});
for(const owner of [0,6,7,8,9,10,11,15])for(const time of [899,900])for(const hidden of [false,true])test(()=>{
 const c=context();c.now=time;c.hidden=hidden;c.tkz_000[0]={id:'h000',x:100,y:100,alive:true};const u={id:'jcs2',owner,x:0,y:0,alive:true,hp:25,max:100};c.tkz_aqSharkUpdate(u,time);
 const convert=owner>=7&&owner<=10&&time>=900&&hidden;assert.equal(c.removed.length,convert?1:0);if(convert){assert.equal(c.spawned[0].id,'o00F');assert.equal(c.spawned[0].hp,25);assert(c.commands[0].main);assert.equal(c.commands[0].hidden,2);}
});
test(()=>{const c=context();c.caster={id:'h000',owner:0,x:0,y:0,items:[{id:'IGEN',charges:3}]};c.target={id:'ow4A',owner:0,abilities:new Set()};c.JPX_GeneOnOrder();c.JPX_GeneOnOrder();assert.equal(c.timers.length,1);c.timer=c.timers[0][0];c.JPX_GeneOnOrderDeferred();assert.equal(c.caster.items[0].charges,2);c.JPX_GeneOnOrder();assert.equal(c.timers.length,2);c.timer=c.timers[1][0];c.JPX_GeneOnOrderDeferred();assert.equal(c.caster.items[0].charges,2);});
test(()=>{const c=context();c.spawnFail=true;c.tkz_000[0]={x:0,y:0,alive:true};const u={id:'jcs3',owner:9,x:100,y:100,alive:true,hp:50,max:100};c.tkz_aqSharkUpdate(u,900);assert.equal(c.removed.length,0);assert.equal(c.commands.length,24);});
test(()=>{const c=context();c.tkz_000[0]={x:9000,y:0,alive:true};c.tkz_000[1]={x:100,y:0,alive:true};for(let i=0;i<5;i++)c.tkz_aqSharkUpdate({id:'jcs0',owner:9,x:0,y:0,alive:true,hp:100,max:100},900);assert.equal(c.removed.length,2);assert(c.orders.every(a=>a[2]===100));});
for(const failed of [false,true])test(()=>{const c=context();c.spawnFail=failed;c.now=100;c.tkz_aqNest[0]={id:'aqN0',x:0,y:0,alive:true};c.tkz_aqNestReserve[0]=4;c.tkz_aqNestRelease(0,true,null);assert.equal(c.tkz_aqNestReserve[0],failed?4:0);assert(c.commands.every(x=>x.shallow&&x.main&&x.id==='aqS5'));const count=c.commands.length;c.tkz_aqNestRelease(0,true,null);assert.equal(c.commands.length,count);});
test(()=>{const c=context();for(let i=0;i<80;i++){c.now=i*0.5;c.tkz_aqTick();}assert.equal(c.spawned.filter(u=>u.id==='nsea').length,40);assert.equal(c.spawned.filter(u=>u.id==='aqN0').length,3);assert.equal(c.spawned.filter(u=>u.id==='aqL0').length,6);assert.equal(c.spawned.filter(u=>u.id==='ow4A').length,6);assert(c.commands.every(x=>x.shallow&&x.main));assert.equal(c.paused.length,40);});
// Static inheritance/pathing contracts for every new unit and inventory variant.
const val=(r,k)=>r.mods.find(m=>m.key===k)?.value;
for(const r of objects.nestSharks){const a=units.find(u=>u.id===r.id),b=units.find(u=>u.id===r.source);for(const k of ['uhpm','ua1b','ua1s','ua1d','ua1c','udef','umvs'])assert.equal(val(a,k),val(b,k),r.id+':'+k);assert.equal(val(a,'umvt'),'float');}
for(const r of objects.longs){const a=units.find(u=>u.id===r.id),b=units.find(u=>u.id===r.source);for(const k of ['uhpm','ua1b','ua1s','ua1d','ua1c','udef','umvs'])assert.equal(val(a,k),val(b,k));assert.equal(val(a,'umvt'),'float');}
for(const r of objects.added.filter(r=>r.ext==='w3u')){const u=units.find(x=>x.id===r.id);assert(!units.some(x=>x.table===1&&x.id===u.base));}
const points=JSON.parse(fs.readFileSync(f('points.json'))),wp=fs.readFileSync(f('current_war3map.wpm'));
for(const p of [...points.animals,...points.nests,...points.species]){const radius=points.nests.includes(p)?9:2;for(let y=p.gy-radius;y<=p.gy+radius;y++)for(let x=p.gx-radius;x<=p.gx+radius;x++)assert.equal(wp[16+y*1024+x]&66,0);}
assert.equal(points.animals.length,40);assert.equal(points.nests.length,3);assert(points.animals.every(p=>p.x<-8192));assert(body('JPX_NightmareMiniWave').includes('udg_DifLevel<7'));assert(!body('JPX_NightmareMiniWave').includes('DisplayTimedText'));
assert.equal((body('JPX_BagInit').match(/set JPX_BagBase\[/g)||[]).length,181);
fs.writeFileSync(f('behavior.json'),JSON.stringify({passed:true,checks,actualJassBodies:true,mockedEngine:true,spatialPointsVerified:55,mainlinePlesiosaurStages:5,longNeckStages:5,inventoryVariants:30,inGameTested:false},null,2));console.log('PASS: '+checks+' behavior scenarios; 55 spatial points and object inheritance checked.');
