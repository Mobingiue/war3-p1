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
const gameLua = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, {cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});

const before = hash(work);
assert.equal(before, '19494001557ff278b4139a9b3dcdc5052cde39d52693d130db5ece40d4c19b46');
assert.equal(hash(release), before);
run(w2l, ['mpqget', work, 'war3map.w3a', local('current.w3a')], path.dirname(w2l));
const loaded = obj.load(local('current.w3a'));
assert(loaded.exact);
const marker = loaded.model.custom.find(x => x.newId === 'AGEB');
assert(marker);
const x = marker.mods.find(m => m.id === 'abpx' && m.level === 0);
const y = marker.mods.find(m => m.id === 'abpy' && m.level === 0);
assert.equal(x?.value, -11);
assert.equal(y?.value, -11);
// The map's other hidden active abilities use (0, -11).
x.value = 0;
fs.writeFileSync(local('patched.w3a'), obj.serialize(loaded.model));
assert(obj.load(local('patched.w3a')).exact);

fs.copyFileSync(work, local('candidate.w3x'));
run(w2l, ['putfile', local('candidate.w3x'), 'war3map.w3a', local('patched.w3a'), local('patched.w3a.log')], path.dirname(w2l));
run(w2l, ['mpqget', local('candidate.w3x'), 'war3map.w3a', local('patched.w3a.readback')], path.dirname(w2l));
assert.equal(hash(local('patched.w3a')), hash(local('patched.w3a.readback')));
const diff = run(gameLua, [path.join(root, 'outputs', 'computer_breeding_20261120', 'compare_maps.lua'), work, local('candidate.w3x')]);
assert(/RESULT .* added=0 removed=0/.test(diff), diff);
for (const line of diff.split(/\r?\n/)) {
  const entry = line.match(/^DIFF\s+(\S+)/)?.[1];
  if (entry) assert(['war3map.w3a', '(attributes)'].includes(entry), line);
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
const report = {before, after, applied: process.argv.includes('--apply'), ability: 'AGEB', previousButton: [-11, -11], currentButton: [0, -11], archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(local('verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
