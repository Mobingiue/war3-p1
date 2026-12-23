const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const objects = require('../gameplay_fixes_20261122/objtool.cjs');

const root = path.resolve(__dirname, '../..');
const build = path.join(__dirname, 'build');
const tools = path.join(root, '工具/w3x2lni');
const ydwe = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13';
const maps = [
    path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
    path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const baseline = 'f41864bc873d1ebfe852b719eed035bfd374646d0ae350fd66149a2530db099b';
const file = name => path.join(build, name);
const hash = name => createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const run = (exe, args, cwd = build) => execFileSync(exe, args, {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
const w2l = args => run(path.join(tools, 'w2l.exe'), args, tools);

function functionSource(jass, name) {
    const result = new RegExp('^function ' + name + ' takes [\\s\\S]*?^endfunction', 'm').exec(jass);
    assert(result, name);
    return result[0];
}

function replaceOnce(text, before, after) {
    assert.equal(text.split(before).length, 2, before);
    return text.replace(before, () => after);
}

function editScript(source) {
    let jass = source.replace(/\r\n/g, '\n');
    function edit(name, before, after) {
        const original = functionSource(jass, name);
        jass = replaceOnce(jass, original, replaceOnce(original, before, after));
    }
    const anchor = 'function JPX_CannibalGive takes unit u returns nothing';
    jass = replaceOnce(jass, anchor, [
        'function JPX_CannibalEligible takes unit u returns boolean',
        '    return u!=null and GetUnitTypeId(u)!=0 and not IsUnitType(u,UNIT_TYPE_STRUCTURE)',
        'endfunction',
        '',
        anchor,
    ].join('\n'));
    edit('JPX_CannibalGive',
        "if u!=null and GetUnitTypeId(u)!=0 and GetUnitAbilityLevel(u,'AmC0')==0 then",
        "if JPX_CannibalEligible(u) and GetUnitAbilityLevel(u,'AmC0')==0 then");
    edit('JPX_CannibalTransfer',
        'if JPX_CannibalKills==null or old==null or fresh==null or old==fresh then',
        'if JPX_CannibalKills==null or not JPX_CannibalEligible(old) or not JPX_CannibalEligible(fresh) or old==fresh then');
    edit('JPX_CannibalOnKill',
        'if u!=null and victim!=null and u!=victim and GetUnitTypeId(u)!=0 and not JPX_GameEnded then',
        'if JPX_CannibalEligible(u) and victim!=null and u!=victim and not JPX_GameEnded then');
    jass = replaceOnce(jass,
        '恶梦和无生直接进入时长设置或无限制流程，不提供该模式菜单。无生难度不提供测试模式开关。',
        '恶梦和无生也可以选择模式，并强制开启黑暗、亡命和写实。恶梦确认模式后选择救援时长，无生确认模式后进入无限制流程。');
    for (const name of ['JPX_CannibalInit', 'JPX_ModeDraw', 'Trig_DialogDetect1_Actions',
        'Trig_DialogDetect2_Actions', 'Trig_DialogDetect3_Actions']) {
        assert.equal(functionSource(jass, name), functionSource(source.replace(/\r\n/g, '\n'), name));
    }
    return /\r\n/.test(source) ? jass.replace(/\n/g, '\r\n') : jass;
}

function checkBehavior(jass) {
    const translate = code => code.split(/\r?\n/).map(line => line.trim()
        .replace(/^function (\w+) takes (.+) returns \w+$/, (_, name, args) => {
            const params = args === 'nothing' ? '' : args.split(',').map(arg => arg.trim().split(' ')[1]).join(',');
            return 'function ' + name + '(' + params + ') {';
        })
        .replace(/\b(?:and|or|not)\b/g, op => ({ and: '&&', or: '||', not: '!' })[op])
        .replace(/^local \w+ (\w+)$/, 'let $1=null')
        .replace(/^local \w+ /, 'let ')
        .replace(/^(?:set|call) /, '')
        .replace(/\bfunction (?=\w+\))/, '')
        .replace(/^if (.*) then$/, 'if ($1) {')
        .replace(/^elseif (.*) then$/, '} else if ($1) {')
        .replace(/^else$/, '} else {')
        .replace(/^(?:endif|endfunction)$/, '}')).join('\n');
    let serial = 0;
    const make = (id, owner, building = false) => ({ id, owner, building, key: ++serial, damage: 0, skills: new Set() });
    let attacker;
    let victim;
    let entrant;
    let enumerated;
    const buttons = [];
    const context = vm.createContext({
        JPX_Wusheng: false, JPX_GameEnded: false, udg_DifLevel: 8,
        tkz_gamemode: [], udg_BlackOn: [], udg_GameLengthDialogbox2: {},
        JPX_CannibalKills: new Map(), UNIT_TYPE_STRUCTURE: true,
        GetUnitTypeId: u => u?.id ?? 0, GetHandleId: u => u.key, IsUnitType: u => u.building,
        GetUnitAbilityLevel: (u, id) => u.skills.has(id) ? 1 : 0,
        UnitAddAbility: (u, id) => u.skills.add(id), UnitMakeAbilityPermanent: () => {},
        RemoveSavedInteger: (table, _, key) => table.delete(key),
        LoadInteger: (table, _, key) => table.get(key) ?? 0,
        SaveInteger: (table, _, key, value) => table.set(key, value),
        ConvertUnitState: i => i, I2R: i => i,
        GetUnitState: u => u.damage,
        SetUnitState: (u, state, value) => { if (state === 0x12) u.damage = value; },
        GetKillingUnit: () => attacker, GetDyingUnit: () => victim, GetOwningPlayer: u => u.owner,
        IsPlayerAlly: () => false, GetEnteringUnit: () => entrant, GetEnumUnit: () => enumerated,
        DialogClear: () => { buttons.length = 0; },
        DialogAddButtonBJ: (_, label) => { buttons.push(label); return label; },
    });
    for (const name of [
        'JPX_CannibalEligible', 'JPX_CannibalGive', 'JPX_CannibalOnEnter',
        'JPX_CannibalOnExisting', 'JPX_CannibalAddBaseDamage', 'JPX_CannibalOnKill', 'JPX_CannibalTransfer',
        'JPX_ModeForced', 'JPX_ModeButton', 'JPX_ModeDraw',
    ]) vm.runInContext(translate(functionSource(jass, name)), context, { filename: name });
    context.JPX_ModeDraw();
    assert(buttons.some(label => label.startsWith('食人模式')), 'nightmare retains the optional mode');
    context.JPX_Wusheng = true;
    context.JPX_ModeDraw();
    assert(buttons.some(label => label.startsWith('食人模式')), 'Wusheng retains the optional mode');
    assert.equal(buttons.filter(label => label.includes('强制开启')).length, 3);

    const survivor = make('h000', 0);
    const predator = make('o008', 8);
    const tower = make('h005', 0, true);
    const shops = ['h04N', 'h04M', 'h04L'].map(id => make(id, 0, true));
    victim = predator;
    for (const building of [tower, ...shops]) {
        entrant = enumerated = attacker = building;
        context.JPX_CannibalOnEnter();
        context.JPX_CannibalOnExisting();
        context.JPX_CannibalOnKill();
        assert(!building.skills.has('AmC0'));
        assert.equal(building.damage, 0);
    }
    enumerated = survivor;
    context.JPX_CannibalOnExisting();
    entrant = predator;
    context.JPX_CannibalOnEnter();
    assert(survivor.skills.has('AmC0') && predator.skills.has('AmC0'));
    attacker = survivor;
    context.JPX_CannibalOnKill();
    assert.equal(survivor.damage, 1);
    context.JPX_CannibalTransfer(survivor, shops[0]);
    assert.equal(shops[0].damage, 0);
    assert(!shops[0].skills.has('AmC0'));
    const replacement = make('h000', 0);
    context.JPX_CannibalTransfer(survivor, replacement);
    assert.equal(replacement.damage, 1);
    assert(replacement.skills.has('AmC0'));
    victim = shops[1];
    attacker = predator;
    context.JPX_CannibalOnKill();
    assert.equal(predator.damage, 1);
}

function main() {
    for (const map of maps) assert.equal(hash(map), baseline, map);
    fs.mkdirSync(build, { recursive: true });
    w2l(['mpqget', maps[0], 'war3map.j', file('before.j')]);
    w2l(['mpqget', maps[0], 'war3map.w3u', file('before.w3u')]);
    const units = objects.load(file('before.w3u'), 0);
    assert(units.exact);
    const upgrades = ['h04N', 'h04M', 'h04L'].map(id => {
        const row = units.model.custom.find(entry => entry.newId === id);
        assert.equal(row.oldId, 'hhou');
        assert(!row.mods.some(mod => mod.id === 'uabi' && mod.value.split(',').includes('AmC0')));
        return [id, row.mods.find(mod => mod.id === 'uupt')?.value ?? null];
    });
    assert.deepEqual(upgrades, [['h04N', 'h04M'], ['h04M', 'h04L'], ['h04L', null]]);
    const jass = editScript(fs.readFileSync(file('before.j'), 'utf8'));
    checkBehavior(jass);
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
    ]);
    assert.match(diff, /RESULT entries=\d+ content_diffs=\d+ added=0 removed=0/);
    const changed = diff.split(/\r?\n/).filter(row => row.startsWith('DIFF\t')).map(row => row.split('\t')[1]);
    assert(changed.includes('war3map.j'));
    assert(changed.every(name => ['war3map.j', '(listfile)', '(attributes)'].includes(name)));
    const result = {
        baseline, after: hash(candidate), nightmareCanSelectCannibal: true, wushengCanSelectCannibal: true,
        structuresGetCannibalAbilityOrGrowth: false, bountyShopUpgradeChain: upgrades,
        mockedHandlerChecks: 'passed', jass: check.trim().split(/\r?\n/).at(-1), classic: 'passed',
        archive: diff.trim(), inGameTested: false,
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
    console.log(JSON.stringify(result));
}

main();
