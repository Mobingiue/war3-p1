const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const objects = require('../gameplay_fixes_20261122/objtool.cjs');

const root = path.resolve(__dirname, '../..');
const build = path.join(__dirname, 'build');
const tools = path.join(root, '工具/w3x2lni');
const ydwe = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13';
const maps = [
    path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
    path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const baseline = 'a64c208cceb6ee299331e46d3b31c1ee19bf645085452646ed07b06cf50536b6';
const castTip = '选定方向挥出雷拳，对前方扇形中的敌人造成伤害。';
const castTipWithMana = castTip + '施放消耗法力。';
const file = name => path.join(build, name);
const hash = name => createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const run = (exe, args, cwd = build) => execFileSync(exe, args, {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
const w2l = args => run(path.join(tools, 'w2l.exe'), args, tools);

function replaceOnce(text, before, after) {
    assert.equal(text.split(before).length, 2, before.slice(0, 120));
    return text.replace(before, () => after);
}

function functionText(jass, name) {
    const body = new RegExp('^function ' + name + ' takes .*?^endfunction', 'ms').exec(jass)?.[0];
    assert(body, name);
    return body;
}

function editScript(source) {
    const before = source.replace(/\r\n/g, '\n');
    const details = functionText(before, 'JP6_JobDetails');
    const preview = functionText(before, 'JPX_job_preview');
    const accounts = [];
    const skillText = details.replace(/^if choice==(\d+) then\n    return ("[^"\n]+")\nendif$/gm,
        (_, id, literal) => {
            const [background, skill] = JSON.parse(literal).split('|n');
            assert(background.startsWith('|cffffcc00【') && skill && !skill.includes('|n'), id);
            const [title, text] = skill.split('  ');
            assert(title && text && !text.includes('  '), id);
            const description = id === '159' ? replaceOnce(text, castTip, castTipWithMana) : text;
            assert(!/[\d%％\r\n|]/.test(description), id);
            const summary = '|cffffcc00【' + title + '】|r ' + description;
            const intro = new RegExp('^if choice==' + id + ' then\\n    return ("[^"\\n]+")$', 'm').exec(preview);
            assert(intro, id);
            const backgroundText = JSON.parse(intro[1]);
            assert(backgroundText.startsWith('|cffffcc00你是') && backgroundText.endsWith('|r'));
            accounts.push({ id: Number(id), confirmation: backgroundText + '\n' + summary });
            return 'if choice==' + id + ' then\n    return ' + JSON.stringify(summary) + '\nendif';
        }).replace('function JP6_JobDetails', 'function JP6_JobSkillText');
    assert.deepEqual(accounts.map(account => account.id), [156, 157, 158, 159, 160, 161]);
    assert(!skillText.includes('|n'));
    let jass = replaceOnce(before, details, skillText);
    const choice = 'JPX_job_choice[tkz_z15]';
    jass = replaceOnce(jass, 'call tkz_save_your_job(tkz_z15,JP6_JobDetails(' + choice + '))',
        'set tkz_your_job_string[tkz_z15]=JPX_job_preview(' + choice + ')+"\\n"+JP6_JobSkillText(' + choice + ')');
    for (const name of ['JPX_job_offer', 'JPX_job_tab', 'JPX_job_test_command', 'JPX_job_preview',
        'tkz_your_job', 'tkz_save_your_job', 'JP6_Punch', 'JP6_Spell']) {
        assert.equal(functionText(jass, name), functionText(before, name));
    }
    const profession = functionText(jass, 'tkz_Special_Survivors');
    assert.match(profession, /JPX_job_preview\(JPX_job_choice\[tkz_z15\]\)\+"\\n"\+JP6_JobSkillText\(JPX_job_choice\[tkz_z15\]\)\ncall tkz_your_job\(tkz_z15\)/);
    return { jass: /\r\n/.test(source) ? jass.replace(/\n/g, '\r\n') : jass, accounts };
}

function editAbility() {
    const before = objects.load(file('before.w3a'), 8);
    assert(before.exact);
    const changes = [
        ['amcs', 0, 20],
        ['aub1', null, null],
    ];
    const punch = before.model.custom.find(row => row.newId === 'A6J3');
    const levelOne = (row, id) => row.mods.find(mod => mod.id === id && mod.level === 1);
    const tip = levelOne(punch, 'aub1').value;
    changes[1][1] = tip;
    changes[1][2] = Buffer.from(replaceOnce(Buffer.from(tip, 'latin1').toString('utf8'), castTip, castTipWithMana), 'utf8').toString('latin1');
    for (const [field, previous, updated] of changes) {
        const mod = levelOne(punch, field);
        assert.equal(mod.value, previous, field);
        mod.value = updated;
    }
    fs.writeFileSync(file('war3map.w3a'), objects.serialize(before.model));
    const readback = objects.load(file('war3map.w3a'), 8);
    assert(readback.exact);
    const actual = readback.model.custom.find(row => row.newId === 'A6J3');
    for (const [field, previous, updated] of changes) {
        const mod = levelOne(actual, field);
        assert.equal(mod.value, updated, field);
        mod.value = previous;
    }
    assert(objects.serialize(readback.model).equals(before.buf), 'Unexpected ability object change');
}

function main() {
    for (const map of maps) assert.equal(hash(map), baseline, map);
    fs.mkdirSync(build, { recursive: true });
    for (const ext of ['j', 'w3a']) w2l(['mpqget', maps[0], 'war3map.' + ext, file('before.' + ext)]);
    const { jass, accounts } = editScript(fs.readFileSync(file('before.j'), 'utf8'));
    fs.writeFileSync(file('war3map.j'), jass);
    editAbility();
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
    for (const ext of ['j', 'w3a']) {
        w2l(['putfile', candidate, 'war3map.' + ext, file('war3map.' + ext), file('put-' + ext + '.log')]);
        w2l(['mpqget', candidate, 'war3map.' + ext, file('readback.' + ext)]);
        assert.equal(hash(file('readback.' + ext)), hash(file('war3map.' + ext)));
    }
    const diff = run(path.join(ydwe, 'bin/lua.exe'), [
        path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate,
    ]).trim();
    assert.match(diff, /RESULT entries=\d+ content_diffs=\d+ added=0 removed=0/);
    const changed = diff.split(/\r?\n/).filter(row => row.startsWith('DIFF\t')).map(row => row.split('\t')[1]);
    assert(changed.includes('war3map.j') && changed.includes('war3map.w3a'));
    assert(changed.every(name => ['war3map.j', 'war3map.w3a', '(listfile)', '(attributes)'].includes(name)));
    const result = {
        before: baseline, after: hash(candidate), laxusManaCost: 20,
        confirmations: accounts, originalPreviewHandlersPreserved: true,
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
    console.log(JSON.stringify({ hash: result.after, confirmations: accounts.length, laxusManaCost: 20,
        deployed: process.argv.includes('--deploy') }));
}

main();
