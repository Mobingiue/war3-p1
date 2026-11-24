const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert');
const root=path.resolve(__dirname,'../..');
const dir=__dirname;
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const local=n=>path.join(dir,n);
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);
assert.equal(before,sha(release),'working and release maps differ');
run(w2l,['mpqget',map,'war3map.j',local('current.j')],path.dirname(w2l));
run(w2l,['mpqget',map,'scripts\\blizzard.j',local('blizzard.j')],path.dirname(w2l));
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
const growStart=source.indexOf('function tkz_EatTreeGrow takes');
const growEnd=source.indexOf('function tkz_forage_tree_settle_ex takes',growStart);
assert(growStart>=0&&growEnd>growStart);
let grow=source.slice(growStart,growEnd);
const first="call tkz_Grow(tkz_u,'o006',1,'o02M')";
const second="call tkz_Grow(tkz_u,'o006',1,'o03X')";
assert(grow.includes(first)&&grow.includes(second));
grow=grow.replace(first,first+"\ncall tkz_Grow(tkz_u,'o01I',1,'o02M')");
grow=grow.replace(second,second+"\ncall tkz_Grow(tkz_u,'o01I',1,'o03X')");
source=source.slice(0,growStart)+grow+source.slice(growEnd);
const catchStart=source.indexOf('function tkz_Capture_Dinosaurs_chances takes');
const catchEnd=source.indexOf('function tkz_catch_dinosaur takes',catchStart);
assert(catchStart>=0&&catchEnd>catchStart);
let capture=source.slice(catchStart,catchEnd);
const rescue='call MakeUnitRescuableToForceBJ(GetSpellTargetUnit(),true,GetForceOfPlayer(GetTriggerPlayer()))';
assert.equal(capture.split(rescue).length,3,'expected two successful capture paths');
const helper=`function JPX_CaughtStegoTree takes unit u,integer species returns nothing
if(species=='o01I' and u!=null and GetUnitAbilityLevel(u,'Aeat')==0)then
call UnitAddAbility(u,'Aeat')
call UnitMakeAbilityPermanent(u,true,'Aeat')
endif
endfunction
`;
capture=capture.replaceAll(rescue,rescue+'\ncall JPX_CaughtStegoTree(GetSpellTargetUnit(),tkz_id)');
source=source.slice(0,catchStart)+helper+capture+source.slice(catchEnd);
assert.equal((source.match(/call JPX_CaughtStegoTree\(GetSpellTargetUnit\(\),tkz_id\)/g)||[]).length,2);
assert(source.includes("call tkz_Capture_Dinosaurs_chances('o01I',100,100,100,100,100)"));
assert(source.includes("call tkz_Grow(tkz_u,'o01I',1,'o02M')"));
assert(source.includes("call tkz_Grow(tkz_u,'o01I',1,'o03X')"));
fs.writeFileSync(local('patched.j'),source);
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')],root);
assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')],root);
assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(map,local('candidate.w3x'));
run(w2l,['putfile',local('candidate.w3x'),'war3map.j',local('patched.j'),local('put.log')],path.dirname(w2l));
run(w2l,['mpqget',local('candidate.w3x'),'war3map.j',local('readback.j')],path.dirname(w2l));
assert.equal(sha(local('patched.j')),sha(local('readback.j')));
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,local('candidate.w3x')],root);
assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){
 const entry=line.match(/^DIFF\s+(\S+)/)?.[1];
 if(entry)assert(['war3map.j','(attributes)'].includes(entry),line);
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
const report={before,after,applied:process.argv.includes('--apply'),species:{normal:'o006',wild:'o01I'},wildArmorPreserved:1,grantEatTreeOnSuccessfulCapture:true,growthBranchesAdded:['o02M','o03X'],introducedBy:'cc83f0b (2026-11-08) added o01I to capture list; original unit already had 1 armor and no Aeat',syntax:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
