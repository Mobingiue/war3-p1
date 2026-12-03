const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert/strict');

const root = path.resolve(__dirname, '../..');
const work = path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x');
const release = path.join(root, '侏罗纪公园-始祖复苏.w3x');
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const output = name => path.join(__dirname, name);
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const baseline = 'd29fcd4601584281f049d0f32719b04cc2a5d462f85f584c8fb4b56417bb07ad';

for (const map of [work, release]) assert.equal(sha(map), baseline, `map changed: ${map}`);
run(w2l, ['mpqget', work, 'war3map.j', output('before.j')], path.dirname(w2l));
let source = fs.readFileSync(output('before.j'), 'utf8');
const oldFilter = 'and(LoadBoolean(tkz_forage_hash,33,GetHandleId(tkz_d))==false)';
assert.equal(source.split(oldFilter).length, 2);
source = source.replace(oldFilter, '');
const oldFailure = `set tkz_d=LoadDestructableHandle(tkz_forage_hash,30,tkz_hid)\nif(tkz_d!=null)and(GetDestructableTypeId(tkz_d)!=0)and(GetDestructableLife(tkz_d)>0.405)then\ncall SaveBoolean(tkz_forage_hash,33,GetHandleId(tkz_d),true)\nendif\n`;
assert.equal(source.split(oldFailure).length, 2);
source = source.replace(oldFailure, '');
assert(!source.includes('tkz_forage_hash,33,'));
assert(source.includes('set tkz_forage_best=tkz_dd\nset tkz_forage_best_d=tkz_d'));
assert(source.includes('call SaveReal(tkz_forage_hash,2,tkz_hid,tkz_forage_clock+12.)'));
fs.writeFileSync(output('war3map.j'), source);

const candidate = output('candidate.w3x');
fs.copyFileSync(work, candidate);
run(w2l, ['putfile', candidate, 'war3map.j', output('war3map.j'), output('put.log')], path.dirname(w2l));
run(w2l, ['mpqget', candidate, 'war3map.j', output('readback.j')], path.dirname(w2l));
assert.equal(sha(output('readback.j')), sha(output('war3map.j')));

const common = path.join(root, '工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j');
const blizzard = output('blizzard.j');
run(w2l, ['mpqget', work, 'scripts\\blizzard.j', blizzard], path.dirname(w2l));
const pjass = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
const syntax = run(pjass, [common, blizzard, output('war3map.j')]);
assert(syntax.includes('Parse successful:') && !syntax.includes('Parse failed:'), syntax);

const lua = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const archiveDiff = run(lua, [path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), work, candidate]);
for (const line of archiveDiff.split(/\r?\n/)) {
  if (line.startsWith('ADDED\t') || line.startsWith('REMOVED\t')) throw Error(line);
  if (line.startsWith('DIFF\t')) assert(['(attributes)', '(listfile)', 'war3map.j'].includes(line.split('\t')[1]), line);
}
const result = { passed: true, before: baseline, after: sha(candidate), script: sha(output('war3map.j')), syntax: syntax.trim(), archiveDiff: archiveDiff.trim(), inGameTested: false };
fs.writeFileSync(output('verification.json'), JSON.stringify(result, null, 2) + '\n');
if (process.argv.includes('--deploy')) {
  for (const map of [work, release]) {
    assert.equal(sha(map), baseline);
    fs.copyFileSync(candidate, map);
    assert.equal(sha(map), result.after);
  }
}
console.log(JSON.stringify({ before: result.before, after: result.after, deployed: process.argv.includes('--deploy'), syntax: result.syntax }, null, 2));
