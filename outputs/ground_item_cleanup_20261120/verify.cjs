const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const source=read('cleanup.j');assert(!/RemoveUnit|KillUnit|EnumUnits|RemoveDestructable|KillDestructable/.test(source));
const js=source.split(/\r?\n/).map(l=>{
 l=l.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!').replace(/\bfunction (\w+)(?=\))/g,'$1');
 if(l.startsWith('function ')){const m=l.match(/^function (\w+) takes (.*?) returns \w+$/);return 'function '+m[1]+'('+(m[2]==='nothing'?'':m[2].split(',').map(x=>x.trim().split(' ')[1]).join(','))+'){';}
 if(l==='endfunction'||l==='endif')return '}';
 const c=l.match(/^if\s*(.*?)\s*then$/);if(c)return 'if('+c[1]+'){';
 if(l==='else')return '} else {';
 if(l.startsWith('local '))return l.replace(/^local \w+ /,'let ')+';';
 return l.replace(/^(set |call )/,'')+';';
}).join('\n');
let items=[],item=null,now=0,expired=null,notices=[],rectCount=0;const timers=[];
const ctx={tkz_ground_cleanup_count:0,GetEnumItem:()=>item,GetItemTypeId:i=>i.type||0,IsItemOwned:i=>!!i.carried,RemoveItem:i=>i.removed=true,GetWorldBounds:()=>{rectCount++;return {};},RemoveRect:()=>rectCount--,EnumItemsInRect:(r,f,cb)=>{for(const it of items)if(!it.removed){item=it;cb();}},GetPlayersAll:()=>null,I2S:String,DisplayTimedTextToForce:()=>notices.push(['auto',now]),DisplayTimedTextToPlayer:()=>notices.push(['manual',now]),GetExpiredTimer:()=>expired,CreateTimer:()=>{const t={};timers.push(t);return t;},TimerStart:(t,sec,repeat,cb)=>Object.assign(t,{next:now+sec,sec,repeat,cb})};
vm.createContext(ctx);vm.runInContext(js,ctx);
function advance(target){while(timers.some(t=>t.next<=target)){const t=timers.filter(t=>t.next<=target).sort((a,b)=>a.next-b.next)[0];now=t.next;expired=t;t.next=t.repeat?now+t.sec:Infinity;t.cb();}now=target;}
ctx.tkz_ground_cleanup_init();assert.equal(timers.length,1);assert.equal(timers[0].next,1800);
items=[{type:1},{type:2,carried:true},{type:3,visible:false},{type:0}];ctx.tkz_ground_cleanup_run({});assert.equal(ctx.tkz_ground_cleanup_count,2);assert(items[0].removed);assert(!items[1].removed);assert(items[2].removed);assert.equal(timers[0].next,1800);assert.equal(rectCount,0);
advance(1799);assert.equal(notices.filter(x=>x[0]==='auto').length,0);items.push({type:4});advance(1800);assert.equal(items.at(-1).removed,true);assert.equal(timers[0].next,2100);advance(2400);assert.deepEqual(notices.filter(x=>x[0]==='auto').map(x=>x[1]),[1800,2100,2400]);assert.equal(rectCount,0);assert(!items[1].removed);
const j=read('patched.j');assert(j.includes('if(StringCase(MoZ_c,false)=="-qc1")then\ncall tkz_ground_cleanup_run(GetTriggerPlayer())\nreturn\nendif\nif(StringCase(MoZ_c,false)=="-qc")then'));
const functions=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));const a=functions(read('current.j')),b=functions(j);assert.deepEqual([...a].filter(([n,s])=>b.get(n)!==s).map(([n])=>n).sort(),['InitTrig_AutoComputerEnsurer','MoZ_Action'].sort());
const report={groundItemsRemoved:true,inventoryItemsRetained:true,onlyItemDeletion:true,exactCommandRouting:true,autoCleanupTimesSeconds:[1800,2100,2400],manualDoesNotResetSchedule:true,worldBoundsReleased:true,inGameTested:false};fs.writeFileSync(path.join(__dirname,'verification.json'),JSON.stringify(report,null,2));console.log(report);
