const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto'),obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n),maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'}),md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const inv=new Set(['Aion','A00N','A0SN','A0SO','A0SP','A0SQ','A0SR','A0SS']);
const apply=process.argv.includes('--apply');
fs.mkdirSync(lock);try{
 const before=md5(maps[0]);assert.equal(before,'a1acf2254a6f2f6314e66a2ec1763d6a');assert.equal(md5(maps[1]),before);
 for(const ext of ['w3u','j'])run(w2l,['mpqget',maps[0],'war3map.'+ext,local('current.'+ext)]);
 const j=fs.readFileSync(local('current.j'),'utf8'),init=j.match(/^function JPX_BagInit takes[^]*?^endfunction/m)?.[0];assert(init);
 const bases=Object.fromEntries([...init.matchAll(/set JPX_BagBase\[(\d+)\]='(.{4})'/g)].map(m=>[m[1],m[2]]));
 const pairs=[...init.matchAll(/set JPX_BagVar\[(\d+)\]='(.{4})'/g)].map(m=>({index:+m[1],base:bases[Math.floor(+m[1]/3)],variant:m[2]}));
 assert.equal(Object.keys(bases).length,171);assert.equal(pairs.length,513);assert.equal(new Set(pairs.map(p=>p.variant)).size,513);
 const r=obj.load(local('current.w3u'),0);assert(r.exact);const initial=obj.parse(r.buf,0);
 const map=m=>new Map([...m.original,...m.custom].map(u=>[u.newId==='\0\0\0\0'?u.oldId:u.newId,u]));
 const units=map(r.model),original=map(initial),field=(u,k)=>u.mods.find(m=>m.id===k),value=(u,k)=>field(u,k)?.value;
 const list=u=>(value(u,'uabi')||'').split(',').filter(Boolean),core=u=>list(u).filter(x=>!inv.has(x)).sort();
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),changes=[],preserved=[];
 // User exception: o010 is the opening/story devourer, not the ordinary o01Z growth line.
 const canPreserve=p=>p.base==='o010';
 for(const p of pairs){
  const base=units.get(p.base),u=units.get(p.variant);assert(base&&u);assert.equal(base.oldId,u.oldId);
  const name=Buffer.from(value(base,'unam')||'','latin1').toString('utf8');
  for(const key of new Set([...base.mods,...u.mods].map(m=>m.id))){
   const a=field(base,key),b=field(u,key);if(equal(a,b))continue;
   if(key==='uupt'){assert(!b||b.value==='');continue;}
   if(key==='uabi'){
    if(equal(core(base),core(u)))continue;
    const from=list(base).filter(x=>inv.has(x)),to=list(u).filter(x=>inv.has(x));assert.equal(from.length,1);assert.equal(to.length,1);
    const next=list(base).map(x=>inv.has(x)?to[0]:x).join(',');changes.push({...p,name,field:key,before:b.value,after:next});b.value=next;continue;
   }
   if(canPreserve(p,key,a?.value,b?.value)){preserved.push({...p,name,field:key,baseValue:a.value,variantValue:b.value});continue;}
   changes.push({...p,name,field:key,before:b?.value??null,after:a?.value??null});
   if(!a)u.mods=u.mods.filter(m=>m.id!==key);else if(b)Object.assign(b,{...a});else u.mods.push({...a});
  }
 }
 // All mapped variants must match every ordinary field and non-inventory ability.
 for(const p of pairs){const a=units.get(p.base),b=units.get(p.variant),old=original.get(p.variant);
  assert.deepEqual(list(b).filter(x=>inv.has(x)),list(old).filter(x=>inv.has(x)));
  assert.deepEqual(core(a),core(b));assert.deepEqual(field(b,'uupt'),field(old,'uupt'));
  for(const key of new Set([...a.mods,...b.mods].map(m=>m.id))){if(['uabi','uupt'].includes(key))continue;
   if(!equal(field(a,key),field(b,key))){assert(canPreserve(p,key,value(a,key),value(b,key)));assert.deepEqual(field(b,key),field(old,key));}
  }
 }
 for(const id of ['o010','j024','j025','j026'])assert.deepEqual(units.get(id),original.get(id),'Story devourer changed');
 const bytes=obj.serialize(r.model);assert(obj.serialize(obj.parse(bytes,0)).equals(bytes));
 const restored=obj.parse(bytes,0),changedIds=new Set(changes.map(c=>c.variant));restored.custom=restored.custom.map(u=>changedIds.has(u.newId)?original.get(u.newId):u);assert(obj.serialize(restored).equals(r.buf),'Unexpected objects changed');
 fs.writeFileSync(local('patched.w3u'),bytes);fs.copyFileSync(maps[0],local('candidate.w3x'));run(w2l,['putfile',local('candidate.w3x'),'war3map.w3u',local('patched.w3u'),local('put.log')]);run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3u',local('readback.w3u')]);assert(fs.readFileSync(local('readback.w3u')).equals(bytes));
 const archiveDiff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],local('candidate.w3x')]);assert(/RESULT entries=304 .* added=0 removed=0/.test(archiveDiff));assert.deepEqual([...archiveDiff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.w3u']);
 const after=md5(local('candidate.w3x'));for(const p of maps)assert.equal(md5(p),before);if(apply)for(const p of maps){fs.copyFileSync(local('candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,mode:'all-stats-except-story-devourer',checkedBases:171,checkedVariants:513,changedBases:new Set(changes.map(c=>c.base)).size,changedVariants:changedIds.size,changedFields:changes.length,changes,preserved,storyDevourerUnchanged:true,backpackAbilitiesUnchanged:true,nonInventoryAbilitiesMatch:true,allOtherFieldsMatchExceptStory:true,readbackVerified:true,archiveDiff,inGameTested:false};
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({before,after,installed:apply,mode:report.mode,checkedVariants:513,changedBases:report.changedBases,changedVariants:changedIds.size,changedFields:changes.length,preservedFields:preserved.length,changedNames:[...new Set(changes.map(c=>c.name))],archiveDiff},null,2));
}finally{fs.rmdirSync(lock);}
