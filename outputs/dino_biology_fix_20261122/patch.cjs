const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const series={B:2,C:5,E:4,J:5,L:5,Q:2,S:2,Y:2};
const ids=Object.entries(series).flatMap(([s,n])=>Array.from({length:n},(_,i)=>'o8'+s+(i+1)));
const apply=process.argv.includes('--apply');
fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'91e703eb62982e914bddf6655d734f32');assert.equal(md5(maps[1]),before);
 run(w2l,['mpqget',maps[0],'war3map.w3u',local('current.w3u')]);
 const loaded=obj.load(local('current.w3u'),0);assert(loaded.exact);
 const all=[...loaded.model.original,...loaded.model.custom];
 const find=(list,id)=>{const result=list.filter(o=>(o.newId==='\0\0\0\0'?o.oldId:o.newId)===id);assert.equal(result.length,1,id);return result[0];};
 const changes=[];
 for(const id of ids){
  const unit=find(all,id),mods=unit.mods.filter(m=>m.id==='upgr');assert(mods.length<=1);
  const old=mods[0]?.value??null;
  if(old===null){
   assert.equal(unit.oldId,'ownr');
   for(const version of ['zhCN-1.24.4','enUS-1.27.1']){
    const ini=fs.readFileSync(path.join(root,'工具/w3x2lni/data',version,'prebuilt/Custom/unit.ini'),'utf8');
    const block=ini.match(/^\[ownr\]\r?\n([^]*?)(?=^\[|$(?![^]))/m)?.[1];
    assert(block&&/^upgrades=""\r?$/m.test(block),'Native inherited upgrades changed: '+version);
   }
  }else assert.equal(old,'');
  const upgrades=(old||'').split(',').filter(Boolean);assert(!upgrades.includes('R00B'));upgrades.push('R00B');
  if(mods.length)mods[0].value=upgrades.join(',');
  else unit.mods.push({id:'upgr',type:3,level:0,levelRaw:null,value:upgrades.join(',')});
  changes.push({id,base:unit.oldId,before:old,after:upgrades.join(',')});
 }
 assert.equal(changes.length,27);assert.equal(changes.filter(c=>c.before===null).length,5);
 const bytes=obj.serialize(loaded.model);assert(obj.serialize(obj.parse(bytes,0)).equals(bytes));
 const restored=obj.parse(bytes,0),restoredAll=[...restored.original,...restored.custom];
 for(const c of changes){const unit=find(restoredAll,c.id);if(c.before===null)unit.mods=unit.mods.filter(m=>m.id!=='upgr');else unit.mods.find(m=>m.id==='upgr').value=c.before;}
 assert(obj.serialize(restored).equals(loaded.buf),'Changes outside intended upgr fields');
 fs.writeFileSync(local('patched.w3u'),bytes);
 fs.copyFileSync(maps[0],local('candidate.w3x'));
 run(w2l,['putfile',local('candidate.w3x'),'war3map.w3u',local('patched.w3u'),local('put.log')]);
 run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3u',local('readback.w3u')]);
 assert(fs.readFileSync(local('readback.w3u')).equals(bytes));
 const readback=obj.load(local('readback.w3u'),0);assert(readback.exact);
 for(const id of ids)assert.equal(find([...readback.model.original,...readback.model.custom],id).mods.find(m=>m.id==='upgr').value,'R00B');
 const header=fs.readFileSync(local('candidate.w3x'));assert.equal(header.toString('ascii',0,4),'HM3W');assert(header.subarray(512,516).equals(Buffer.from([77,80,81,26])));
 const archiveDiff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],local('candidate.w3x')]);
 assert(/RESULT entries=304 .* added=0 removed=0/.test(archiveDiff));
 assert.deepEqual([...archiveDiff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.w3u']);
 for(const map of maps)assert.equal(md5(map),before);
 const after=md5(local('candidate.w3x'));
 if(apply)for(const map of maps){fs.copyFileSync(local('candidate.w3x'),map);assert.equal(md5(map),after);}
 const report={before,after,installed:apply,changes,roundTripExact:true,onlyIntendedFieldsChanged:true,inheritedUpgradesVerified:['zhCN-1.24.4','enUS-1.27.1'],readbackVerified:true,archiveDiff,inGameTested:false};
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
