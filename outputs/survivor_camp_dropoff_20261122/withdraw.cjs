// Withdraw only the unproven h002/Argl change. Never overwrite later map edits.
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const working=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const source=path.join(root,'outputs/video_item_use_20261122/candidate.w3x');
const lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const hash=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
fs.mkdirSync(lock);
try {
 const before='e93d8fa9c461bdf558e9742cb68f6e05',after='9ae1b599fb5c4cb4cf3dcce3664729bf';
 assert.equal(hash(working),before);assert.equal(hash(release),before);assert.equal(hash(source),after);
 const diff=cp.execFileSync('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),working,source],{encoding:'utf8'});
 assert(/RESULT .*content_diffs=2 added=0 removed=0/.test(diff),diff);
 const entries=diff.split(/\r?\n/).map(l=>l.match(/^DIFF\s+(\S+)/)).filter(Boolean).map(m=>m[1]).sort();
 assert.deepEqual(entries,['(attributes)','war3map.w3u']);
 const obj=require(path.join(root,'D98T6_侏罗纪公园T6/02_临时/patch/objtool.js'));
 const w2l=path.join(root,'工具/w3x2lni/w2l.exe');
 for(const [map,file] of [[working,'withdraw-before.w3u'],[source,'withdraw-after.w3u']]) cp.execFileSync(w2l,['mpqget',map,'war3map.w3u',local(file)],{cwd:path.dirname(w2l)});
 const data=obj.load(local('withdraw-before.w3u'),0);assert(data.exact);
 const ab=data.model.custom.find(o=>o.newId==='h002').mods.find(m=>m.id==='uabi');
 assert.equal(ab.value,'A004,S001,S000,A0A0,A0P0,Argl');ab.value='A004,S001,S000,A0A0,A0P0';
 assert(obj.serialize(data.model).equals(fs.readFileSync(local('withdraw-after.w3u'))));
 const applied=process.argv.includes('--apply');
 if(applied){assert.equal(hash(working),before);assert.equal(hash(release),before);fs.copyFileSync(source,working);fs.copyFileSync(source,release);assert.equal(hash(working),after);assert.equal(hash(release),after);}
 const report={before,after,applied,reason:'Root cause not established; withdraw speculative tent ability change at user request',onlyAbilityChangeReverted:true,archiveDiff:diff};
 fs.writeFileSync(local('withdrawal.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
} finally {fs.rmdirSync(lock);}
