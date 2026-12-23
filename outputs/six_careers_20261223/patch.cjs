const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const obj = require('../gameplay_fixes_20261122/objtool.cjs');
const characters = require('../career_pool_20261223/characters.json');

const root = path.resolve(__dirname, '../..');
const scratch = path.join(__dirname, 'build');
const gameTools = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13';
const tools = path.join(root, '工具/w3x2lni');
const maps = [
    path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
    path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const baseline = 'd96d7a981fd3de6458059ab10a4204ad7d6b6ec0fc87f83b714dfe032bf18faa';
const candidate = path.join(scratch, 'candidate.w3x');
const file = name => path.join(scratch, name);
const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
const hash = name => createHash('sha256').update(fs.readFileSync(name)).digest('hex');
const run = (exe, args, cwd = scratch) => execFileSync(exe, args, {
    cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
});
const w2l = args => run(path.join(tools, 'w2l.exe'), args, tools);
const mpqget = (map, name, output) => w2l(['mpqget', map, name, output]);
const mod = (id, type, value, level = 0, data = 0) => {
    const levelRaw = Buffer.alloc(8);
    levelRaw.writeInt32LE(level, 0);
    levelRaw.writeInt32LE(data, 4);
    return { id, type, value: type === 3 ? Buffer.from(value, 'utf8').toString('latin1') : value, level, levelRaw };
};

const skills = [
    ['A6J0', 'BTNBearBlink', 'blink', 2, 60, 0, 450, 260, 0, '',
        '选择可落脚的位置跃出，落地时斩击周围敌人。敌人剩余生命越多，斩击越重。完成悬赏会永久提高基础攻击，并增强斩击。'],
    ['A6J1', 'BTNImmolationOn', '', 0, 0, 0, 0, 0, 0, '',
        '生命过低时自动燃起炎魔之火，永久提高生命上限，并持续恢复生命。回复期间再次受伤，火焰会熄灭。'],
    ['A6J2', 'BTNHeal', 'healingwave', 1, 120, 0, 700, 0, 0, 'air,ground,friend,player,self,organic',
        '选择友方幸存者或驯龙，持续为其恢复生命。恐龙饮食研究越深入，治疗越强。自己的驯龙进食后，温蒂的法力上限永久提高。'],
    ['A6J3', 'BTNMonsoon', 'forkedlightning', 1, 65, 0, 350, 0, 0, 'air,ground,enemies,neutral,organic,mechanical,structure',
        '选定敌人并朝它挥出雷拳，击中前方扇形范围内的敌人。自身生命上限越高，雷拳越重。获得悬赏积分会永久提高生命上限。'],
    ['A6J4', 'BTNLightningBolt', 'carrionswarm', 2, 20, 20, 1200, 0, 0, '',
        '选定方向，将硬币加速射出，从近到远贯穿沿途敌人。每次贯穿的目标数有限。施放消耗法力，伤害固定。'],
    ['A6J5', 'BTNClusterRockets', 'rainoffire', 2, 0, 0, 850, 0, 3, '',
        '选定落点吟唱，完成后耗尽剩余法力，引爆法阵。耗去的法力越多，爆炸越强、范围越大。爆裂魔法直接击杀目标会永久提高法力上限。施放后陷入低血量并短暂倒地，正午恢复施放机会。'],
];
const backgrounds = [
    '两仪式从林间捡回自己的短刀。兽群逼近时，她看见了熟悉的死线，从坚硬的鳞片上一直延伸到脚下。',
    '五河琴里重新系紧黑发带，领着幸存者撤过林地。伤口再深，她也认得那股从身体里升起的火。',
    '天空之灭龙魔导士温蒂循着伤员的呼吸找到了营地。和驯龙相处久了，她也渐渐听得出它们何时在忍痛。',
    '雷之灭龙魔导士拉克萨斯听见林子里的脚步越来越重，便站到营地入口，等那只大家伙先露头。',
    '常盘台的御坂美琴沿着营地断电的线路往外走。潮湿的空气里浮着静电，身后的灌木突然晃了起来。',
    '红魔族的魔法师惠惠沿着山脊寻找开阔地。若要把追到营地的恐龙赶开，她已经决定用自己最拿手的魔法。',
];
const visualUnits = [
    ['u6J1', 'Laxus-5.mdx'],
    ['u6J2', 'Laxus-2.mdx'],
    ['u6J3', 'Misaka-4.mdx'],
    ['u6J4', 'Saber-28.mdx'],
    ['u6J5', 'Misaka-27.mdx'],
    ['u6J6', 'Megumin-14.mdx'],
    ['u6J7', 'Megumin-1.mdx'],
    ['u6J8', 'Megumin-16.mdx'],
];

function editScript(jass) {
    const replace = (before, after) => {
        assert.equal(jass.split(before).length, 2, before.slice(0, 130));
        jass = jass.replace(before, () => after);
    };
    const functionBody = name => {
        const match = new RegExp('^function ' + name + ' takes .*?^endfunction', 'ms').exec(jass);
        assert(match, name);
        return match[0];
    };
    const roll = functionBody('JPX_roll_job');
    const oldSlots = [...roll.matchAll(/GetRandomInt\(1,\d+\)==(\d+)\)then[^\n]*\nreturn (\d+)/g)];
    assert.equal(oldSlots.length, 155);
    const pool = oldSlots.filter(([, result, id]) => result === '1' && id !== '151').map(row => Number(row[2]));
    pool.push(...characters.map(row => row[0]));
    assert.equal(new Set(pool).size, 140);
    const entries = pool.map((id, index) => '    set JP6_Pool[' + index + ']=' + id);
    replace(roll, 'function JPX_roll_job takes nothing returns integer\n    return JP6_Pool[GetRandomInt(0,139)]\nendfunction');
    replace('\nglobals\n', '\nglobals\ninteger array JP6_Pool\n' + source('globals.j'));
    const types = [...jass.matchAll(/^    call SaveBoolean\(JPX_DragonTypes,0,'[^']{4}',true\)\n/gm)];
    assert.equal(types.length, 302);
    const dragonStart = functionBody('JPX_DragonStart');
    let dragonEdit = dragonStart.replace('set JPX_DragonTypes=InitHashtable()', 'call JP6_InitDragonTypes()');
    for (const [line] of types) dragonEdit = dragonEdit.replace(line, '');
    replace(dragonStart, dragonEdit);
    const sharedTypes = 'function JP6_InitDragonTypes takes nothing returns nothing\n' +
        '    if JPX_DragonTypes!=null then\n        return\n    endif\n    set JPX_DragonTypes=InitHashtable()\n' +
        types.map(x => x[0]).join('') + 'endfunction\n\n';
    const start = 'function tkz_Special_Survivors takes integer tkz_z15 returns nothing';
    replace(start, sharedTypes + source('careers.j') + '\n' + start);
    const descriptions = characters.map((row, index) => 'if choice==' + row[0] + ' then\n    return ' +
        JSON.stringify('|cffffcc00【' + row[1] + '】|r ' + backgrounds[index] + '|n' + row[2] +
            '  ' + skills[index][10]) + '\nendif').join('\n');
    const preview = 'function JPX_job_preview takes integer choice returns string\n';
    replace(preview, preview + descriptions + '\n');
    const career = 'set tkz_your_job_string[tkz_z15]=""\n//修改职业位置';
    replace(career, career + '\nif JPX_job_choice[tkz_z15]>=156 and JPX_job_choice[tkz_z15]<=161 then\n' +
        'call JP6_Init()\ncall tkz_save_your_job(tkz_z15,JPX_job_preview(JPX_job_choice[tkz_z15]))\n' +
        'call tkz_your_job(tkz_z15)\nreturn\nendif');
    replace('function JPX_InitJobReroll takes nothing returns nothing\n',
        'function JPX_InitJobReroll takes nothing returns nothing\n' + entries.join('\n') + '\n');
    replace('choice>155 or I2S(choice)!=raw', 'choice>161 or choice==151 or I2S(choice)!=raw');
    replace('职业编号无效，请输入 -mo z1 至 -mo z155。', '职业编号无效，请输入 -mo z1 至 -mo z161（151 暂停）。');
    const bounty = 'local string tkz_msg\ncall GroupEnumUnitsOfPlayer(tkz_g,tkz_p,null)';
    replace(bounty, 'local string tkz_msg\ncall JP6_Bounty(tkz_p,tkz_pp)\ncall GroupEnumUnitsOfPlayer(tkz_g,tkz_p,null)');
    for (const [name, unit, growth] of [
        ['tkz_forage_meat_settle_ex', 'tkz_u', 'tkz_EatMeatGrow'],
        ['tkz_forage_tree_settle_ex', 'tkz_u', 'tkz_EatTreeGrow'],
        ['Trig_EatTree_Actions', 'tkz_unit', 'tkz_EatTreeGrow'],
        ['MoZ_CookedMeat', 'MoZ_u', 'MoZ_EatOnce'],
    ]) {
        const body = functionBody(name);
        const line = name === 'MoZ_CookedMeat' ? 'set MoZ_u=MoZ_EatOnce(MoZ_u)' : 'call ' + growth + '(' + unit + ')';
        assert.equal(body.split(line).length, 2, name);
        replace(body, body.replace(line, 'call JP6_Feed(' + unit + ')\n' + line));
    }
    assert(jass.includes('call JPX_InitJobReroll()'));
    return { jass, pool };
}

function writeObjects(ext, levelBytes, newObjects) {
    const before = obj.load(file('before.' + ext), levelBytes);
    assert(before.exact);
    for (const row of newObjects) {
        assert(!before.model.custom.some(existing => existing.newId === row.newId), row.newId);
        before.model.custom.push(row);
    }
    const output = file('war3map.' + ext);
    fs.writeFileSync(output, obj.serialize(before.model));
    const checked = obj.load(output, levelBytes);
    assert(checked.exact);
    for (const row of newObjects) {
        const actual = checked.model.custom.find(existing => existing.newId === row.newId);
        assert.equal(actual.oldId, row.oldId);
        assert.deepEqual(actual.mods.map(m => [m.id, m.type, m.value, m.level]),
            row.mods.map(m => [m.id, m.type, m.value, levelBytes ? m.level : 0]));
    }
    checked.model.custom.splice(-newObjects.length);
    assert(obj.serialize(checked.model).equals(before.buf), 'pre-existing object records changed: ' + ext);
}

function abilityObjects(current) {
    const iconRoot = 'ReplaceableTextures\\CommandButtons\\';
    const abilities = skills.map(([id, icon, order, target, cool, mana, castRange, area, hold, targets, desc], index) => {
        const name = characters[index][2];
        assert(!current.custom.some(row => row.mods.some(m => m.id === 'Ncl6' && m.value === order)), order);
        const common = [
            mod('anam', 3, name), mod('aart', 3, iconRoot + icon + '.blp'), mod('abpx', 0, 3),
            mod('abpy', 0, 2), mod('alev', 0, 1), mod('aite', 0, 0), mod('aher', 0, 0),
            mod('areq', 3, ''), mod('atp1', 3, name, 1), mod('aub1', 3, desc, 1),
        ];
        if (!order) {
            return { oldId: 'AIat', newId: id, mods: [...common, mod('Iatt', 0, 0, 1, 1)] };
        }
        const channel = [
            mod('Ncl1', 2, hold, 1, 1), mod('Ncl2', 0, target, 1, 2),
            mod('Ncl3', 0, area ? 3 : 1, 1, 3), mod('Ncl4', 2, 0, 1, 4),
            mod('Ncl5', 0, 0, 1, 5), mod('Ncl6', 3, order, 1, 6),
            mod('acdn', 2, cool, 1), mod('amcs', 0, mana, 1), mod('aran', 2, castRange, 1),
            mod('aare', 2, area, 1), mod('atar', 3, targets, 1), mod('acap', 3, ''),
            mod('acat', 3, ''), mod('aeat', 3, ''), mod('atat', 3, ''),
        ];
        return { oldId: 'ANcl', newId: id, mods: [...common, ...channel] };
    });
    const originalLife = current.custom.find(row => row.newId === 'ML00');
    assert(originalLife && originalLife.mods.some(m => m.id === 'Ilif'));
    for (const [prefix, base, field] of [['6H0', originalLife.oldId, 'Ilif'], ['6M0', 'AImm', 'Iman']]) {
        for (let bit = 0; bit < 31; bit++) {
            abilities.push({
                oldId: base, newId: prefix + bit.toString(36).toUpperCase(), mods: [
                    mod('alev', 0, 1), mod('aite', 0, 1), mod('aher', 0, 0), mod('areq', 3, ''),
                    mod(field, 0, 2 ** bit, 1, 1),
                ],
            });
        }
    }
    return abilities;
}

function visualFiles() {
    const zip = path.join(root, 'outputs/career_pool_20261223/六人职业特效素材.zip');
    run('tar.exe', ['-xf', zip, 'JPFX']);
    const models = new Set(['Kotori-3.mdx', 'Windy-7.mdx', ...visualUnits.map(x => x[1])]);
    const assets = new Set(models);
    for (const model of models) {
        const buffer = fs.readFileSync(file('JPFX/' + model));
        assert.equal(buffer.toString('ascii', 0, 4), 'MDLX');
        let offset = 4;
        while (offset < buffer.length) {
            const tag = buffer.toString('ascii', offset, offset + 4);
            const size = buffer.readUInt32LE(offset + 4);
            const start = offset + 8;
            if (tag === 'TEXS') {
                assert.equal(size % 268, 0);
                for (let entry = start; entry < start + size; entry += 268) {
                    const texture = buffer.toString('utf8', entry + 4, buffer.indexOf(0, entry + 4));
                    if (texture) {
                        assert.match(texture, /^JPFX\\[^\\/]+\.blp$/i);
                        assets.add(texture.slice(5));
                    }
                }
            }
            offset = start + size;
        }
        assert.equal(offset, buffer.length, model);
    }
    return [...assets].sort();
}

function main() {
    for (const description of [...backgrounds, ...skills.map(skill => skill[10])]) assert(!/\d|[%％]/.test(description), description);
    const expectedInstalled = process.argv.find(arg => arg.startsWith('--replace='))?.slice(10) ?? baseline;
    for (const map of maps) assert.equal(hash(map), expectedInstalled, map);
    fs.mkdirSync(file('readback'), { recursive: true });
    let baseMap = maps[0];
    if (expectedInstalled !== baseline) {
        const savedObject = path.join(root, '.git/lfs/objects', baseline.slice(0, 2), baseline.slice(2, 4), baseline);
        baseMap = file('baseline.w3x');
        fs.copyFileSync(savedObject, baseMap);
    }
    assert.equal(hash(baseMap), baseline, baseMap);
    for (const ext of ['j', 'w3a', 'w3u', 'w3q']) mpqget(baseMap, 'war3map.' + ext, file('before.' + ext));
    const research = obj.load(file('before.w3q'), 8).model.custom.find(row => row.newId === 'R00B');
    assert.equal(research.mods.find(m => m.id === 'glvl').value, 20);
    const { jass, pool } = editScript(fs.readFileSync(file('before.j'), 'utf8').replace(/\r\n/g, '\n'));
    fs.writeFileSync(file('war3map.j'), jass);
    writeObjects('w3a', 8, abilityObjects(obj.load(file('before.w3a'), 8).model));
    writeObjects('w3u', 0, visualUnits.map(([newId, model]) => ({
        oldId: 'hfoo', newId, mods: [
            mod('unam', 3, model), mod('umdl', 3, 'JPFX\\' + model), mod('uabi', 3, 'Aloc,Avul'),
            mod('uaen', 0, 0), mod('ufoo', 0, 0), mod('ucol', 2, 0), mod('umvs', 0, 0),
            mod('uhpm', 0, 1), mod('uico', 3, ''), mod('ushu', 3, ''), mod('usnd', 3, ''),
        ],
    })));
    const blizzard = path.join(root, 'outputs/nine_jobs_20261124/blizzard.j');
    const check = run(path.join(tools, 'bin/w3x2lni-lua.exe'), [
        path.join(root, '地图解码/scripts/check_jass_jpx.lua'), file('war3map.j'), blizzard,
    ]);
    assert.match(check, /RESULT errors=0/);
    const classic = run(path.join(gameTools, 'compiler/pjass/pjass-classic.exe'), [
        path.join(tools, 'data/enUS-1.27.1/mpq/Scripts/Common.j'), blizzard, file('war3map.j'),
    ]);
    assert.match(classic, /Parse successful:/);
    const assets = visualFiles();
    const entries = ['war3map.j', 'war3map.w3a', 'war3map.w3u', ...assets.map(x => 'JPFX\\' + x)];
    fs.copyFileSync(baseMap, candidate);
    for (const [i, name] of entries.entries()) {
        w2l(['putfile', candidate, name, file(name), file('put-' + i + '.log')]);
        const readback = file('readback/' + i);
        mpqget(candidate, name, readback);
        assert.equal(hash(readback), hash(file(name)), name);
    }
    const diff = run(path.join(gameTools, 'bin/lua.exe'), [
        path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), baseMap, candidate,
    ]);
    const additions = new Set(entries.slice(3).map(name => name.toLowerCase()));
    const scriptObjects = new Set(entries.slice(0, 3));
    for (const line of diff.trim().split(/\r?\n/)) {
        const [action, name] = line.split('\t');
        assert.notEqual(action, 'REMOVED', line);
        if (action === 'ADDED') assert(additions.delete(name.toLowerCase()), line);
        if (action === 'DIFF' && name !== '(attributes)' && name !== '(listfile)') assert(scriptObjects.delete(name), line);
    }
    assert.equal(additions.size, 0);
    assert.equal(scriptObjects.size, 0);
    const result = {
        before: baseline, after: hash(candidate), characters: characters.map(r => [r[0], r[1]]),
        poolSize: pool.length, firstRollProbability: '1/140', rerollExcludingCurrent: '1/139',
        research: { id: 'R00B', name: '恐龙饮食', levels: 20, basePercent: 5, percentagePointsPerLevel: 1 },
        inGameTested: false,
        jass: check.trim(), classic: classic.trim(), archive: diff.trim(),
    };
    fs.writeFileSync(path.join(__dirname, 'verification.json'), JSON.stringify(result, null, 2) + '\n');
    if (process.argv.includes('--deploy')) {
        for (const map of maps) assert.equal(hash(map), expectedInstalled, map);
        const replicas = maps.map((map, i) => {
            const staged = file('deploy-' + i + '.w3x');
            fs.copyFileSync(candidate, staged);
            assert.equal(hash(staged), result.after);
            return staged;
        });
        let moved = 0;
        try {
            for (; moved < maps.length; moved++) fs.renameSync(replicas[moved], maps[moved]);
        } catch (error) {
            if (moved === 1) fs.copyFileSync(maps[1], maps[0]);
            throw error;
        }
        for (const map of maps) assert.equal(hash(map), result.after, map);
    }
    console.log(JSON.stringify({ after: result.after, pool: pool.length, assets: assets.length,
        deployed: process.argv.includes('--deploy'), archive: diff.trim().split(/\r?\n/).at(-1) }));
}

main();
