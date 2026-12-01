const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert/strict');

const root = path.resolve(__dirname, '../..');
const maps = [
  path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
  path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const dir = __dirname;
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run = (exe, args) => cp.execFileSync(exe, args, {cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
const once = (s, oldText, newText) => {
  assert.equal(s.split(oldText).length, 2, `expected exactly one occurrence: ${oldText}`);
  return s.replace(oldText, newText);
};

assert.equal(hash(maps[0]), hash(maps[1]), 'working maps differ');
const before = hash(maps[0]);
assert.equal(before, '66c20841e35c73020d37e5b7092dd7a9a9080816ae3917d6c7350f3cf46f7d41', 'unexpected baseline');
const source = path.join(dir, 'before.j');
run(w2l, ['mpqget', maps[0], 'war3map.j', source]);
let j = fs.readFileSync(source, 'utf8');
assert(j.includes('function JPX_TWOnAttack takes nothing returns nothing'));
j = once(j,
  'call SetUnitFacing(s,ang)\ncall SetUnitAnimationByIndex(s,1)',
  'call SetUnitFacing(s,Atan2(GetUnitY(t)-GetUnitY(s),GetUnitX(t)-GetUnitX(s))*bj_RADTODEG)\ncall SetUnitAnimationByIndex(s,1)');
j = once(j,
  'set ang=Atan2(GetUnitY(t)-GetUnitY(a),GetUnitX(t)-GetUnitX(a))*bj_RADTODEG+180.',
  'set ang=Atan2(GetUnitY(t)-GetUnitY(a),GetUnitX(t)-GetUnitX(a))*bj_RADTODEG');
j = once(j,
  'set snd=JPX_TW_punch[GetRandomInt(0,1)]\ncall SetSoundPosition(snd,GetUnitX(t),GetUnitY(t),0.)\ncall StartSound(snd)',
  'if GetRandomInt(0,1)==0 then\nset snd=CreateSound("war3mapImported\\\\TF140-PingAYY1.mp3",false,true,false,10,10,"DefaultEAXON")\nelse\nset snd=CreateSound("war3mapImported\\\\TF140-PingAYY2.mp3",false,true,false,10,10,"DefaultEAXON")\nendif\ncall SetSoundVolume(snd,110)\ncall SetSoundDistances(snd,400.,1800.)\ncall SetSoundDistanceCutoff(snd,1800.)\ncall SetSoundPosition(snd,GetUnitX(t),GetUnitY(t),0.)\ncall StartSound(snd)\ncall KillSoundWhenDone(snd)');
const output = path.join(dir, 'war3map.j');
fs.writeFileSync(output, j);
const lua = path.join(root, '工具/w3x2lni/bin/w3x2lni-lua.exe');
const check = run(lua, [path.join(root, '地图解码/scripts/check_jass_jpx.lua'), output, path.join(root, 'outputs/tw_stand_skill_20261130/blizzard.j')]);
assert(check.includes('RESULT errors=0'), check);
const candidate = path.join(dir, 'candidate.w3x');
fs.copyFileSync(maps[0], candidate);
run(w2l, ['putfile', candidate, 'war3map.j', output, path.join(dir, 'put.log')]);
const readback = path.join(dir, 'readback.j');
run(w2l, ['mpqget', candidate, 'war3map.j', readback]);
assert.equal(hash(readback), hash(output));
assert.equal(hash(maps[0]), before);
assert.equal(hash(maps[1]), before);
const result = {passed: true, before, after: hash(candidate), jass: check.trim(), facing: 'stand actual position to target', sound: 'one-shot positional punch with audible distances', inGameTested: false};
fs.writeFileSync(path.join(dir, 'verification.json'), JSON.stringify(result, null, 2) + '\n');
if (process.argv.includes('--deploy')) {
  for (const map of maps) { fs.copyFileSync(candidate, map); assert.equal(hash(map), result.after); }
}
console.log(JSON.stringify(result));
