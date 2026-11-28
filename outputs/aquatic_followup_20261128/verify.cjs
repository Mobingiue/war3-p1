const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const previous=fs.readFileSync(path.join(__dirname,'../aquatic_expansion_20261128/verify.cjs'),'utf8');
const translate=vm.runInNewContext('('+previous.slice(previous.indexOf('function translate('),previous.indexOf('const names='))+' )');
const script=fs.readFileSync(f('war3map.j'),'utf8');
const body=name=>script.match(new RegExp('^function '+name+' takes[^]*?^endfunction','m'))[0];
function make({valid=true,room=true,moved=800,postValid=true}={}){
 let spot=0,created=0;
 const c={tkz_SpawnReqId:'aqN0',tkz_SpawnReqPlayer:9,tkz_SpawnReqX:-8688,tkz_SpawnReqY:3344,tkz_SpawnReqFace:270,tkz_SpawnReqMain:true,tkz_SpawnReqShallow:true,tkz_SpawnReqHidden:0,tkz_SpawnMeta:1,tkz_SpawnResult:null,
 LoadBoolean:()=>true,tkz_SpawnHidden:()=>true,
 tkz_SpawnSpotOk:(id,x,y,main,shallow)=>{assert(main&&shallow);spot++;return spot===1?valid:postValid;},tkz_SpawnRoom:()=>room,
 CreateUnit:(p,id,x,y)=>{created++;return {x:x+moved,y:y+moved,path:true};},
 SetUnitPathing:(u,v)=>u.path=v,SetUnitX:(u,x)=>{assert(!u.path);u.x=x;},SetUnitY:(u,y)=>{assert(!u.path);u.y=y;},
 GetUnitX:u=>u.x,GetUnitY:u=>u.y,RemoveUnit:u=>u.removed=true};
 vm.createContext(c);vm.runInContext(translate(body('tkz_SpawnWorker')),c);c.tkz_SpawnWorker();return {c,created,spot};
}
let checks=0;
for(const moved of [0,48,800]){const {c}=make({moved});assert(c.tkz_SpawnResult);assert.equal(c.tkz_SpawnResult.x,-8688);assert.equal(c.tkz_SpawnResult.y,3344);assert.equal(c.tkz_SpawnResult.path,true);checks++;}
for(const opts of [{valid:false},{room:false}]){const r=make(opts);assert.equal(r.created,0);assert.equal(r.c.tkz_SpawnResult,null);checks++;}
assert.equal(make({postValid:false}).c.tkz_SpawnResult,null);checks++;
for(const succeedAt of [1,5,9,Infinity]){let calls=0;const c={tkz_aqNestX:[-8688],tkz_aqNestY:[3344],I2R:x=>x,Player:x=>x,Cos:Math.cos,Sin:Math.sin,tkz_SpawnAt:(p,id,x,y,face,main,shallow)=>{calls++;assert(main&&shallow);assert(Math.hypot(x+8688,y-3344)<=128.0001);return calls===succeedAt?{x,y}:null;}};vm.createContext(c);vm.runInContext(translate(body('tkz_aqSpawnNest')),c);const u=c.tkz_aqSpawnNest(0);assert.equal(calls,Math.min(succeedAt,9));assert.equal(u!==null,Number.isFinite(succeedAt));checks++;}
const result={passed:true,scenarios:checks,covers:['engine relocation','pathing restored','deep/disconnected rejection','occupied rejection','post-placement rejection','bounded shallow retries'],inGameTested:false};
fs.writeFileSync(f('behavior.json'),JSON.stringify(result,null,2));console.log(result);
