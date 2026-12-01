// Replace the World DISC item tooltip with the requested seven lines.
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert/strict');

const root = path.resolve(__dirname, '../..');
const here = name => path.join(__dirname, name);
const maps = [path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'), path.join(root, '侏罗纪公园-始祖复苏.w3x')];
const baseline = 'f7c6e0518f5dc6c29312f9a5c56e483460040584a56027d4fe4d594d0669f313';
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, {cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
for (const map of maps) assert.equal(hash(map), baseline, map);

run(w2l, ['mpqget', maps[0], 'war3map.w3t', here('before.w3t')], path.dirname(w2l));
const objects = require('../tree_consumption_guard_20261129/objects.cjs');
const input = fs.readFileSync(here('before.w3t'));
const model = objects.parse(input, 0);
assert.deepEqual(objects.serialize(model), input);
const item = model.custom.find(row => row.newId === 'I0TW');
assert(item, 'I0TW');
const decode = value => Buffer.from(value, 'latin1').toString('utf8');
const encode = value => Buffer.from(value, 'utf8').toString('latin1');
assert.equal(decode(item.mods.find(mod => mod.id === 'unam').value), '“世界”DISC');
const description = item.mods.find(mod => mod.id === 'utub');
assert(description && description.type === 3, 'I0TW utub');
const oldText = decode(description.value);
assert(oldText.startsWith('封印着替身「世界」力量的 DISC。'), oldText);
const lines = [
  '要件之一，是我的替身「世界」。——拥有替身「世界」',
  '要件之二，是值得信赖的「友人」。——拯救一名队友',
  '要件之三，是「36名罪大恶极之人的灵魂」。——杀死恐龙数达到360',
  '要件之四，是「14句暗语」。——完成任意悬赏任务14个',
  '要件之五，是「勇气」，必须拥有一度舍弃替身的勇气。——突破武道极境',
  '等我枯朽的替身，逐渐吸收36名罪人的灵魂之后，就会诞生「全新的自我」。',
  '最后一个要件就是地点，朝北纬28度24分，西经80度36分前去，等到下一次「新月」的到来...到那时，「天堂」将会为我开启...——到达岛屿上中央的正方形区域',
];
const newText = lines.join('|n');
description.value = encode(newText);
const output = objects.serialize(model);
assert.deepEqual(objects.serialize(objects.parse(output, 0)), output);
fs.writeFileSync(here('war3map.w3t'), output);

const candidate = here('candidate.w3x');
fs.copyFileSync(maps[0], candidate);
run(w2l, ['putfile', candidate, 'war3map.w3t', here('war3map.w3t'), here('put.log')], path.dirname(w2l));
run(w2l, ['mpqget', candidate, 'war3map.w3t', here('readback.w3t')], path.dirname(w2l));
assert.equal(hash(here('readback.w3t')), hash(here('war3map.w3t')));
const readback = objects.parse(fs.readFileSync(here('readback.w3t')), 0).custom.find(row => row.newId === 'I0TW');
assert.equal(decode(readback.mods.find(mod => mod.id === 'utub').value), newText);
const diff = run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',
  [path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate]);
for (const line of diff.split(/\r?\n/)) {
  if (line.startsWith('REMOVED\t') || line.startsWith('ADDED\t')) throw Error(line);
  if (line.startsWith('DIFF\t')) assert(['(attributes)', '(listfile)', 'war3map.w3t'].includes(line.split('\t')[1]), line);
}
const result = {passed: true, before: baseline, after: hash(candidate), item: 'I0TW', name: '“世界”DISC', field: 'utub', lines, archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(here('verification.json'), JSON.stringify(result, null, 2) + '\n');
if (process.argv.includes('--deploy')) for (const map of maps) { assert.equal(hash(map), baseline); fs.copyFileSync(candidate, map); assert.equal(hash(map), result.after); }
console.log(JSON.stringify({after: result.after, deployed: process.argv.includes('--deploy'), archiveDiff: diff.trim().split(/\r?\n/).slice(-5)}, null, 2));
