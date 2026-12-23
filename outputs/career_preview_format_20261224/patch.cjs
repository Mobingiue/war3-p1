const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const objects = require('../gameplay_fixes_20261122/objtool.cjs');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const build = path.join(__dirname, 'build');
const tools = path.join(root, '工具/w3x2lni');
const ydwe = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13';
const maps = [
    path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
    path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const baseline = '2ca404fc239b88dace2fc0aed70c95f5bed1e44f15fddbab678543158fa055a4';
const oldPunchTip = '选定敌人并朝它挥出雷拳，击中前方扇形范围内的敌人。自身生命上限越高，雷拳越重。获得悬赏积分会永久提高生命上限。';
const punchTip = '选定方向挥出雷拳，对前方扇形中的敌人造成伤害。自身生命上限越高，雷拳越重。获得悬赏积分会永久提高生命上限。';
const previews = [
    [156, '两仪式', '你是两仪式。兽群逼近时，你握紧短刀，看见死线从坚硬的鳞片上一直延伸到脚下。'],
    [157, '五河琴里', '你是五河琴里。你系紧黑发带，领着幸存者撤过林地。伤口再深，你也认得从身体里升起的火。'],
    [158, '温蒂', '你是天空之灭龙魔导士温蒂。你循着伤员的呼吸找到了营地，也渐渐听得出驯龙何时在忍痛。'],
    [159, '拉克萨斯', '你是雷之灭龙魔导士拉克萨斯。林子里的脚步越来越重，你站到营地入口，等那只大家伙先露头。'],
    [160, '御坂美琴', '你是常盘台的御坂美琴。你沿着营地断电的线路往外走，潮湿的空气里浮着静电，身后的灌木突然晃了起来。'],
    [161, '惠惠', '你是红魔族的魔法师惠惠。你沿着山脊寻找开阔地，打算用最拿手的魔法赶走追到营地的恐龙。'],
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

function functionText(jass, name) {
    const body = new RegExp('^function ' + name + ' takes .*?^endfunction', 'ms').exec(jass)?.[0];
    assert(body, name);
    return body;
}

function editScript(source) {
    const before = source.replace(/\r\n/g, '\n');
    const preview = functionText(before, 'JPX_job_preview');
    let after = preview;
    const details = [];
    for (const [id, name, description] of previews) {
        assert(description.startsWith('你是') && description.includes(name));
        assert(!/[\d%％|\r\n]/.test(description));
        const match = new RegExp('^if choice==' + id + ' then\\n    return ("[^"\\n]+")\\nendif$', 'm').exec(preview);
        assert(match, id);
        const original = JSON.parse(match[1]);
        assert(original.startsWith('|cffffcc00【' + name + '】|r '));
        assert.equal(original.split('|n').length, 2);
        details.push(match[0]);
        after = replaceOnce(after, match[0], 'if choice==' + id + ' then\n    return ' +
            JSON.stringify('|cffffcc00' + description + '|r') + '\nendif');
    }
    const careerDetails = 'function JP6_JobDetails takes integer choice returns string\n' +
        details.join('\n') + '\nreturn ""\nendfunction\n\n';
    let jass = replaceOnce(before, preview, careerDetails + after);
    jass = replaceOnce(jass,
        'call tkz_save_your_job(tkz_z15,JPX_job_preview(JPX_job_choice[tkz_z15]))',
        'call tkz_save_your_job(tkz_z15,JP6_JobDetails(JPX_job_choice[tkz_z15]))');
    jass = replaceOnce(jass, oldPunchTip, punchTip);
    const punch = fs.readFileSync(path.join(__dirname, 'laxus.j'), 'utf8').trimEnd().replace(/\r\n/g, '\n');
    jass = replaceOnce(jass, functionText(jass, 'JP6_Punch'), punch);
    const spell = functionText(jass, 'JP6_Spell');
    jass = replaceOnce(jass, spell, replaceOnce(spell, [
        "        elseif ev==EVENT_PLAYER_UNIT_SPELL_EFFECT and aid=='A6J3' and JP6_Enemy(caster,target) then",
        '            call JP6_Punch(caster,target)',
        '            call JP6_PlayVoice(caster,3)',
    ].join('\n'), [
        "        elseif ev==EVENT_PLAYER_UNIT_SPELL_EFFECT and aid=='A6J3' then",
        '            call JP6_Punch(caster,x,y)',
    ].join('\n')));
    for (const name of ['JPX_job_offer', 'JPX_job_tab', 'JPX_job_test_command', 'tkz_your_job']) {
        assert.equal(functionText(jass, name), functionText(before, name));
    }
    const oldCareers = preview.slice(preview.indexOf('if(choice==1)then'));
    assert(after.endsWith(oldCareers));
    return /\r\n/.test(source) ? jass.replace(/\n/g, '\r\n') : jass;
}

function editAbilities() {
    const before = objects.load(file('before.w3a'), 8);
    assert(before.exact);
    const punch = before.model.custom.find(row => row.newId === 'A6J3');
    assert.equal(punch.oldId, 'ANcl');
    const changes = [
        ['Ncl2', 1, 2], // Unit target to point target, as in the reference.
        ['Ncl6', 'forkedlightning', 'shockwave'],
        ['aran', 350, 1200],
        ['atar', 'air,ground,enemies,neutral,organic,mechanical,structure', ''],
        ['aub1', Buffer.from(oldPunchTip, 'utf8').toString('latin1'), Buffer.from(punchTip, 'utf8').toString('latin1')],
    ];
    for (const [name, previous, value] of changes) {
        const mod = punch.mods.find(m => m.id === name && m.level === 1);
        assert.equal(mod.value, previous, name);
        mod.value = value;
    }
    fs.writeFileSync(file('war3map.w3a'), objects.serialize(before.model));
    const readback = objects.load(file('war3map.w3a'), 8);
    assert(readback.exact);
    const actual = readback.model.custom.find(row => row.newId === 'A6J3');
    assert.equal(actual.mods.find(m => m.id === 'acdn').value, 65);
    for (const [name, previous, value] of changes) {
        const mod = actual.mods.find(m => m.id === name && m.level === 1);
        assert.equal(mod.value, value, name);
        mod.value = previous;
    }
    assert(objects.serialize(readback.model).equals(before.buf), 'Unexpected ability object changes');
}

function verifyPunch(jass) {
    const punch = functionText(jass, 'JP6_Punch').split(/\r?\n/).map(line => line.trim()
        .replace(/^function JP6_Punch .*$/, 'function punch(caster,aimX,aimY){')
        .replace(/\b(?:and|or|not)\b/g, op => ({ and: '&&', or: '||', not: '!' })[op])
        .replace(/^local \w+ (\w+)$/, 'let $1=null')
        .replace(/^local \w+ /, 'let ')
        .replace(/^(?:set|call) /, '')
        .replace(/^if (.*) then$/, 'if($1){')
        .replace(/^loop$/, 'while(true){')
        .replace(/^exitwhen (.*)$/, 'if($1){break}')
        .replace(/^(?:endif|endloop|endfunction)$/, '}')).join('\n');
    const caster = { x: 100, y: 200, facing: 0, maxLife: 875, live: true };
    const inside = { x: 500, y: 400, enemy: true };
    const alignedFar = { x: 2490, y: 200, enemy: true };
    const beyond = { x: 2510, y: 200, enemy: true };
    const side = { x: 500, y: 480, enemy: true };
    const rear = { x: -300, y: 200, enemy: true };
    const friendly = { x: 600, y: 200, enemy: false };
    const north = { x: 100, y: 900, enemy: true };
    const units = [inside, alignedFar, beyond, side, rear, friendly, north];
    const damage = [];
    const art = [];
    const voices = [];
    const context = vm.createContext({
        GetUnitX: unit => unit.x, GetUnitY: unit => unit.y, GetUnitFacing: unit => unit.facing,
        Atan2: Math.atan2, Cos: Math.cos, Sin: Math.sin, SquareRoot: Math.sqrt,
        bj_DEGTORAD: Math.PI / 180, bj_RADTODEG: 180 / Math.PI,
        GetUnitState: unit => unit.maxLife, UNIT_STATE_MAX_LIFE: 1,
        CreateGroup: () => [], GroupEnumUnitsInRange: group => group.push(...units),
        FirstOfGroup: group => group[0] ?? null,
        GroupRemoveUnit: group => group.shift(), DestroyGroup: () => {},
        UnitAlive: unit => unit.live, JP6_Enemy: (_, target) => target.enemy,
        SetUnitFacing: (unit, facing) => { unit.facing = facing; },
        SetUnitAnimation: () => {},
        JP6_Art: (model, x, y, angle) => art.push({ model, x, y, angle }),
        JP6_PlayVoice: (_, index) => voices.push(index),
        UnitDamageTarget: (_, target, value) => damage.push([target, value]),
        ATTACK_TYPE_CHAOS: 1, DAMAGE_TYPE_UNIVERSAL: 1, WEAPON_TYPE_WHOKNOWS: 1,
    });
    vm.runInContext(punch, context);
    context.punch(caster, 1000, 200);
    assert.deepEqual(damage, [[inside, 875], [alignedFar, 875]]);
    assert.deepEqual(art.map(({x, y, angle}) => [x, y, angle]), [[100, 200, 0], [1000, 200, 0]]);
    assert.deepEqual(voices, [3]);
    damage.length = 0;
    context.punch(caster, 100, 1000);
    assert.deepEqual(damage, [[north, 875]]);
    assert.equal(caster.facing, 90);
    damage.length = 0;
    context.punch(caster, 100, 200);
    assert.deepEqual(damage, [[north, 875]]);
}

function main() {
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
    for (const ext of ['j', 'w3a']) w2l(['mpqget', baseMap, 'war3map.' + ext, file('before.' + ext)]);
    const jass = editScript(fs.readFileSync(file('before.j'), 'utf8'));
    verifyPunch(jass);
    fs.writeFileSync(file('war3map.j'), jass);
    editAbilities();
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
    fs.copyFileSync(baseMap, candidate);
    for (const ext of ['j', 'w3a']) {
        w2l(['putfile', candidate, 'war3map.' + ext, file('war3map.' + ext), file('put-' + ext + '.log')]);
        w2l(['mpqget', candidate, 'war3map.' + ext, file('readback.' + ext)]);
        assert.equal(hash(file('readback.' + ext)), hash(file('war3map.' + ext)));
    }
    const diff = run(path.join(ydwe, 'bin/lua.exe'), [
        path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), baseMap, candidate,
    ]).trim();
    assert.match(diff, /RESULT entries=\d+ content_diffs=\d+ added=0 removed=0/);
    const changed = diff.split(/\r?\n/).filter(row => row.startsWith('DIFF\t')).map(row => row.split('\t')[1]);
    assert(changed.includes('war3map.j') && changed.includes('war3map.w3a'));
    assert(changed.every(name => ['war3map.j', 'war3map.w3a', '(listfile)', '(attributes)'].includes(name)));
    const result = {
        before: baseline, after: hash(candidate),
        previews: previews.map(([id, name, text]) => ({ id, name, text })),
        confirmedCareerDescriptionsPreservedExceptLaxus: true, oldCareerPreviewsPreserved: true,
        laxus: {
            reference: '幻想风华录 A04Y / ffhl_full/triggers/T01522.lua / ffhl_full/instant82.lua',
            target: 'point aiming, caster-centered sector', castRange: 1200, damageRadius: 2400,
            sectorHalfAngle: 30, damage: 'caster max life', simulatedHits: 'passed',
        },
        jass: check.trim().split(/\r?\n/).at(-1), classic: 'passed', archive: diff, inGameTested: false,
    };
    if (process.argv.includes('--deploy')) {
        for (const map of maps) assert.equal(hash(map), expected, map);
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
    console.log(JSON.stringify({ hash: result.after, previews: previews.length, deployed: process.argv.includes('--deploy') }));
}

main();
