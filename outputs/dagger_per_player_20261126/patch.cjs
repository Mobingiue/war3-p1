const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert/strict');

const root = path.resolve(__dirname, '../..');
const local = name => path.join(__dirname, name);
const work = path.join(root, 'D98T6_侏罗纪公园T6', '01_工作图', 'JPT6.w3x');
const release = path.join(root, '侏罗纪公园-始祖复苏.w3x');
const w2l = path.join(root, '工具', 'w3x2lni', 'w2l.exe');
const lua = path.join(root, '工具', 'w3x2lni', 'bin', 'w3x2lni-lua.exe');
const compiler = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, {cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});

const before = hash(work);
assert.equal(before, '80ecba6a191a5ce68e50c061645a78804beada0cf19632bb2199935dbc3685d8');
assert.equal(hash(release), before);
run(w2l, ['mpqget', work, 'war3map.j', local('current.j')], path.dirname(w2l));
run(w2l, ['mpqget', work, 'scripts\\blizzard.j', local('blizzard.j')], path.dirname(w2l));
let source = fs.readFileSync(local('current.j'), 'utf8').replace(/\r?\n/g, '\n');
function once(old, next) {
  assert.equal(source.split(old).length - 1, 1, old);
  source = source.replace(old, next);
}

once(`    set tkz_i=1
    loop
        exitwhen tkz_i>15
        call tkz_CreateItemLoc('I04N',GetRandomLocInRect(GetPlayableMapRect()))
        set tkz_i=tkz_i+1
    endloop
`, '');
once(`set JPX_job_done[id]=true
call tkz_Special_Survivors(id)
endfunction`, `set JPX_job_done[id]=true
call tkz_Special_Survivors(id)
if GetPlayerSlotState(Player(id))==PLAYER_SLOT_STATE_PLAYING and GetPlayerController(Player(id))==MAP_CONTROL_USER and tkz_000[id]!=null then
call UnitAddItemByIdSwapped('I04N',tkz_000[id])
endif
endfunction`);
fs.writeFileSync(local('patched.j'), source);
const check = run(lua, [path.join(root, '地图解码', 'scripts', 'check_jass_jpx.lua'), local('patched.j'), local('blizzard.j')]);
assert(check.includes('RESULT errors=0'), check);
const pjass = run(path.join(compiler, 'pjass', 'pjass-classic.exe'), [path.join(compiler, 'jass', '24', 'common.j'), local('blizzard.j'), local('patched.j')]);
assert(pjass.includes('Parse successful:'), pjass);

fs.copyFileSync(work, local('candidate.w3x'));
run(w2l, ['putfile', local('candidate.w3x'), 'war3map.j', local('patched.j'), local('patched.j.log')], path.dirname(w2l));
run(w2l, ['mpqget', local('candidate.w3x'), 'war3map.j', local('patched.j.readback')], path.dirname(w2l));
assert.equal(hash(local('patched.j')), hash(local('patched.j.readback')));
const diff = run(gameLua, [path.join(root, 'outputs', 'computer_breeding_20261120', 'compare_maps.lua'), work, local('candidate.w3x')]);
assert(/RESULT .* added=0 removed=0/.test(diff), diff);
for (const line of diff.split(/\r?\n/)) {
  const entry = line.match(/^DIFF\s+(\S+)/)?.[1];
  if (entry) assert(['war3map.j', '(attributes)'].includes(entry), line);
}
const after = hash(local('candidate.w3x'));
if (process.argv.includes('--apply')) {
  assert.equal(hash(work), before);
  assert.equal(hash(release), before);
  fs.copyFileSync(local('candidate.w3x'), work);
  fs.copyFileSync(local('candidate.w3x'), release);
  assert.equal(hash(work), after);
  assert.equal(hash(release), after);
}
const report = {before, after, applied: process.argv.includes('--apply'), item: 'I04N', planeDaggerDropsRemoved: 15, grantPerPlayingHuman: 1, grantAt: 'JPX_job_finish', check: check.trim(), pjass: pjass.trim(), archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(local('verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
