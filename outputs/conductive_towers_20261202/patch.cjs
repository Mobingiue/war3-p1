const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n);
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const baseline='8207ebb267e7476b131f497065fe05ecf049d79559995d6b208debc2b3c3f4a9';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const w=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a.slice(0,100));return s.replace(a,b)};
for(const m of maps)assert.equal(hash(m),baseline,m);
for(const e of ['j','w3u','w3a'])run(w,['mpqget',maps[0],`war3map.${e}`,f(`before.${e}`)],path.dirname(w));

let j=fs.readFileSync(f('before.j'),'utf8');
j=once(j,'call GroupEnumUnitsInRange(targets,GetUnitX(building),GetUnitY(building),900.0,null)','call GroupEnumUnitsInRange(targets,GetUnitX(building),GetUnitY(building),700.0,null)');
j=once(j,'hashtable tkz_shelter_taunt_hash=null\n','hashtable tkz_shelter_taunt_hash=null\nboolean JPX_ConductBusy=false\nhashtable JPX_ConductHash=null\nunit JPX_ConductPicked=null\n');
j=once(j,'function tkz_ub_dmg_action takes nothing returns nothing',fs.readFileSync(f('conduct.j'),'utf8')+'\nfunction tkz_ub_dmg_action takes nothing returns nothing');
j=once(j,'    set tkz_tooth=null\n    set target=null\n    set attacker=null\nendfunction','    set tkz_tooth=null\n    call JPX_ConductOnDamage(attacker,target,dmg)\n    set target=null\n    set attacker=null\nendfunction');
j=once(j,'call tkz_ub_init()','call tkz_ub_init()\nset JPX_ConductHash=InitHashtable()');
fs.writeFileSync(f('war3map.j'),j);

const obj=require('../tree_consumption_guard_20261129/objects.cjs');
const decode=v=>Buffer.from(v,'latin1').toString('utf8'),encode=v=>Buffer.from(v,'utf8').toString('latin1');
const modelA=obj.parse(fs.readFileSync(f('before.w3a')),8);
assert.deepEqual(obj.serialize(modelA),fs.readFileSync(f('before.w3a')));
assert(!modelA.custom.some(r=>r.newId==='A4CD'));
const marker=modelA.custom.find(r=>r.newId==='A0W1');assert(marker&&marker.oldId==='AOcr');
const passive={oldId:'AOcr',newId:'A4CD',mods:marker.mods.map(m=>({...m,levelRaw:Buffer.from(m.levelRaw)}))};
const set=(id,value)=>{const mod=passive.mods.find(m=>m.id===id);assert(mod,id);mod.value=encode(value)};
set('anam','导电');set('atp1','导电');set('aart','ReplaceableTextures\\CommandButtons\\BTNChainLightning.blp');
set('aub1','攻击命中后，电流从目标跳向500范围内最近的敌人，最多电击3个不同目标。第二、第三目标分别承受本次伤害的50%和25%。');
for(const [id,value] of [['abpx',2],['abpy',2]]){const template=modelA.custom.flatMap(r=>r.mods).find(m=>m.id===id);assert(template,id);passive.mods.push({...template,levelRaw:Buffer.from(template.levelRaw),value})}
modelA.custom.push(passive);
const abilities=obj.serialize(modelA);assert.deepEqual(obj.serialize(obj.parse(abilities,8)),abilities);fs.writeFileSync(f('war3map.w3a'),abilities);

const modelU=obj.parse(fs.readFileSync(f('before.w3u')),0);
assert.deepEqual(obj.serialize(modelU),fs.readFileSync(f('before.w3u')));
const oldText='自动嘲讽：有人驻扎时，每3秒吸引周围900范围内最多20个敌方单位攻击此建筑。';
const newText='自动嘲讽：有人驻扎时，每3秒吸引周围700范围内最多20个敌方单位攻击此建筑。';
for(const id of ['o00V','o02O','o0RF']){const row=modelU.custom.find(r=>r.newId===id);assert(row,id);const mod=row.mods.find(m=>m.id==='utub');assert(mod);const text=decode(mod.value);assert.equal(text.split(oldText).length,2,id);mod.value=encode(text.replace(oldText,newText))}
const towerIds=['h03K','hZZW','j159','j160','j161'];
for(const id of towerIds){
 const row=modelU.custom.find(r=>r.newId===id);assert(row,id);
 const list=row.mods.find(m=>m.id==='uabi');assert(list);const text=decode(list.value);assert(!text.split(',').includes('A4CD'));list.value=encode(text+',A4CD');
 const tip=row.mods.find(m=>m.id==='utub');assert(tip);tip.value=encode(decode(tip.value)+'|n|cffffcc00导电：攻击命中后电流最多连击3个不同目标，后两次伤害为50%和25%。|r');
}
const units=obj.serialize(modelU);assert.deepEqual(obj.serialize(obj.parse(units,0)),units);fs.writeFileSync(f('war3map.w3u'),units);

const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/tw_stand_skill_20261130/blizzard.j')]);assert.match(check,/RESULT errors=0/);
const pjass='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
const classic=run(pjass,[path.join(root,'工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j'),path.join(root,'outputs/tw_stand_skill_20261130/blizzard.j'),f('war3map.j')]);assert.match(classic,/Parse successful:/);assert.doesNotMatch(classic,/Parse failed:/);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);
for(const e of ['j','w3a','w3u']){run(w,['putfile',candidate,`war3map.${e}`,f(`war3map.${e}`),f(`put_${e}.log`)],path.dirname(w));run(w,['mpqget',candidate,`war3map.${e}`,f(`readback.${e}`)],path.dirname(w));assert.equal(hash(f(`readback.${e}`)),hash(f(`war3map.${e}`)))}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);
for(const line of diff.split(/\r?\n/)){if(line.startsWith('REMOVED\t')||line.startsWith('ADDED\t'))throw Error(line);if(line.startsWith('DIFF\t'))assert(['(attributes)','(listfile)','war3map.j','war3map.w3a','war3map.w3u'].includes(line.split('\t')[1]),line)}
const result={passed:true,before:baseline,after:hash(candidate),tauntRadius:700,conductAbility:'A4CD',conductTowerIds:towerIds,maxTargets:3,hopRadius:500,hopDamageMultipliers:[0.5,0.25],jass:check.trim(),classicJass:classic.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(f('verification.json'),JSON.stringify(result,null,2)+'\n');
if(process.argv.includes('--deploy'))for(const m of maps){assert.equal(hash(m),baseline);fs.copyFileSync(candidate,m);assert.equal(hash(m),result.after)}
console.log(JSON.stringify({after:result.after,deployed:process.argv.includes('--deploy'),archiveDiff:diff.trim().split(/\r?\n/).slice(-8)},null,2));
