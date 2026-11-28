const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const previous=fs.readFileSync(path.join(__dirname,'../aquatic_expansion_20261128/verify.cjs'),'utf8');
const translate=vm.runInNewContext('('+previous.slice(previous.indexOf('function translate('),previous.indexOf('const names='))+')');
const src=fs.readFileSync(f('war3map.j'),'utf8'),names=['tkz_NestSharkIs','tkz_SharkIs','tkz_SharkTickUnit','tkz_SharkBlood0','tkz_SharkBlood1','tkz_SharkDeath'];
const code=names.map(n=>translate(src.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))[0])).join('\n');
let checks=0;
for(let i=0;i<7;i++){
 const u={id:'aqS'+i,hp:25,maxhp:100,atk:100,speed:1,handle:100+i},saved=new Map();let drops=0;
 const key=(h,a,b)=>a+':'+b;
 const c={tkz_SharkHash:1,UNIT_STATE_LIFE:'hp',UNIT_STATE_MAX_LIFE:'maxhp',UNIT_TYPE_SUMMONED:1,
  GetPlayerId:()=>9,GetOwningPlayer:()=>9,UnitInventorySize:()=>0,GetUnitTypeId:u=>u.id,JPX_TID:x=>x,tkz_video_is:()=>false,IsUnitIllusion:()=>false,IsUnitType:()=>false,
  GetUnitAbilityLevel:(u,id)=>id==='Ask0'?1:0,GetHandleId:u=>u.handle,ConvertUnitState:x=>x===0x12?'atk':x===0x51?'speed':x,
  GetUnitState:(u,k)=>u[k],SetUnitState:(u,k,v)=>u[k]=v,UnitRemoveBuffBJ:()=>{},SetUnitVertexColorBJ:()=>{},R2I:Math.trunc,
  SaveReal:(h,a,b,v)=>saved.set(key(h,a,b),v),SaveInteger:(h,a,b,v)=>saved.set(key(h,a,b),v),LoadReal:(h,a,b)=>saved.get(key(h,a,b))||0,LoadInteger:(h,a,b)=>saved.get(key(h,a,b))||0,
  RemoveSavedReal:(h,a,b)=>saved.delete(key(h,a,b)),RemoveSavedInteger:(h,a,b)=>saved.delete(key(h,a,b)),FlushChildHashtable:(h,a)=>{for(const k of saved.keys())if(k.startsWith(a+':'))saved.delete(k);},
  GetTriggerUnit:()=>u,CreateItem:()=>drops++,GetRandomInt:()=>12};
 vm.createContext(c);vm.runInContext(code,c);
 assert(c.tkz_NestSharkIs(u.id));assert(!c.tkz_SharkIs(u.id));
 c.tkz_SharkTickUnit(u,100);assert.equal(u.atk,200);assert.equal(u.speed,2);checks++;
 c.tkz_SharkTickUnit(u,101);assert.equal(u.atk,200);assert.equal(u.speed,2);checks++;
 u.hp=100;c.tkz_SharkTickUnit(u,102);assert.equal(u.atk,100);assert.equal(u.speed,1);checks++;
 c.tkz_SharkDeath();assert.equal(saved.size,0);assert.equal(drops,0);checks++;
}
const changes=JSON.parse(fs.readFileSync(f('changes.json')));for(const c of changes.changes.filter(c=>/^aqS/.test(c.id))){const abilities=c.after.find(m=>m.key==='uabi').value.split(',');assert.deepEqual(abilities,changes.combatAbilities);for(const bad of ['Awrs','A0Z5','A100','A107','ACev'])assert(!abilities.includes(bad));checks++;}
const report={passed:true,scenarios:checks,verified:'all seven nest forms: low-health bonus, repeated tick without stacking, recovery, cleanup without new loot, exact existing shark combat skills',inGameTested:false};fs.writeFileSync(f('behavior.json'),JSON.stringify(report,null,2));console.log(report);
