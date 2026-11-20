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
 const before=hash(map);assert.equal(before,'76386bd7c73151d950110e4cf131983a');assert.equal(hash(release),before);
 run(w2l,['mpqget',map,'war3mapMisc.txt',local('current.txt')]);
 const original=fs.readFileSync(local('current.txt'),'utf8');
 assert.equal(original.split('TradingIncLarge=50').length,2);
 assert(original.includes('TradingIncSmall=10'));
 const patched=original.replace('TradingIncLarge=50','TradingIncLarge=500');
 assert.equal(patched.replace('TradingIncLarge=500','TradingIncLarge=50'),original);
 fs.writeFileSync(local('patched.txt'),patched);
 fs.copyFileSync(map,local('candidate.w3x'));
 run(w2l,['putfile',local('candidate.w3x'),'war3mapMisc.txt',local('patched.txt'),local('putfile.log')]);
 run(w2l,['mpqget',local('candidate.w3x'),'war3mapMisc.txt',local('readback.txt')]);
 assert.equal(hash(local('readback.txt')),hash(local('patched.txt')));
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);
 console.log(diff);assert(/RESULT .* added=0 removed=0/.test(diff));
 for(const line of diff.split(/\r?\n/)){const m=line.match(/^DIFF\s+(\S+)/);if(m)assert(['war3mapMisc.txt','(attributes)'].includes(m[1]),line);}
 assert.equal(hash(map),before);assert.equal(hash(release),before);
 fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(hash(map),hash(release));
 const report={before,after:hash(map),TradingIncLarge:500,TradingIncSmall:10,archiveDiff:diff,inGameTested:false};
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
