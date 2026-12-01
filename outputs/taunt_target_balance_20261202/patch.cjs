const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n);
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const baseline='ca72dc0f5e8b768f842156a479ef8d1180acefca5e5e530e80cbbbad6a723b4f';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const w=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a.slice(0,100));return s.replace(a,b)};
for(const m of maps)assert.equal(hash(m),baseline,m);
for(const e of ['j','w3u'])run(w,['mpqget',maps[0],`war3map.${e}`,f(`before.${e}`)],path.dirname(w));

let j=fs.readFileSync(f('before.j'),'utf8');
j=once(j,'function tkz_fort_is_shelter takes integer tkz_id returns boolean',fs.readFileSync(f('targeting.j'),'utf8')+'\nfunction tkz_fort_is_shelter takes integer tkz_id returns boolean');
j=once(j,'call GroupEnumUnitsInRange(targets,GetUnitX(building),GetUnitY(building),450.0,null)','call GroupEnumUnitsInRange(targets,GetUnitX(building),GetUnitY(building),900.0,null)');
j=once(j,'exitwhen enemy==null or count>=10\ncall GroupRemoveUnit(targets,enemy)','exitwhen enemy==null or count>=20\ncall GroupRemoveUnit(targets,enemy)');
j=once(j,"elseif (id=='o02O' or id=='o0RF') and not IsUnitPaused(building) then","elseif (id=='o00V' or id=='o02O' or id=='o0RF') and not IsUnitPaused(building) then");
j=once(j,'call TimerStart(t,5.0,true,function tkz_shelter_taunt_tick)','call TimerStart(t,3.0,true,function tkz_shelter_taunt_tick)');
j=once(j,'call tkz_shelter_taunt_init()','call tkz_shelter_taunt_init()\ncall JPX_TowerFrontInit()');
fs.writeFileSync(f('war3map.j'),j);

const obj=require('../tree_consumption_guard_20261129/objects.cjs');
const input=fs.readFileSync(f('before.w3u')),model=obj.parse(input,0);
assert.deepEqual(obj.serialize(model),input);
const decode=v=>Buffer.from(v,'latin1').toString('utf8'),encode=v=>Buffer.from(v,'utf8').toString('latin1');
const oldLine='自动嘲讽：有人驻扎时，每5秒吸引周围450范围内最多10个敌方单位攻击此建筑。自动触发，无技能按钮，不能手动使用。';
const newLine='自动嘲讽：有人驻扎时，每3秒吸引周围900范围内最多20个敌方单位攻击此建筑。自动触发，无技能按钮，不能手动使用。';
for(const id of ['o00V','o02O','o0RF']){
  const unit=model.custom.find(r=>r.newId===id);assert(unit,id);
  const tip=unit.mods.find(m=>m.id==='utub');assert(tip&&tip.type===3,id+' tooltip');
  const current=decode(tip.value);
  if(id==='o00V'){assert(!current.includes('自动嘲讽'),current);tip.value=encode(current+'|n'+newLine)}
  else{assert.equal(current.split(oldLine).length,2,id);tip.value=encode(current.replace(oldLine,newLine))}
}
const units=obj.serialize(model);assert.deepEqual(obj.serialize(obj.parse(units,0)),units);fs.writeFileSync(f('war3map.w3u'),units);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/tw_stand_skill_20261130/blizzard.j')]);assert.match(check,/RESULT errors=0/);
const pjass='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
const classic=run(pjass,[path.join(root,'工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j'),path.join(root,'outputs/tw_stand_skill_20261130/blizzard.j'),f('war3map.j')]);assert.match(classic,/Parse successful:/);assert.doesNotMatch(classic,/Parse failed:/);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);
for(const e of ['j','w3u']){run(w,['putfile',candidate,`war3map.${e}`,f(`war3map.${e}`),f(`put_${e}.log`)],path.dirname(w));run(w,['mpqget',candidate,`war3map.${e}`,f(`readback.${e}`)],path.dirname(w));assert.equal(hash(f(`readback.${e}`)),hash(f(`war3map.${e}`)))}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);
for(const line of diff.split(/\r?\n/)){if(line.startsWith('REMOVED\t')||line.startsWith('ADDED\t'))throw Error(line);if(line.startsWith('DIFF\t'))assert(['(attributes)','(listfile)','war3map.j','war3map.w3u'].includes(line.split('\t')[1]),line)}
const result={passed:true,before:baseline,after:hash(candidate),tauntUnits:['o00V','o02O','o0RF'],tauntRadius:900,tauntMaxTargets:20,tauntIntervalSeconds:3,towerRedirect:'wild dragon attacking a defense tower prefers a closer allied armed burrow or ground dinosaur within 900',jass:check.trim(),classicJass:classic.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(f('verification.json'),JSON.stringify(result,null,2)+'\n');
if(process.argv.includes('--deploy'))for(const m of maps){assert.equal(hash(m),baseline);fs.copyFileSync(candidate,m);assert.equal(hash(m),result.after)}
console.log(JSON.stringify({after:result.after,deployed:process.argv.includes('--deploy'),archiveDiff:diff.trim().split(/\r?\n/).slice(-7)},null,2));
