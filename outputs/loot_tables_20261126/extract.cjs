const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const assert = require('assert/strict');
const obj = require('../gameplay_fixes_20261122/objtool.cjs');

const root = path.resolve(__dirname, '../..');
const local = name => path.join(__dirname, name);
const map = path.join(root, 'D98T6_侏罗纪公园T6', '01_工作图', 'JPT6.w3x');
const w2l = path.join(root, '工具', 'w3x2lni', 'w2l.exe');
for (const [entry, name] of [['war3map.j', 'current.j'], ['war3map.w3t', 'current.w3t'], ['war3map.wts', 'current.wts']]) {
  cp.execFileSync(w2l, ['mpqget', map, entry, local(name)], {cwd: path.dirname(w2l)});
}
const source = fs.readFileSync(local('current.j'), 'utf8');
const wts = fs.readFileSync(local('current.wts'), 'utf8');
const items = obj.load(local('current.w3t')).model;
const lookup = new Map();
for (const block of wts.matchAll(/(?:^|\n)STRING\s+(\d+)\s*\r?\n([\s\S]*?)\{\s*\r?\n([\s\S]*?)\r?\n\}/g)) {
  lookup.set(Number(block[1]), block[3].trim());
}
const comments = new Map();
for (const match of wts.matchAll(/\/\/ 物品: (.{4}) \(([^\r\n)]*)\)/g)) {
  if (!comments.has(match[1])) comments.set(match[1], match[2]);
}
const allObjects = [...items.custom, ...items.original];
function clean(s) {
  if (!s) return '';
  const m = /^TRIGSTR_(\d+)$/.exec(s);
  if (m) s = lookup.get(Number(m[1])) || s;
  else s = Buffer.from(s, 'latin1').toString('utf8');
  return s.replace(/\|c[0-9a-fA-F]{8}|\|r/g, '').replace(/\|n/g, ' ').replace(/\s+/g, ' ').trim();
}
function name(id) {
  const x = allObjects.find(v => v.newId === id || v.oldId === id);
  const mod = x?.mods.find(v => v.id === 'unam' && (v.level === 0 || v.level === 1));
  return clean(mod?.value) || comments.get(id) || '';
}
const lootBlock = source.match(/function tkz_LootInit takes[^]*?endfunction/)?.[0];
assert(lootBlock);
const loot = [...lootBlock.matchAll(/set tkz_loot_items\[(\d+)\]='(.{4})'/g)].map(m => ({slot: Number(m[1]), id: m[2]}));
loot.sort((a, b) => a.slot - b.slot);
assert.equal(loot.length, 124);
assert(loot.every((r, i) => r.slot === i));
const gift = [...source.matchAll(/set udg_RandomItem\[(\d+)\]='(.{4})'/g)]
  .map(m => ({slot: Number(m[1]), id: m[2]}))
  .filter(r => r.slot >= 51 && r.slot <= 153)
  .sort((a, b) => a.slot - b.slot);
assert.equal(gift.length, 103);
assert(gift.every((r, i) => r.slot === i + 51));
const half = new Set(['I03G', 'I03Z', 'I040']);
const weight = id => half.has(id) ? 1 : 2;
const lootWeight = loot.reduce((sum, x) => sum + weight(x.id), 0);
const giftWeight = gift.reduce((sum, x) => sum + weight(x.id), 0);
const rows = list => list.map(r => ({...r, name: name(r.id), weight: weight(r.id), half: half.has(r.id)}));
const bonus = [
  ['I05W', 100], ['I061', 100], ['I04G', 100], ['I04F', 100], ['I04E', 100],
  ['ratc', 30], ['I04L', 22], ['I04P', 15], ['I04O', 12],
  ['I063', 8], ['I05Z', 6], ['I05O', 4], ['I045', 3],
].map(([id, per10000], i) => ({id, name: name(id), per10000, group: i < 5 ? '独立判定' : '共用一次判定'}));
const data = {map, lootCount: loot.length, lootWeight, giftCount: gift.length, giftWeight,
  loot: rows(loot), gift: rows(gift), bonus};
fs.writeFileSync(local('source_data.json'), JSON.stringify(data, null, 2));
console.log(JSON.stringify({lootCount: loot.length, lootWeight, giftCount: gift.length, giftWeight,
  missingNames: [...new Set([...data.loot, ...data.gift, ...data.bonus].filter(x => !x.name).map(x => x.id))],
  duplicateGiftIds: [...new Set(gift.map(x => x.id))].length, halfInLoot: loot.filter(x => half.has(x.id)).map(x => x.id),
  halfInGift: gift.filter(x => half.has(x.id)).map(x => x.id)}, null, 2));
