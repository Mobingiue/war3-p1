const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert');

const root = path.resolve(__dirname, '../..');
const local = name => path.join(__dirname, name);
const map = path.join(root, 'D98T6_侏罗纪公园T6', '01_工作图', 'JPT6.w3x');
const release = path.join(root, '侏罗纪公园-始祖复苏.w3x');
const w2l = path.join(root, '工具', 'w3x2lni', 'w2l.exe');
const lua = path.join(root, '工具', 'w3x2lni', 'bin', 'w3x2lni-lua.exe');
const compiler = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, {cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
const once = (source, before, after) => {
  assert.equal(source.split(before).length, 2, `expected exactly one: ${before.slice(0, 90)}`);
  return source.replace(before, after);
};

const before = sha(map);
assert.equal(before, sha(release), 'working and release maps differ');
run(w2l, ['mpqget', map, 'war3map.j', local('current.j')], path.dirname(w2l));
run(w2l, ['mpqget', map, 'scripts\\blizzard.j', local('blizzard.j')], path.dirname(w2l));
run(w2l, ['mpqget', map, 'war3mapUnits.doo', local('units.doo')], path.dirname(w2l));
const units = fs.readFileSync(local('units.doo'));
assert.equal(units.indexOf('o01I'), -1, 'preplaced o01I unit needs separate replacement');
let source = fs.readFileSync(local('current.j'), 'utf8').replace(/\r?\n/g, '\n');

// Remove the capture entry and the prior patch that only served captured o01I.
source = once(source, "call tkz_Capture_Dinosaurs_chances('o01I',100,100,100,100,100)//stego\n", '');
source = once(source, "call tkz_Grow(tkz_u,'o01I',1,'o02M')\n", '');
source = once(source, "call tkz_Grow(tkz_u,'o01I',1,'o03X')\n", '');
const helper = "function JPX_CaughtStegoTree takes unit u,integer species returns nothing\nif(species=='o01I' and u!=null and GetUnitAbilityLevel(u,'Aeat')==0)then\ncall UnitAddAbility(u,'Aeat')\ncall UnitMakeAbilityPermanent(u,true,'Aeat')\nendif\nendfunction\n";
source = once(source, helper, '');
assert.equal((source.match(/call JPX_CaughtStegoTree\(GetSpellTargetUnit\(\),tkz_id\)\n/g) || []).length, 2);
source = source.replaceAll('call JPX_CaughtStegoTree(GetSpellTargetUnit(),tkz_id)\n', '');

// Preserve every spawn's count and location, substituting the ordinary stegosaurus.
const directSpawns = (source.match(/^call tkz_CreateNUnitsAtLoc\([^\n]*'o01I'[^\n]*$/gm) || []).length;
assert.equal(directSpawns, 13);
source = source.replace(/^call tkz_CreateNUnitsAtLoc\([^\n]*'o01I'[^\n]*$/gm, line => line.replace("'o01I'", "'o006'"));
source = once(source, "set tkz_land_dino[28]='o01I'", "set tkz_land_dino[28]='o006'");
source = once(source, "set tkz_wave5_common[28]='o01I'", "set tkz_wave5_common[28]='o006'");
source = source.replaceAll('生成多只恐龙(o01I)', '生成多只恐龙(o006)').replaceAll('生成多只恐龙(o01I,o01J)', '生成多只恐龙(o006,o01J)');
assert(!/^call tkz_CreateNUnitsAtLoc\([^\n]*'o01I'/m.test(source));
assert(!source.includes("set tkz_land_dino[28]='o01I'"));
assert(!source.includes("set tkz_wave5_common[28]='o01I'"));
assert(!source.includes('JPX_CaughtStegoTree'));
assert(source.includes("set MoZ_dino_ids[47]='o01I'"), 'retain manual test command');
fs.writeFileSync(local('patched.j'), source);

const syntax = run(lua, [path.join(root, '地图解码', 'scripts', 'check_jass_jpx.lua'), local('patched.j'), local('blizzard.j')]);
assert(syntax.includes('RESULT errors=0'), syntax);
const pjass = run(path.join(compiler, 'pjass', 'pjass-classic.exe'), [path.join(compiler, 'jass', '24', 'common.j'), local('blizzard.j'), local('patched.j')]);
assert(pjass.includes('Parse successful:'), pjass);
fs.copyFileSync(map, local('candidate.w3x'));
run(w2l, ['putfile', local('candidate.w3x'), 'war3map.j', local('patched.j'), local('put.log')], path.dirname(w2l));
run(w2l, ['mpqget', local('candidate.w3x'), 'war3map.j', local('readback.j')], path.dirname(w2l));
assert.equal(sha(local('patched.j')), sha(local('readback.j')));
const diff = run(gameLua, [path.join(root, 'outputs', 'computer_breeding_20261120', 'compare_maps.lua'), map, local('candidate.w3x')]);
assert(/RESULT .* added=0 removed=0/.test(diff), diff);
for (const line of diff.split(/\r?\n/)) {
  const entry = line.match(/^DIFF\s+(\S+)/)?.[1];
  if (entry) assert(['war3map.j', '(attributes)'].includes(entry), line);
}
const after = sha(local('candidate.w3x'));
if (process.argv.includes('--apply')) {
  assert.equal(before, sha(map));
  assert.equal(before, sha(release));
  fs.copyFileSync(local('candidate.w3x'), map);
  fs.copyFileSync(local('candidate.w3x'), release);
  assert.equal(after, sha(map));
  assert.equal(after, sha(release));
}
const report = {before, after, applied: process.argv.includes('--apply'), preplacedO01I: 0, directSpawnsReplaced: directSpawns, captureRemoved: true, naturalPoolsReplaced: ['tkz_land_dino[28]', 'tkz_wave5_common[28]'], manualTestEntryRetained: 'MoZ_dino_ids[47]', syntax: syntax.trim(), pjass: pjass.trim(), archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(local('verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
