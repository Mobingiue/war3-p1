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
 ['A4P','Iatt',0,n=>3*n,'JPX_nine_attackCount[id]>=10','JPX_nine_push[id]<100'],
 ['A4Q','Ilif',0,n=>25*n,'JPX_nine_hurtCount[id]>=5','JPX_nine_sit[id]<100'],
 ['A4R','Idef',0,n=>n,'JPX_nine_switchCount[id]>=5','JPX_nine_squat[id]<100'],
 ['A4S','Isx1',2,n=>0.05*n,'JPX_nine_distance[id]>=3000','JPX_nine_run[id]<100']
];
for(const [prefix,data,type,expected,threshold,cap] of checks){
 for(let bit=0;bit<7;bit++){
  const id=prefix+bit;
  const o=ability(id);
  assert.equal(field(o,'alev',0),1);
  const m=o.mods.find(x=>x.id===data&&x.level===1);
  assert(m,id);
  assert.equal(m.type,type);
  assert.equal(m.levelRaw.readInt32LE(4),1,`${id} data pointer`);
  assert(Math.abs(m.value-expected(2**bit))<0.00001,`${id}: ${m.value}`);
 }
 assert(source.includes(threshold),threshold);
 assert(source.includes(cap),cap);
 for(let count=0;count<=100;count++){
  let total=0;
  for(let bit=0;bit<7;bit++)if((count&(1<<bit))!==0)total+=expected(2**bit);
  assert(Math.abs(total-expected(count))<0.00001,`${prefix} count ${count}`);
 }
}
const runStart=source.slice(source.indexOf('function Trig_Run_Actions takes'),source.indexOf('endfunction',source.indexOf('function Trig_Run_Actions takes')));
const runStop=source.slice(source.indexOf('function Trig_Stop_Running_Actions takes'),source.indexOf('endfunction',source.indexOf('function Trig_Stop_Running_Actions takes')));
assert(runStart.includes('call JPX_NineToggle(u)'));
assert(runStop.includes('call JPX_NineToggle(GetTriggerUnit())'));
assert(source.includes('call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_ATTACKED)'));
for(const id of ['A4J1','A4J2','A4J3','A4J4']){
 const o=ability(id);
 for(let n=1;n<=6;n++){
  const m=o.mods.find(x=>x.id==='Ncl'+n);
  assert(m);
  assert.equal(m.levelRaw.readInt32LE(4),n,`${id} Ncl${n} data pointer`);
 }
}
for(let n=0;n<12;n++){
 const id='A4K'+n.toString(16).toUpperCase();
 const m=ability(id).mods.find(x=>x.id==='Iatt');
 assert(m&&m.levelRaw.readInt32LE(4)===1,id);
}
for(const [prefix,field] of [['A4L','Iatt'],['A4M','Ilif'],['A4N','Idef']]){
 for(let n=0;n<16;n++){
  const id=prefix+n.toString(16).toUpperCase();
  const m=ability(id).mods.find(x=>x.id===field);
  assert(m&&m.levelRaw.readInt32LE(4)===1,id);
 }
}
for(const [v,kind] of [['push',0],['sit',1],['squat',2],['run',3]]){
 assert(source.includes(`call JPX_NineTrainingBits(u,JPX_nine_${v}[id],${kind})`));
 assert(source.includes(`call JPX_NineTrainingBits(tkz_000[id],JPX_nine_${v}[id],${kind})`));
}
console.log('TRAINING_OK name=琦玉训练法 thresholds=10/5/5/3000 cap=100 stats=3/25/1/5% binaryBits=7 dataPointers=valid attackEvent=all-units');
