import fs from 'node:fs/promises';
import path from 'node:path';
import {FileBlob, Workbook, SpreadsheetFile} from '@oai/artifact-tool';

const dir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, ''));
const data = JSON.parse(await fs.readFile(path.join(dir, 'source_data.json'), 'utf8'));
const book = Workbook.create();
const font = 'Arial';
const dark = '#23364D';
const pale = '#EAF0F6';

function setup(sheet, title, rule, totalLabel, total, lastCol) {
  sheet.showGridLines = false;
  sheet.getRange('A1').values = [[title]];
  sheet.getRange('A2').values = [['来源：当前地图的奖励脚本与物品数据（2026-11-26，提交 cb006b8）']];
  sheet.getRange('A3').values = [[rule]];
  sheet.getRange('A4').values = [[totalLabel]];
  sheet.getRange('B4').values = [[total]];
  sheet.getRange(`A1:${lastCol}4`).format.font = {name: font, size: 10, color: dark};
  sheet.getRange('A1').format.font = {name: font, size: 15, bold: true, color: dark};
  sheet.getRange('A4:B4').format.fill = pale;
  sheet.getRange('A4:B4').format.font = {name: font, size: 10, bold: true, color: dark};
  sheet.getRange(`A6:${lastCol}6`).format.fill = dark;
  sheet.getRange(`A6:${lastCol}6`).format.font = {name: font, size: 10, bold: true, color: '#FFFFFF'};
  sheet.getRange(`A6:${lastCol}6`).format.horizontalAlignment = 'center';
  sheet.getRange(`A6:${lastCol}6`).format.verticalAlignment = 'center';
  sheet.getRange(`A6:${lastCol}6`).format.rowHeight = 27;
  sheet.freezePanes.freezeRows(6);
  sheet.tabColor = dark;
}

const residue = book.worksheets.add('战利品残骸');
setup(residue, '战利品残骸奖励表', '每次至少掉落 1 件；之后每次有 50% 概率追加，最多追加 10 件。同次抽取不重复。', '普通池总权重', data.lootWeight, 'F');
residue.getRange('A6:F6').values = [['池中位置', '物品ID', '物品名称', '抽取权重', '首件概率', '说明']];
const residueRows = data.loot.map(x => [x.slot, x.id, x.name, x.weight, null, x.half ? '攻击力超过 40，权重减半' : '']);
residue.getRangeByIndexes(6, 0, residueRows.length, 6).values = residueRows;
residue.getRangeByIndexes(6, 4, residueRows.length, 1).formulas = residueRows.map((_, i) => [`=D${i + 7}/$B$4`]);
residue.getRange(`E7:E${residueRows.length + 6}`).setNumberFormat('0.000%');
for (const [col, width] of [['A', 14], ['B', 14], ['C', 38], ['D', 14], ['E', 16], ['F', 34]]) residue.getRange(`${col}:${col}`).format.columnWidth = width;
residue.getRange(`A7:F${residueRows.length + 6}`).format.font = {name: font, size: 10, color: dark};
residue.getRange(`D7:E${residueRows.length + 6}`).format.horizontalAlignment = 'right';
residue.tables.add(`A6:F${residueRows.length + 6}`, true, 'ResidueLoot');

const gift = book.worksheets.add('礼物');
setup(gift, '礼物奖励表', '每个礼物抽取 1 件。相同物品占多个槽位时，单次概率已合并。', '奖励池总权重', data.giftWeight, 'H');
gift.getRange('A6:H6').values = [['物品ID', '物品名称', '池中槽位', '份数', '单份权重', '合计权重', '单次概率', '说明']];
const grouped = new Map();
for (const row of data.gift) {
  if (!grouped.has(row.id)) grouped.set(row.id, {id: row.id, name: row.name, slots: [], weight: row.weight, half: row.half});
  grouped.get(row.id).slots.push(row.slot);
}
const giftRows = [...grouped.values()].map(x => [x.id, x.name, x.slots.join(', '), x.slots.length, x.weight, x.slots.length * x.weight, null, x.half ? '攻击力超过 40，单份权重减半' : '']);
gift.getRangeByIndexes(6, 0, giftRows.length, 8).values = giftRows;
gift.getRangeByIndexes(6, 6, giftRows.length, 1).formulas = giftRows.map((_, i) => [`=F${i + 7}/$B$4`]);
gift.getRange(`G7:G${giftRows.length + 6}`).setNumberFormat('0.000%');
for (const [col, width] of [['A', 14], ['B', 38], ['C', 24], ['D', 10], ['E', 14], ['F', 14], ['G', 16], ['H', 35]]) gift.getRange(`${col}:${col}`).format.columnWidth = width;
gift.getRange(`A7:H${giftRows.length + 6}`).format.font = {name: font, size: 10, color: dark};
gift.getRange(`D7:G${giftRows.length + 6}`).format.horizontalAlignment = 'right';
gift.tables.add(`A6:H${giftRows.length + 6}`, true, 'GiftLoot');

const bonus = book.worksheets.add('残骸额外奖励');
setup(bonus, '残骸额外奖励', '前 5 项各自独立判定；后 8 项共用一次随机判定，彼此互斥。', '额外奖励种类', data.bonus.length, 'E');
bonus.getRange('A6:E6').values = [['物品ID', '物品名称', '判定方式', '单次掉落概率', '说明']];
const bonusRows = data.bonus.map(x => [x.id, x.name, x.group, x.per10000 / 10000, x.group === '独立判定' ? '每种单独判定，可同时掉落' : '本组最多掉落一件']);
bonus.getRangeByIndexes(6, 0, bonusRows.length, 5).values = bonusRows;
bonus.getRange(`D7:D${bonusRows.length + 6}`).setNumberFormat('0.000%');
for (const [col, width] of [['A', 14], ['B', 38], ['C', 18], ['D', 19], ['E', 35]]) bonus.getRange(`${col}:${col}`).format.columnWidth = width;
bonus.getRange(`A7:E${bonusRows.length + 6}`).format.font = {name: font, size: 10, color: dark};
bonus.getRange(`D7:D${bonusRows.length + 6}`).format.horizontalAlignment = 'right';
bonus.tables.add(`A6:E${bonusRows.length + 6}`, true, 'ResidueBonus');

book.recalculate();
for (const [sheetName, range, file] of [
  ['战利品残骸', 'A1:F19', 'preview_residue.png'],
  ['礼物', 'A1:H19', 'preview_gift.png'],
  ['残骸额外奖励', 'A1:E19', 'preview_bonus.png'],
]) {
  const inspected = await book.inspect({kind: 'table', range: `${sheetName}!${range}`, include: 'values,formulas', tableMaxRows: 19, tableMaxCols: 8});
  console.log(sheetName, inspected.ndjson.slice(0, 1800));
  const preview = await book.render({sheetName, range, scale: 1.4, format: 'png'});
  await fs.writeFile(path.join(dir, file), new Uint8Array(await preview.arrayBuffer()));
}
const errors = await book.inspect({kind: 'match', searchTerm: '#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!', options: {useRegex: true, maxResults: 50}, summary: 'formula errors'});
console.log('formula_errors', errors.ndjson.slice(0, 1200));
const output = await SpreadsheetFile.exportXlsx(book);
const outputPath = path.join(dir, '战利品残骸与礼物奖励表.xlsx');
await output.save(outputPath);
const reopened = await SpreadsheetFile.importXlsx(await FileBlob.load(outputPath));
const sheets = ['战利品残骸', '礼物', '残骸额外奖励'].map(name => reopened.worksheets.getItem(name));
if (sheets.some(x => !x)) throw new Error('Missing worksheet after export');
const lastResidue = sheets[0].getRange(`B${residueRows.length + 6}:C${residueRows.length + 6}`).values[0];
const lastGift = sheets[1].getRange(`A${giftRows.length + 6}:B${giftRows.length + 6}`).values[0];
const lastBonus = sheets[2].getRange(`A${bonusRows.length + 6}:B${bonusRows.length + 6}`).values[0];
if (lastResidue[0] !== residueRows.at(-1)[1] || lastGift[0] !== giftRows.at(-1)[0] || lastBonus[0] !== bonusRows.at(-1)[0]) throw new Error('Last source row was lost during export');
console.log(JSON.stringify({residue: residueRows.length, gift: giftRows.length, giftSlots: data.gift.length, bonus: bonusRows.length, output: outputPath}));
