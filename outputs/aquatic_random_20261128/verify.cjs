const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const template=fs.readFileSync(path.join(__dirname,'../aquatic_expansion_20261128/verify.cjs'),'utf8'),translate=vm.runInNewContext('('+template.slice(template.indexOf('function translate('),template.indexOf('const names='))+')');
const src=fs.readFileSync(f('war3map.j'),'utf8'),body=n=>src.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))[0];
const names=['tkz_aqRandomSpace','tkz_aqRandomSpawn','tkz_aqSpawnNest','tkz_SpawnCellOk','tkz_SpawnSpotOk','tkz_SpawnMode','tkz_SpawnMargin'],code=names.map(n=>translate(body(n))).join('\n');
const points=[...src.matchAll(/set JPX_MosaP\[(\d+)\]=(\d+)/g)].map(m=>({i:+m[1],v:+m[2]})).sort((a,b)=>a.i-b.i).map(p=>({x:Math.floor(p.v/1024)*32-22512,y:(p.v%1024)*32-18928}));assert.equal(points.length,201);
const connected={};for(const m of src.matchAll(/set tkz_ConnectedRow\[(\d+)\]="([01]+)"/g))connected[m[1]]=m[2];
const walk=fs.readFileSync(path.join(__dirname,'../movement_atlas_20261127/walk_mask.bin')),float=fs.readFileSync(path.join(__dirname,'../movement_atlas_20261127/float_mask.bin'));
const margin={};for(const m of src.matchAll(/call SaveReal\(tkz_SpawnMeta,'([^']+)',1,([0-9.]+)\)/g))margin[m[1]]=+m[2];
function context(seed){let state=seed,calls=0;const rng=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const c={JPX_MosaN:points.length,tkz_aqNest:new Array(3).fill(null),tkz_aqLife:new Array(12).fill(null),tkz_SpawnMeta:1,PATHING_TYPE_WALKABILITY:1,PATHING_TYPE_FLOATABILITY:2,PATHING_TYPE_FLYABILITY:3,
  JPX_MosaX:i=>points[i].x,JPX_MosaY:i=>points[i].y,GetRandomInt:(a,b)=>a+Math.floor(rng()*(b-a+1)),GetRandomReal:(a,b)=>a+rng()*(b-a),Player:x=>x,IsUnitAliveBJ:u=>!!u?.alive,GetUnitX:u=>u.x,GetUnitY:u=>u.y,
  GetPlayableMapRect:()=>0,GetRectMinX:()=>-22528,GetRectMaxX:()=>10240,GetRectMinY:()=>-18944,GetRectMaxY:()=>13824,
  tkz_ConnectedCell:(x,y)=>connected[Math.floor((y+18944)/128)]?.[Math.floor((x+22528)/128)]==='1',
  IsTerrainPathable:(x,y,type)=>{const gx=Math.floor((x+22528)/32),gy=Math.floor((y+18944)/32);if(gx<0||gx>=1024||gy<0||gy>=1024)return true;return !(type===1?walk:float)[gy*1024+gx];},
  LoadInteger:(h,id)=>id==='aqN0'?1:id==='ow4A'?3:0,LoadReal:(h,id)=>margin[id]||0,RMaxBJ:Math.max,R2I:Math.trunc,I2R:x=>x};
 vm.createContext(c);vm.runInContext(code,c);
 c.tkz_SpawnAt=(owner,id,x,y,face,main,shallow,hidden)=>{calls++;assert(main&&shallow&&hidden===0);return c.tkz_SpawnSpotOk(id,x,y,main,shallow)?{owner,id,x,y,alive:true}:null;};c.calls=()=>calls;return c;
}
let checks=0;const layouts=new Set(),locations=new Set();let left=0,right=0;
for(let seed=1;seed<=100;seed++){const c=context(seed);for(let i=0;i<3;i++){let u=null;for(let tick=0;tick<10&&!u;tick++)u=c.tkz_aqSpawnNest(i);assert(u,'nest seed '+seed);c.tkz_aqNest[i]=u;for(let j=0;j<i;j++)assert(Math.hypot(u.x-c.tkz_aqNest[j].x,u.y-c.tkz_aqNest[j].y)>=4000);locations.add(u.x+','+u.y);}
 for(let i=0;i<12;i++){let u=null;for(let tick=0;tick<10&&!u;tick++)u=c.tkz_aqRandomSpawn(i%2?'ow4A':'aqL0',false);assert(u,'life seed '+seed);c.tkz_aqLife[i]=u;for(const n of c.tkz_aqNest)assert(Math.hypot(u.x-n.x,u.y-n.y)>=768);if(u.x<-8192)left++;else right++;}
 layouts.add(c.tkz_aqNest.map(u=>u.x+','+u.y).join(';'));checks++;
}
assert(layouts.size>90);assert(locations.size>30);assert(left>0&&right>0);
{const c=context(1);c.JPX_MosaN=0;assert.equal(c.tkz_aqSpawnNest(0),null);assert.equal(c.calls(),0);checks++;}
{const c=context(1);let n=0;c.tkz_SpawnAt=()=>{n++;return null;};assert.equal(c.tkz_aqSpawnNest(0),null);assert.equal(n,24);checks++;}
for(const [terrain,walkable,floatable]of [['land',true,false],['shallow',true,true],['deep',false,true]]){const c=context(1);c.IsTerrainPathable=(x,y,type)=>!(type===1?walkable:floatable);assert.equal(c.tkz_SpawnCellOk(0,0,0,false,false),terrain!=='deep');assert.equal(c.tkz_SpawnCellOk(0,0,0,false,true),terrain==='shallow');checks+=2;}
const changes=JSON.parse(fs.readFileSync(f('changes.json')));assert.equal(changes.longIds.length,20);for(const id of changes.longIds){assert.equal(changes.changes.find(c=>c.id===id).after.mods.find(m=>m.key==='umvt').value,'foot');assert(src.includes(`call SaveInteger(tkz_SpawnMeta,'${id}',0,0)`));}
assert(!/^set tkz_aq(?:Nest|Life)[XY]\[\d+\]=/m.test(body('tkz_aqInit')));assert(body('tkz_aqTick').includes('set u=tkz_aqRandomSpawn(id,false)'));
const result={passed:true,scenarios:checks,poolPoints:201,uniqueNestLayouts:layouts.size,uniqueNestLocations:locations.size,lifeSpawnsLeft:left,lifeSpawnsRight:right,longForms:20,inGameTested:false};fs.writeFileSync(f('verification.json'),JSON.stringify(result,null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: 100 randomized all-map layouts, bounded retries, shallow-only spawning and land/shallow/deep movement rules verified.\n');console.log(result);
