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
const baseline = 'dcf8eb9d54b637e7126d5e073246345eb9f546fb0ca6d5cd6e6f50718afad3cf';
const models = [
    ['s6J1', 'Ryougi Shiki-3.mdx', 'ShikiLandingSlash.mdx'],
    ['s6J2', 'Tsubaki-33.mdx', 'ShikiLandingImpact.mdx'],
];
const voices = [
    [0, 'Ryougi Shiki-WER-YY1.mp3', 2158],
    [7, 'Ryougi Shiki-WER-YX1.mp3', 2808],
    [8, 'Ryougi Shiki-WER-YX2.mp3', 572],
    [9, 'Ryougi Shiki-EWR-YX1.mp3', 3796],
];
const file = name => path.join(build, name);
const hash = name => createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const run = (exe, args, cwd = build) => execFileSync(exe, args, {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
const w2l = args => run(path.join(tools, 'w2l.exe'), args, tools);
const playerStride = 10;
const icon = 'ReplaceableTextures\\CommandButtons\\BTNJPShiki.blp';
const disabledIcon = 'ReplaceableTextures\\CommandButtonsDisabled\\DISBTNJPShiki.blp';

function once(text, before, after) {
    assert.equal(text.split(before).length, 2, before.slice(0, 150));
    return text.replace(before, () => after);
}

function fn(text, name) {
    const result = new RegExp('^function ' + name + ' takes .*?^endfunction', 'ms').exec(text);
    assert(result, name);
    return result[0];
}

function editScript(source) {
    let text = source.replace(/\r\n/g, '\n');
    function edit(name, transform) {
        const before = fn(text, name);
        text = once(text, before, transform(before));
    }
    text = once(text, '你是两仪式。', '你叫两仪式。');
    const oldGlobals = text.match(/(?:^unit array JP6_Jump\n|^real array JP6_Jump\w+\n)+/m)?.[0];
    assert.equal(oldGlobals?.trimEnd().split('\n').length, 6);
    text = once(text, oldGlobals, 'hashtable JP6_ShikiMotion=null\n');
    edit('JP6_JumpSlash', body => once(body,
        '    call DestroyEffect(AddSpecialEffect("Abilities\\\\Spells\\\\NightElf\\\\Blink\\\\BlinkTarget.mdl",x,y))\n', ''));
    const motion = fs.readFileSync(path.join(__dirname, 'shiki.j'), 'utf8').trimEnd().replace(/\r\n/g, '\n');
    assert(!/ShikiGhost|s6J0|oA75|Aizen/i.test(motion));
    text = once(text, fn(text, 'JP6_JumpTick'), motion);
    edit('JP6_Tick', body => once(body, [
        '            if JP6_Jump[id]!=null then',
        '                call JP6_JumpTick(id,JP6_Jump[id],now)',
        '            endif',
        '',
    ].join('\n'), ''));
    edit('JP6_Spell', body => {
        const block = /^(        elseif ev==EVENT_PLAYER_UNIT_SPELL_EFFECT and aid=='A6J0' then\n)([\s\S]*?)(?=^        elseif)/m.exec(body);
        assert(block && block[2].includes("set JP6_Jump[id]=caster"));
        return once(body, block[0], block[1] + [
            '            if RectContainsCoords(bj_mapInitialPlayableArea,x,y) and not IsTerrainPathable(x,y,PATHING_TYPE_WALKABILITY) then',
            '                call JP6_ShikiStart(id,caster,x,y)',
            '            endif',
            '',
        ].join('\n'));
    });
    edit('JP6_Init', body => once(body, '    call JP6_InitMedia()', '    set JP6_ShikiMotion=InitHashtable()\n    call JP6_InitMedia()'));
    edit('JP6_InitMedia', body => {
        const lines = voices.flatMap(([index, name, duration]) => [
            '    set JP6_VoicePath[' + index + ']=' + JSON.stringify('JPVoice\\' + name),
            '    set JP6_VoiceDuration[' + index + ']=' + duration,
        ]);
        return once(body, '    set JP6_VoicePath[0]="JPVoice\\\\YX-214-Z4.mp3"\n    set JP6_VoiceDuration[0]=3796',
            lines.join('\n'))
            .replaceAll('playerIndex*7+voiceIndex', 'playerIndex*' + playerStride + '+voiceIndex')
            .replace('exitwhen voiceIndex>=7', 'exitwhen voiceIndex>=' + playerStride);
    });
    edit('JP6_PlayVoice', body => once(body, 'GetPlayerId(owner)*7+voiceIndex', 'GetPlayerId(owner)*' + playerStride + '+voiceIndex'));
    edit('JP6_ClearCircle', body => once(body, 'JP6_Voice[id*7+5]', 'JP6_Voice[id*' + playerStride + '+5]'));
    assert(!text.includes('JP6_JumpAt[') && !text.includes('JP6_Jump[id]'));
    assert(!fn(text, 'JP6_Spell').includes('BlinkCaster.mdl') && !fn(text, 'JP6_JumpSlash').includes('BlinkTarget.mdl'));
    return /\r\n/.test(source) ? text.replace(/\n/g, '\r\n') : text;
}

function editObjects() {
    const abilities = objects.load(file('before.w3a'), 8);
    const units = objects.load(file('before.w3u'), 0);
    assert(abilities.exact && units.exact);
    const shiki = abilities.model.custom.find(row => row.newId === 'A6J0');
    assert.equal(shiki.oldId, 'ANcl');
    const abilityBefore = structuredClone(shiki.mods);
    for (const id of ['anam', 'atp1']) {
        const mod = shiki.mods.find(m => m.id === id);
        assert.equal(Buffer.from(mod.value, 'latin1').toString('utf8'), '直死之魔眼');
        mod.value = Buffer.from('五景崩落', 'utf8').toString('latin1');
    }
    assert(!shiki.mods.some(m => m.id === 'ahky'));
    shiki.mods.push({ id: 'ahky', type: 3, level: 0, levelRaw: Buffer.alloc(8), value: 'T', end: 0 });
    assert.equal(shiki.mods.find(m => m.id === 'aart').value, icon);
    const template = units.model.custom.find(row => row.newId === 'u6J4');
    assert.equal(template.oldId, 'hfoo');
    for (const [id, , target] of models) {
        assert(!units.model.custom.some(row => row.newId === id), id);
        const mods = template.mods.map(m => ({
            ...m, value: m.id === 'umdl' ? 'JPShiki\\' + target : m.id === 'unam' ? target : m.value,
        }));
        units.model.custom.push({ oldId: template.oldId, newId: id, mods });
    }
    fs.writeFileSync(file('war3map.w3a'), objects.serialize(abilities.model));
    fs.writeFileSync(file('war3map.w3u'), objects.serialize(units.model));
    const afterA = objects.load(file('war3map.w3a'), 8);
    const afterU = objects.load(file('war3map.w3u'), 0);
    assert(afterA.exact && afterU.exact);
    const installed = afterA.model.custom.find(row => row.newId === 'A6J0');
    assert.equal(installed.mods.find(m => m.id === 'ahky').value, 'T');
    assert.equal(installed.mods.find(m => m.id === 'acdn').value, 60);
    installed.mods = abilityBefore;
    assert(objects.serialize(afterA.model).equals(abilities.buf));
    for (const [id, , target] of models) {
        const entry = afterU.model.custom.find(row => row.newId === id);
        assert.equal(entry.mods.find(m => m.id === 'umdl').value, 'JPShiki\\' + target);
    }
    afterU.model.custom.splice(-models.length);
    assert(objects.serialize(afterU.model).equals(units.buf));
}

function assets() {
    run('tar.exe', ['-xf', path.join(__dirname, 'reference_t_assets.zip')]);
    const textures = new Map();
    for (const [, name, dest] of models) {
        const model = fs.readFileSync(file(name));
        assert.equal(model.toString('ascii', 0, 4), 'MDLX');
        let offset = 4;
        while (offset < model.length) {
            const tag = model.toString('ascii', offset, offset + 4);
            const size = model.readUInt32LE(offset + 4);
            const start = offset + 8;
            if (tag === 'TEXS') {
                assert.equal(size % 268, 0);
                for (let cursor = start; cursor < start + size; cursor += 268) {
                    const nameStart = cursor + 4;
                    const oldPath = model.toString('utf8', nameStart, model.indexOf(0, nameStart));
                    if (!oldPath) continue;
                    const leaf = path.win32.basename(oldPath);
                    const target = 'JPShiki\\' + leaf.toLowerCase();
                    assert.match(fs.readFileSync(file(leaf)).toString('ascii', 0, 4), /^BLP[12]$/);
                    textures.set(target, leaf);
                    model.fill(0, nameStart, nameStart + 260);
                    model.write(target, nameStart, 'ascii');
                }
            }
            offset = start + size;
        }
        assert.equal(offset, model.length);
        fs.writeFileSync(file(dest), model);
    }
    const blp = fs.readFileSync(file('BNTRyoug-T.blp'));
    assert.equal(blp.toString('ascii', 0, 4), 'BLP1');
    assert.equal(blp.readUInt32LE(4), 0);
    assert.equal(blp.readUInt32LE(12), 64);
    assert.equal(blp.readUInt32LE(16), 64);
    const start = blp.readUInt32LE(28);
    const length = blp.readUInt32LE(92);
    fs.writeFileSync(file('Shiki.icon.jpg'), Buffer.concat([
        blp.subarray(160, 160 + blp.readUInt32LE(156)), blp.subarray(start, start + length),
    ]));
    run('powershell.exe', ['-NoProfile', '-File',
        path.join(root, 'outputs/six_career_media_20261224/dim_icons.ps1'), '-Directory', build]);
    const pixels = fs.readFileSync(file('Shiki.icon.pixels'));
    assert.equal(pixels.length, 4096);
    const header = Buffer.alloc(156);
    const palette = Buffer.alloc(1024);
    header.write('BLP1');
    for (const [offset, value] of [[4, 1], [12, 64], [16, 64], [20, 5], [28, 1180], [92, 4096]]) {
        header.writeUInt32LE(value, offset);
    }
    for (let i = 0; i < 256; i++) {
        palette[i * 4] = Math.round((i & 3) * 30);
        palette[i * 4 + 1] = Math.round(((i >> 2) & 7) * 90 / 7);
        palette[i * 4 + 2] = Math.round((i >> 5) * 90 / 7);
        palette[i * 4 + 3] = 255;
    }
    fs.writeFileSync(file('DISBTNJPShiki.blp'), Buffer.concat([header, palette, pixels]));
    return [
        [icon, 'BNTRyoug-T.blp'], [disabledIcon, 'DISBTNJPShiki.blp'],
        ...models.map(([, , dest]) => ['JPShiki\\' + dest, dest]), ...textures,
        ...voices.map(([, name]) => {
            assert.equal(fs.readFileSync(file(name)).toString('ascii', 0, 3), 'ID3');
            return ['JPVoice\\' + name, name];
        }),
    ];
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
    for (const ext of ['j', 'w3a', 'w3u']) w2l(['mpqget', baseMap, 'war3map.' + ext, file('before.' + ext)]);
    const entries = assets();
    const jass = editScript(fs.readFileSync(file('before.j'), 'utf8'));
    fs.writeFileSync(file('war3map.j'), jass);
    editObjects();
    const blizzard = path.join(root, 'outputs/nine_jobs_20261124/blizzard.j');
    const check = run(path.join(tools, 'bin/w3x2lni-lua.exe'), [
        path.join(root, '地图解码/scripts/check_jass_jpx.lua'), file('war3map.j'), blizzard,
    ]);
    assert.match(check, /RESULT errors=0/);
    const compiler = run(path.join(ydwe, 'compiler/pjass/pjass-classic.exe'), [
        path.join(tools, 'data/enUS-1.27.1/mpq/Scripts/Common.j'), blizzard, file('war3map.j'),
    ]);
    assert.match(compiler, /Parse successful:/);
    const writes = [['war3map.j', 'war3map.j'], ['war3map.w3a', 'war3map.w3a'], ['war3map.w3u', 'war3map.w3u'], ...entries];
    const candidate = file('candidate.w3x');
    fs.copyFileSync(baseMap, candidate);
    for (const [index, [name, local]] of writes.entries()) {
        w2l(['putfile', candidate, name, file(local), file('put-' + index + '.log')]);
        w2l(['mpqget', candidate, name, file('readback-' + index)]);
        assert.equal(hash(file('readback-' + index)), hash(file(local)), name);
    }
    const diff = run(path.join(ydwe, 'bin/lua.exe'), [
        path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), baseMap, candidate,
    ]).trim();
    const added = new Set(entries.slice(2).map(([name]) => name.toLowerCase()));
    const changed = new Set([...writes.slice(0, 3).map(([name]) => name.toLowerCase()), icon.toLowerCase(), disabledIcon.toLowerCase()]);
    for (const line of diff.split(/\r?\n/)) {
        const [action, name] = line.split('\t');
        assert.notEqual(action, 'REMOVED', line);
        if (action === 'ADDED') assert(added.delete(name.toLowerCase()), line);
        if (action === 'DIFF' && !['(listfile)', '(attributes)'].includes(name)) assert(changed.delete(name.toLowerCase()), line);
    }
    assert.equal(added.size, 0);
    assert.equal(changed.size, 0);
    if (expected !== baseline) {
        const previous = run(path.join(ydwe, 'bin/lua.exe'), [
            path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate,
        ]).trim();
        const removed = previous.split(/\r?\n/).filter(line => line.startsWith('REMOVED\t'))
            .map(line => line.split('\t')[1].toLowerCase()).sort();
        assert.deepEqual(removed, ['jpshiki\\!th_daof!.blp', 'jpshiki\\b15.blp', 'jpshiki\\shikiafterimage.mdx']);
        assert(!previous.split(/\r?\n/).some(line => /^(?:DIFF|REMOVED)\tAizen-75\.mdx\t?/i.test(line)));
    }
    const result = {
        before: baseline, replaced: expected, after: hash(candidate),
        reference: '幻想风华录 A0AB / ffhl_full/triggers/T01887.lua', title: '五景崩落', hotkey: 'T',
        previewStart: '你叫两仪式。', newResources: entries.length-2,
        shikiAfterimages: false, shikiUsesAizenEffects: false,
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
    console.log(JSON.stringify({ hash: result.after, newResources: result.newResources,
        deployed: process.argv.includes('--deploy') }));
}

main();
