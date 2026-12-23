const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const build = path.join(__dirname, 'build');
const tools = path.join(root, '工具/w3x2lni');
const ydwe = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13';
const baseline = '13812c3da1197c2a4d811e2e8512db2c5821c197037af756810ceec4c3f7c67a';
const maps = [
    path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
    path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const file = name => path.join(build, name);
const hash = name => createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const run = (exe, args, cwd = build) => execFileSync(exe, args, { cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const w2l = args => run(path.join(tools, 'w2l.exe'), args, tools);

const expected = process.argv.find(arg => arg.startsWith('--replace='))?.slice(10) ?? baseline;
for (const map of maps) assert.equal(hash(map), expected, map);
fs.mkdirSync(build, { recursive: true });
let baseMap = maps[0];
if (expected !== baseline) {
    const saved = path.join(root, '.git/lfs/objects', baseline.slice(0, 2), baseline.slice(2, 4), baseline);
    baseMap = file('baseline.w3x');
    fs.copyFileSync(saved, baseMap);
    assert.equal(hash(baseMap), baseline);
}
w2l(['mpqget', baseMap, 'war3map.j', file('before.j')]);
const oldScript = fs.readFileSync(file('before.j'), 'utf8');
const bounty = /^function JP6_Bounty takes player p,integer points returns nothing[\s\S]*?^endfunction/m.exec(oldScript)?.[0];
assert(bounty);
const grow = /(if JPX_job_choice\[id\]==156 then\r?\n\s+call JP6_Grow\(id,)6\.0(\))/;
assert.match(bounty, grow);
const updatedBounty = bounty.replace(grow, (_, call, end) => call + '1.0' + end);
assert.equal(updatedBounty.replace('JP6_Grow(id,1.0)', 'JP6_Grow(id,6.0)'), bounty);
assert.equal(oldScript.split(bounty).length, 2);
const slash = /^function JP6_JumpSlash takes unit caster returns nothing[\s\S]*?^endfunction/m.exec(oldScript)?.[0];
assert(slash);
const oldDamage = 'call JP6_Damage(caster,target,0.20*GetWidgetLife(target)+2.0*attack)';
const newDamage = 'call JP6_Damage(caster,target,0.20*GetWidgetLife(target)+20.0*attack)';
assert.equal(slash.split(oldDamage).length, 2);
assert.equal(oldScript.split(slash).length, 2);
const updated = oldScript.replace(bounty, () => updatedBounty)
    .replace(slash, () => slash.replace(oldDamage, newDamage));
fs.writeFileSync(file('war3map.j'), updated);

const blizzard = path.join(root, 'outputs/nine_jobs_20261124/blizzard.j');
const check = run(path.join(tools, 'bin/w3x2lni-lua.exe'), [
    path.join(root, '地图解码/scripts/check_jass_jpx.lua'), file('war3map.j'), blizzard,
]);
assert.match(check, /RESULT errors=0/);
const classic = run(path.join(ydwe, 'compiler/pjass/pjass-classic.exe'), [
    path.join(tools, 'data/enUS-1.27.1/mpq/Scripts/Common.j'), blizzard, file('war3map.j'),
]);
assert.match(classic, /Parse successful:/);
const candidate = file('candidate.w3x');
fs.copyFileSync(baseMap, candidate);
w2l(['putfile', candidate, 'war3map.j', file('war3map.j'), file('put.log')]);
w2l(['mpqget', candidate, 'war3map.j', file('readback.j')]);
assert.equal(hash(file('readback.j')), hash(file('war3map.j')));
const diff = run(path.join(ydwe, 'bin/lua.exe'), [
    path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), baseMap, candidate,
]).trim();
assert.match(diff, /RESULT entries=\d+ content_diffs=\d+ added=0 removed=0/);
const changed = diff.split(/\r?\n/).filter(line => line.startsWith('DIFF\t')).map(line => line.split('\t')[1]);
assert(changed.includes('war3map.j'));
assert(changed.every(name => ['war3map.j', '(listfile)', '(attributes)'].includes(name)));
const result = {
    before: baseline, after: hash(candidate), job: '两仪式', attackIncreasePerBounty: 1,
    jumpSlashAttackMultiplier: 20, jumpSlashTargetCurrentLifeFraction: 0.20,
    jass: check.trim().split(/\r?\n/).at(-1), classic: 'passed', archive: diff, inGameTested: false,
};
if (process.argv.includes('--deploy')) {
    for (const map of maps) assert.equal(hash(map), expected, map);
    const replicas = maps.map((_, index) => {
        const staged = file('deploy-' + index + '.w3x');
        fs.copyFileSync(candidate, staged);
        assert.equal(hash(staged), result.after);
        return staged;
    });
    fs.renameSync(replicas[0], maps[0]);
    try {
        fs.renameSync(replicas[1], maps[1]);
    } catch (error) {
        fs.copyFileSync(maps[1], maps[0]);
        throw error;
    }
    for (const map of maps) assert.equal(hash(map), result.after, map);
}
fs.writeFileSync(path.join(__dirname, 'verification.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ hash: result.after, attackIncreasePerBounty: 1, jumpSlashAttackMultiplier: 20,
    deployed: process.argv.includes('--deploy') }));
