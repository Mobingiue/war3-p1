const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const utf=s=>Buffer.from(s,'utf8').toString('latin1');

fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'d9fed67332b26da53906db19c872cf02');assert.equal(md5(maps[1]),before);
 for(const ext of ['j','w3a','w3u'])run(w2l,['mpqget',maps[0],'war3map.'+ext,here('current.'+ext)]);
 let j=fs.readFileSync(here('current.j'),'utf8');
 const refund='GetUnitState(b,UNIT_STATE_MANA)+30.0';assert.equal(j.split(refund).length-1,1);j=j.replace(refund,'GetUnitState(b,UNIT_STATE_MANA)+10.0');
 const ai=/elseif t==7 then\n        if JPX_BossT1\[slot\]>=10\.0 then/;assert(ai.test(j));j=j.replace(ai,'elseif t==7 then\n        if JPX_BossT1[slot]>=2.0 then');
 fs.writeFileSync(here('patched.j'),j);
 const a=obj.load(here('current.w3a'),8),u=obj.load(here('current.w3u'),0);assert(a.exact&&u.exact);
 const find=(m,id)=>[...m.original,...m.custom].find(x=>x.newId===id);
 const beetle=find(a.model,'A1E4'),evade=find(a.model,'A06Z');assert(beetle&&beetle.oldId==='ANcl'&&evade&&evade.oldId==='ACes');
 const chance=evade.mods.find(m=>m.id==='Eev1'&&m.level===1);assert(chance&&Math.abs(chance.value-0.8)<0.000001);
 const mana=beetle.mods.find(m=>m.id==='amcs'&&m.level===1),cool=beetle.mods.find(m=>m.id==='acdn'&&m.level===1),tip=beetle.mods.find(m=>m.id==='aub1'&&m.level===1);
 assert(mana&&cool&&tip&&mana.value===30&&cool.value===10);mana.value=10;cool.value=2;
 tip.value=utf('甲虫从腐肉中苏醒。附近有可食用的尸体时，甲虫吞噬尸骸，唤出一只听命于它的同族；没有尸体时，呼唤便无从回应。');
 const affected=[];
 for(const id of ['oJZ0','oJZ9']){
  const unit=find(u.model,id),skill=unit?.mods.find(m=>m.id==='uabi');assert(unit&&skill&&skill.type===3&&skill.value.includes('A1B0,A1C0')&&!skill.value.includes('A06Z'));
  const prior=skill.value;skill.value+=',A06Z';affected.push({id,before:prior,after:skill.value});
 }
 for(const [ext,m] of [['w3a',a],['w3u',u]]){const bytes=obj.serialize(m.model);assert(obj.serialize(obj.parse(bytes,m.levelBytes)).equals(bytes));fs.writeFileSync(here('patched.'+ext),bytes);}
 fs.copyFileSync(maps[0],here('candidate.w3x'));
 for(const ext of ['j','w3a','w3u']){
  run(w2l,['putfile',here('candidate.w3x'),'war3map.'+ext,here('patched.'+ext),here('put-'+ext+'.log')]);
  run(w2l,['mpqget',here('candidate.w3x'),'war3map.'+ext,here('readback.'+ext)]);
  assert(fs.readFileSync(here('readback.'+ext)).equals(fs.readFileSync(here('patched.'+ext))));
 }
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],here('candidate.w3x')]);
 assert(/RESULT entries=304 .* added=0 removed=0/.test(diff));
 assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a','war3map.w3u']);
 const after=md5(here('candidate.w3x')),apply=process.argv.includes('--apply');
 if(apply)for(const p of maps){assert.equal(md5(p),before);fs.copyFileSync(here('candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,beetles:['oJZ7','oJZg'],beetleAbility:'A1E4',manaCost:10,cooldownSeconds:2,aiCastIntervalSeconds:2,failedCastRefund:10,windUnits:affected,windAbility:'A06Z',windEvasion:chance.value,readback:true,diff,inGameTested:false};
 fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
