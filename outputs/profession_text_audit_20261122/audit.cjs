const fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert');
const root = path.resolve(__dirname, '../..');
const source = path.resolve(root, process.argv[2] || 'outputs/dino_biology_audit_20261122');
const read = name => JSON.parse(fs.readFileSync(path.join(source, name + '.json'), 'utf8'));
const maps = read('maps'), jobs = read('jobs'), functions = read('functions'), objects = read('objects');
for (const map of maps) assert.equal(crypto.createHash('md5').update(fs.readFileSync(path.join(root, map.path))).digest('hex'), map.md5, 'Extraction is stale: ' + map.path);
assert.equal(jobs.length, 144);
assert.equal(jobs.filter(j => j.enabled).length, 124);
const display = functions.find(f => f.name === 'tkz_your_job');
assert(display.body.includes('CreateQuestBJ(0,GetPlayerName(Player(tkz_z15))+"的职业",tkz_your_job_string[tkz_z15]'));
assert(display.body.includes('DisplayTimedTextToPlayer(Player(tkz_z15),0,0,25.,tkz_your_job_string[tkz_z15])'));
const priority = [49,10,43,23,25,88,90];
const enrichment = [3,5,7,9,17,19,21,26,37,38,46,54,59,60,61,102,125];
const selectedObjects = {};
for (const [type, ids] of Object.entries({w3a:['A085','A087','A06M','A0J5','A0JA','A0J6'],w3t:['I03C','I03E','I0J9','I03P','I05I']})) {
  selectedObjects[type] = Object.fromEntries(ids.map(id => [id, objects[type][id]]));
}
const report = fs.readFileSync(path.join(__dirname, '审查与建议.md'), 'utf8');
const proposed = report.split('\n').filter(line => /^\| \d+ /.test(line)).map(line => line.split('|')[3].trim());
assert.equal(proposed.length, priority.length + enrichment.length);
assert(proposed.every(text => !/[0-9%]|冷却|攻击力|护甲值/.test(text)), 'Mechanical numbers in proposed background');
const result = {
  maps, scope: 'Static audit only; no profession text applied to maps; no in-game test',
  counts: {all: jobs.length, enabled:124, disabled:20, priority:priority.length, enrichment:enrichment.length},
  priority, enrichment,
  functions: functions.filter(f => ['tkz_save_your_job','tkz_your_job','JPX_DBible','JPX_SyncGeneAbilities','JPX_DMoon'].includes(f.name)),
  jobs, selectedObjects,
  checks: {mapHashesMatchExtraction:true, sharedOpeningAndQuestText:true, proposedBackgroundHasNoMechanicalNumbers:true}
};
fs.writeFileSync(path.join(__dirname, 'evidence.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({counts: result.counts, checks: result.checks}, null, 2));
