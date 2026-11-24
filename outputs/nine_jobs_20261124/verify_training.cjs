const fs=require('fs');
const path=require('path');
const assert=require('assert');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const a=obj.load(path.join(__dirname,'patched.w3a'),8).model;
const source=fs.readFileSync(path.join(__dirname,'patched.j'),'utf8');
const ability=id=>{const found=a.custom.find(x=>x.newId===id);assert(found,id);return found;};
const field=(o,id,level)=>{const found=o.mods.find(x=>x.id===id&&x.level===level);assert(found,`${o.newId} ${id} ${level}`);return found.value;};
const name=field(ability('A4J0'),'anam',0);
assert.equal(Buffer.from(name,'latin1').toString('utf8'),'琦玉训练法');
const checks=[
 ['A4J6','Iatt',0,n=>3*n,'JPX_nine_attackCount[id]>=10','JPX_nine_push[id]<100'],
 ['A4J7','Ilif',0,n=>25*n,'JPX_nine_hurtCount[id]>=5','JPX_nine_sit[id]<100'],
 ['A4J8','Idef',0,n=>n,'JPX_nine_switchCount[id]>=5','JPX_nine_squat[id]<100'],
 ['A4J9','Isx1',2,n=>0.05*n,'JPX_nine_distance[id]>=3000','JPX_nine_run[id]<100']
];
for(const [id,data,type,expected,threshold,cap] of checks){
 const o=ability(id);
 assert.equal(field(o,'alev',0),100);
 for(let n=1;n<=100;n++){
  const m=o.mods.find(x=>x.id===data&&x.level===n);
  assert(m,`${id} level ${n}`);
  assert.equal(m.type,type);
  assert(Math.abs(m.value-expected(n))<0.00001,`${id} level ${n}: ${m.value}`);
 }
 assert(source.includes(threshold),threshold);
 assert(source.includes(cap),cap);
}
const runStart=source.slice(source.indexOf('function Trig_Run_Actions takes'),source.indexOf('endfunction',source.indexOf('function Trig_Run_Actions takes')));
const runStop=source.slice(source.indexOf('function Trig_Stop_Running_Actions takes'),source.indexOf('endfunction',source.indexOf('function Trig_Stop_Running_Actions takes')));
assert(runStart.includes('call JPX_NineToggle(u)'));
assert(runStop.includes('call JPX_NineToggle(GetTriggerUnit())'));
assert(source.includes('call JPX_NineSetAbility(u,\'A4J6\',JPX_nine_push[id])'));
assert(source.includes('call JPX_NineSetAbility(u,\'A4J7\',JPX_nine_sit[id])'));
assert(source.includes('call JPX_NineSetAbility(u,\'A4J8\',JPX_nine_squat[id])'));
assert(source.includes('call JPX_NineSetAbility(u,\'A4J9\',JPX_nine_run[id])'));
console.log('TRAINING_OK name=琦玉训练法 thresholds=10/5/5/3000 levels=100 stats=3/25/1/5%');
