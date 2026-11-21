const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
module.exports=function(j){
 const source=path.join(__dirname,'current.w3u'),loaded=obj.load(source,0);
 assert(loaded.exact);const model=loaded.model,before=structuredClone(model);
 const roster=require('./acquisition_roster.json'),ids=new Set(roster.map(x=>x.id));
 const bases=new Map([...j.matchAll(/set JPX_BagBase\[(\d+)\]='(....)'/g)].map(m=>[+m[1],m[2]]));
 for(const m of j.matchAll(/set JPX_BagVar\[(\d+)\]='(....)'/g))if(ids.has(bases.get(Math.floor(+m[1]/3))))ids.add(m[2]);
 const changes=[];
 for(const o of [...model.original,...model.custom]){
  const id=o.newId.replace(/\0/g,'')||o.oldId;if(!ids.has(id))continue;
  let mod=o.mods.find(x=>x.id==='uacq');const old=mod?.value??null;
  if(mod&&mod.value<=300)continue;
  if(mod)mod.value=300;else o.mods.push({id:'uacq',type:2,level:0,levelRaw:null,value:300});
  changes.push({id,old,value:300});
 }
 const out=path.join(__dirname,'patched.w3u');fs.writeFileSync(out,obj.serialize(model));
 const after=obj.load(out,0);assert(after.exact);
 const aa=[...after.model.original,...after.model.custom],bb=[...before.original,...before.custom];assert.equal(aa.length,bb.length);
 for(let i=0;i<aa.length;i++){
  const id=aa[i].newId.replace(/\0/g,'')||aa[i].oldId;
  if(ids.has(id)){
   assert(aa[i].mods.find(x=>x.id==='uacq').value<=300);
   assert.deepEqual(aa[i].mods.filter(x=>x.id!=='uacq'),bb[i].mods.filter(x=>x.id!=='uacq'));
  }else assert.deepEqual(aa[i],bb[i]);
 }
 assert.equal(ids.size,aa.filter(o=>ids.has(o.newId.replace(/\0/g,'')||o.oldId)).length);
 fs.writeFileSync(path.join(__dirname,'acquisition_changes.json'),JSON.stringify(changes,null,2));
 return {baseTypes:roster.length,includingInventoryVariants:ids.size,modified:changes.length,onlyAcquireRangeChanged:true,existingSmallerRangePreserved:true};
};
