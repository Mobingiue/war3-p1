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
 const before=hash(map);assert.equal(before,'e118fa32797765bb9657998a4b4b4569');assert.equal(hash(release),before);
 run(w2l,['mpqget',map,'war3map.j',local('current.j')]);
 run(w2l,['mpqget',map,'scripts\\blizzard.j',local('blizzard.j')]);
 const original=fs.readFileSync(local('current.j'),'utf8');
 const fn=original.match(/^function tkz_shelter_taunt_cast takes[\s\S]*?^endfunction/m);assert(fn);
 const effect=fn[0].match(/if count>0 then\ncall DestroyEffect\(AddSpecialEffectTarget\([^\n]+\nendif\n/);assert(effect);
 const replacement=fn[0].replace(effect[0],'');
 assert(!replacement.includes('AddSpecialEffect'));
 const patched=original.replace(fn[0],replacement);
 assert.equal(patched.length,original.length-effect[0].length);
 fs.writeFileSync(local('patched.j'),patched);
 const checks=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);
 console.log(checks);assert(checks.includes('RESULT errors=0 warnings=2'));
 const classic='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
 console.log(run(classic+'/pjass/pjass-classic.exe',[classic+'/jass/24/common.j',local('blizzard.j'),local('patched.j')]));
 fs.copyFileSync(map,local('candidate.w3x'));
 run(w2l,['putfile',local('candidate.w3x'),'war3map.j',local('patched.j'),local('putfile.log')]);
 run(w2l,['mpqget',local('candidate.w3x'),'war3map.j',local('readback.j')]);
 assert.equal(hash(local('readback.j')),hash(local('patched.j')));
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);
 console.log(diff);assert(/RESULT .* added=0 removed=0/.test(diff));
 for(const line of diff.split(/\r?\n/)){const m=line.match(/^DIFF\s+(\S+)/);if(m)assert(['war3map.j','(attributes)'].includes(m[1]),line);}
 assert.equal(hash(map),before);assert.equal(hash(release),before);
 fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(hash(map),hash(release));
 const report={before,after:hash(map),changedFunction:'tkz_shelter_taunt_cast',removed:'visual effect only',archiveDiff:diff,inGameTested:false};
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
