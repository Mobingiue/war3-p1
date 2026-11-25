const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict'),obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x'),w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe'),gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=hash(work);assert.equal(before,'1b18b1b3f70a90635c5c48c77e6b4646fcd52733e5681c0a3868df98a114c66f');assert.equal(hash(release),before);
for(const entry of ['war3map.j','war3map.w3a','scripts\\blizzard.j'])run(w2l,['mpqget',work,entry,local(entry.includes('blizzard')?'blizzard.j':'current.'+entry.split('.').at(-1))],path.dirname(w2l));
const loaded=obj.load(local('current.w3a'));assert(loaded.exact);
const marker=loaded.model.custom.find(x=>x.newId==='AGEB');assert(marker);
for(const [field,old] of [['abpx',3],['abpy',0]]){const mod=marker.mods.find(x=>x.id===field&&x.level===0);assert.equal(mod?.value,old);mod.value=-11}
fs.writeFileSync(local('patched.w3a'),obj.serialize(loaded.model));assert(obj.load(local('patched.w3a')).exact);
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
const old='if(u==null)or(GetOwningPlayer(u)!=GetOwningPlayer(caster))or(IsUnitType(u,UNIT_TYPE_STRUCTURE))or((JPX_BagIdx(JPX_TID(GetUnitTypeId(u)))<0)and(GetUnitRace(u)!=RACE_ORC))then';
const next='if(u==null)or(GetOwningPlayer(u)!=GetOwningPlayer(caster))or(IsUnitType(u,UNIT_TYPE_STRUCTURE))or((JPX_BagIdx(JPX_TID(GetUnitTypeId(u)))<0)and(GetUnitRace(u)!=RACE_ORC)and(GetUnitAbilityLevel(u,\'A008\')==0)and(GetUnitAbilityLevel(u,\'A0DK\')==0)and(GetUnitAbilityLevel(u,\'A0DL\')==0)and(GetUnitAbilityLevel(u,\'A0DM\')==0)and(GetUnitAbilityLevel(u,\'A0DP\')==0)and(GetUnitAbilityLevel(u,\'Aeat\')==0))then';
assert.equal(source.split(old).length-1,1);source=source.replace(old,next);
fs.writeFileSync(local('patched.j'),source);
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(work,local('candidate.w3x'));
for(const [entry,file] of [['war3map.j','patched.j'],['war3map.w3a','patched.w3a']]){run(w2l,['putfile',local('candidate.w3x'),entry,local(file),local(file+'.log')],path.dirname(w2l));run(w2l,['mpqget',local('candidate.w3x'),entry,local(file+'.readback')],path.dirname(w2l));assert.equal(hash(local(file)),hash(local(file+'.readback')))}
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),work,local('candidate.w3x')]);assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){const entry=line.match(/^DIFF\s+(\S+)/)?.[1];if(entry)assert(['war3map.j','war3map.w3a','(attributes)'].includes(entry),line)}
const after=hash(local('candidate.w3x'));
if(process.argv.includes('--apply')){assert.equal(hash(work),before);assert.equal(hash(release),before);fs.copyFileSync(local('candidate.w3x'),work);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(hash(work),after);assert.equal(hash(release),after)}
const report={before,after,applied:process.argv.includes('--apply'),pendingBuffIcon:'BGEN',pendingAbilityHiddenPosition:[-11,-11],smallAnimalEligibility:['A008','A0DK','A0DL','A0DM','A0DP','Aeat'],check:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
