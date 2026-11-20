const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..');
const obj=require(path.join(root,'D98T6_侏罗纪公园T6/02_临时/patch/objtool.js'));
const map=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe');
const hash=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run=(tool,args)=>cp.execFileSync(tool,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const local=n=>path.join(__dirname,n);
fs.mkdirSync(lock);
try {
 const before=hash(map);assert.equal(before,'6bc5af0decbe44125cfe9d2ce8e1f58e');assert.equal(hash(release),before);
 run(w2l,['mpqget',map,'war3map.w3u',local('current.w3u')]);
 const loaded=obj.load(local('current.w3u'),0);assert(loaded.exact);
 const model=loaded.model,units=[...model.original,...model.custom];
 const find=id=>units.find(o=>o.newId===id||o.oldId===id);
 const icon=find('h03R').mods.find(m=>m.id==='uico').value;
 for(const id of ['h00T','h00U','h03S','h04R'])assert.equal(find(id).mods.find(m=>m.id==='uico').value,icon);
 for(const id of ['hBmt','hBtr'])find(id).mods.find(m=>m.id==='uico').value=icon;
 fs.writeFileSync(local('patched.w3u'),obj.serialize(model));assert(obj.load(local('patched.w3u'),0).exact);
 const original=obj.parse(loaded.buf,0);
 for(const id of ['hBmt','hBtr'])original.custom.find(o=>o.newId===id).mods.find(m=>m.id==='uico').value=icon;
 assert(obj.serialize(original).equals(fs.readFileSync(local('patched.w3u'))));
 fs.copyFileSync(map,local('candidate.w3x'));
 run(w2l,['putfile',local('candidate.w3x'),'war3map.w3u',local('patched.w3u'),local('putfile.log')]);
 run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3u',local('readback.w3u')]);
 assert.equal(hash(local('readback.w3u')),hash(local('patched.w3u')));
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);
 console.log(diff);assert(/RESULT .* added=0 removed=0/.test(diff));
 for(const line of diff.split(/\r?\n/)){const m=line.match(/^DIFF\s+(\S+)/);if(m)assert(['war3map.w3u','(attributes)'].includes(m[1]),line);}
 assert.equal(hash(map),before);assert.equal(hash(release),before);
 fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(hash(map),hash(release));
 const report={before,after:hash(map),units:['hBmt','hBtr'],icon,archiveDiff:diff,inGameTested:false};
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
