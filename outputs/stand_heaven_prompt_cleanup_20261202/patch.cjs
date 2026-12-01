// Remove redundant awakening and seven-requirement status text, retaining the timed sequence.
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert/strict');

const root = path.resolve(__dirname, '../..');
const here = name => path.join(__dirname, name);
const maps = [path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'), path.join(root, '侏罗纪公园-始祖复苏.w3x')];
const baseline = '1939dec79eb413e4b927dd42d7ca5976634dc5c83fd84aa100b8c8df340fa410';
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const lua = path.join(root, '工具/w3x2lni/bin/w3x2lni-lua.exe');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, {cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
for (const map of maps) assert.equal(hash(map), baseline, map);

run(w2l, ['mpqget', maps[0], 'war3map.j', here('before.j')], path.dirname(w2l));
let script = fs.readFileSync(here('before.j'), 'utf8');
const prompts = [
  'call DisplayTimedTextToPlayer(Player(pid),0,0,8.,"世界暂停；五秒后觉醒天堂。")\n',
  'call DisplayTimedTextToPlayer(Player(pid),0,0,8.,"七项要件已齐备：等待语音结束后发动世界时停。")\n',
  'call DisplayTimedTextToPlayer(p,0,0,10.,"|cFFFF0033替身觉醒：获得技能「替身·世界·超越天堂」——替身跟随，每次攻击追加一击 2000 点伤害。|r")\n',
];
for (const prompt of prompts) {
  assert.equal(script.split(prompt).length, 2, prompt);
  script = script.replace(prompt, '');
}
assert(script.includes('call TimerStart(next,5.,false,function JPX_JXFinalDelay)'));
assert(script.includes('call JPX_TWAdd(u)'));
fs.writeFileSync(here('war3map.j'), script);

const check = run(lua, [path.join(root, '地图解码/scripts/check_jass_jpx.lua'), here('war3map.j'), path.join(root, 'outputs/tw_stand_skill_20261130/blizzard.j')]);
assert.match(check, /RESULT errors=0/);
const pjass = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
const classic = run(pjass, [path.join(root, '工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j'), path.join(root, 'outputs/tw_stand_skill_20261130/blizzard.j'), here('war3map.j')]);
assert.match(classic, /Parse successful:/);
assert.doesNotMatch(classic, /Parse failed:/);

const candidate = here('candidate.w3x');
fs.copyFileSync(maps[0], candidate);
run(w2l, ['putfile', candidate, 'war3map.j', here('war3map.j'), here('put.log')], path.dirname(w2l));
run(w2l, ['mpqget', candidate, 'war3map.j', here('readback.j')], path.dirname(w2l));
assert.equal(hash(here('readback.j')), hash(here('war3map.j')));
const diff = run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',
  [path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate]);
for (const line of diff.split(/\r?\n/)) {
  if (line.startsWith('REMOVED\t') || line.startsWith('ADDED\t')) throw Error(line);
  if (line.startsWith('DIFF\t')) assert(['(attributes)', '(listfile)', 'war3map.j'].includes(line.split('\t')[1]), line);
}
const result = {passed: true, before: baseline, after: hash(candidate), removedPrompts: prompts.map(s => s.trim()), jass: check.trim(), classicJass: classic.trim(), archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(here('verification.json'), JSON.stringify(result, null, 2) + '\n');
if (process.argv.includes('--deploy')) for (const map of maps) { assert.equal(hash(map), baseline); fs.copyFileSync(candidate, map); assert.equal(hash(map), result.after); }
console.log(JSON.stringify({after: result.after, deployed: process.argv.includes('--deploy'), archiveDiff: diff.trim().split(/\r?\n/).slice(-5)}, null, 2));
