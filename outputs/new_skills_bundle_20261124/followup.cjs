const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert/strict');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..');
const here=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const map2=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
const clone=x=>({oldId:x.oldId,newId:x.newId,mods:x.mods.map(m=>({...m,levelRaw:m.levelRaw?Buffer.from(m.levelRaw):null}))});
const mod=(x,id,value,level=0,type=typeof value==='string'?3:Number.isInteger(value)?0:2)=>{
 let m=x.mods.find(v=>v.id===id&&v.level===level);
 if(!m){m={id,type,level,levelRaw:x.mods[0]?.levelRaw?Buffer.alloc(8):null,value};if(m.levelRaw)m.levelRaw.writeInt32LE(level,0);x.mods.push(m)}
 m.type=type;m.value=type===3?utf(value):value;
};
assert.equal(md5(map),md5(map2));
assert.equal(md5(map),'b310341a0de2c6ca54220dc80b127226');
for(const ext of ['j','w3a','w3u'])run(w2l,['mpqget',map,'war3map.'+ext,here('followup_current.'+ext)]);
let j=fs.readFileSync(here('followup_current.j'),'utf8');
const oldJ=cp.execFileSync('git',['show','8d090ad:outputs/new_skills_bundle_20261124/new_skills.j'],{cwd:root,encoding:'utf8'});
const newJ=fs.readFileSync(here('new_skills.j'),'utf8');
assert.equal(j.split(oldJ).length-1,1,'old skill block');
j=j.replace(oldJ,newJ);
fs.writeFileSync(here('followup_patched.j'),j);
const a=obj.load(here('followup_current.w3a'),8);
const u=obj.load(here('followup_current.w3u'),0);
assert(a.exact&&u.exact);
const skin=a.model.custom.find(x=>x.newId==='A3TC');assert(skin);
mod(skin,'areq','',1);mod(skin,'aite',1,0,0);mod(skin,'aart','',0);mod(skin,'atp1','',1);mod(skin,'aub1','',1);
const marker=u.model.custom.find(x=>x.newId==='o3LP');assert(marker);
const q=clone(marker);q.newId='o3QW';
mod(q,'unam','大地震颤',0);mod(q,'umdl','war3mapImported\\JPXShockWave.mdx',0);mod(q,'usca',0.75,0,1);
u.model.custom.push(q);
const wave=clone(marker);wave.newId='o3SW';
mod(wave,'unam','腾跃冲击波',0);mod(wave,'umdl','Abilities\\Spells\\Orc\\Shockwave\\ShockwaveMissile.mdl',0);mod(wave,'usca',1.0,0,1);
u.model.custom.push(wave);
for(const [ext,m] of [['w3a',a.model],['w3u',u.model]]){
 const b=obj.serialize(m);assert(obj.serialize(obj.parse(b,ext==='w3a'?8:0)).equals(b));fs.writeFileSync(here('followup_patched.'+ext),b);
}
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const syntax=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('followup_patched.j'),path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j')]);
assert(syntax.includes('RESULT errors=0'),syntax);
const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j'),here('followup_patched.j')]);
fs.copyFileSync(map,here('followup_candidate.w3x'));
for(const ext of ['j','w3a','w3u']){
 run(w2l,['putfile',here('followup_candidate.w3x'),'war3map.'+ext,here('followup_patched.'+ext),here('followup_'+ext+'.put.log')]);
 run(w2l,['mpqget',here('followup_candidate.w3x'),'war3map.'+ext,here('followup_readback.'+ext)]);
 assert.equal(md5(here('followup_patched.'+ext)),md5(here('followup_readback.'+ext)));
}
const luaCompare='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const diff=run(luaCompare,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,here('followup_candidate.w3x')]);
assert(/RESULT entries=328 content_diffs=4 added=0 removed=0/.test(diff),diff);
assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a','war3map.w3u']);
const report={before:md5(map),after:md5(here('followup_candidate.w3x')),syntax:syntax.trim(),pjass:pjass.trim(),diff:diff.trim(),installed:false};
if(process.argv.includes('--apply')){
 assert.equal(md5(map),'b310341a0de2c6ca54220dc80b127226');
 assert.equal(md5(map2),'b310341a0de2c6ca54220dc80b127226');
 for(const p of [map,map2]){fs.copyFileSync(here('followup_candidate.w3x'),p);assert.equal(md5(p),report.after)}
 report.installed=true;
}
fs.writeFileSync(here('followup_verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
