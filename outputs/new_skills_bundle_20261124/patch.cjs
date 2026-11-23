const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const assert=require('assert/strict');
const crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..');
const here=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const map2=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
const clone=x=>({oldId:x.oldId,newId:x.newId,mods:x.mods.map(m=>({...m,levelRaw:m.levelRaw?Buffer.from(m.levelRaw):null}))});
const a=obj.load(here('current.w3a'),8),u=obj.load(here('current.w3u'),0),q=obj.load(here('current.w3q'),8);
for(const v of [a,u,q])assert(v.exact);
const get=(model,id)=>{const x=[...model.original,...model.custom].find(o=>o.newId===id);assert(x,id);return x};
const mod=(x,id,value,level=0,type=typeof value==='string'?3:typeof value==='number'&&Number.isInteger(value)?0:2,data=0)=>{
 let m=x.mods.find(v=>v.id===id&&v.level===level);
 if(!m){m={id,type,level,levelRaw:(x.newId==='A3TC'||x.newId==='A3LW'||x.mods[0]?.levelRaw)?Buffer.alloc(8):null,value};if(m.levelRaw){m.levelRaw.writeInt32LE(level,0);m.levelRaw.writeInt32LE(data,4)}x.mods.push(m)}
 m.type=type;m.value=type===3?utf(value):value;
};
function newChannel(id,name,order,cooldown,art){
 const x=clone(get(a.model,'A1E4'));x.newId=id;
 mod(x,'anam',name,0);mod(x,'atp1',name,1);mod(x,'aub1','',1);
 mod(x,'acdn',cooldown,1,2);mod(x,'amcs',0,1,0);
 mod(x,'Ncl6',order,1);mod(x,'aart',art,0);
 mod(x,'aran',0,1,2);mod(x,'abpx',0,0,0);mod(x,'abpy',2,0,0);
 a.model.custom.push(x);
}
newChannel('A3BQ','大地震颤','berserk',20,'ReplaceableTextures\\CommandButtons\\BTNWarStomp.blp');
newChannel('A3WS','群风号令','defend',20,'ReplaceableTextures\\CommandButtons\\BTNWindWalkOn.blp');
newChannel('A3LP','腾跃','roar',10,'ReplaceableTextures\\CommandButtons\\BTNShockwave.blp');
const fr=clone(get(a.model,'A0GF'));fr.newId='A3FR';
mod(fr,'anam','领域恐惧',0);mod(fr,'aare',0,1,2);mod(fr,'atar','self',1);mod(fr,'abuf','B02R',1);
a.model.custom.push(fr);
const skin={oldId:'Assk',newId:'A3TC',mods:[]};
mod(skin,'anam','太极卸劲',0);mod(skin,'alev',1,0,0);mod(skin,'Ssk1',100,1,2,1);mod(skin,'Ssk2',50,1,2,2);mod(skin,'Ssk3',99999,1,2,3);
mod(skin,'areq','',1);mod(skin,'aite',1,0,0);mod(skin,'aart','',0);mod(skin,'atp1','',1);mod(skin,'aub1','',1);
a.model.custom.push(skin);
const nativeWave={oldId:'AOsh',newId:'A3LW',mods:[]};
mod(nativeWave,'anam','腾跃冲击波',0);mod(nativeWave,'alev',1,0,0);mod(nativeWave,'aher',0,0,0);
mod(nativeWave,'aare',110,1,2);mod(nativeWave,'aran',300,1,2);
mod(nativeWave,'Osh1',3000,1,2,1);mod(nativeWave,'Osh2',99999,1,2,2);
mod(nativeWave,'Osh3',300,1,2,3);mod(nativeWave,'Osh4',110,1,2,4);
mod(nativeWave,'amsp',300,0,0);mod(nativeWave,'amcs',0,1,0);mod(nativeWave,'acdn',0,1,2);
mod(nativeWave,'atar','air,ground,structure,enemies',1);
mod(nativeWave,'amat','Abilities\\Spells\\Orc\\Shockwave\\ShockwaveMissile.mdl',0);
mod(nativeWave,'atp1','',1);mod(nativeWave,'aub1','',1);mod(nativeWave,'arac','',0);
a.model.custom.push(nativeWave);
mod(get(a.model,'A1C0'),'aare',200,1,2);
mod(get(a.model,'A0GF'),'aare',300,1,2);
for(const [id,skill] of [['oJZ3','A3BQ'],['oJZc','A3BQ'],['oJZ0','A3WS'],['oJZ9','A3WS'],['oJZ5','A3LP'],['oJZe','A3LP']]){
 const x=get(u.model,id),abi=x.mods.find(m=>m.id==='uabi');assert(abi);abi.value+=','+skill;
}
for(const id of ['o02T','j492','j493','j494']){
 const x=get(u.model,id),abi=x.mods.find(m=>m.id==='uabi');assert(abi&&abi.value.includes('Aeat'),id);
 abi.value=abi.value.split(',').filter(v=>v!=='Aeat').join(',');
 mod(x,'uacq',300,0,2);
}
for(const id of ['oJZ3','oJZc'])mod(get(u.model,id),'utip','大地的怒吼使附近敌人陷入恐惧。',0);
mod(get(u.model,'oJZ0'),'utip','风神驾驭风暴，将靠近的敌人卷入狂风。',0);
const marker={oldId:'hfoo',newId:'o3LP',mods:[]};
mod(marker,'unam','腾跃落点',0);mod(marker,'umdl','war3mapImported\\JPXOrangeWarning.mdx',0);
mod(marker,'uabi','Aloc,Avul',0);mod(marker,'usca',1.4,0,1);mod(marker,'umvs',0,0,0);mod(marker,'ufoo',0,0,0);mod(marker,'ucol',0,0,2);
mod(marker,'uico','',0);u.model.custom.push(marker);
const quakeMarker=clone(marker);quakeMarker.newId='o3QW';
mod(quakeMarker,'unam','大地震颤',0);mod(quakeMarker,'umdl','war3mapImported\\JPXShockWave.mdx',0);
mod(quakeMarker,'usca',0.375,0,1);u.model.custom.push(quakeMarker);
const waveMarker=clone(marker);waveMarker.newId='o3SW';
mod(waveMarker,'unam','腾跃冲击波',0);mod(waveMarker,'umdl','Abilities\\Spells\\Orc\\Shockwave\\ShockwaveMissile.mdl',0);
mod(waveMarker,'usca',1.0,0,1);mod(waveMarker,'uabi','Aloc,Avul,A3LW',0);
mod(waveMarker,'uaen',0,0,0);mod(waveMarker,'ucpt',0,0,1);mod(waveMarker,'ucbs',0,0,1);
u.model.custom.push(waveMarker);
mod(get(u.model,'h02C'),'ures','R01Y,R01X,R01L,R01U,R01M,R02N,R1LF,R3TC',0);
const tech=clone(get(q.model,'R1LF'));tech.newId='R3TC';
mod(tech,'gnam','太极卸劲',1);mod(tech,'gtp1','太极卸劲',1);
mod(tech,'gub1','运劲化伤，单次受到的伤害不超过 50 点。',1);
mod(tech,'gef1','',0);mod(tech,'gar1','ReplaceableTextures\\CommandButtons\\BTNDefend.blp',1);
mod(tech,'greq','',1);mod(tech,'gtib',60,0,0);
mod(tech,'gbpx',1,0,0);mod(tech,'gbpy',1,0,0);q.model.custom.push(tech);
for(const [ext,m] of [['w3a',a.model],['w3u',u.model],['w3q',q.model]]){
 const b=obj.serialize(m);console.log('VERIFY_OBJECT',ext,b.length);fs.writeFileSync(here('patched.'+ext),b);assert(obj.serialize(obj.parse(b,ext==='w3u'?0:8)).equals(b));
}
let j=fs.readFileSync(here('current.j'),'utf8');
function once(oldText,newText){assert.equal(j.split(oldText).length-1,1,oldText.slice(0,100));j=j.replace(oldText,newText)}
once('set JPX_EggFinal=(GetRandomInt(1,100)<=20)','set JPX_EggFinal=false');
once('if IsUnitAliveBJ(u) then\n        set ok=(GetUnitAbilityLevel(u,\'A1C0\')>0) or (GetUnitAbilityLevel(u,\'A1D0\')>0)','if JPX_NewActive(u) then\n        set ok=(GetUnitAbilityLevel(u,\'A1C0\')>0) or (GetUnitAbilityLevel(u,\'A1D0\')>0)');
once('function JPX_FreezeCycle takes unit b, real now returns nothing\n    local integer id=GetHandleId(b)\n    local integer second=R2I(now)','function JPX_FreezeCycle takes unit b, real now returns nothing\n    local integer id=GetHandleId(b)\n    local integer second=R2I(now)\n    if not JPX_NewActive(b) then\n        return\n    endif');
once('GroupEnumUnitsInRangeOfLoc(g,loc,1500.0,JPX_filter)','GroupEnumUnitsInRangeOfLoc(g,loc,200.0,JPX_filter)');
once('return dx*dx+dy*dy<=2250000.0','return dx*dx+dy*dy<=40000.0');
once('    local boolean rexCasted=false','    local boolean rexCasted=false\n    local boolean newSkillCasted=false');
once('    // 主动技能：按各自技能CD下达施法命令，由引擎结算','    // New skills use their own cooldowns; the engine and cast event handle them.\n    if JPX_NewActive(b) then\n        if t==0 and now>=LoadReal(JPX_NewHash,20,GetHandleId(b)) then\n            set newSkillCasted=IssueImmediateOrder(b,"defend")\n            if newSkillCasted then\n                call SaveReal(JPX_NewHash,20,GetHandleId(b),now+20.0)\n            endif\n        elseif t==3 and now>=LoadReal(JPX_NewHash,21,GetHandleId(b)) then\n            set newSkillCasted=IssueImmediateOrder(b,"berserk")\n            if newSkillCasted then\n                call SaveReal(JPX_NewHash,21,GetHandleId(b),now+20.0)\n            endif\n        elseif t==5 and now>=LoadReal(JPX_NewHash,22,GetHandleId(b)) then\n            set newSkillCasted=IssueImmediateOrder(b,"roar")\n            if newSkillCasted then\n                call SaveReal(JPX_NewHash,22,GetHandleId(b),now+10.0)\n            endif\n        endif\n    endif\n    // 主动技能：按各自技能CD下达施法命令，由引擎结算');
once('    elseif t==3 then\n        if JPX_BossT1[slot]>=20.0 then','    elseif t==3 then\n        if not newSkillCasted and JPX_BossT1[slot]>=20.0 then');
once('    elseif t==5 then\n        if JPX_BossT1[slot]>=5.0 then','    elseif t==5 then\n        if not newSkillCasted and JPX_BossT1[slot]>=5.0 then');
once('        set JPX_FinalSpawned=true\n        set JPX_BossAura[slot]','        set JPX_FinalSpawned=true\n        call SetUnitPathing(b,false)\n        call GroupAddUnit(JPX_UnpathG,b)\n        set JPX_BossAura[slot]');
once('    call SetUnitPathing( GetAttackedUnitBJ(), false )','    call SetUnitPathing( GetAttackedUnitBJ(), false )\n    call GroupAddUnit(JPX_UnpathG,GetAttackedUnitBJ())');
once('UnitDamageTarget(caster,u,5000.0','UnitDamageTarget(caster,u,JPX_RexChargeDamage(caster)');
const rexHelper="function JPX_RexChargeDamage takes unit b returns real\n    if GetUnitTypeId(b)=='oJZa' then\n        return 10000.0\n    endif\n    return 5000.0\nendfunction\n\n";
once('function JPX_RexChargeStop takes timer tm returns nothing',rexHelper+'function JPX_RexChargeStop takes timer tm returns nothing');
const newJ=fs.readFileSync(here('new_skills.j'),'utf8');
once('function JPX_SkillCasterFilter takes nothing returns boolean',newJ+'\nfunction JPX_SkillCasterFilter takes nothing returns boolean');
const beetle=fs.readFileSync(here('beetle_summon.j'),'utf8');
const beetleStart=j.indexOf('function JPX_BeetleSummon takes unit b returns boolean');
const beetleEnd=j.indexOf('endfunction',beetleStart)+11;
assert(beetleStart>=0&&beetleEnd>beetleStart);
j=j.slice(0,beetleStart)+beetle.trimEnd()+j.slice(beetleEnd);
j=j.replace('globals\n','globals\nhashtable JPX_NewHash=InitHashtable()\ngroup JPX_UnpathG=CreateGroup()\ngroup JPX_DomainG=CreateGroup()\ngroup JPX_LeapRegistered=CreateGroup()\ntrigger JPX_NewSkillsTrig=null\ntrigger JPX_LeapDamageTrig=null\ntrigger JPX_TaijiDamageTrig=null\ngroup JPX_TaijiRegistered=CreateGroup()\n');
once('    call JPX_BossLoop(now)\nendfunction','    call JPX_BossLoop(now)\n    call JPX_NewSkillTick(now)\n    if JPX_Wusheng and not JPX_WushengStoryStarted and JPX_WushengFinalsClear() then\n        call JPX_WushengTryStory()\n    endif\nendfunction');
once('    set JPX_RexChargeTrig=CreateTrigger()','    set JPX_NewSkillsTrig=CreateTrigger()\n    call TriggerRegisterAnyUnitEventBJ(JPX_NewSkillsTrig,EVENT_PLAYER_UNIT_SPELL_EFFECT)\n    call TriggerAddAction(JPX_NewSkillsTrig,function JPX_SkillsCast)\n    set JPX_LeapDamageTrig=CreateTrigger()\n    call TriggerAddAction(JPX_LeapDamageTrig,function JPX_LeapDamaged)\n    set JPX_TaijiDamageTrig=CreateTrigger()\n    call TriggerAddAction(JPX_TaijiDamageTrig,function JPX_TaijiDamaged)\n    call TimerStart(CreateTimer(),0.1,true,function JPX_BoundsTick)\n    set JPX_RexChargeTrig=CreateTrigger()');
// Remove newly injected expository prompts; native story trigger messages remain.
j=j.replace(/call DisplayTimedTextToForce\(GetPlayersAll\(\),15\.0,"\|cff00ff00【无生撤离剧情】[^\n]+\n/g,'');
once('call DisplayTimedTextToForce(GetPlayersAll(),15.0,"全部终局之敌已被击败！正在开启一个原有胜利剧情，完成任务即可离开无生。")\n','');
once('call DisplayTimedTextToForce(GetPlayersAll(),8.0,"|cff00ff00【"+GetUnitName(d)+"】已被击败！|r 清除全部终局之敌后，将随机开启一个原有胜利剧情；也可乘飞机撤离。")','call DisplayTimedTextToForce(GetPlayersAll(),8.0,"【"+GetUnitName(d)+"】已被击败！")');
once('无生击败全部终局之敌后将随机开启胜利剧情，也可乘直升机撤离。','');
fs.writeFileSync(here('patched.j'),j);
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const syntax=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('patched.j'),path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j')]);
assert(syntax.includes('RESULT errors=0'),syntax);
const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',path.join(root,'outputs/rex_charge_edge_20261123/blizzard.j'),here('patched.j')]);
assert.equal(md5(map),md5(map2));
fs.copyFileSync(map,here('candidate.w3x'));
for(const ext of ['j','w3a','w3u','w3q']){
 run(w2l,['putfile',here('candidate.w3x'),'war3map.'+ext,here('patched.'+ext),here(ext+'.put.log')]);
 run(w2l,['mpqget',here('candidate.w3x'),'war3map.'+ext,here('readback.'+ext)]);
 assert.equal(md5(here('patched.'+ext)),md5(here('readback.'+ext)));
}
const modelFiles=[
 ['模型和特效/地面震荡波特效/shock wave.mdx','war3mapImported\\JPXShockWave.mdx'],
 ['模型和特效/橙色警告/A (758).mdx','war3mapImported\\JPXOrangeWarning.mdx']
];
for(const [source,dest] of modelFiles){
 const b=fs.readFileSync(path.join(root,source));
 const type=source.includes('地面')?'shock':'orange';
 const names=type==='shock'?Array.from({length:8},(_,i)=>'shock wave_'+i+'.blp'):[ 'UI\\Minimap\\ping4.blp','UI\\Minimap\\ping6.blp','Textures\\GenericGlow2c.blp','Textures\\Shadow.blp','Textures\\GenericGlow64.blp','Textures\\AuraRune8.blp'];
 for(let i=0;i<names.length;i++){
  const old=Buffer.from(names[i],'latin1');const pos=b.indexOf(old);assert(pos>=0,names[i]);
  const next='war3mapImported\\JPX'+(type==='shock'?'Shock':'Orange')+i+'.blp';assert(next.length<260);
  b.fill(0,pos,pos+260);b.write(next,pos,'latin1');
  const tex=type==='shock'?path.join(root,'模型和特效/地面震荡波特效',names[i]):path.join(root,'模型和特效/橙色警告',names[i]);
  run(w2l,['putfile',here('candidate.w3x'),next,tex,here('texture_'+type+i+'.log')]);
  run(w2l,['mpqget',here('candidate.w3x'),next,here('readback_'+type+i+'.blp')]);
  assert.equal(md5(tex),md5(here('readback_'+type+i+'.blp')));
 }
 const local=here(type+'.mdx');fs.writeFileSync(local,b);
 run(w2l,['putfile',here('candidate.w3x'),dest,local,here('model_'+type+'.log')]);
 run(w2l,['mpqget',here('candidate.w3x'),dest,here('readback_'+type+'.mdx')]);
 assert.equal(md5(local),md5(here('readback_'+type+'.mdx')));
}
const luaCompare='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const diff=run(luaCompare,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,here('candidate.w3x')]);
assert(/RESULT entries=328 content_diffs=6 added=16 removed=0/.test(diff),diff);
assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','(listfile)','war3map.j','war3map.w3a','war3map.w3q','war3map.w3u']);
const report={base:md5(map),candidate:md5(here('candidate.w3x')),syntax:syntax.trim(),pjass:pjass.trim(),diff:diff.trim(),installed:false};
if(process.argv.includes('--apply')){
 assert.equal(md5(map),'e3ff3a4c4860822581e5f47a7f55d801');
 assert.equal(md5(map2),'e3ff3a4c4860822581e5f47a7f55d801');
 for(const p of [map,map2]){fs.copyFileSync(here('candidate.w3x'),p);assert.equal(md5(p),report.candidate)}
 report.installed=true;
}
fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
