const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert/strict');

const root = path.resolve(__dirname, '../..');
const maps = [
  path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),
  path.join(root, '侏罗纪公园-始祖复苏.w3x'),
];
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const f = name => path.join(__dirname, name);
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const run = (exe, args, cwd = root) => cp.execFileSync(exe, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const baseline = '2ab8b309d7b3901fb2d8887e76de3339c53fb3508e301c2a55e195b707630c9a';
const temporary = ['before.j', 'war3map.j', 'candidate.w3x', 'readback.j', 'blizzard.j', 'put.log'];
const replaceOnce = (source, oldText, newText) => {
  assert.equal(source.split(oldText).length, 2, `expected one match: ${oldText.slice(0, 80)}`);
  return source.replace(oldText, newText);
};

for (const map of maps) assert.equal(sha(map), baseline, `map changed: ${map}`);
try {
  run(w2l, ['mpqget', maps[0], 'war3map.j', f('before.j')], path.dirname(w2l));
  let j = fs.readFileSync(f('before.j'), 'utf8');
  const oldClear = `function JPX_WushengFinalsClear takes nothing returns boolean\nlocal integer i=1\nif not JPX_FinalSpawned or (JPX_Wusheng and not JPX_WushengFinalPackSpawned) then\nreturn false\nendif\nloop\nexitwhen i>29\nif JPX_BossFinal[i] and JPX_BossUnit[i]!=null and IsUnitAliveBJ(JPX_BossUnit[i]) then\nreturn false\nendif\nset i=i+1\nendloop\nreturn true\nendfunction`;
  const newClear = `function JPX_WushengFinalRemaining takes nothing returns integer\nlocal integer i=1\nlocal integer remaining=0\nloop\nexitwhen i>29\nif JPX_BossFinal[i] and JPX_BossUnit[i]!=null and IsUnitAliveBJ(JPX_BossUnit[i]) then\nset remaining=remaining+1\nendif\nset i=i+1\nendloop\nreturn remaining\nendfunction\nfunction JPX_WushengFinalsClear takes nothing returns boolean\nreturn JPX_FinalSpawned and (not JPX_Wusheng or JPX_WushengFinalPackSpawned) and JPX_WushengFinalRemaining()==0\nendfunction`;
  j = replaceOnce(j, oldClear, newClear);
  j = replaceOnce(j, 'if JPX_BossUnit[21+t]==null then\nset loc=JPX_PathableLocInRect(gg_rct_Rain)', 'if not JPX_BossFinal[21+t] then\nset loc=JPX_PathableLocInRect(gg_rct_Rain)');
  const oldTick = `set now=TimerGetElapsed(krm_gametimer)\n    set tkz_aqConverted=0`;
  const newTick = `set now=TimerGetElapsed(krm_gametimer)\n    // Complete any missing final-boss slots after a temporary spawn failure.\n    if JPX_Wusheng and JPX_FinalSpawned and not JPX_WushengFinalPackSpawned then\n        call JPX_SpawnWushengFinalPack()\n    endif\n    // Check the ending before the expensive per-unit work can exhaust this tick.\n    if not JPX_WushengStoryStarted and not tkz_escape_active and not tkz_escape_event_started and JPX_WushengFinalsClear() then\n        call JPX_WushengTryStory()\n    endif\n    set tkz_aqConverted=0`;
  j = replaceOnce(j, oldTick, newTick);
  j = replaceOnce(j, `    if not JPX_WushengStoryStarted and not tkz_escape_active and not tkz_escape_event_started and JPX_WushengFinalsClear() then\n        call JPX_WushengTryStory()\n    endif\nendfunction\n\nfunction JPX_TentDropoff`, `endfunction\n\nfunction JPX_TentDropoff`);
  const oldDeath = `if JPX_BossFinal[i] then\n                call DisplayTimedTextToForce(GetPlayersAll(),8.0,"【"+GetUnitName(d)+"】已被击败！")\n                call JPX_WushengTryStory()`;
  const newDeath = `if JPX_BossFinal[i] then\n                if JPX_Wusheng then\n                    if JPX_WushengFinalPackSpawned then\n                        call DisplayTimedTextToForce(GetPlayersAll(),8.0,"【"+GetUnitName(d)+"】已被击败！剩余终局之敌："+I2S(JPX_WushengFinalRemaining()))\n                    else\n                        call DisplayTimedTextToForce(GetPlayersAll(),8.0,"【"+GetUnitName(d)+"】已被击败！缺失的终局之敌正在补充生成。")\n                    endif\n                else\n                    call DisplayTimedTextToForce(GetPlayersAll(),8.0,"【"+GetUnitName(d)+"】已被击败！")\n                endif\n                call JPX_WushengTryStory()`;
  j = replaceOnce(j, oldDeath, newDeath);
  assert(j.includes('if not JPX_BossFinal[21+t] then'));
  assert(!j.includes('if JPX_BossUnit[21+t]==null then\nset loc='));
  fs.writeFileSync(f('war3map.j'), j);

  const candidate = f('candidate.w3x');
  fs.copyFileSync(maps[0], candidate);
  run(w2l, ['putfile', candidate, 'war3map.j', f('war3map.j'), f('put.log')], path.dirname(w2l));
  run(w2l, ['mpqget', candidate, 'war3map.j', f('readback.j')], path.dirname(w2l));
  assert.equal(sha(f('readback.j')), sha(f('war3map.j')));
  run(w2l, ['mpqget', maps[0], 'scripts\\blizzard.j', f('blizzard.j')], path.dirname(w2l));
  const pjass = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
  const syntax = run(pjass, [path.join(root, '工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j'), f('blizzard.j'), f('war3map.j')]);
  assert(syntax.includes('Parse successful:') && !syntax.includes('Parse failed:'), syntax);
  const lua = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
  const archiveDiff = run(lua, [path.join(root, 'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'), maps[0], candidate]);
  for (const line of archiveDiff.split(/\r?\n/)) {
    if (line.startsWith('ADDED\t') || line.startsWith('REMOVED\t')) throw Error(line);
    if (line.startsWith('DIFF\t')) assert(['(attributes)', '(listfile)', 'war3map.j'].includes(line.split('\t')[1]), line);
  }
  const result = { passed: true, before: baseline, after: sha(candidate), script: sha(f('war3map.j')), syntax: syntax.trim(), archiveDiff: archiveDiff.trim(), inGameTested: false };
  if (process.argv.includes('--deploy')) {
    for (const map of maps) {
      assert.equal(sha(map), baseline);
      fs.copyFileSync(candidate, map);
      assert.equal(sha(map), result.after);
    }
  }
  fs.writeFileSync(f('verification.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ after: result.after, deployed: process.argv.includes('--deploy'), syntax: 'passed', archiveDiff: result.archiveDiff }, null, 2));
} finally {
  for (const name of temporary) if (fs.existsSync(f(name))) fs.rmSync(f(name));
}
