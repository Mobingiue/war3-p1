// Simplify the unawakened stand skill tooltip (A0W1).
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert/strict');

const root = path.resolve(__dirname, '../..');
const here = name => path.join(__dirname, name);
const maps = [path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'), path.join(root, '侏罗纪公园-始祖复苏.w3x')];
const baseline = 'fe01afea523907d47b99ace324ea3518e52eba9fa27390b11e37a05029d5da06';
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, {cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
for (const map of maps) assert.equal(hash(map), baseline, map);

run(w2l, ['mpqget', maps[0], 'war3map.w3a', here('before.w3a')], path.dirname(w2l));
const objects = require('../tree_consumption_guard_20261129/objects.cjs');
const input = fs.readFileSync(here('before.w3a'));
const model = objects.parse(input, 8);
assert.deepEqual(objects.serialize(model), input);
const ability = model.custom.find(row => row.newId === 'A0W1');
assert(ability, 'A0W1');
const tooltip = ability.mods.find(mod => mod.id === 'aub1' && mod.level === 1);
assert(tooltip && tooltip.type === 3, 'A0W1 aub1');
const oldText = Buffer.from(tooltip.value, 'latin1').toString('utf8');
assert.equal(oldText, '替身「世界」跟随在你身后。|n|cffff8800尚未觉醒的中间态：不提供任何加成，攻击时不会追加打击。|r|n觉醒后进化为「替身·世界·超越天堂」。');
const newText = '替身「世界」跟随在你身后。';
tooltip.value = Buffer.from(newText, 'utf8').toString('latin1');
const output = objects.serialize(model);
assert.deepEqual(objects.serialize(objects.parse(output, 8)), output);
fs.writeFileSync(here('war3map.w3a'), output);

const candidate = here('candidate.w3x');
fs.copyFileSync(maps[0], candidate);
run(w2l, ['putfile', candidate, 'war3map.w3a', here('war3map.w3a'), here('put.log')], path.dirname(w2l));
run(w2l, ['mpqget', candidate, 'war3map.w3a', here('readback.w3a')], path.dirname(w2l));
assert.equal(hash(here('readback.w3a')), hash(here('war3map.w3a')));
const readback = objects.parse(fs.readFileSync(here('readback.w3a')), 8).custom.find(row => row.newId === 'A0W1');
assert.equal(Buffer.from(readback.mods.find(mod => mod.id === 'aub1' && mod.level === 1).value, 'latin1').toString('utf8'), newText);
const diff = run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',
  [path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate]);
for (const line of diff.split(/\r?\n/)) {
  if (line.startsWith('REMOVED\t') || line.startsWith('ADDED\t')) throw Error(line);
  if (line.startsWith('DIFF\t')) assert(['(attributes)', '(listfile)', 'war3map.w3a'].includes(line.split('\t')[1]), line);
}
const result = {passed: true, before: baseline, after: hash(candidate), skill: 'A0W1', field: 'aub1', oldText, newText, archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(here('verification.json'), JSON.stringify(result, null, 2) + '\n');
if (process.argv.includes('--deploy')) for (const map of maps) { assert.equal(hash(map), baseline); fs.copyFileSync(candidate, map); assert.equal(hash(map), result.after); }
console.log(JSON.stringify({after: result.after, deployed: process.argv.includes('--deploy'), archiveDiff: diff.trim().split(/\r?\n/).slice(-5)}, null, 2));
