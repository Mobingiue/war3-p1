const assert=require('assert/strict'),vm=require('vm');
const functions=s=>new Map([...s.matchAll(/^function (\w+) takes[^\n]*\n[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
function translate(f){
 const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1],params=lines[0].match(/ takes (.*?) returns /)[1];
 const args=params==='nothing'?'':params.split(',').map(p=>p.trim().split(/\s+/)[1]).join(',');
 let body=lines.slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'')
 .replace(/\blocal (integer|real|boolean|trigger) (\w+)([^\n]*)/g,(_,t,n,tail)=>'let '+n+(tail||'=null'))
 .replace(/\bfunction (\w+)/g,'$1').replace(/\bset /g,'').replace(/\bcall /g,'')
 .replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||')
 .replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*elseif\s*(.*?)\s*then\s*$/gm,'} else if ($1) {')
 .replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {')
 .replace(/^\s*loop\s*$/gm,'while(true){').replace(/^\s*endloop\s*$/gm,'}')
 .replace(/^\s*exitwhen (.*?)\s*$/gm,'if ($1) break;');
 // This is the only division in the simulated functions; retain JASS integer division.
 body=body.replace(/JPX_BagBase\[i\/3\]/g,'JPX_BagBase[Math.floor(i/3)]');
 return `function ${name}(${args}){\n${body}\n}`;
}
module.exports=function(before,after){
 const a=functions(before),b=functions(after);
 assert.equal(a.size,b.size);
 for(const[n,f]of a)if(!['InitTrig_tkz_wave5min','Tka_z09Z'].includes(n))assert.equal(b.get(n),f,n);
 assert.equal(b.get('Tka_z09Z'),a.get('Tka_z09Z').replace('call ilku()','call ExecuteFunc("ilku")').replace('call JPX_Start()','call ExecuteFunc("JPX_Start")'));
 for(const name of ['ilku','JPX_Start'])assert(b.get(name).startsWith(`function ${name} takes nothing returns nothing\n`));
 assert(!b.get('InitTrig_tkz_wave5min').includes('tkz_wave5_is_ancient('));
 assert(!b.get('InitTrig_tkz_wave5min').includes('tkz_wave5_is_primordial('));
 assert(!b.get('InitTrig_tkz_wave5min').includes('tkz_i'));
 const names=['JPX_BagInit','JPX_TID','tkz_wave5_is_ancient','tkz_wave5_is_primordial','InitTrig_tkz_wave5min'];
 function run(f,prewarmed){
  let saves=0,lookups=0,id=0;const events=[];
  const c={JPX_BagReady:false,JPX_BagTID:null,JPX_BagBase:[],JPX_BagVar:[],tkz_land_dino:[],tkz_wave5_common:[],tkz_wave5_safe_common:[],tkz_tooth_mid:[],tkz_tooth_all:[],
   InitHashtable:()=>new Map(),SaveInteger:(h,p,k,v)=>{saves++;h.set(p+':'+k,v);},LoadInteger:(h,p,k)=>{lookups++;return h?.get(p+':'+k)||0;},
   GetWorldBounds:()=>({bounds:true}),CreateTrigger:()=>({id:++id}),TriggerRegisterTimerEventPeriodic:(t,p)=>events.push(['period',t.id,p]),TriggerAddAction:(t,fn)=>events.push(['action',t.id,fn.name]),
   Trig_tkz_wave5min_Actions:function Trig_tkz_wave5min_Actions(){},JPX_WushengPeriodicHorn:function JPX_WushengPeriodicHorn(){}};
  vm.createContext(c);for(const n of names)vm.runInContext(translate(f.get(n)),c);
  if(prewarmed)c.JPX_BagInit();saves=0;lookups=0;
  vm.runInContext('InitTrig_tkz_wave5min()',c,{timeout:2000});
  const state={};for(const n of ['tkz_land_dino','tkz_land_dino_count','tkz_wave5_common','tkz_wave5_common_count','tkz_wave5_safe_common','tkz_wave5_safe_count','tkz_tooth_mid','tkz_tooth_mid_count','tkz_tooth_all','tkz_tooth_all_count'])state[n]=c[n];
  return {state:JSON.parse(JSON.stringify(state)),events,saves,lookups,c};
 }
 const cases=[];
 for(const warm of [false,true]){
  const old=run(a,warm),next=run(b,warm);
  assert.deepEqual(next.state,old.state);assert.deepEqual(next.events,old.events);
  assert.equal(next.state.tkz_wave5_safe_count,103);assert(!next.state.tkz_wave5_safe_common.includes('oJXP'));
  assert.equal(old.lookups,207);assert.equal(next.lookups,0);assert.equal(next.saves,0);
  assert.equal(old.saves,warm?0:513);
  // Removing the eager initialization must not change the later lazy mapping result.
  const base=old.c.JPX_TID('j000'),other=next.c.JPX_TID('j000');assert.equal(other,base);
  assert.equal(next.c.JPX_TID('oC35'),'o035');
  cases.push({prewarmed:warm,poolsAndOrderIdentical:true,timerRegistrationsIdentical:true,oldMapLookups:old.lookups,newMapLookups:next.lookups,oldMapWrites:old.saves,newMapWrites:next.saves,laterLazyMappingPreserved:true});
 }
 const strings=require('../map_select_string_fix_20261122/strings.cjs').scan(after),maxStringLiteralBytes=Math.max(...strings.map(x=>x.bytes));assert(maxStringLiteralBytes<1024);
 return {passed:true,changedFunctions:['InitTrig_tkz_wave5min','Tka_z09Z'],allOtherFunctionsByteIdentical:true,zeroArgumentInitializersKeptInOrder:true,realBagInitAndCanonicalizationSimulated:true,cases,maxStringLiteralBytes,inGameTested:false};
};
