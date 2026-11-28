const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const baseline=JSON.parse(fs.readFileSync(f('baseline.json'))),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
for(const m of baseline.maps)assert.equal(hash(m),baseline.sha256);
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const behavior=run(process.execPath,[f('verify.cjs')]);
const gate=p=>{const out=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),p,f('current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(out),out);return out;};gate(f('war3map.j'));
// Use a private texture path for the new Diplodocus, leaving the old brachiosaur assets intact.
const long=Buffer.from(fs.readFileSync(path.join(root,'模型和特效/食草长颈龙-恐龙/Diplodocus.mdx')));let textures=0;
for(let p=4;p<long.length;){const tag=long.toString('ascii',p,p+4),size=long.readUInt32LE(p+4);if(tag==='TEXS')for(let q=p+8;q<p+8+size;q+=268){const end=long.indexOf(0,q+4),name=long.toString('utf8',q+4,end);if(name==='Diplodocus.blp'){long.fill(0,q+4,q+264);long.write('Aquatic\\Diplodocus.blp',q+4,'utf8');textures++;}}p+=8+size;}assert.equal(textures,1);
fs.writeFileSync(f('assets/Diplodocus.mdx'),long);fs.copyFileSync(path.join(root,'模型和特效/食草长颈龙-恐龙/Diplodocus.blp'),f('assets/Diplodocus.blp'));
const imports=[
 {entry:'models\\green_SJL.mdx',file:f('assets/models__green_SJL.mdx')},
 {entry:'z_tt_se_qq_qun_941442872_sem_she_jing_long_3_tt1.blp',file:f('assets/z_tt_se_qq_qun_941442872_sem_she_jing_long_3_tt1.blp')},
 {entry:'icons\\d_sjl.blp',file:f('assets/icons__d_sjl.blp')},
 {entry:'Aquatic\\Diplodocus.mdx',file:f('assets/Diplodocus.mdx')},
 {entry:'Aquatic\\Diplodocus.blp',file:f('assets/Diplodocus.blp')}
];
const entries=['war3map.j','war3map.w3u','war3map.w3a','war3map.w3t'].map(entry=>({entry,file:f(entry)})).concat(imports);
const candidate=f('candidate.w3x');fs.copyFileSync(baseline.maps[0],candidate);
for(let i=0;i<entries.length;i++){const {entry,file}=entries[i];run(w,['putfile',candidate,entry,file,f('put_'+i+'.log')],path.dirname(w));const read=f('readback_'+i);run(w,['mpqget',candidate,entry,read],path.dirname(w));assert.equal(hash(read),hash(file),entry);}
const jass=gate(f('readback_0'));
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),baseline.maps[0],candidate]);
const expected=new Set([...entries.map(e=>e.entry.toLowerCase()),'(attributes)','(listfile)']);
for(const l of diff.split(/\r?\n/))if(/^(DIFF|ADDED|ADD|REMOVED|REMOVE)\t/.test(l)){assert(!/^REMOVE/.test(l),l);assert(expected.has(l.split('\t')[1].toLowerCase()),l);}
assert(/removed=0/.test(diff),diff);
const b=fs.readFileSync(candidate);assert.equal(b.toString('ascii',0,4),'HM3W');assert.equal(b.toString('ascii',512,516),'MPQ\x1a');
for(const m of baseline.maps)assert.equal(hash(m),baseline.sha256);
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:baseline.sha256,after:hash(candidate),jass,archiveDiff:diff,entries:entries.map(e=>({entry:e.entry,sha256:hash(e.file)})),inGameTested:false},null,2));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,behavior,modelIssueResolved:false,modelResourceAudit:'model_audit.json',inGameTested:false},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: script, object inheritance, spatial points and archive readback verified. Model clipping investigation remains open.\n');
fs.copyFileSync(path.join(root,'outputs/cooked_meat_hotkey_20261128/deploy.ps1'),f('deploy.ps1'));
console.log(behavior,jass,diff);
