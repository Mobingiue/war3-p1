const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert/strict');
const obj = require('../gameplay_fixes_20261122/objtool.cjs');

const root = path.resolve(__dirname, '../..');
const local = name => path.join(__dirname, name);
const work = path.join(root, 'D98T6_侏罗纪公园T6', '01_工作图', 'JPT6.w3x');
const release = path.join(root, '侏罗纪公园-始祖复苏.w3x');
const w2l = path.join(root, '工具', 'w3x2lni', 'w2l.exe');
const lua = path.join(root, '工具', 'w3x2lni', 'bin', 'w3x2lni-lua.exe');
const compiler = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, {cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});

const before = hash(work);
assert.equal(before, 'c8f15b7476d003d5c0f286e0000fc15b53ff8fdca13a20b07938409703b3b903');
assert.equal(hash(release), before);
for (const [entry, name] of [['war3map.j', 'current.j'], ['war3map.w3a', 'current.w3a'], ['scripts\\blizzard.j', 'blizzard.j']]) {
  run(w2l, ['mpqget', work, entry, local(name)], path.dirname(w2l));
}
const abilities = obj.load(local('current.w3a'));
assert(abilities.exact);
const giant = abilities.model.custom.find(x => x.newId === 'AGH0');
const life = abilities.model.custom.find(x => x.newId === 'ML14');
assert(giant && life && giant.oldId === life.oldId);
const itemFlag = giant.mods.find(m => m.id === 'aite' && m.level === 0);
assert.equal(itemFlag?.value, 1);
assert.equal(life.mods.find(m => m.id === 'aite' && m.level === 0)?.value, 0);
assert.equal(giant.mods.find(m => m.id === 'Ilif' && m.level === 1)?.value, 10000);
itemFlag.value = 0;
fs.writeFileSync(local('patched.w3a'), obj.serialize(abilities.model));
assert(obj.load(local('patched.w3a')).exact);

let source = fs.readFileSync(local('current.j'), 'utf8').replace(/\r?\n/g, '\n');
const old = `function Trig_EatMeat_Actions takes nothing returns nothing
if tkz_video_is(GetTriggerUnit()) then
return
endif
if(GetSpellAbilityId()=='A1E1')and(GetSpellTargetUnit()!=null)then
call SaveBoolean(tkz_forage_hash,9611,GetHandleId(GetSpellTargetUnit()),true)
endif
call tkz_forage_meat_settle_ex(GetTriggerUnit(),true)
//v30 bite: meat system copied from bazai v4.4
endfunction`;
const replacement = `// Cannibalize may not expose a spell target. Find the closest eligible corpse
// before ReplaceUnitBJ removes the eater during a successful evolution.
function tkz_EatMeatCorpse takes unit eater,unit target returns unit
local group g
local unit c
local unit best=null
local real dx
local real dy
local real d
local real bestD=40000.00
if(target!=null)and(GetUnitTypeId(target)!=0)and(GetWidgetLife(target)<=0.405)then
return target
endif
set g=CreateGroup()
call GroupEnumUnitsInRange(g,GetUnitX(eater),GetUnitY(eater),200.00,null)
loop
set c=FirstOfGroup(g)
exitwhen c==null
call GroupRemoveUnit(g,c)
if(c!=eater)and(GetUnitTypeId(c)!=0)and(GetWidgetLife(c)<=0.405)and(not IsUnitType(c,UNIT_TYPE_STRUCTURE))and(not IsUnitType(c,UNIT_TYPE_HERO))and(GetPlayerController(GetOwningPlayer(c))!=MAP_CONTROL_NEUTRAL)then
set dx=GetUnitX(c)-GetUnitX(eater)
set dy=GetUnitY(c)-GetUnitY(eater)
set d=dx*dx+dy*dy
if(d<bestD)then
set bestD=d
set best=c
endif
endif
endloop
call DestroyGroup(g)
set g=null
set c=null
return best
endfunction

function Trig_EatMeat_Actions takes nothing returns nothing
local unit eater=GetTriggerUnit()
local unit corpse
if tkz_video_is(eater) then
set eater=null
return
endif
set corpse=tkz_EatMeatCorpse(eater,GetSpellTargetUnit())
if(GetSpellAbilityId()=='A1E1')and(corpse!=null)then
call SaveBoolean(tkz_forage_hash,9611,GetHandleId(corpse),true)
endif
call tkz_forage_meat_settle_ex(eater,true)
// Native corpse consumption happens after this callback. If the eater was
// replaced by an evolution, consume exactly one corpse here instead.
if(GetUnitTypeId(eater)==0)and(corpse!=null)and(GetUnitTypeId(corpse)!=0)and(GetWidgetLife(corpse)<=0.405)then
call SaveBoolean(tkz_forage_hash,9611,GetHandleId(corpse),true)
call RemoveUnit(corpse)
endif
set eater=null
set corpse=null
endfunction`;
assert.equal(source.split(old).length - 1, 1);
source = source.replace(old, replacement);
fs.writeFileSync(local('patched.j'), source);
const check = run(lua, [path.join(root, '地图解码', 'scripts', 'check_jass_jpx.lua'), local('patched.j'), local('blizzard.j')]);
assert(check.includes('RESULT errors=0'), check);
const pjass = run(path.join(compiler, 'pjass', 'pjass-classic.exe'), [path.join(compiler, 'jass', '24', 'common.j'), local('blizzard.j'), local('patched.j')]);
assert(pjass.includes('Parse successful:'), pjass);

fs.copyFileSync(work, local('candidate.w3x'));
for (const [entry, name] of [['war3map.j', 'patched.j'], ['war3map.w3a', 'patched.w3a']]) {
  run(w2l, ['putfile', local('candidate.w3x'), entry, local(name), local(name + '.log')], path.dirname(w2l));
  run(w2l, ['mpqget', local('candidate.w3x'), entry, local(name + '.readback')], path.dirname(w2l));
  assert.equal(hash(local(name)), hash(local(name + '.readback')));
}
const diff = run(gameLua, [path.join(root, 'outputs', 'computer_breeding_20261120', 'compare_maps.lua'), work, local('candidate.w3x')]);
assert(/RESULT .* added=0 removed=0/.test(diff), diff);
for (const line of diff.split(/\r?\n/)) {
  const entry = line.match(/^DIFF\s+(\S+)/)?.[1];
  if (entry) assert(['war3map.j', 'war3map.w3a', '(attributes)'].includes(entry), line);
}
const after = hash(local('candidate.w3x'));
if (process.argv.includes('--apply')) {
  assert.equal(hash(work), before);
  assert.equal(hash(release), before);
  fs.copyFileSync(local('candidate.w3x'), work);
  fs.copyFileSync(local('candidate.w3x'), release);
  assert.equal(hash(work), after);
  assert.equal(hash(release), after);
}
const report = {before, after, applied: process.argv.includes('--apply'), giantAbility: 'AGH0', giantLifeBonus: 10000, itemAbilityFlag: [1, 0], corpseConsumedOnReplacement: true, check: check.trim(), pjass: pjass.trim(), archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(local('verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
