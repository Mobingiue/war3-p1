const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto'),obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n),maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'}),md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const expected={oJX1:160000,j030:160000,j031:160000,j032:160000,oJXO:168000,j078:200000,j079:200000,j080:200000};
fs.mkdirSync(lock);try{
 const before=md5(maps[0]);assert.equal(before,'34fe8c602838731b8791243f4e26807b');assert.equal(md5(maps[1]),before);
 run(w2l,['mpqget',maps[0],'war3map.w3u',local('current.w3u')]);const r=obj.load(local('current.w3u'),0);assert(r.exact);
 const changes=[];
 for(const [id,value]of Object.entries(expected)){
  const units=r.model.custom.filter(o=>o.newId===id);assert.equal(units.length,1);const mods=units[0].mods.filter(m=>m.id==='uhpm');assert.equal(mods.length,1);assert.equal(mods[0].value,value);
  mods[0].value-=50000;assert(mods[0].value>0);changes.push({id,before:value,after:mods[0].value});
 }
 const bytes=obj.serialize(r.model),restored=obj.parse(bytes,0);assert(obj.serialize(restored).equals(bytes));
 for(const c of changes){const m=restored.custom.find(o=>o.newId===c.id).mods.find(m=>m.id==='uhpm');assert.equal(c.before-m.value,50000);m.value=c.before;}
 assert(obj.serialize(restored).equals(r.buf));fs.writeFileSync(local('patched.w3u'),bytes);
 fs.copyFileSync(maps[0],local('candidate.w3x'));run(w2l,['putfile',local('candidate.w3x'),'war3map.w3u',local('patched.w3u'),local('put.log')]);run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3u',local('readback.w3u')]);assert(fs.readFileSync(local('readback.w3u')).equals(bytes));
 const archiveDiff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],local('candidate.w3x')]);assert(/RESULT entries=304 .* added=0 removed=0/.test(archiveDiff));assert.deepEqual([...archiveDiff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.w3u']);
 const after=md5(local('candidate.w3x')),apply=process.argv.includes('--apply');for(const p of maps)assert.equal(md5(p),before);if(apply)for(const p of maps){fs.copyFileSync(local('candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,changes,onlyBaseHealthChanged:true,readbackVerified:true,archiveDiff,inGameTested:false};fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
