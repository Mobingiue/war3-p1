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
const replaceOnce=(oldText,newText)=>{
  assert(source.includes(oldText),`missing ${oldText.slice(0,70)}`);
  assert.equal(source.split(oldText).length,2,`duplicate ${oldText.slice(0,70)}`);
  source=source.replace(oldText,newText);
};
replaceOnce(`function JPX_job_limit takes integer id returns integer
if(id==0 and GetPlayerName(Player(0))=="Mobingiue")then
return 99
endif
return 1
endfunction
`,'');
replaceOnce(`if(JPX_job_limit(id)==99)then
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40时间和模式选完后有 5 秒按 Tab 重随职业，本局可重随 99 次。|r")
else
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40时间和模式选完后有 5 秒按 Tab 重随职业，默认 1 次。|r")
endif`,`call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40时间和模式选完后有 5 秒按 Tab 重随职业，默认 1 次。|r")`);
replaceOnce('JPX_job_roll_count[id]<JPX_job_limit(id)','JPX_job_roll_count[id]<1');
replaceOnce(`if(JPX_job_roll_count[id]>=JPX_job_limit(id))then
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40职业重随机次数已用完。|r")
else
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40剩余重随次数："+I2S(JPX_job_limit(id)-JPX_job_roll_count[id])+"。|r")
endif`,`call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40职业重随机次数已用完。|r")`);
assert(!source.includes('JPX_job_limit'));
assert(!source.includes('本局可重随 99 次'));
assert(source.includes('function JPX_job_test_command takes player p,string raw returns nothing'));
assert(source.includes('JPX_job_roll_count[id]<1'));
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
const report={before,after,applied:process.argv.includes('--apply'),defaultRerollsPerPlayer:1,removedNamePrivilege:'Mobingiue',selectionWindowSeconds:5,testJobCommandPreserved:true,syntax:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
