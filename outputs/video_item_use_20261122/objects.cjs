const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js'),mapping=require('./mapping.json');
module.exports=function(){
 const load=n=>obj.load(path.join(__dirname,'war3map.'+n),n==='w3a'?8:0);
 const aa=load('w3a'),tt=load('w3t');assert(aa.exact&&tt.exact);
 const originalA=structuredClone(aa.model),originalT=structuredClone(tt.model);
 const mod=(id,type,value,level=0,data=0)=>{const raw=Buffer.alloc(8);raw.writeInt32LE(level,0);raw.writeInt32LE(data,4);return {id,type,level,levelRaw:raw,value};};
 for(const r of mapping){
  assert(!aa.model.custom.some(o=>o.newId===r.ability));
  const item=tt.model.custom.find(o=>o.newId===r.item);assert(item);
  const ability=item.mods.find(m=>m.id==='iabi');assert.equal(ability.value,'A1VR');ability.value=r.ability;
  const icon=item.mods.find(m=>m.id==='iico').value;
  aa.model.custom.push({oldId:'ANcl',newId:r.ability,mods:[
   mod('anam',3,Buffer.from(r.name+'召唤','utf8').toString('latin1')),
   mod('alev',0,1),mod('aher',0,0),mod('aite',0,1),mod('areq',3,''),mod('aart',3,icon),
   mod('acdn',2,0,1),mod('amcs',0,0,1),mod('acas',2,0,1),mod('adur',2,0,1),mod('ahdu',2,0,1),mod('aran',2,0,1),mod('aare',2,0,1),mod('atar',3,'',1),
   mod('Ncl1',2,0,1,1),mod('Ncl2',0,0,1,2),mod('Ncl3',0,1,1,3),mod('Ncl4',2,0,1,4),mod('Ncl5',0,0,1,5),mod('Ncl6',3,'channel',1,6),
   ...['aani','acat','acap','aeat','atat','ata0'].map(id=>mod(id,3,''))
  ]});
 }
 for(const [ext,model,base]of [['w3a',aa.model,originalA],['w3t',tt.model,originalT]]){
  const file=path.join(__dirname,'patched.'+ext);fs.writeFileSync(file,obj.serialize(model));const back=obj.load(file,ext==='w3a'?8:0);assert(back.exact);
  if(ext==='w3a'){
   assert.equal(back.model.custom.length,base.custom.length+4);
   // Buffer representation differs after structuredClone; compare preexisting serialized bytes instead.
   back.model.custom=back.model.custom.filter(o=>!mapping.some(r=>r.ability===o.newId));
   assert(fs.readFileSync(path.join(__dirname,'war3map.w3a')).equals(obj.serialize(back.model)));
  }else{
   for(const r of mapping){const o=back.model.custom.find(o=>o.newId===r.item);assert.equal(o.mods.find(m=>m.id==='iabi').value,r.ability);o.mods.find(m=>m.id==='iabi').value='A1VR';}
   assert(fs.readFileSync(path.join(__dirname,'war3map.w3t')).equals(obj.serialize(back.model)));
  }
 }
 return {passed:true,newInstantItemChannelAbilities:4,itemAbilityFieldsChanged:4,allOtherObjectDataUnchanged:true,mapping};
};
