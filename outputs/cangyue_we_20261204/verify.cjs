const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '../..');
const sourceDir = path.join(root, '其他地图参考', '苍月之下');
const source = path.join(sourceDir, fs.readdirSync(sourceDir).find(n => n.endsWith('.w3x')));
const candidate = path.join(__dirname, '苍月之下_WE可读取.w3x');
const tool = path.join(root, '工具', 'w3x2lni', 'w2l.exe');
const run = (...args) => cp.execFileSync(tool, args, {cwd: root, encoding: 'utf8'});
const names = ['war3map.j', 'war3map.w3i', 'war3map.w3e', 'war3map.w3u', 'war3map.w3t', 'war3map.w3a', 'war3map.doo', 'war3map.imp', 'war3map.wpm'];
for (const [i, name] of names.entries()) {
  const a = path.join(__dirname, `verify_source_${i}.bin`);
  const b = path.join(__dirname, `verify_candidate_${i}.bin`);
  run('mpqget', source, name, a);
  run('mpqget', candidate, name, b);
  assert(fs.readFileSync(a).equals(fs.readFileSync(b)), `${name} changed`);
}
for (const name of ['war3map.wts', 'war3map.wtg', 'war3map.wct', 'war3mapUnits.doo']) {
  const out = path.join(__dirname, `verify_${name}`);
  run('mpqget', candidate, name, out);
  assert(fs.statSync(out).size > 0, `${name} missing`);
}
assert(fs.readFileSync(path.join(__dirname, 'verify_war3map.wts')).toString('ascii', 0, 11) === 'STRING 4760');
run('mpqinfo', candidate, path.join(__dirname, 'verify_info.txt'));
const info = fs.readFileSync(path.join(__dirname, 'verify_info.txt'), 'utf8');
assert(info.includes('total=324'));
console.log('PASS: nine core files byte-identical; WTS repaired; WTG/WCT/Units present; MPQ has 324 entries.');
