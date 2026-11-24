const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const root=path.resolve(__dirname,'../..');
const dir=__dirname;
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const local=n=>path.join(dir,n);
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);
assert.equal(before,sha(release),'working and release maps differ');
for(const [entry,name] of [['war3map.j','current.j'],['war3map.w3a','current.w3a'],['scripts\\blizzard.j','blizzard.j']]){
  run(w2l,['mpqget',map,entry,local(name)],path.dirname(w2l));
}
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
const replaceOnce=(oldText,newText)=>{
  assert(source.includes(oldText),`missing ${oldText.slice(0,70)}`);
  assert.equal(source.split(oldText).length,2,`duplicate ${oldText.slice(0,70)}`);
  source=source.replace(oldText,newText);
};
replaceOnce('real array JPX_nine_distance\n','real array JPX_nine_distance\nreal array JPX_nine_hookReady\nreal array JPX_nine_pillarReady\n');
const runtime=fs.readFileSync(local('runtime.j'),'utf8').replace(/\r?\n/g,'\n');
replaceOnce('function JPX_NineSpell takes nothing returns nothing',runtime+'\nfunction JPX_NineSpell takes nothing returns nothing');
const spellStart=source.indexOf('function JPX_NineSpell takes nothing returns nothing');
const spellEnd=source.indexOf('endfunction',spellStart);
assert(spellStart>=0&&spellEnd>spellStart);
let spell=source.slice(spellStart,spellEnd);
spell=spell.replace('local timer t=null\n','local timer t=null\nlocal real now=TimerGetElapsed(krm_gametimer)\n');
const hook="elseif(aid=='A4J2' and JPX_job_choice[id]==149)then\nset g=CreateGroup()";
assert(spell.includes(hook));
spell=spell.replace(hook,`elseif(aid=='A4J2' and JPX_job_choice[id]==149)then
if(now<JPX_nine_hookReady[id])then
call SetUnitState(caster,UNIT_STATE_MANA,GetUnitState(caster,UNIT_STATE_MANA)+3.0)
call DisplayTextToPlayer(Player(id),0,0,"钩爪冷却剩余 "+I2S(R2I(JPX_nine_hookReady[id]-now+0.999))+" 秒。")
set caster=null
return
endif
set JPX_nine_hookReady[id]=now+10.0
set g=CreateGroup()`);
assert(spell.includes('call SetUnitPosition(caster,x,y)'));
spell=spell.replace('call SetUnitPosition(caster,x,y)','call JPX_NineStartDash(caster,x,y)');
const pillar="elseif(aid=='A4J3' and JPX_job_choice[id]==149)then\nset g=CreateGroup()";
assert(spell.includes(pillar));
spell=spell.replace(pillar,`elseif(aid=='A4J3' and JPX_job_choice[id]==149)then
if(now<JPX_nine_pillarReady[id])then
call SetUnitState(caster,UNIT_STATE_MANA,GetUnitState(caster,UNIT_STATE_MANA)+30.0)
call DisplayTextToPlayer(Player(id),0,0,"袭击桩柱冷却剩余 "+I2S(R2I(JPX_nine_pillarReady[id]-now+0.999))+" 秒。")
set caster=null
return
endif
set JPX_nine_pillarReady[id]=now+80.0
call JPX_NineRune(x,y)
set g=CreateGroup()`);
source=source.slice(0,spellStart)+spell+source.slice(spellEnd);
assert(source.includes('JPX_nine_hookReady[id]=now+10.0'));
assert(source.includes('JPX_nine_pillarReady[id]=now+80.0'));
assert(source.includes('call JPX_NineStartDash(caster,x,y)'));
assert(source.includes('call JPX_NineRune(x,y)'));
fs.writeFileSync(local('patched.j'),source);
const abilities=obj.load(local('current.w3a'),8);
assert(abilities.exact);
for(const id of ['A4J1','A4J2','A4J3','A4J4']){
  const a=abilities.model.custom.find(x=>x.newId===id);
  assert(a&&a.oldId==='ANcl',id);
  for(const field of ['Ncl1','Ncl4']){
    const m=a.mods.find(x=>x.id===field&&x.level===1);
    assert(m&&m.type===0&&m.value===0,`${id} ${field}`);
    m.type=2;
    m.value=0.0;
  }
  if(id==='A4J2'||id==='A4J3'){
    const icon=a.mods.find(x=>x.id==='aart');
    assert(icon&&icon.type===3);
    icon.value=id==='A4J2'?'ReplaceableTextures\\CommandButtons\\BTNGrapple.tga':'ReplaceableTextures\\CommandButtons\\BTNPillar.tga';
    const cool=a.mods.find(x=>x.id==='acdn'&&x.level===1);
    assert(cool&&cool.type===2&&cool.value===(id==='A4J2'?10:80));
  }
}
fs.writeFileSync(local('patched.w3a'),obj.serialize(abilities.model));
const reread=obj.load(local('patched.w3a'),8);
assert(reread.exact);
for(const id of ['A4J1','A4J2','A4J3','A4J4']){
  const a=reread.model.custom.find(x=>x.newId===id);
  for(const field of ['Ncl1','Ncl4'])assert.equal(a.mods.find(x=>x.id===field).type,2);
}
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')],root);
assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')],root);
assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(map,local('candidate.w3x'));
const entries=[
  ['war3map.j','patched.j'],['war3map.w3a','patched.w3a'],
  ['ReplaceableTextures\\CommandButtons\\BTNGrapple.tga','BTNGrapple.tga'],
  ['ReplaceableTextures\\CommandButtonsDisabled\\DISBTNGrapple.tga','DISBTNGrapple.tga'],
  ['ReplaceableTextures\\CommandButtons\\BTNPillar.tga','BTNPillar.tga'],
  ['ReplaceableTextures\\CommandButtonsDisabled\\DISBTNPillar.tga','DISBTNPillar.tga'],
  ['war3mapImported\\TrackerFlameRune.mdx','TrackerFlameRune.mdx'],
  ...Array.from({length:6},(_,i)=>{const name=`m48442_texture_${String(i+1).padStart(3,'0')}.blp`;return [name,name];})
];
for(const [entry,name] of entries){
  run(w2l,['putfile',local('candidate.w3x'),entry,local(name),local('put_'+name+'.log')],path.dirname(w2l));
  run(w2l,['mpqget',local('candidate.w3x'),entry,local('readback_'+name)],path.dirname(w2l));
  assert.equal(sha(local(name)),sha(local('readback_'+name)),entry);
}
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,local('candidate.w3x')],root);
assert(/RESULT .* removed=0/.test(diff),diff);
const allowed=new Set(['war3map.j','war3map.w3a','(attributes)','(listfile)']);
const imports=new Set(entries.slice(2).map(x=>x[0]));
for(const line of diff.split(/\r?\n/)){
  const changed=line.match(/^DIFF\s+(\S+)/)?.[1];
  const added=line.match(/^ADDED\s+(\S+)/)?.[1];
  if(changed)assert(allowed.has(changed),line);
  if(added)assert(imports.has(added),line);
}
const after=sha(local('candidate.w3x'));
if(process.argv.includes('--apply')){
  assert.equal(before,sha(map));
  assert.equal(before,sha(release));
  fs.copyFileSync(local('candidate.w3x'),map);
  fs.copyFileSync(local('candidate.w3x'),release);
  assert.equal(after,sha(map));
  assert.equal(after,sha(release));
}
const report={before,after,applied:process.argv.includes('--apply'),skills:{grapple:'A4J2',pillar:'A4J3'},cooldowns:{grapple:10,pillar:80},dashSeconds:0.4,runeModel:'war3mapImported\\TrackerFlameRune.mdx',readbackEntries:entries.map(x=>x[0]),syntax:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
