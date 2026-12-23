const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
const baseline = 'd67c99d1e7a8d320f0b13d801513abfed5a812b7ea838bfc18b3943aad658758';
const icons = [
    { id: 'A6J0', name: '两仪式', ref: '永盛之宴2：直死之魔眼 A0NJ', src: 'btn214-t.blp', dest: 'BTNJPShiki' },
    { id: 'A6J1', name: '五河琴里', ref: '幻想风华录：火焰羽衣 B00J', src: 'BNTKotori-D.blp', dest: 'BTNJPKotori' },
    { id: 'A6J2', name: '温蒂', ref: '幻想风华录：神之无加 A04O，原风环特效的辅助技能', src: 'BNTWindy-D.blp', dest: 'BTNJPWendy' },
    { id: 'A6J3', name: '拉克萨斯', ref: '幻想风华录：雷龙的铁拳 A04Y', src: 'BNTLaxus-E.blp', dest: 'BTNJPLaxus' },
    { id: 'A6J4', name: '御坂美琴', ref: '幻想风华录：超电磁炮 A0H8', src: 'BNTMisaka-G.blp', dest: 'BTNJPMisaka' },
    { id: 'A6J5', name: '惠惠', ref: '幻想风华录：究极爆裂魔法 A08M', src: 'BNTMegumin-T.blp', dest: 'BTNJPMegumin' },
];
const voices = [
    ['YX-214-Z4.mp3', 3796, '两仪式：专属反击原声，用于跃斩'],
    ['Kotori-D-YY1.mp3', 1370, '五河琴里：火焰羽衣触发'],
    ['Windy-F-YY1.mp3', 1274, '温蒂：神之无加，用于选定友方目标后施法'],
    ['Laxus-E-YY1.mp3', 2623, '拉克萨斯：雷龙的铁拳施放'],
    ['Misaka-G-YY1.mp3', 3636, '御坂美琴：超电磁炮施放'],
    ['Megumin-T-YY0.mp3', 3276, '惠惠：开始吟唱，吟唱中断时停止播放'],
    ['Megumin-T-YY3.mp3', 2262, '惠惠：成功引爆'],
];

const file = name => path.join(build, name);
const hash = name => createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const run = (exe, args, cwd = build) => execFileSync(exe, args, {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
const w2l = args => run(path.join(tools, 'w2l.exe'), args, tools);
const normalPath = icon => 'ReplaceableTextures\\CommandButtons\\' + icon.dest + '.blp';
const disabledPath = icon => 'ReplaceableTextures\\CommandButtonsDisabled\\DIS' + icon.dest + '.blp';
const voicePath = source => 'JPVoice\\' + source;
const raw = text => JSON.stringify(text);

function replaceOnce(text, before, after) {
    assert.equal(text.split(before).length, 2, before);
    return text.replace(before, () => after);
}

function editJass(original) {
    let jass = original.replace(/\r\n/g, '\n');
    function edit(name, before, after) {
        const fn = new RegExp('^function ' + name + ' takes .*?^endfunction', 'ms').exec(jass)?.[0];
        assert(fn, name);
        jass = replaceOnce(jass, fn, replaceOnce(fn, before, after));
    }
    jass = replaceOnce(jass, 'sound gg_snd_Cannibalize=null', [
        'sound array JP6_Voice',
        'string array JP6_VoicePath',
        'integer array JP6_VoiceDuration',
        'sound gg_snd_Cannibalize=null',
    ].join('\n'));
    const implementation = fs.readFileSync(path.join(__dirname, 'voice.j'), 'utf8').replace(/\r\n/g, '\n');
    const media = replaceOnce(implementation, '    // VOICE_PATHS', voices.flatMap(([name, duration], i) => [
        '    set JP6_VoicePath[' + i + ']=' + raw(voicePath(name)),
        '    set JP6_VoiceDuration[' + i + ']=' + duration,
    ]).join('\n'));
    const anchor = 'function JP6_Active takes unit u returns boolean';
    jass = replaceOnce(jass, anchor, media.trimEnd() + '\n\n' + anchor);
    edit('JP6_Init', '    call JP6_InitDragonTypes()', '    call JP6_InitDragonTypes()\n    call JP6_InitMedia()');
    edit('JP6_FireTick', '        call JP6_Grow(id,50.0)', '        call JP6_PlayVoice(u,1)\n        call JP6_Grow(id,50.0)');
    edit('JP6_ClearCircle', '        call RemoveUnit(JP6_Circle[id])',
        '        call StopSound(JP6_Voice[id*7+5],false,false)\n        call RemoveUnit(JP6_Circle[id])');
    edit('JP6_Blast', '    set JP6_Used[id]=true',
        '    set JP6_Used[id]=true\n    call JP6_PlayVoice(caster,6)');
    for (const [line, index] of [
        ['                set JP6_Jump[id]=caster', 0],
        ['            set JP6_WendyTarget[id]=target', 2],
        ['            call JP6_Punch(caster,target)', 3],
        ['            call JP6_Rail(id,caster,x,y)', 4],
        ["                    set JP6_Circle[id]=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),'u6J6',x,y,0.0)", 5],
    ]) {
        const indent = line.match(/^\s*/)[0];
        edit('JP6_Spell', line, line + '\n' + indent + 'call JP6_PlayVoice(caster,' + index + ')');
    }
    return /\r\n/.test(original) ? jass.replace(/\n/g, '\r\n') : jass;
}

function editAbilities() {
    const before = objects.load(file('before.w3a'), 8);
    assert(before.exact);
    const visiblePassive = before.model.custom.find(entry => entry.newId === 'AmC0' && entry.oldId === 'ACev');
    const noEvasion = visiblePassive.mods.find(mod => mod.id === 'Eev1');
    assert.equal(noEvasion.value, 0);
    const oldValues = icons.map(icon => {
        const object = before.model.custom.find(entry => entry.newId === icon.id);
        const art = object.mods.find(mod => mod.id === 'aart');
        const previous = { art: art.value, base: object.oldId };
        assert.match(previous.art, /^ReplaceableTextures\\CommandButtons\\BTN[^\\]+\.blp$/);
        art.value = normalPath(icon);
        if (icon.id === 'A6J1') {
            assert.equal(object.oldId, 'AIat');
            previous.index = object.mods.findIndex(mod => mod.id === 'Iatt');
            previous.bonus = object.mods[previous.index];
            assert.equal(previous.bonus.value, 0);
            object.mods[previous.index] = { ...noEvasion };
            object.oldId = visiblePassive.oldId;
        }
        return previous;
    });
    const patched = objects.serialize(before.model);
    fs.writeFileSync(file('war3map.w3a'), patched);
    const readback = objects.load(file('war3map.w3a'), 8);
    assert(readback.exact);
    icons.forEach((icon, index) => {
        const object = readback.model.custom.find(row => row.newId === icon.id);
        const art = object.mods.find(mod => mod.id === 'aart');
        assert.equal(art.value, normalPath(icon));
        const previous = oldValues[index];
        art.value = previous.art;
        if (previous.bonus) {
            assert.equal(object.oldId, 'ACev');
            assert.equal(object.mods[previous.index].id, 'Eev1');
            assert.equal(object.mods[previous.index].value, 0);
            object.oldId = previous.base;
            object.mods[previous.index] = previous.bonus;
        }
    });
    assert(objects.serialize(readback.model).equals(before.buf), 'Unexpected ability object change');
}

function extractMip(icon) {
    const blp = fs.readFileSync(file(icon.src));
    assert.equal(blp.toString('ascii', 0, 4), 'BLP1');
    assert.equal(blp.readUInt32LE(4), 0);
    assert.equal(blp.readUInt32LE(12), 64);
    assert.equal(blp.readUInt32LE(16), 64);
    const beginning = blp.readUInt32LE(28);
    const length = blp.readUInt32LE(92);
    const headerLength = blp.readUInt32LE(156);
    assert(beginning + length <= blp.length);
    const jpeg = Buffer.concat([blp.subarray(160, 160 + headerLength), blp.subarray(beginning, beginning + length)]);
    assert.equal(jpeg.readUInt16BE(0), 0xFFD8);
    fs.writeFileSync(file(icon.dest + '.icon.jpg'), jpeg);
}

function makeDisabledIcon(icon) {
    const header = Buffer.alloc(156);
    const palette = Buffer.alloc(1024);
    const pixels = fs.readFileSync(file(icon.dest + '.icon.pixels'));
    assert.equal(pixels.length, 4096);
    header.write('BLP1');
    header.writeUInt32LE(1, 4); // Indexed colors
    header.writeUInt32LE(64, 12);
    header.writeUInt32LE(64, 16);
    header.writeUInt32LE(5, 20); // Palette with no separate alpha plane
    header.writeUInt32LE(header.length + palette.length, 28);
    header.writeUInt32LE(pixels.length, 92);
    for (let index = 0; index < 256; index++) {
        palette[index * 4] = Math.round((index & 3) * 90 / 3);
        palette[index * 4 + 1] = Math.round(((index >> 2) & 7) * 90 / 7);
        palette[index * 4 + 2] = Math.round((index >> 5) * 90 / 7);
        palette[index * 4 + 3] = 255;
    }
    const name = 'DIS' + icon.dest + '.blp';
    fs.writeFileSync(file(name), Buffer.concat([header, palette, pixels]));
    return name;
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
    run('tar.exe', ['-xf', path.join(__dirname, 'source_media.zip')]);
    icons.forEach(extractMip);
    run('powershell.exe', ['-NoProfile', '-File', path.join(__dirname, 'dim_icons.ps1'), '-Directory', build]);
    for (const ext of ['j', 'w3a']) w2l(['mpqget', baseMap, 'war3map.' + ext, file('before.' + ext)]);
    const jass = editJass(fs.readFileSync(file('before.j'), 'utf8'));
    fs.writeFileSync(file('war3map.j'), jass);
    editAbilities();
    const blizzard = path.join(root, 'outputs/nine_jobs_20261124/blizzard.j');
    const jassCheck = run(path.join(tools, 'bin/w3x2lni-lua.exe'), [
        path.join(root, '地图解码/scripts/check_jass_jpx.lua'), file('war3map.j'), blizzard,
    ]);
    assert.match(jassCheck, /RESULT errors=0/);
    const classic = run(path.join(ydwe, 'compiler/pjass/pjass-classic.exe'), [
        path.join(tools, 'data/enUS-1.27.1/mpq/Scripts/Common.j'), blizzard, file('war3map.j'),
    ]);
    assert.match(classic, /Parse successful:/);
    const resources = [
        ['war3map.j', 'war3map.j'], ['war3map.w3a', 'war3map.w3a'],
        ...icons.flatMap(icon => [[normalPath(icon), icon.src], [disabledPath(icon), makeDisabledIcon(icon)]]),
        ...voices.map(([name]) => {
            const audio = fs.readFileSync(file(name));
            assert.equal(audio.toString('ascii', 0, 3), 'ID3', name);
            assert(audio.length>1000, name);
            assert(jass.includes(raw(voicePath(name))), name);
            return [voicePath(name), name];
        }),
    ];
    const candidate = file('candidate.w3x');
    fs.copyFileSync(baseMap, candidate);
    for (const [index, [entry, local]] of resources.entries()) {
        w2l(['putfile', candidate, entry, file(local), file('put-' + index + '.log')]);
        const readback = file('readback-' + index);
        w2l(['mpqget', candidate, entry, readback]);
        assert.equal(hash(readback), hash(file(local)), entry);
    }
    const diff = run(path.join(ydwe, 'bin/lua.exe'), [
        path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), baseMap, candidate,
    ]).trim();
    const additions = new Set(resources.slice(2).map(([name]) => name.toLowerCase()));
    const changes = new Set(['war3map.j', 'war3map.w3a']);
    for (const line of diff.split(/\r?\n/)) {
        const [action, entry] = line.split('\t');
        assert.notEqual(action, 'REMOVED', line);
        if (action === 'ADDED') assert(additions.delete(entry.toLowerCase()), line);
        if (action === 'DIFF' && !['(attributes)', '(listfile)'].includes(entry)) assert(changes.delete(entry), line);
    }
    assert.equal(additions.size, 0);
    assert.equal(changes.size, 0);
    const result = {
        before: baseline, after: hash(candidate), icons, voices, kotoriPassiveTemplate: 'ACev with zero evasion', inGameTested: false,
        jass: jassCheck.trim().split(/\r?\n/).at(-1), classic: 'passed', archive: diff,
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
    console.log(JSON.stringify({ hash: result.after, skills: icons.length, voiceClips: voices.length,
        archive: diff.split(/\r?\n/).at(-1), deployed: process.argv.includes('--deploy') }));
}

main();
