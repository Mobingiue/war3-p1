const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const build = path.join(__dirname, 'build');
const tools = path.join(root, '工具/w3x2lni');
const ydwe = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13';
const maps = [
    path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
    path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const baseline = '075f64a7f212c3050ddbf6ed2d299a68e6b25c82d898f3c866c7f9c6316dcb4c';
const file = name => path.join(build, name);
const hash = name => createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const run = (exe, args, cwd = build) => execFileSync(exe, args, {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
const w2l = args => run(path.join(tools, 'w2l.exe'), args, tools);

function replaceOnce(text, before, after) {
    assert.equal(text.split(before).length, 2, before.slice(0, 140));
    return text.replace(before, () => after);
}

function functionText(jass, name) {
    const code = new RegExp('^function ' + name + ' takes .*?^endfunction', 'ms').exec(jass)?.[0];
    assert(code, name);
    return code;
}

function editScript(source) {
    const before = source.replace(/\r\n/g, '\n');
    const profession = functionText(before, 'tkz_Special_Survivors');
    const preview = functionText(before, 'JPX_job_preview');
    const examples = [7, 154, 155];
    for (const id of examples) {
        const branch = new RegExp('^if\\(JPX_job_choice\\[tkz_z15\\]==' + id + '\\)then\\n([\\s\\S]*?)^return$', 'm')
            .exec(profession)?.[1];
        assert(branch, id);
        assert.equal([...branch.matchAll(/^call tkz_save_your_job\(/gm)].length, 1, id);
        assert.match(branch, /^call tkz_your_job\(tkz_z15\)$/m);
    }
    const choice = 'JPX_job_choice[tkz_z15]';
    const revised = replaceOnce(profession,
        'set tkz_your_job_string[tkz_z15]=JPX_job_preview(' + choice + ')+"\\n"+JP6_JobSkillText(' + choice + ')',
        'call tkz_save_your_job(tkz_z15,JPX_job_preview(' + choice + '))');
    let jass = replaceOnce(before, profession, revised);
    jass = replaceOnce(jass, functionText(before, 'JP6_JobSkillText') + '\n\n', '');
    assert(!jass.includes('JP6_JobSkillText'));
    const confirmations = [...preview.matchAll(/^if choice==(15[6-9]|16[01]) then\n    return ("[^"\n]+")\nendif$/gm)]
        .map(([, id, encoded]) => {
            const text = JSON.parse(encoded);
            assert.match(text, /^\|cffffcc00你是[^|\n]+\|r$/);
            return { id: Number(id), text };
        });
    assert.deepEqual(confirmations.map(row => row.id), [156, 157, 158, 159, 160, 161]);
    for (const name of ['JPX_job_preview', 'JPX_job_offer', 'JPX_job_tab', 'JPX_job_test_command',
        'tkz_save_your_job', 'tkz_your_job', 'JP6_Punch', 'JP6_Spell']) {
        assert.equal(functionText(jass, name), functionText(before, name));
    }
    return { jass: /\r\n/.test(source) ? jass.replace(/\n/g, '\r\n') : jass, examples, confirmations };
}

function main() {
    for (const map of maps) assert.equal(hash(map), baseline, map);
    fs.mkdirSync(build, { recursive: true });
    w2l(['mpqget', maps[0], 'war3map.j', file('before.j')]);
    const { jass, examples, confirmations } = editScript(fs.readFileSync(file('before.j'), 'utf8'));
    fs.writeFileSync(file('war3map.j'), jass);
    const blizzard = path.join(root, 'outputs/nine_jobs_20261124/blizzard.j');
    const check = run(path.join(tools, 'bin/w3x2lni-lua.exe'), [
        path.join(root, '地图解码/scripts/check_jass_jpx.lua'), file('war3map.j'), blizzard,
    ]);
    assert.match(check, /RESULT errors=0/);
    const compiler = run(path.join(ydwe, 'compiler/pjass/pjass-classic.exe'), [
        path.join(tools, 'data/enUS-1.27.1/mpq/Scripts/Common.j'), blizzard, file('war3map.j'),
    ]);
    assert.match(compiler, /Parse successful:/);
    const candidate = file('candidate.w3x');
    fs.copyFileSync(maps[0], candidate);
    w2l(['putfile', candidate, 'war3map.j', file('war3map.j'), file('put.log')]);
    w2l(['mpqget', candidate, 'war3map.j', file('readback.j')]);
    assert.equal(hash(file('readback.j')), hash(file('war3map.j')));
    const diff = run(path.join(ydwe, 'bin/lua.exe'), [
        path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate,
    ]).trim();
    assert.match(diff, /RESULT entries=\d+ content_diffs=\d+ added=0 removed=0/);
    const changed = diff.split(/\r?\n/).filter(line => line.startsWith('DIFF\t')).map(line => line.split('\t')[1]);
    assert(changed.includes('war3map.j'));
    assert(changed.every(name => ['war3map.j', '(listfile)', '(attributes)'].includes(name)));
    const result = {
        before: baseline, after: hash(candidate), examples, confirmations,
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
    console.log(JSON.stringify({ hash: result.after, confirmations: confirmations.length, deployed: process.argv.includes('--deploy') }));
}

main();
