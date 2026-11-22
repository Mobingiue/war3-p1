const fs = require('fs'), path = require('path'), cp = require('child_process');
const assert = require('assert/strict'), crypto = require('crypto');
const root = path.resolve(__dirname, '../..'), local = n => path.join(__dirname, n);
const obj = require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const maps = ['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x', '侏罗纪公园-始祖复苏.w3x'].map(n => path.join(root, n));
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const lock = path.join(root, 'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const run = (exe, args) => cp.execFileSync(exe, args, {cwd:path.dirname(w2l), encoding:'utf8'});
const apply = process.argv.includes('--apply');
const before = 'aa571fc708a9e2c7143f3ec4da6b4a14';
fs.mkdirSync(lock);
try {
  for (const m of maps) assert.equal(md5(m), before);
  for (const entry of ['war3map.w3q', 'war3map.wts']) run(w2l, ['mpqget', maps[0], entry, local('current.'+entry)]);
  const parsed = obj.load(local('current.war3map.w3q'), 8);
  assert(parsed.exact);
  const model = parsed.model, originalModel = structuredClone(model);
  const lightfoot = model.custom.find(o => o.newId === 'R01Y');
  assert(lightfoot && lightfoot.oldId === 'Roch');
  const fields = {gef3:'rmvx', gba3:80, gmo3:80};
  for (const [id, value] of Object.entries(fields)) {
    const mods = lightfoot.mods.filter(m => m.id === id);
    assert.equal(mods.length, 1);
    if (id === 'gef3') assert.equal(mods[0].value, 'TRIGSTR_8120');
    else assert(Math.abs(mods[0].value - 0.15) < 0.000001);
    mods[0].value = value;
  }
  // Changing only these three fields must leave all other effects/objects intact.
  const restored = structuredClone(model);
  const r = restored.custom.find(o => o.newId === 'R01Y');
  const old = originalModel.custom.find(o => o.newId === 'R01Y');
  for (const id of Object.keys(fields)) r.mods.find(m => m.id === id).value = old.mods.find(m => m.id === id).value;
  assert.deepEqual(restored, originalModel);
  const wts = fs.readFileSync(local('current.war3map.wts'), 'utf8');
  assert(/STRING 8120\r?\n[^]*?\{\r?\nrmov\r?\n\}/.test(wts));
  const oldText = '让你健步如飞，增加幸存者15%移动速度与25%攻击速度。';
  const newText = '增加幸存者80点移动速度与25%攻击速度。';
  assert.equal(wts.split(oldText).length, 2);
  const nextWts = wts.replace(oldText, newText);
  assert.equal(nextWts.replace(newText, oldText), wts);
  fs.writeFileSync(local('patched.war3map.w3q'), obj.serialize(model));
  assert.deepEqual(obj.load(local('patched.war3map.w3q'), 8).model, model);
  fs.writeFileSync(local('patched.war3map.wts'), nextWts);
  fs.copyFileSync(maps[0], local('candidate.w3x'));
  for (const entry of ['war3map.w3q', 'war3map.wts']) {
    run(w2l, ['putfile', local('candidate.w3x'), entry, local('patched.'+entry), local(entry+'.put.log')]);
    run(w2l, ['mpqget', local('candidate.w3x'), entry, local('readback.'+entry)]);
    assert.equal(md5(local('patched.'+entry)), md5(local('readback.'+entry)));
  }
  const diff = run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',
    [path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'), maps[0], local('candidate.w3x')]);
  assert(/RESULT entries=304 .*added=0 removed=0/.test(diff));
  const changes = [...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m => m[1]);
  assert.deepEqual(changes.slice().sort(), ['(attributes)', 'war3map.w3q', 'war3map.wts'].sort());
  for (const m of maps) assert.equal(md5(m), before);
  const after = md5(local('candidate.w3x'));
  if (apply) for (const m of maps) { fs.copyFileSync(local('candidate.w3x'), m); assert.equal(md5(m), after); }
  const report = {before, after, installed:apply, unitUpgrade:'R01Y', fields,
    tooltip:{old:oldText,new:newText}, otherObjectFieldsUnchanged:true, scriptByteIdentical:true,
    archiveDiff:diff, readbackVerified:true, inGameTested:false};
  fs.writeFileSync(local('verification.json'), JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
} finally { fs.rmdirSync(lock); }
