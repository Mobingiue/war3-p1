const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const obj=require('../aizen_yuri_jobs_20261202/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before);
for(const [entry,name] of [['war3map.j','effect_before.j'],['war3map.w3a','effect_before.w3a']])run(w2l,['mpqget',work,entry,here(name)]);
const parsed=obj.load(here('effect_before.w3a'),8);assert(parsed.exact);
const all=parsed.model.custom;
const get=id=>{const x=all.find(x=>x.newId===id);assert(x,id);return x};
const a0ge=get('A0GE'),a0zv=get('A0ZV'),a0zu=get('A0ZU');
assert.equal(a0ge.oldId,'AIat');assert.equal(a0ge.mods.find(m=>m.id==='aite').value,0);
assert.equal(a0zv.oldId,'AIl1');assert(!a0zv.mods.some(m=>m.id==='aite'));
assert.equal(a0zu.oldId,'Arel');assert(!a0zu.mods.some(m=>m.id==='aite'));
const changes=[];
for(let group=0;group<4;group++)for(let step=1;step<=6;step++){
 const id='A8'+(group*6+step-1).toString(36).toUpperCase().padStart(2,'0'),x=get(id);
 const value=x.mods.find(m=>m.id===['Isx1','Iatt','Ilif','Ihpr'][group]&&m.level===1)?.value;
 assert(value!==undefined,id);
 if(group===1){x.mods.find(m=>m.id==='aite').value=0;changes.push({id,group:'attack',value,itemFlag:0})}
 if(group===2||group===3){x.mods=x.mods.filter(m=>m.id!=='aite');changes.push({id,group:group===2?'life':'regen',value,itemFlag:'inherited'})}
}
assert.equal(changes.length,18);fs.writeFileSync(here('effect_patched.w3a'),obj.serialize(parsed.model));assert(obj.load(here('effect_patched.w3a'),8).exact);
let j=fs.readFileSync(here('effect_before.j'),'utf8');
const replaceOnce=(from,to)=>{assert.equal(j.split(from).length,2,from.slice(0,80));j=j.replace(from,to)};
replaceOnce("if(tkz_Z75=='I02L')then\nset JPX_DarkMoonUntil=TimerGetElapsed(krm_gametimer)+35.0\nendif","if(tkz_Z75=='I02L')then\nset JPX_DarkMoonUntil=TimerGetElapsed(krm_gametimer)+35.0\ncall ForForce(tkz_Nocturnal_creatures_force,function tkz_Nocturnal_creatures_ability_action)\nendif");
replaceOnce('function tkz_unit_spell_effect_action takes nothing returns nothing\nlocal integer tkz_z15','function tkz_unit_spell_effect_action takes nothing returns nothing\nlocal integer tkz_z15');
replaceOnce('local group tkz_group\nif(GetSpellAbilityId()==\'Afws\')then',"local group tkz_group\nif(GetSpellAbilityId()=='A04D')then\nset JPX_DarkMoonUntil=TimerGetElapsed(krm_gametimer)+35.0\ncall ForForce(tkz_Nocturnal_creatures_force,function tkz_Nocturnal_creatures_ability_action)\nendif\nif(GetSpellAbilityId()=='Afws')then");
assert(j.includes('local integer step=level'));fs.writeFileSync(here('effect_patched.j'),j);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('effect_patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('effect_patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('effect_candidate.w3x');fs.copyFileSync(work,candidate);
for(const [entry,name] of [['war3map.j','effect_patched.j'],['war3map.w3a','effect_patched.w3a']]){run(w2l,['putfile',candidate,entry,here(name),here('put.log')]);const back=here('effect_readback_'+name);run(w2l,['mpqget',candidate,entry,back]);assert.equal(sha(back),sha(here(name)),entry);fs.unlinkSync(back)}
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff));for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','war3map.w3a','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,changedAbilityFlags:changes,moonShardItemEventImmediate:true,moonShardSpellEventImmediate:true,hourlyLevelsKept:true,midnightAttackAbility:'A80B',midnightLifeAbility:'A80H',jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(here('effect_verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({after,applied,changedAbilities:changes.length,jass:report.jass,pjass:report.pjass,archiveDiff:report.archiveDiff},null,2));
