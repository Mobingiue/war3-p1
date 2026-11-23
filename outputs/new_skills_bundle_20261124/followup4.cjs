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
const clone=x=>({oldId:x.oldId,newId:x.newId,mods:x.mods.map(m=>({...m,levelRaw:m.levelRaw?Buffer.from(m.levelRaw):null}))});
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
assert.equal(md5(map),md5(map2));
assert.equal(md5(map),'88e8e5d76b46509fa03817e30e2aa3a3');
for(const ext of ['j','w3a','w3u'])run(w2l,['mpqget',map,'war3map.'+ext,here('followup4_current.'+ext)]);
let j=fs.readFileSync(here('followup4_current.j'),'utf8');
function once(a,b){assert.equal(j.split(a).length-1,1,a);j=j.replace(a,b)}
once("if(GetUnitAbilityLevel(u,'A0SP')>0)or(GetUnitAbilityLevel(u,'A0SS')>0)then", "if(GetUnitAbilityLevel(u,'A0SP')>0)or(GetUnitAbilityLevel(u,'A0SS')>0)or(GetUnitAbilityLevel(u,'A3B4')>0)then");
once("or(GetUnitAbilityLevel(GetAttacker(),'A00N')>0)","or(GetUnitAbilityLevel(GetAttacker(),'A00N')>0)or(GetUnitAbilityLevel(GetAttacker(),'A3B4')>0)");
once("or(GetUnitAbilityLevel(GetKillingUnit(),'A00N')>0)","or(GetUnitAbilityLevel(GetKillingUnit(),'A00N')>0)or(GetUnitAbilityLevel(GetKillingUnit(),'A3B4')>0)");
fs.writeFileSync(here('followup4_patched.j'),j);
const a=obj.load(here('followup4_current.w3a'),8),u=obj.load(here('followup4_current.w3u'),0);
assert(a.exact&&u.exact);
assert(!a.model.custom.some(x=>x.newId==='A3B4'));
const inv=clone(a.model.custom.find(x=>x.newId==='A0SS'));assert(inv);
inv.newId='A3B4';
inv.mods.find(m=>m.id==='anam').value=utf('绝影背包');
assert.equal(inv.mods.find(m=>m.id==='inv1').value,4);
a.model.custom.push(inv);
for(const [id,prior] of [['oJXQ','A00N'],['j192','A0SQ'],['j193','A0SR'],['j194','A0SS']]){
 const x=u.model.custom.find(x=>x.newId===id);assert(x,id);
 const ability=x.mods.find(m=>m.id==='uabi');assert(ability&&ability.value.split(',').includes(prior),id);
 ability.value=ability.value.split(',').map(v=>v===prior?'A3B4':v).join(',');
}
for(const [ext,m] of [['w3a',a.model],['w3u',u.model]]){
 const b=obj.serialize(m);assert(obj.serialize(obj.parse(b,ext==='w3a'?8:0)).equals(b));fs.writeFileSync(here('followup4_patched.'+ext),b);
}
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const syntax=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('followup4_patched.j'),path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j')]);
assert(syntax.includes('RESULT errors=0'),syntax);
const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j'),here('followup4_patched.j')]);
fs.copyFileSync(map,here('followup4_candidate.w3x'));
for(const ext of ['j','w3a','w3u']){
 run(w2l,['putfile',here('followup4_candidate.w3x'),'war3map.'+ext,here('followup4_patched.'+ext),here('followup4_'+ext+'.put.log')]);
 run(w2l,['mpqget',here('followup4_candidate.w3x'),'war3map.'+ext,here('followup4_readback.'+ext)]);
 assert.equal(md5(here('followup4_patched.'+ext)),md5(here('followup4_readback.'+ext)));
}
const luaCompare='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const diff=run(luaCompare,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,here('followup4_candidate.w3x')]);
assert(/RESULT entries=328 content_diffs=4 added=0 removed=0/.test(diff),diff);
assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a','war3map.w3u']);
const report={before:md5(map),after:md5(here('followup4_candidate.w3x')),ability:'A3B4',inventorySlots:4,units:['oJXQ','j192','j193','j194'],syntax:syntax.trim(),pjass:pjass.trim(),diff:diff.trim(),installed:false};
if(process.argv.includes('--apply')){
 assert.equal(md5(map),'88e8e5d76b46509fa03817e30e2aa3a3');
 assert.equal(md5(map2),'88e8e5d76b46509fa03817e30e2aa3a3');
 for(const p of [map,map2]){fs.copyFileSync(here('followup4_candidate.w3x'),p);assert.equal(md5(p),report.after)}
 report.installed=true;
}
fs.writeFileSync(here('followup4_verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
