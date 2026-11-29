const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const assert = require('assert/strict');
const crypto = require('crypto');

const root = path.resolve(__dirname, '../..');
const here = n => path.join(__dirname, n);
const maps = [
  path.join(root, 'D98T6_侏罗纪公园T6', '01_工作图', 'JPT6.w3x'),
  path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const w2l = path.join(root, '工具', 'w3x2lni', 'w2l.exe');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const expected = '5be2d0a7815afc874bb322ae39bd0b5caac6560646e4f2614155e54d199269c9';
for (const p of maps) assert.equal(hash(p), expected, p);

const source = fs.readFileSync(path.join(root, 'outputs/aquatic_expansion_20261128/inspect.cjs'), 'utf8');
const parse = eval('(' + source.slice(source.indexOf('function parse('), source.indexOf("\nfor(const ext of ['w3u'")) + ')');
const rowsU = JSON.parse(fs.readFileSync(here('before_w3u.json')));
const rowsT = JSON.parse(fs.readFileSync(here('before_w3t.json')));
const stages = ['aqL0', 'aqL1', 'aqL2', 'aqL3'];
const ids = [...stages, ...Array.from({length: 12}, (_, i) => 'aq' + String(i).padStart(2, '0'))];
const changes = [];
for (const id of ids) {
  const row = rowsU.find(r => r.id === id);
  assert(row, id);
  const name = row.mods.find(m => m.key === 'unam')?.value;
  assert(name && name.includes('长颈龙') && !name.includes('远古'), id + ' ' + name);
  const ability = row.mods.find(m => m.key === 'uabi');
  assert(ability, id);
  assert(!ability.value.split(',').includes('A008'), id);
  assert(['A0DK', 'A0DM', 'A0DL', 'A0DP'].some(x => ability.value.split(',').includes(x)), id);
  const before = ability.value;
  ability.value += ',A008';
  changes.push({id, name, before, after: ability.value});
}
assert.equal(changes.length, 16);
const potion = rowsT.find(r => r.id === 'IGEN');
assert(potion);
const gold = potion.mods.find(m => m.key === 'igol');
assert.equal(gold.value, 800);
gold.value = 400;

function pack(rows, sourceFile) {
  const int = n => { const b = Buffer.alloc(4); b.writeInt32LE(n); return b; };
  const chunks = [fs.readFileSync(here(sourceFile)).subarray(0, 4)];
  for (let table = 0; table < 2; table++) {
    const selected = rows.filter(r => r.table === table);
    chunks.push(int(selected.length));
    for (const row of selected) {
      chunks.push(Buffer.from(row.base, 'latin1'), Buffer.from(row.custom, 'latin1'), int(row.mods.length));
      for (const mod of row.mods) {
        chunks.push(Buffer.from(mod.key, 'latin1'), int(mod.type));
        if (mod.type === 3) chunks.push(Buffer.from(mod.value + '\0', 'utf8'));
        else if (mod.type === 0) chunks.push(int(mod.value));
        else { const b = Buffer.alloc(4); b.writeFloatLE(mod.value); chunks.push(b); }
        chunks.push(Buffer.from(mod.tail, 'latin1'));
      }
    }
  }
  return Buffer.concat(chunks);
}

for (const [ext, rows] of [['w3u', rowsU], ['w3t', rowsT]]) {
  const file = here('war3map.' + ext);
  fs.writeFileSync(file, pack(rows, 'before.' + ext));
  assert.deepEqual(parse(file, ext), rows);
}
const maxIds = ['aqL4', 'aq12', 'aq13', 'aq14', 'ow5E', 'aq27', 'aq28', 'aq29'];
for (const id of maxIds) {
  const before = JSON.parse(fs.readFileSync(here('before_w3u.json'))).find(r => r.id === id);
  const after = rowsU.find(r => r.id === id);
  assert.deepEqual(after, before, id);
}
for (const id of ['ow4A', 'ow4B', 'ow4C', 'ow4E', ...Array.from({length: 12}, (_, i) => 'aq' + String(i + 15))]) {
  const row = rowsU.find(r => r.id === id);
  assert(row, id);
  const abilities = row.mods.find(m => m.key === 'uabi').value.split(',');
  assert(abilities.includes('A008') && abilities.includes('Aeat'), id);
}
const jass = fs.readFileSync(here('before.j'), 'utf8');
for (const [id, chance, next] of [['aqL0',9,'aqL1'],['aqL1',12,'aqL2'],['aqL2',18,'aqL3'],['aqL3',18,'aqL4'],['ow4A',10,'ow4B'],['ow4B',20,'ow4C'],['ow4C',30,'ow4E'],['ow4E',70,'ow5E']]) {
  const call = `call tkz_Grow(tkz_u,'${id}',${chance},'${next}')`;
  const first = jass.indexOf('function tkz_EatMeatGrow');
  const second = jass.indexOf('function tkz_EatTreeGrow');
  assert(jass.slice(first, second).includes(call), 'meat ' + id);
  assert(jass.slice(second, jass.indexOf('endfunction', second)).includes(call), 'tree ' + id);
}

const candidate = here('candidate.w3x');
fs.copyFileSync(maps[0], candidate);
for (const ext of ['w3u', 'w3t']) {
  cp.execFileSync(w2l, ['putfile', candidate, 'war3map.' + ext, here('war3map.' + ext), here('put_' + ext + '.log')], {cwd:path.dirname(w2l)});
  cp.execFileSync(w2l, ['mpqget', candidate, 'war3map.' + ext, here('readback.' + ext)], {cwd:path.dirname(w2l)});
  assert.equal(hash(here('readback.' + ext)), hash(here('war3map.' + ext)));
}
const lua = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const diff = cp.execFileSync(lua, [path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate], {encoding:'utf8'});
for (const line of diff.split(/\r?\n/)) if (/^(DIFF|ADD|REMOVE)/.test(line)) assert(/^DIFF\t(?:\(attributes\)|war3map\.w3u|war3map\.w3t)\t/.test(line), line);
assert(diff.includes('added=0 removed=0'));
fs.writeFileSync(here('changes.json'), JSON.stringify(changes, null, 2));
fs.writeFileSync(here('verification.json'), JSON.stringify({passed:true, oldGold:800, newGold:400, addedMeatTo:ids, maxStageUnchanged:maxIds, existingSnakeStagesChecked:16, growthOddsMatched:true, archiveDiff:diff, inGameTested:false}, null, 2));
for (const p of maps) fs.copyFileSync(candidate, p);
assert.equal(hash(maps[0]), hash(maps[1]));
console.log('OK', hash(candidate));
