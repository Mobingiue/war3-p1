const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const ids=['j099','j100','j101'],fields=['udef','ua1b','ua1s','ua1d'],apply=process.argv.includes('--apply');
fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'7062a0c7011148cba1fd9d686bbece05');assert.equal(md5(maps[1]),before);
 run(w2l,['mpqget',maps[0],'war3map.w3u',local('current.w3u')]);
 const loaded=obj.load(local('current.w3u'),0);assert(loaded.exact);
 const find=(model,id)=>{const found=[...model.original,...model.custom].filter(o=>(o.newId==='\0\0\0\0'?o.oldId:o.newId)===id);assert.equal(found.length,1);return found[0];};
 const base=find(loaded.model,'oJXW'),changes=[];
 const field=(unit,key)=>unit.mods.find(m=>m.id===key)?.value;
 for(const id of ['oJXW',...ids]){const u=find(loaded.model,id);assert.equal(field(u,'upgr'),'R00B');assert.equal(field(u,'uhpm'),30000);}
 for(const id of ids){
  const u=find(loaded.model,id);assert.equal(field(u,'udef'),22);assert.equal(field(u,'ua1b'),54);assert.equal(field(u,'ua1s'),2);
  for(const key of fields){
   const src=base.mods.find(m=>m.id===key);assert(src);
   const dst=u.mods.find(m=>m.id===key);changes.push({id,field:key,before:dst?.value??null,after:src.value});
   if(dst){assert.equal(dst.type,src.type);dst.value=src.value;}else u.mods.push({...src});
  }
 }
 const bytes=obj.serialize(loaded.model),roundtrip=obj.parse(bytes,0);assert(obj.serialize(roundtrip).equals(bytes));
 for(const id of ids){const u=find(roundtrip,id);for(const key of fields)assert.equal(field(u,key),field(base,key));assert.equal(field(u,'upgr'),'R00B');assert.equal(field(u,'uhpm'),30000);}
 // Removing only the declared changes must recover the original object bytes exactly.
 const restored=obj.parse(bytes,0);
 for(const c of changes){const u=find(restored,c.id);if(c.before===null)u.mods=u.mods.filter(m=>m.id!==c.field);else u.mods.find(m=>m.id===c.field).value=c.before;}
 assert(obj.serialize(restored).equals(loaded.buf));
 fs.writeFileSync(local('patched.w3u'),bytes);fs.copyFileSync(maps[0],local('candidate.w3x'));
 run(w2l,['putfile',local('candidate.w3x'),'war3map.w3u',local('patched.w3u'),local('put.log')]);
 run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3u',local('readback.w3u')]);assert(fs.readFileSync(local('readback.w3u')).equals(bytes));
 const archiveDiff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],local('candidate.w3x')]);
 assert(/RESULT entries=304 .* added=0 removed=0/.test(archiveDiff));assert.deepEqual([...archiveDiff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.w3u']);
 for(const p of maps)assert.equal(md5(p),before);
 const after=md5(local('candidate.w3x'));if(apply)for(const p of maps){fs.copyFileSync(local('candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,changes,onlyIntendedFieldsChanged:true,roundTripExact:true,readbackVerified:true,archiveDiff,biologyAlreadyLinked:true,healthIssueResolved:false,inGameTested:false};
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
