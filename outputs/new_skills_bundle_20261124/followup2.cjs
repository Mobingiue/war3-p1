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
assert.equal(md5(map),md5(map2));
assert.equal(md5(map),'2eb549f9f7868dca7d3c3cde3dcfc04f');
for(const ext of ['j','w3u'])run(w2l,['mpqget',map,'war3map.'+ext,here('followup2_current.'+ext)]);
let j=fs.readFileSync(here('followup2_current.j'),'utf8');
const oldJ=cp.execFileSync('git',['show','c5c7cde:outputs/new_skills_bundle_20261124/new_skills.j'],{cwd:root,encoding:'utf8'});
const newJ=fs.readFileSync(here('new_skills.j'),'utf8');
assert.equal(j.split(oldJ).length-1,1,'old skill block');
j=j.replace(oldJ,newJ);
const beetle=fs.readFileSync(here('beetle_summon.j'),'utf8');
const start=j.indexOf('function JPX_BeetleSummon takes unit b returns boolean');
const end=j.indexOf('endfunction',start)+11;
assert(start>=0&&end>start);
j=j.slice(0,start)+beetle.trimEnd()+j.slice(end);
fs.writeFileSync(here('followup2_patched.j'),j);
const u=obj.load(here('followup2_current.w3u'),0);assert(u.exact);
const visual=u.model.custom.find(x=>x.newId==='o3QW');assert(visual);
const scale=visual.mods.find(m=>m.id==='usca');assert(scale&&scale.value===0.75);scale.value=0.375;
const bytes=obj.serialize(u.model);assert(obj.serialize(obj.parse(bytes,0)).equals(bytes));
fs.writeFileSync(here('followup2_patched.w3u'),bytes);
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const syntax=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('followup2_patched.j'),path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j')]);
assert(syntax.includes('RESULT errors=0'),syntax);
const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j'),here('followup2_patched.j')]);
fs.copyFileSync(map,here('followup2_candidate.w3x'));
for(const ext of ['j','w3u']){
 run(w2l,['putfile',here('followup2_candidate.w3x'),'war3map.'+ext,here('followup2_patched.'+ext),here('followup2_'+ext+'.put.log')]);
 run(w2l,['mpqget',here('followup2_candidate.w3x'),'war3map.'+ext,here('followup2_readback.'+ext)]);
 assert.equal(md5(here('followup2_patched.'+ext)),md5(here('followup2_readback.'+ext)));
}
const luaCompare='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const diff=run(luaCompare,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,here('followup2_candidate.w3x')]);
assert(/RESULT entries=328 content_diffs=3 added=0 removed=0/.test(diff),diff);
assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3u']);
const report={before:md5(map),after:md5(here('followup2_candidate.w3x')),syntax:syntax.trim(),pjass:pjass.trim(),diff:diff.trim(),installed:false};
if(process.argv.includes('--apply')){
 assert.equal(md5(map),'2eb549f9f7868dca7d3c3cde3dcfc04f');
 assert.equal(md5(map2),'2eb549f9f7868dca7d3c3cde3dcfc04f');
 for(const p of [map,map2]){fs.copyFileSync(here('followup2_candidate.w3x'),p);assert.equal(md5(p),report.after)}
 report.installed=true;
}
fs.writeFileSync(here('followup2_verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
