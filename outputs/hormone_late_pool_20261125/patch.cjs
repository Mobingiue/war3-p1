const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);assert.equal(before,sha(release),'map copies differ');
run(w2l,['mpqget',map,'war3map.j',local('current.j')],path.dirname(w2l));
run(w2l,['mpqget',map,'scripts\\blizzard.j',local('blizzard.j')],path.dirname(w2l));
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
function once(a,b){assert.equal(source.split(a).length-1,1,`expected once: ${a}`);source=source.replace(a,b)}
// LastUse is written before the first wave and remains the use time for all
// twelve waves. The time check therefore cannot switch pools mid-use.
const top='JPX_HormUses[p]>3 or JPX_HormLastUse[p]>=1800.0';
once('call JPX_SpawnWaveAt(p,JPX_HormTarget[p],JPX_HormUses[p]>3,cnt)',`call JPX_SpawnWaveAt(p,JPX_HormTarget[p],${top},cnt)`);
once('if JPX_HormUses[p]>3 then\n        call DisplayTimedTextToForce(GetPlayersAll(),10.0,"|cffffcc00[恐龙激素]|r 激素浓度异常升高，顶级掠食者被彻底激怒了……")',`if ${top} then\n        call DisplayTimedTextToForce(GetPlayersAll(),10.0,"|cffffcc00[恐龙激素]|r 激素浓度异常升高，顶级掠食者被彻底激怒了……")`);
assert(source.includes('if JPX_HormUses[p]<=3 then\n        set cnt=15'),'spawn counts must stay unchanged');
assert.equal((source.match(/JPX_HormLastUse\[p\]>=1800\.0/g)||[]).length,2);
fs.writeFileSync(local('patched.j'),source);
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(map,local('candidate.w3x'));
run(w2l,['putfile',local('candidate.w3x'),'war3map.j',local('patched.j'),local('put.log')],path.dirname(w2l));
run(w2l,['mpqget',local('candidate.w3x'),'war3map.j',local('readback.j')],path.dirname(w2l));assert.equal(sha(local('patched.j')),sha(local('readback.j')));
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,local('candidate.w3x')]);assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){const entry=line.match(/^DIFF\s+(\S+)/)?.[1];if(entry)assert(['war3map.j','(attributes)'].includes(entry),line)}
const after=sha(local('candidate.w3x'));
if(process.argv.includes('--apply')){assert.equal(before,sha(map));assert.equal(before,sha(release));fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(after,sha(map));assert.equal(after,sha(release))}
const report={before,after,applied:process.argv.includes('--apply'),thresholdSeconds:1800,advancedPoolAfterThirdUse:true,advancedPoolFromFirstWaveWhenUsedAtOrAfter30Minutes:true,spawnCountUnchanged:true,allWavesUseSamePool:true,check:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
