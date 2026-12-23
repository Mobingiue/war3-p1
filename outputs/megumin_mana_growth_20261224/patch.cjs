const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const objects = require('../gameplay_fixes_20261122/objtool.cjs');

const root = path.resolve(__dirname, '../..');
const build = path.join(__dirname, 'build');
const tools = path.join(root, '工具/w3x2lni');
const ydwe = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13';
const baseline = 'aad513c545988d1e386fedf8784f77a866ec5d3e46a7102675767c7f64220e76';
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
const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n').trimEnd();

function once(text, before, after) {
    assert.equal(text.split(before).length, 2, before.slice(0, 130));
    return text.replace(before, () => after);
}

function fn(text, name) {
    const match = new RegExp('^function ' + name + ' takes .*?^endfunction', 'ms').exec(text);
    assert(match, name);
    return match[0];
}

function editScript(sourceText) {
    let jass = sourceText.replace(/\r\n/g, '\n');
    function edit(name, before, after) {
        const original = fn(jass, name);
        jass = once(jass, original, once(original, before, after));
    }
    jass = once(jass, 'unit JP6_BlastTarget=null', 'unit JP6_BlastTarget=null\ninteger JP6_BlastCredit=0\nhashtable JP6_ManaBonuses=null');
    const sync = 'function JP6_SyncStats takes integer id,unit u returns nothing';
    jass = once(jass, sync, source('mana.j') + '\n\n' + sync);
    edit('JP6_SyncStats', [
        '    elseif job==158 or job==161 then',
        '        set current=GetUnitState(u,UNIT_STATE_MANA)',
        '        set maximum=GetUnitState(u,UNIT_STATE_MAX_MANA)',
        '        call SetUnitState(u,UNIT_STATE_MAX_MANA,maximum+amount)',
        '        if GetUnitState(u,UNIT_STATE_MAX_MANA)==maximum then',
        "            call JP6_StatBits(u,'6M00',R2I(JP6_Applied[id]),R2I(JP6_Growth[id]))",
        '        endif',
        '        call SetUnitState(u,UNIT_STATE_MANA,current)',
    ].join('\n'), [
        '    elseif job==158 or job==161 then',
        '        if not JP6_AddMaxMana(u,R2I(amount)) then',
        '            return',
        '        endif',
    ].join('\n'));
    jass = once(jass, fn(jass, 'JP6_BlastDeath'), source('blast.j'));
    edit('JP6_Blast', '    local unit target\n', '    local unit target\n    local integer kills=0\n');
    edit('JP6_Blast', [
        '        if JP6_Enemy(caster,target) then',
        '            set JP6_BlastCaster=caster',
        '            set JP6_BlastTarget=target',
        '            call JP6_Damage(caster,target,10.0*mana)',
        '            set JP6_BlastCaster=null',
        '            set JP6_BlastTarget=null',
        '        endif',
    ].join('\n'), [
        '        if JP6_Enemy(caster,target) and JP6_BlastHit(caster,target,10.0*mana) then',
        '            set kills=kills+1',
        '        endif',
    ].join('\n'));
    edit('JP6_Blast', '    call DestroyGroup(targets)\n', [
        '    call DestroyGroup(targets)',
        '    if kills>0 then',
        '        call JP6_Grow(id,50.0*I2R(kills))',
        '    endif',
        '',
    ].join('\n'));
    edit('MoZ_Action', 'if(tkz_gamemode[9]==false)then\nreturn\nendif', [
        'if(tkz_gamemode[9]==false)then',
        'return',
        'endif',
        'if StringCase(SubString(MoZ_c,0,6),false)=="-mo ll" then',
        'call JP6_TestMaxMana(GetTriggerPlayer(),SubString(MoZ_c,6,StringLength(MoZ_c)))',
        'return',
        'endif',
    ].join('\n'));
    edit('MoZ_Show', 'call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF0033-mo c数量|r', [
        'call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF0033-mo ll50|r  自己的幸存者法力上限增加 50")',
        'call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF0033-mo c数量|r',
    ].join('\n'));
    assert.match(fn(jass, 'JP6_Blast'), /call GroupEnumUnitsInRange\(targets,x,y,radius,null\)/);
    return /\r\n/.test(sourceText) ? jass.replace(/\n/g, '\r\n') : jass;
}

function editAbilities() {
    const before = objects.load(file('before.w3a'), 8);
    assert(before.exact);
    const template = before.model.custom.find(row => row.newId === 'A08G');
    assert.equal(template.oldId, 'AI2m');
    const records = [];
    for (let bit=0; bit<31; bit++) {
        const suffix = bit.toString(36).toUpperCase();
        const oldId = '6M0' + suffix;
        const newId = 'A6M' + suffix;
        const row = before.model.custom.find(ability => ability.newId === oldId);
        assert(row && row.oldId === 'AImm', oldId);
        assert(!before.model.custom.some(ability => ability.newId === newId), newId);
        assert.equal(row.mods.find(mod => mod.id === 'Iman').value, 2**bit);
        row.oldId = template.oldId;
        row.newId = newId;
        records.push({ oldId, newId, bonus: 2**bit });
    }
    fs.writeFileSync(file('war3map.w3a'), objects.serialize(before.model));
    const after = objects.load(file('war3map.w3a'), 8);
    assert(after.exact);
    for (const record of records) {
        const ability = after.model.custom.find(row => row.newId === record.newId);
        assert.equal(ability.oldId, 'AI2m');
        assert.equal(ability.mods.find(m => m.id === 'Iman').value, record.bonus);
        ability.oldId = 'AImm';
        ability.newId = record.oldId;
    }
    assert(objects.serialize(after.model).equals(before.buf), 'Unrelated ability changes');
    return records;
}

function verifyBehavior(jass, records) {
    const translate = code => code.split(/\r?\n/).map(line => line.trim()
        .replace(/^function (\w+) takes (.+) returns \w+$/, (_, name, args) => {
            const params = args === 'nothing' ? '' : args.split(',').map(arg => arg.trim().split(' ')[1]).join(',');
            return 'function ' + name + '(' + params + '){';
        })
        .replace(/\b(and|or|not)\b/g, op => ({ and: '&&', or: '||', not: '!' })[op])
        .replace(/^local \w+ (\w+)$/, 'let $1=null')
        .replace(/^local \w+ /, 'let ')
        .replace(/^(set|call) /, '')
        .replace(/^if (.*) then$/, 'if($1){')
        .replace(/^elseif (.*) then$/, '}else if($1){')
        .replace(/^else$/, '}else{')
        .replace(/^(endif|endloop|endfunction)$/, '}')
        .replace(/^loop$/, 'while(true){')
        .replace(/^exitwhen (.*)$/, 'if($1){break}')
        .replace(/^(before|after)=\1\/2$/, '$1=Math.trunc($1/2)')
        .replace(/'A6M0'/, String(Buffer.from('A6M0').readUInt32BE(0)))).join('\n');
    const caster = { key: 1, current: 17, max: 100, skills: new Set() };
    const bonus = new Map(records.map(row => [Buffer.from(row.newId).readUInt32BE(0), row.bonus]));
    let dying;
    let killer;
    let outcome;
    const context = vm.createContext({
        JP6_BlastCaster: null, JP6_BlastTarget: null, JP6_BlastCredit: 0, JP6_ManaBonuses: null,
        ATTACK_TYPE_NORMAL: 0, DAMAGE_TYPE_UNIVERSAL: 0, WEAPON_TYPE_WHOKNOWS: 0,
        UNIT_STATE_MANA: 'current', UNIT_STATE_MAX_MANA: 'max',
        I2R: i => i, GetHandleId: u => u.key,
        GetUnitState: (u, state) => u[state],
        SetUnitState: (u, state, value) => { if (state === 'current') u.current = value; },
        InitHashtable: () => new Map(), LoadInteger: (table, _, key) => table.get(key) ?? 0,
        SaveInteger: (table, _, key, value) => table.set(key, value),
        ModuloInteger: (a, b) => a%b,
        JPX_NineSetAbility: (u, id, on) => {
            assert(bonus.has(id), id);
            if (on && !u.skills.has(id)) { u.skills.add(id); u.max+=bonus.get(id); }
            if (!on && u.skills.delete(id)) u.max-=bonus.get(id);
        },
        GetTriggerUnit: () => dying, GetKillingUnit: () => killer, UnitAlive: u => u.alive,
        UnitDamageTarget: (source, target) => {
            if (outcome === 'survives') return true;
            dying=target;
            target.alive=false;
            killer=outcome === 'other' ? {} : outcome === 'no killer' ? null : source;
            context.JP6_BlastDeath();
            return true;
        },
    });
    for (const name of ['JP6_StatBits', 'JP6_AddMaxMana', 'JP6_BlastDeath', 'JP6_BlastHit']) {
        vm.runInContext(translate(fn(jass, name)), context, { filename: name });
    }
    let count=0;
    for (outcome of ['direct', 'survives', 'no killer', 'other', 'direct']) {
        if (context.JP6_BlastHit(caster, { alive: true }, 500)) count++;
    }
    assert.equal(count, 3);
    assert.equal(context.JP6_AddMaxMana(caster, 50*count), true);
    assert.equal(context.JP6_AddMaxMana(caster, 50), true);
    assert.equal(context.JP6_AddMaxMana(caster, 50), true);
    assert.equal(caster.max, 350);
    assert.equal(caster.current, 17);
    assert.equal(context.JP6_BlastTarget, null);
}

function main() {
    for (const map of maps) assert.equal(hash(map), baseline, map);
    fs.mkdirSync(build, { recursive: true });
    for (const ext of ['j', 'w3a']) w2l(['mpqget', maps[0], 'war3map.' + ext, file('before.' + ext)]);
    const jass = editScript(fs.readFileSync(file('before.j'), 'utf8'));
    fs.writeFileSync(file('war3map.j'), jass);
    verifyBehavior(jass, editAbilities());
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
    for (const ext of ['j', 'w3a']) {
        w2l(['putfile', candidate, 'war3map.'+ext, file('war3map.'+ext), file('put-'+ext+'.log')]);
        w2l(['mpqget', candidate, 'war3map.'+ext, file('readback.'+ext)]);
        assert.equal(hash(file('readback.'+ext)), hash(file('war3map.'+ext)));
    }
    const diff = run(path.join(ydwe, 'bin/lua.exe'), [
        path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate,
    ]).trim();
    assert.match(diff, /RESULT entries=\d+ content_diffs=\d+ added=0 removed=0/);
    const changed = diff.split(/\r?\n/).filter(line => line.startsWith('DIFF\t')).map(line => line.split('\t')[1]);
    assert(changed.includes('war3map.j') && changed.includes('war3map.w3a'));
    assert(changed.every(name => ['war3map.j', 'war3map.w3a', '(listfile)', '(attributes)'].includes(name)));
    const result = {
        before: baseline, after: hash(candidate), maxManaPerBlastKill: 50,
        testCommand: '-mo ll50', testCommandRestoresMana: false, multiKillSimulation: 'passed',
        jass: check.trim().split(/\r?\n/).at(-1), classic: 'passed', archive: diff, inGameTested: false,
    };
    if (process.argv.includes('--deploy')) {
        for (const map of maps) assert.equal(hash(map), baseline, map);
        const replicas = maps.map((_, index) => {
            const staged = file('deploy-'+index+'.w3x');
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
    console.log(JSON.stringify({ hash: result.after, maxManaPerBlastKill: 50, command: result.testCommand,
        deployed: process.argv.includes('--deploy') }));
}

main();
