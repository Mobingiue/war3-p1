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
const mod=(x,id,value,level=0,type=typeof value==='string'?3:Number.isInteger(value)?0:2,data=0)=>{
 let m=x.mods.find(v=>v.id===id&&v.level===level);
 if(!m){m={id,type,level,levelRaw:(x.newId==='A3LW'||x.mods[0]?.levelRaw)?Buffer.alloc(8):null,value};if(m.levelRaw){m.levelRaw.writeInt32LE(level,0);m.levelRaw.writeInt32LE(data,4)}x.mods.push(m)}
 m.type=type;m.value=type===3?utf(value):value;
};
assert.equal(md5(map),md5(map2));
assert.equal(md5(map),'fb541f725b9ec8309a1fc7e36237ddfe');
for(const ext of ['j','w3a','w3u'])run(w2l,['mpqget',map,'war3map.'+ext,here('followup3_current.'+ext)]);
let j=fs.readFileSync(here('followup3_current.j'),'utf8');
const oldJ=cp.execFileSync('git',['show','ac3912f:outputs/new_skills_bundle_20261124/new_skills.j'],{cwd:root,encoding:'utf8'});
const newJ=fs.readFileSync(here('new_skills.j'),'utf8');
assert.equal(j.split(oldJ).length-1,1,'old skill block');
j=j.replace(oldJ,newJ);
fs.writeFileSync(here('followup3_patched.j'),j);
const a=obj.load(here('followup3_current.w3a'),8),u=obj.load(here('followup3_current.w3u'),0);
assert(a.exact&&u.exact);
const skin=a.model.custom.find(x=>x.newId==='A3TC');assert(skin);
for(let n=1;n<=3;n++){
 const m=skin.mods.find(v=>v.id==='Ssk'+n);assert(m&&m.level===1&&m.levelRaw);
 m.levelRaw.writeInt32LE(n,4);
}
assert(!a.model.custom.some(x=>x.newId==='A3LW'));
const wave={oldId:'AOsh',newId:'A3LW',mods:[]};
mod(wave,'anam','腾跃冲击波',0);mod(wave,'alev',1,0,0);mod(wave,'aher',0,0,0);
mod(wave,'aare',110,1,2);mod(wave,'aran',300,1,2);
mod(wave,'Osh1',3000,1,2,1);mod(wave,'Osh2',99999,1,2,2);
mod(wave,'Osh3',300,1,2,3);mod(wave,'Osh4',110,1,2,4);
mod(wave,'amsp',300,0,0);mod(wave,'amcs',0,1,0);mod(wave,'acdn',0,1,2);
mod(wave,'atar','air,ground,structure,enemies',1);mod(wave,'amat','Abilities\\Spells\\Orc\\Shockwave\\ShockwaveMissile.mdl',0);
mod(wave,'atp1','',1);mod(wave,'aub1','',1);mod(wave,'arac','',0);
a.model.custom.push(wave);
const caster=u.model.custom.find(x=>x.newId==='o3SW');assert(caster);
mod(caster,'uabi','Aloc,Avul,A3LW',0);mod(caster,'uaen',0,0,0);
mod(caster,'ucpt',0,0,1);mod(caster,'ucbs',0,0,1);
for(const [ext,m] of [['w3a',a.model],['w3u',u.model]]){
 const b=obj.serialize(m);assert(obj.serialize(obj.parse(b,ext==='w3a'?8:0)).equals(b));fs.writeFileSync(here('followup3_patched.'+ext),b);
}
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const syntax=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('followup3_patched.j'),path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j')]);
assert(syntax.includes('RESULT errors=0'),syntax);
const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j'),here('followup3_patched.j')]);
fs.copyFileSync(map,here('followup3_candidate.w3x'));
for(const ext of ['j','w3a','w3u']){
 run(w2l,['putfile',here('followup3_candidate.w3x'),'war3map.'+ext,here('followup3_patched.'+ext),here('followup3_'+ext+'.put.log')]);
 run(w2l,['mpqget',here('followup3_candidate.w3x'),'war3map.'+ext,here('followup3_readback.'+ext)]);
 assert.equal(md5(here('followup3_patched.'+ext)),md5(here('followup3_readback.'+ext)));
}
const luaCompare='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const diff=run(luaCompare,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,here('followup3_candidate.w3x')]);
assert(/RESULT entries=328 content_diffs=4 added=0 removed=0/.test(diff),diff);
assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a','war3map.w3u']);
const report={before:md5(map),after:md5(here('followup3_candidate.w3x')),syntax:syntax.trim(),pjass:pjass.trim(),diff:diff.trim(),installed:false};
if(process.argv.includes('--apply')){
 assert.equal(md5(map),'fb541f725b9ec8309a1fc7e36237ddfe');
 assert.equal(md5(map2),'fb541f725b9ec8309a1fc7e36237ddfe');
 for(const p of [map,map2]){fs.copyFileSync(here('followup3_candidate.w3x'),p);assert.equal(md5(p),report.after)}
 report.installed=true;
}
fs.writeFileSync(here('followup3_verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
