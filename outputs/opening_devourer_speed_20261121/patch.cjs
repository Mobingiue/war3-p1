const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const obj=require(path.join(root,'D98T6_侏罗纪公园T6/02_临时/patch/objtool.js'));
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run=(p,a)=>cp.execFileSync(p,a,{cwd:path.dirname(w2l),encoding:'utf8'});
const groups=[['迅猛龙吞噬者',['o010','j024','j025','j026']]];
const selected=new Map(groups.flatMap(([name,ids])=>ids.map(id=>[id,name])));
assert.equal(selected.size,4);
fs.mkdirSync(lock);
try {
 const before=md5(map);assert.equal(before,'3dd5c99c93643d638c991198a1e15663');assert.equal(md5(release),before);
 for(const [entry,file]of [['war3map.w3u','current.w3u'],['war3map.wts','current.wts']])run(w2l,['mpqget',map,entry,local(file)]);
 const strings=new Map([...fs.readFileSync(local('current.wts'),'utf8').matchAll(/STRING\s+(\d+)[^{]*\{\s*([\s\S]*?)\s*\}/g)].map(m=>[+m[1],m[2]]));
 const decode=v=>/^TRIGSTR_\d+$/.test(v)?strings.get(+v.slice(8)):Buffer.from(v,'latin1').toString('utf8');
 const units=obj.load(local('current.w3u'),0);assert(units.exact);const changes=[];
 for(const u of units.model.custom){
  if(!selected.has(u.newId))continue;
  assert.equal(decode(u.mods.find(m=>m.id==='unam').value),selected.get(u.newId));
  const skills=u.mods.find(m=>m.id==='uabi'),speed=u.mods.find(m=>m.id==='umvs');assert(skills&&speed);
  const previousSkills=skills.value,previousSpeed=speed.value;
  for(const id of ['A0Z5','A100','A107'])assert(skills.value.split(',').includes(id));
  skills.value=skills.value.split(',').filter(id=>!['A0Z5','A100','A107'].includes(id)).join(',');
  speed.value=Math.max(360,speed.value);
  changes.push({id:u.newId,name:selected.get(u.newId),previousSkills,skills:skills.value,previousSpeed,speed:speed.value});
 }
 assert.equal(changes.length,4);
 fs.writeFileSync(local('patched.w3u'),obj.serialize(units.model));
 const afterUnits=obj.load(local('patched.w3u'),0);assert(afterUnits.exact);
 const base=obj.load(local('current.w3u'),0).model;assert.deepEqual(afterUnits.model.original,base.original);
 assert.equal(afterUnits.model.custom.length,base.custom.length);
 for(let i=0;i<base.custom.length;i++){
  const a=base.custom[i],b=afterUnits.model.custom[i];assert.equal(a.newId,b.newId);
  if(selected.has(a.newId)){
   assert.deepEqual(a.mods.filter(m=>!['uabi','umvs'].includes(m.id)),b.mods.filter(m=>!['uabi','umvs'].includes(m.id)));
   assert.equal(b.mods.find(m=>m.id==='umvs').value,Math.max(360,a.mods.find(m=>m.id==='umvs').value));
   assert.equal(b.mods.find(m=>m.id==='uabi').value,a.mods.find(m=>m.id==='uabi').value.split(',').filter(id=>!['A0Z5','A100','A107'].includes(id)).join(','));
  }else assert.deepEqual(a,b);
 }
 fs.copyFileSync(map,local('candidate.w3x'));
 run(w2l,['putfile',local('candidate.w3x'),'war3map.w3u',local('patched.w3u'),local('putfile.log')]);
 run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3u',local('readback.w3u')]);
 assert.equal(md5(local('patched.w3u')),md5(local('readback.w3u')));
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);
 console.log(diff);assert(/RESULT .* added=0 removed=0/.test(diff));
 const entries=[];for(const l of diff.split(/\r?\n/)){const m=l.match(/^DIFF\s+(\S+)/);if(m){entries.push(m[1]);assert(['war3map.w3u','(attributes)'].includes(m[1]),l);}}
 assert(entries.includes('war3map.w3u'));
 assert.equal(md5(map),before);assert.equal(md5(release),before);
 fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);
 const after=md5(map);assert.equal(md5(release),after);
 const report={before,after,groups,changedObjects:changes.length,changes,onlyAbilityListAndBaseSpeedChanged:true,removedAbilities:['A0Z5','A100','A107'],scriptAndMovementTypesUnchanged:true,archiveDiff:diff,inGameTested:false};
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({before,after,changedObjects:changes.length,groups},null,2));
}finally{fs.rmdirSync(lock);}
