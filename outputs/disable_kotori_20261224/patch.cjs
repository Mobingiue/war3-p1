const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const build = path.join(__dirname, 'build');
const tools = path.join(root, '工具/w3x2lni');
const ydwe = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13';
const baseline = '2076cee8a63d60471073e9bc91cd16be451f079781ad5007e631064bf2f27df9';
const maps = [
    path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
    path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const file = name => path.join(build, name);
const hash = name => createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const run = (exe, args, cwd = build) => execFileSync(exe, args, {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
const w2l = args => run(path.join(tools, 'w2l.exe'), args, tools);

function replaceOnce(text, before, after) {
    assert.equal(text.split(before).length, 2, before.slice(0, 100));
    return text.replace(before, () => after);
}

function editScript(source) {
    let text = source.replace(/\r\n/g, '\n');
    const slots = text.match(/(?:^    set JP6_Pool\[\d+\]=\d+\n)+/m)?.[0];
    assert(slots);
    const oldPool = [...slots.matchAll(/JP6_Pool\[(\d+)\]=(\d+)/g)].map(([, index, job], i) => {
        assert.equal(Number(index), i);
        return Number(job);
    });
    assert.equal(oldPool.length, 140);
    const pool = oldPool.filter(job => job !== 157);
    assert.equal(pool.length, oldPool.length - 1);
    assert.equal(new Set(pool).size, pool.length);
    for (const job of [156, 158, 159, 160, 161]) assert(pool.includes(job));
    text = replaceOnce(text, slots, pool.map((job, i) => '    set JP6_Pool[' + i + ']=' + job + '\n').join(''));
    text = replaceOnce(text, 'return JP6_Pool[GetRandomInt(0,139)]', 'return JP6_Pool[GetRandomInt(0,138)]');
    text = replaceOnce(text, 'choice>161 or choice==151 or I2S(choice)!=raw',
        'choice>161 or choice==151 or choice==157 or I2S(choice)!=raw');
    text = replaceOnce(text, '至 -mo z161（151 暂停）。', '至 -mo z161（151、157 暂停）。');
    assert.equal([...text.matchAll(/set JPX_job_choice\[[^\]]+\]=([^\n]+)/g)]
        .map(([, value]) => value.trim()).every(value => ['choice', 'JPX_roll_job()'].includes(value)), true);
    return { pool, jass: /\r\n/.test(source) ? text.replace(/\n/g, '\r\n') : text };
}

function main() {
    for (const map of maps) assert.equal(hash(map), baseline, map);
    fs.mkdirSync(build, { recursive: true });
    w2l(['mpqget', maps[0], 'war3map.j', file('before.j')]);
    const { jass, pool } = editScript(fs.readFileSync(file('before.j'), 'utf8'));
    fs.writeFileSync(file('war3map.j'), jass);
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
    fs.copyFileSync(maps[0], candidate);
    w2l(['putfile', candidate, 'war3map.j', file('war3map.j'), file('put.log')]);
    w2l(['mpqget', candidate, 'war3map.j', file('readback.j')]);
    assert.equal(hash(file('readback.j')), hash(file('war3map.j')));
    const diff = run(path.join(ydwe, 'bin/lua.exe'), [
        path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate,
    ]).trim();
    assert.match(diff, /RESULT entries=\d+ content_diffs=\d+ added=0 removed=0/);
    const changed = diff.split(/\r?\n/).filter(row => row.startsWith('DIFF\t')).map(row => row.split('\t')[1]);
    assert(changed.includes('war3map.j'));
    assert(changed.every(name => ['war3map.j', '(listfile)', '(attributes)'].includes(name)));
    const result = {
        before: baseline, after: hash(candidate), disabledJob: { id: 157, name: '五河琴里' },
        paths: ['首抽', 'Tab 重随', '测试指定'], poolSize: pool.length,
        jass: check.trim().split(/\r?\n/).at(-1), classic: 'passed', archive: diff, inGameTested: false,
    };
    if (process.argv.includes('--deploy')) {
        for (const map of maps) assert.equal(hash(map), baseline, map);
        const replicas = maps.map((_, i) => {
            const staged = file('deploy-' + i + '.w3x');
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
    console.log(JSON.stringify({ hash: result.after, poolSize: result.poolSize, deployed: process.argv.includes('--deploy') }));
}

main();
