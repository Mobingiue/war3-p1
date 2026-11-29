const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const assert = require('assert/strict');
const crypto = require('crypto');
const root = path.resolve(__dirname, '../..');
const local = name => path.join(__dirname, name);
const maps = [
  path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
  path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const baseline = '5034c879d0189f6ee50644847b8620f1c3e08b7c6e921e965b60934bbd6d4ddc';
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, {cwd, encoding:'utf8', maxBuffer:16*1024*1024});
const extract = (map, entry, file) => run(w2l, ['mpqget', map, entry, file], path.dirname(w2l));
for (const map of maps) assert.equal(sha(map), baseline, 'Unexpected baseline: ' + map);
for (const ext of ['w3u', 'w3a', 'w3t', 'j']) extract(maps[0], 'war3map.' + ext, local('before.' + ext));

function parse(buffer, leveled = false) {
  let offset = 4;
  const int = () => {const value = buffer.readInt32LE(offset); offset += 4; return value;};
  const id = () => {const value = buffer.toString('latin1', offset, offset + 4); offset += 4; return value;};
  const rows = [];
  for (let table = 0; table < 2; table++) {
    const count = int();
    for (let n = 0; n < count; n++) {
      const base = id(), custom = id(), mods = [], fields = int();
      for (let m = 0; m < fields; m++) {
        const key = id(), type = int();
        const level = leveled ? int() : 0, data = leveled ? int() : 0;
        const start = offset;
        let value;
        if (type === 3) {
          const end = buffer.indexOf(0, offset);
          assert(end >= offset);
          value = buffer.toString('utf8', offset, end);
          offset = end + 1;
        } else if (type === 0) value = int();
        else {value = buffer.readFloatLE(offset); offset += 4;}
        const end = offset, tail = id();
        mods.push({key, type, level, data, value, start, end, tail});
      }
      rows.push({base, custom, table, id:table ? custom : base, mods});
    }
  }
  assert.equal(offset, buffer.length);
  return rows;
}
const field = (row, key) => row.mods.find(m => m.key === key);
const semantic = rows => rows.map(row => ({...row, mods:row.mods.map(({start, end, ...mod}) => mod)}));
const input = fs.readFileSync(local('before.w3u'));
const units = parse(input);
const abilities = parse(fs.readFileSync(local('before.w3a')), true);
const meat = abilities.find(r => r.id === 'A1E1');
assert.equal(meat.base, 'Arai');
assert.equal(field(meat, 'anam').value, '吃肉');
assert(field(meat, 'aub1').value.includes('右键可开启自动吃肉'));
assert.equal(field(meat, 'abpy').value, 2);
assert.equal(field(abilities.find(r => r.id === 'A008'), 'abpy').value, -11);
const targets = [
  'aqL0', 'aqL1', 'aqL2', 'aqL3',
  ...Array.from({length:12}, (_, i) => 'aq' + String(i).padStart(2, '0')),
  'ow4A', 'ow4B', 'ow4C', 'ow4E',
  ...Array.from({length:12}, (_, i) => 'aq' + (i + 15)),
];
const terminal = ['aqL4','aq12','aq13','aq14','ow5E','aq27','aq28','aq29'];
const changes = [];
const edits = [];
for (const id of targets) {
  const row = units.find(r => r.id === id);
  assert(row, id);
  const ability = field(row, 'uabi'), list = ability.value.split(',');
  assert(list.includes('A008'), 'Missing underlying meat ability: ' + id);
  assert(!list.includes('A1E1'), 'Already patched: ' + id);
  assert(['Aeat','A0DK','A0DM','A0DL','A0DP'].some(x => list.includes(x)), 'Missing tree ability: ' + id);
  const after = 'A1E1,' + ability.value;
  edits.push({start:ability.start, end:ability.end, replacement:Buffer.from(after + '\0')});
  changes.push({id, name:field(row, 'unam').value, before:ability.value, after});
}
assert.equal(changes.length, 32);
for (const id of terminal) {
  const list = field(units.find(r => r.id === id), 'uabi').value.split(',');
  assert(!['A008','ACcn','A1E1','A1E2','Aeat','A0DK','A0DM','A0DL','A0DP'].some(x => list.includes(x)), id);
}
let output = input;
for (const edit of edits.sort((a,b) => b.start - a.start)) output = Buffer.concat([output.subarray(0, edit.start), edit.replacement, output.subarray(edit.end)]);
const actual = semantic(parse(output)), expected = semantic(units);
for (const change of changes) field(expected.find(r => r.id === change.id), 'uabi').value = change.after;
assert.deepEqual(actual, expected);
fs.writeFileSync(local('war3map.w3u'), output);

// Verify the existing right-click/scan/growth path, without changing its code.
const jass = fs.readFileSync(local('before.j'), 'utf8');
function body(name) {
  const start = jass.indexOf('function ' + name + ' takes');
  assert(start >= 0, name);
  return jass.slice(start, jass.indexOf('endfunction', start));
}
assert(body('tkz_forage_order_action').includes('call tkz_meat_toggle(tkz_u,true,true)'));
assert(body('tkz_meat_scan_action').includes("GetUnitAbilityLevel(tkz_u,'A1E1')>0"));
assert(body('tkz_meat_scan_action').includes('call tkz_meat_start(tkz_u,tkz_c)'));
const growth = [ ['aqL0',9,'aqL1'], ['aqL1',12,'aqL2'], ['aqL2',18,'aqL3'], ['aqL3',18,'aqL4'], ['ow4A',10,'ow4B'], ['ow4B',20,'ow4C'], ['ow4C',30,'ow4E'], ['ow4E',70,'ow5E'] ];
for (const [id, denominator, next] of growth) {
  const call = `call tkz_Grow(tkz_u,'${id}',${denominator},'${next}')`;
  assert(body('tkz_EatMeatGrow').includes(call), id);
  assert(body('tkz_EatTreeGrow').includes(call), id);
}
const items = parse(fs.readFileSync(local('before.w3t')));
assert.equal(field(items.find(r => r.id === 'IGEN'), 'igol').value, 400);
const candidate = local('candidate.w3x');
fs.copyFileSync(maps[0], candidate);
run(w2l, ['putfile', candidate, 'war3map.w3u', local('war3map.w3u'), local('put.log')], path.dirname(w2l));
extract(candidate, 'war3map.w3u', local('readback.w3u'));
assert.deepEqual(fs.readFileSync(local('readback.w3u')), output);
const lua = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const archiveDiff = run(lua, [path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate]);
for (const line of archiveDiff.split(/\r?\n/)) if (/^(DIFF|ADD|REMOVE)/.test(line)) assert(/^DIFF\t(?:\(attributes\)|war3map\.w3u)\t/.test(line), line);
assert(archiveDiff.includes('added=0 removed=0'));
fs.writeFileSync(local('changes.json'), JSON.stringify(changes, null, 2) + '\n');
const verification = {passed:true, before:baseline, after:sha(candidate), addedAbility:'A1E1', changedUnits:32, terminalUnitsUnchanged:terminal, meatTreeGrowthMatches:growth, genePotionGold:400, archiveDiff, inGameTested:false};
fs.writeFileSync(local('verification.json'), JSON.stringify(verification, null, 2) + '\n');
if (process.argv.includes('--deploy')) {
  for (const map of maps) assert.equal(sha(map), baseline);
  for (const map of maps) {fs.copyFileSync(candidate, map); assert.equal(sha(map), verification.after);}
}
console.log(JSON.stringify(verification, null, 2));
