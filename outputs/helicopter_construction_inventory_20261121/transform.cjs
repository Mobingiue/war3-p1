const fs=require('fs'),assert=require('assert/strict');
module.exports=function(obj,local){
 const u=obj.load(local('current.w3u'),0),a=obj.load(local('current.w3a'),8);assert(u.exact&&a.exact);
 const baseU=obj.load(local('current.w3u'),0).model,baseA=obj.load(local('current.w3a'),8).model;
 const get=(unit,id)=>unit.mods.find(m=>m.id===id)?.value;
 function set(unit,id,type,value){const m=unit.mods.find(m=>m.id===id);if(m){assert.equal(m.type,type,id);m.value=value;}else unit.mods.push({id,type,level:0,levelRaw:null,value});}
 const plane=u.model.custom.find(x=>x.newId==='h045'),source=u.model.custom.find(x=>x.newId==='h04B');
 assert.equal(plane.oldId,'hgyr');assert.equal(source.oldId,'hars');assert.equal(get(plane,'ubdg'),1);
 assert(get(source,'uupt').split(',').includes('h045'));
 // The upgrade remains h04B -> h045. Both ends now use a native ground-building base.
 // No replacement, removal, or morphing callback runs when the player cancels the upgrade.
 plane.oldId=source.oldId;
 for(const [id,type,value]of [
  ['umvt',3,''],['umvs',0,0],['umvh',2,0],['umvf',2,0],
  ['upat',3,get(source,'upat')],['ucol',2,get(source,'ucol')],
  ['utar',3,'ground,structure'],['utyp',3,'mechanical'],
  ['uico',3,'ReplaceableTextures\\CommandButtons\\BTNFlyingMachine.blp'],
  ['uupt',3,''],['utra',3,''],['ures',3,'']
 ])set(plane,id,type,value);
 // Dedicated six-slot inventory; do not alter A0BH or AInv shared by other units.
 assert(!a.model.custom.some(x=>x.newId==='AH6P'));
 const inv=a.model.custom.find(x=>x.newId==='A0BH');assert(inv);assert.equal(inv.oldId,'AInv');
 const clone={oldId:inv.oldId,newId:'AH6P',mods:inv.mods.map(m=>({...m,levelRaw:m.levelRaw?Buffer.from(m.levelRaw):null}))};
 const dataIndex=Buffer.alloc(8);dataIndex.writeInt32LE(1,0);dataIndex.writeInt32LE(1,4);
 clone.mods.push({id:'inv1',type:0,level:1,levelRaw:dataIndex,value:6});
 a.model.custom.push(clone);
 const selected=['h045','h046','h04H','hgyr'],changes=[];
 for(const id of selected){
  const target=id==='hgyr'?u.model.original.find(x=>x.oldId===id):u.model.custom.find(x=>x.newId===id);assert(target);
  const old=get(target,'uabi'),skills=old.split(',').filter(x=>!['A0BH','AInv'].includes(x));assert(!skills.includes('AH6P'));skills.push('AH6P');set(target,'uabi',3,skills.join(','));
  changes.push({id,previousAbilities:old,abilities:get(target,'uabi')});
 }
 fs.writeFileSync(local('patched.w3u'),obj.serialize(u.model));fs.writeFileSync(local('patched.w3a'),obj.serialize(a.model));
 const ru=obj.load(local('patched.w3u'),0),ra=obj.load(local('patched.w3a'),8);assert(ru.exact&&ra.exact);
 assert.deepEqual(ra.model.original,baseA.original);assert.deepEqual(ra.model.custom.slice(0,-1),baseA.custom);assert.equal(get(ra.model.custom.at(-1),'inv1'),6);
 const groundFields=['umvt','umvs','umvh','umvf','upat','ucol','utar','utyp','uico','uupt','utra','ures'];
 for(const kind of ['original','custom']){
  assert.equal(ru.model[kind].length,baseU[kind].length);
  for(let i=0;i<baseU[kind].length;i++){
   const old=baseU[kind][i],next=ru.model[kind][i],id=kind==='original'?old.oldId:old.newId;
   if(!selected.includes(id)){assert.deepEqual(next,old);continue;}
   assert.equal(next.oldId,id==='h045'?'hars':old.oldId);
   const fields=id==='h045'?['uabi',...groundFields]:['uabi'];
   assert.deepEqual(next.mods.filter(m=>!fields.includes(m.id)),old.mods.filter(m=>!fields.includes(m.id)));
   assert(get(next,'uabi').split(',').includes('AH6P'));
  }
 }
 const ready=ru.model.custom.find(x=>x.newId==='h045');
 assert.equal(ready.oldId,source.oldId);assert.equal(get(ready,'umvt'),'');assert.equal(get(ready,'umvs'),0);assert.equal(get(ready,'umvh'),0);assert.equal(get(ready,'ubld'),500);assert.equal(get(ready,'ugol'),1000);assert.equal(get(ready,'ulum'),1000);assert.equal(get(ready,'ureq'),'R029');
 assert.equal(get(ready,'umdl'),get(baseU.custom.find(x=>x.newId==='h045'),'umdl'));
 return {groundAssembly:{id:'h045',oldBase:'hgyr',base:'hars',source:'h04B',buildTime:500,gold:1000,lumber:1000,movement:'none',height:0,modelPreserved:true,driverAbilityPreserved:true},inventory:{ability:'AH6P',slots:6,units:selected,changes},sharedInventoryAbilitiesUnchanged:true,scriptUnchanged:true,flyCommandAbsent:true,crashReproducedInEngine:false,inGameCancellationTestRequired:true};
};
