const fs=require('fs'),path=require('path'),assert=require('assert'),vm=require('vm');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const source=read('patched.j');
const fn=source.match(/^function tkz_ultimate_ai_finish takes nothing returns nothing\n([\s\S]*?)^endfunction/m)[1];
// Execute the actual JASS branch after syntax-only translation, with engine calls mocked.
const js=fn.split('\n').map(l=>{
 l=l.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||');
 if(l.startsWith('local '))return l.replace(/^local \w+ /,'let ')+';';
 if(l.startsWith('if '))return 'if ('+l.slice(3,-5)+') {';
 if(l==='else')return '} else {';
 if(l==='endif')return '}';
 return l.replace(/^(set |call )/,'')+';';
}).join('\n');
function simulate(gold,wood,options={}){
 const state={gold,wood,created:0,removed:0,queued:0};
 const owner={},computer={type:options.computerType||'h00S'},product={type:options.productType||'hUAI'};
 const ctx={GetTrainedUnit:()=>product,GetTriggerUnit:()=>computer,GetOwningPlayer:()=>owner,GetUnitTypeId:u=>u.type,GetWidgetLife:()=>options.dead?0:100,GetPlayerTechCount:()=>options.noTech?0:1,GetUnitX:()=>123,GetUnitY:()=>456,PLAYER_STATE_RESOURCE_GOLD:'gold',PLAYER_STATE_RESOURCE_LUMBER:'wood',GetPlayerState:(p,k)=>state[k],SetPlayerState:(p,k,v)=>{assert.equal(p,owner);assert(v>=0);state[k]=v;},CreateItem:(id,x,y)=>{assert.equal(id,'I0ZK');assert.equal(x,123);assert.equal(y,456);if(options.failCreate)return null;state.created++;return {};},RemoveUnit:u=>{assert.equal(u,product);state.removed++;},IssueImmediateOrderById:(u,id)=>{assert.equal(u,computer);assert.equal(id,'hUAI');state.queued++;}};
 vm.createContext(ctx);
 for(let i=0;i<(options.cycles||1);i++)vm.runInContext('{'+js+'}',ctx);
 return state;
}
for(const [g,w]of [[0,0],[1999,2000],[2000,1999],[9999,0],[0,9999]])assert.deepEqual(simulate(g,w),{gold:g,wood:w,created:0,removed:1,queued:1});
assert.deepEqual(simulate(2000,2000),{gold:0,wood:0,created:1,removed:1,queued:1});
assert.deepEqual(simulate(4000,5000,{cycles:3}),{gold:0,wood:1000,created:2,removed:3,queued:3});
for(const flags of [{noTech:true},{dead:true}])assert.deepEqual(simulate(2000,2000,flags),{gold:2000,wood:2000,created:0,removed:1,queued:0});
for(const flags of [{productType:'hBmt'},{computerType:'h011'}])assert.deepEqual(simulate(2000,2000,flags),{gold:2000,wood:2000,created:0,removed:0,queued:0});
assert.deepEqual(simulate(2000,2000,{failCreate:true}),{gold:2000,wood:2000,created:0,removed:1,queued:1});
const functions=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
const a=functions(read('current.j')),b=functions(source);
const changed=[...a].filter(([name,body])=>body!==b.get(name)).map(([name])=>name).sort();
assert.deepEqual(changed,['InitTrig_AutoComputerEnsurer','JPX_InitTowerBag'].sort());
const key=o=>o.newId.replace(/\0/g,'')||o.oldId;
const objectChanges={};
for(const [ext,lv,allow]of [['w3u',0,['h00S','h011','h01C','h029','h032','h033','h034','h035']],['w3q',8,[]]]){
 const before=obj.load(path.join(__dirname,'current.'+ext),lv).model,after=obj.load(path.join(__dirname,'patched.'+ext),lv).model;
 const afterMap=new Map([...after.original,...after.custom].map(x=>[key(x),x]));
 const changes=[];
 for(const x of [...before.original,...before.custom]){const y=afterMap.get(key(x));assert(y);if(JSON.stringify(x)!==JSON.stringify(y))changes.push(key(x));}
 assert.deepEqual(changes.sort(),allow.sort());objectChanges[ext]=changes;
}
const report={resourceBoundaryCases:'passed',repeatCycles:'passed',deadBuildingAndMissingTech:'passed',otherTasksUnaffected:'passed',itemCreationFailure:'passed',changedExistingFunctions:changed,changedExistingObjects:objectChanges};
fs.writeFileSync(path.join(__dirname,'verification.json'),JSON.stringify(report,null,2));console.log(report);
