const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const root=path.resolve(__dirname,'../..');
const dir=__dirname;
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const local=n=>path.join(dir,n);
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);
assert.equal(before,sha(release),'working and release maps differ');
for(const [entry,name] of [['war3map.w3a','current.w3a'],['war3map.w3u','current.w3u'],['war3map.j','current.j']]){
 run(w2l,['mpqget',map,entry,local(name)],path.dirname(w2l));
}
const abilities=obj.load(local('current.w3a'),8);
const units=obj.load(local('current.w3u'),0);
assert(abilities.exact&&units.exact);
const charge=abilities.model.custom.find(x=>x.newId==='A3RC');
assert(charge&&charge.oldId==='ANcl');
const command=charge.mods.find(x=>x.id==='Ncl6'&&x.level===1);
assert(command&&command.type===3&&command.value==='thunderbolt');
assert.equal(command.levelRaw.readInt32LE(4),0,'unexpected prior command data pointer');
const prev=command.levelRaw.toString('hex');
command.levelRaw=Buffer.from(command.levelRaw);
command.levelRaw.writeInt32LE(6,4);
const afterPointer=command.levelRaw.toString('hex');
for(const id of ['oJZ1','oJZa']){
 const u=units.model.custom.find(x=>x.newId===id);
 assert(u,id);
 const list=u.mods.find(x=>x.id==='uabi'&&x.type===3)?.value.split(',')||[];
 assert(list.includes('A3RC'),`${id} lacks charge ability`);
}
const script=fs.readFileSync(local('current.j'),'utf8');
assert(script.includes('if not rexCasted and now>=JPX_RexChargeReady[slot] then'));
assert(script.includes('IssueTargetOrder(b,"thunderbolt",u)'));
assert(script.includes('if GetSpellAbilityId()!=\'A3RC\' then'));
assert(script.includes("GetUnitTypeId(caster)!='oJZ1' and GetUnitTypeId(caster)!='oJZa'"));
fs.writeFileSync(local('patched.w3a'),obj.serialize(abilities.model));
const reread=obj.load(local('patched.w3a'),8);
assert(reread.exact);
const fixed=reread.model.custom.find(x=>x.newId==='A3RC').mods.find(x=>x.id==='Ncl6'&&x.level===1);
assert.equal(fixed.value,'thunderbolt');
assert.equal(fixed.levelRaw.readInt32LE(4),6);
fs.copyFileSync(map,local('candidate.w3x'));
run(w2l,['putfile',local('candidate.w3x'),'war3map.w3a',local('patched.w3a'),local('put.log')],path.dirname(w2l));
run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3a',local('readback.w3a')],path.dirname(w2l));
assert.equal(sha(local('patched.w3a')),sha(local('readback.w3a')));
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,local('candidate.w3x')],root);
assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){
 const entry=line.match(/^DIFF\s+(\S+)/)?.[1];
 if(entry)assert(['war3map.w3a','(attributes)'].includes(entry),line);
}
const after=sha(local('candidate.w3x'));
if(process.argv.includes('--apply')){
 assert.equal(before,sha(map));
 assert.equal(before,sha(release));
 fs.copyFileSync(local('candidate.w3x'),map);
 fs.copyFileSync(local('candidate.w3x'),release);
 assert.equal(after,sha(map));
 assert.equal(after,sha(release));
}
const report={before,after,applied:process.argv.includes('--apply'),ability:'A3RC',units:['oJZ1','oJZa'],order:'thunderbolt',commandDataBefore:prev,commandDataAfter:afterPointer,archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
