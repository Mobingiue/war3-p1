const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const obj=require(path.join(root,'D98T6_侏罗纪公园T6/02_临时/patch/objtool.js'));
const map=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const hash=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
fs.mkdirSync(lock);
try {
 const before=hash(map);assert.equal(before,'9ae1b599fb5c4cb4cf3dcce3664729bf');assert.equal(hash(release),before);
 run(w2l,['mpqget',map,'war3map.w3u',local('war3map.w3u')]);
 const source=fs.readFileSync(local('war3map.w3u')),data=obj.load(local('war3map.w3u'),0);assert(data.exact);
 const tent=data.model.custom.find(o=>o.newId==='h002');assert(tent);assert.equal(tent.oldId,'hhou');
 const abilities=tent.mods.find(m=>m.id==='uabi');assert(abilities);
 const old=abilities.value;assert.equal(old,'A004,S001,S000,A0A0,A0P0');
 abilities.value=old+',Argl';
 fs.writeFileSync(local('patched.w3u'),obj.serialize(data.model));
 const back=obj.load(local('patched.w3u'),0);assert(back.exact);
 const backAbilities=back.model.custom.find(o=>o.newId==='h002').mods.find(m=>m.id==='uabi');
 assert.equal(backAbilities.value,old+',Argl');
 backAbilities.value=old;assert(source.equals(obj.serialize(back.model)),'Unexpected object data changes');
 fs.copyFileSync(map,local('candidate.w3x'));
 run(w2l,['putfile',local('candidate.w3x'),'war3map.w3u',local('patched.w3u'),local('putfile.log')]);
 run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3u',local('readback.w3u')]);
 assert.equal(hash(local('readback.w3u')),hash(local('patched.w3u')));
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);
 assert(/RESULT .*content_diffs=2 added=0 removed=0/.test(diff),diff);
 const entries=diff.split(/\r?\n/).map(l=>l.match(/^DIFF\s+(\S+)/)).filter(Boolean).map(m=>m[1]).sort();
 assert.deepEqual(entries,['(attributes)','war3map.w3u']);
 assert.equal(hash(map),before);assert.equal(hash(release),before);
 const report={before,after:hash(local('candidate.w3x')),installed:process.argv.includes('--apply'),changedUnit:'h002',changedField:'uabi',oldAbilities:old,newAbilities:old+',Argl',otherObjectDataByteIdentical:true,scriptUnchanged:true,archiveDiff:diff,inGameTested:false};
 if(report.installed){fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(hash(map),report.after);assert.equal(hash(release),report.after);}
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
} finally {fs.rmdirSync(lock);}
