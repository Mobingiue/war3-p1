const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run=(p,a)=>cp.execFileSync(p,a,{cwd:path.dirname(w2l),encoding:'utf8'});
const apply=process.argv.includes('--apply');fs.mkdirSync(lock);
try{
 const before=md5(map);assert.equal(before,'0b4221ad6358791f54f259d5baf7158b');assert.equal(md5(release),before);
 for(const [entry,file]of [['war3map.j','current.j'],['scripts\\blizzard.j','blizzard.j']])run(w2l,['mpqget',map,entry,local(file)]);
 const original=fs.readFileSync(local('current.j'),'utf8'),patched=require('./transform.cjs')(original);fs.writeFileSync(local('patched.j'),patched);
 const strings=require('../map_select_string_fix_20261122/strings.cjs').scan(patched);assert(strings.every(x=>x.bytes<1024));
 const syntax=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);assert(syntax.includes('RESULT errors=0'),syntax);
 const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
 const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',local('blizzard.j'),local('patched.j')]);
 fs.copyFileSync(map,local('candidate.w3x'));
 run(w2l,['putfile',local('candidate.w3x'),'war3map.j',local('patched.j'),local('put.log')]);
 run(w2l,['mpqget',local('candidate.w3x'),'war3map.j',local('readback.j')]);assert.equal(md5(local('patched.j')),md5(local('readback.j')));
 const header=fs.readFileSync(local('candidate.w3x'));assert.equal(header.toString('ascii',0,4),'HM3W');assert(header.subarray(512,516).equals(Buffer.from([77,80,81,26])));
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);
 assert(/RESULT entries=304 .* added=0 removed=0/.test(diff));assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j']);
 assert.equal(md5(map),before);assert.equal(md5(release),before);
 const report={before,after:md5(local('candidate.w3x')),installed:apply,changes:{pilot:{oldItem:'I008',newItem:'I03P',count:3,planeAndEscapeFlowUnchanged:true},nuclearExpert:{addedResearch:'R00N',level:1,nuclearResearchPreserved:true},professionBlocksChanged:2},syntax,pjass,archiveDiff:diff,readbackVerified:true,maxStringLiteralBytes:Math.max(...strings.map(s=>s.bytes)),inGameTested:false};
 if(apply){fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(md5(map),report.after);assert.equal(md5(release),report.after);}
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
