const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');

const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run=(p,a)=>cp.execFileSync(p,a,{cwd:path.dirname(w2l),encoding:'utf8'});
const apply=process.argv.includes('--apply');
fs.mkdirSync(lock);
try {
 const before=md5(map);assert.equal(before,'1a18b2dee2e9620d44cac9ede89fdc11');assert.equal(md5(release),before);
 for(const [entry,file]of [['war3map.j','current.j'],['scripts\\blizzard.j','blizzard.j']])run(w2l,['mpqget',map,entry,local(file)]);
 const original=fs.readFileSync(local('current.j'),'utf8');
 const from='set tkz_Difficulty[9]=DialogAddButtonBJ(udg_DiffChoose,"无生")';
 const to='set tkz_Difficulty[9]=DialogAddButtonBJ(udg_DiffChoose,"无生（实验难度，无人生还）")';
 assert.equal(original.split(from).length,2);
 const patched=original.replace(from,to);
 assert.equal(patched.replace(to,from),original);
 fs.writeFileSync(local('patched.j'),patched);
 const behavior={onlyDifficultyButtonLabelChanged:true,label:'无生（实验难度，无人生还）'};
 const syntax=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);console.log(syntax);assert(syntax.includes('RESULT errors=0'));
 const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
 const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',local('blizzard.j'),local('patched.j')]);console.log(pjass);
 fs.copyFileSync(map,local('candidate.w3x'));
 for(const [entry,file]of [['war3map.j','patched.j']]){run(w2l,['putfile',local('candidate.w3x'),entry,local(file),local(file+'.put.log')]);run(w2l,['mpqget',local('candidate.w3x'),entry,local('readback.'+file)]);assert.equal(md5(local(file)),md5(local('readback.'+file)));}
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);console.log(diff);assert(/RESULT .* added=0 removed=0/.test(diff));
 const entries=[];for(const l of diff.split(/\r?\n/)){const m=l.match(/^DIFF\s+(\S+)/);if(m){entries.push(m[1]);assert(['war3map.j','(attributes)'].includes(m[1]),l);}}
 assert(entries.includes('war3map.j'));
 assert.equal(md5(map),before);assert.equal(md5(release),before);
 const report={before,after:md5(local('candidate.w3x')),installed:apply,behavior,syntax,pjass,archiveDiff:diff,inGameTested:false};
 if(apply){fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(md5(map),report.after);assert.equal(md5(release),report.after);}
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
