const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const assert = require('assert');

const root = path.resolve(__dirname, '../..');
const local = name => path.join(__dirname, name);
const map = path.join(root, 'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x');
const release = path.join(root, '侏罗纪公园-始祖复苏.w3x');
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const md5 = p => crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run = (exe, args) => cp.execFileSync(exe, args, {cwd: path.dirname(w2l), encoding: 'utf8'});
const originalHash = '9ddd156c98a456737bca40c9fc8d08f5';

assert.equal(md5(map), originalHash);
assert.equal(md5(release), originalHash);
run(w2l, ['mpqget', map, 'war3map.j', local('current.j')]);
run(w2l, ['mpqget', map, 'scripts\\blizzard.j', local('blizzard.j')]);
let source = fs.readFileSync(local('current.j'), 'utf8').replace(/\r?\n/g, '\r\n');
const start = source.indexOf('function tkz_Special_Survivors takes');
const end = source.indexOf('endfunction', start) + 'endfunction'.length;
assert(start >= 0 && end > start);
const career = source.slice(start, end);
const lines = career.split(/\r?\n/);
let depth = 0;
const branches = [];
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (/^if\(/.test(line)) {
    if (depth === 0) branches.push({line: i, condition: line});
    depth++;
  } else if (/^endif/.test(line)) {
    depth--;
  }
}
assert.equal(depth, 0);
assert.equal(branches.length, 144);
for (let n = 0; n < branches.length; n++) {
  const branch = branches[n];
  assert(branch.condition.includes('GetRandomInt'), branch.condition);
  const chunk = lines.slice(branch.line, branches[n + 1]?.line ?? lines.length).join('\n');
  const description = chunk.match(/call tkz_save_your_job\(tkz_z15,("(?:[^"\\]|\\.)*")\)/);
  assert(description, `description ${n + 1}`);
  branch.preview = description[1];
}

const globals = `integer array JPX_job_choice
boolean array JPX_job_done
dialog array JPX_job_dialog
button array JPX_job_keep
trigger JPX_job_trigger=null
trigger JPX_job_tab_trigger=null
`;
source = source.replace('globals\r\n', 'globals\r\n' + globals.replace(/\n/g, '\r\n'));
assert(source.includes('endglobals\r\n'));
source = source.replace('endglobals\r\n', 'endglobals\r\nnative DzTriggerRegisterKeyEvent takes trigger trig, integer key, integer status, boolean sync, string func returns nothing\r\nnative DzGetTriggerKeyPlayer takes nothing returns player\r\n');

const changedLines = [...lines];
for (let n = 0; n < branches.length; n++) {
  changedLines[branches[n].line] = `if(JPX_job_choice[tkz_z15]==${n + 1})then`;
}
let changedCareer = changedLines.join('\r\n');
assert.equal((changedCareer.match(/if\(JPX_job_choice\[tkz_z15\]==/g) || []).length, 144);
changedCareer = changedCareer.replace('call tkz_Special_Survivors(tkz_z15)\r\nendfunction', 'endfunction');
assert(!changedCareer.includes('call tkz_Special_Survivors(tkz_z15)'));
const currentStart = source.indexOf('function tkz_Special_Survivors takes');
const currentEnd = source.indexOf('endfunction', currentStart) + 'endfunction'.length;
source = source.slice(0, currentStart) + changedCareer + source.slice(currentEnd);

const draw = `function JPX_roll_job takes nothing returns integer\r\nloop\r\n${branches.map((b, n) => `${b.condition}\r\nreturn ${n + 1}\r\nendif`).join('\r\n')}\r\nendloop\r\nreturn 0\r\nendfunction\r\n`;
const preview = `function JPX_job_preview takes integer choice returns string\r\n${branches.map((b, n) => `if(choice==${n + 1})then\r\nreturn ${b.preview}\r\nendif`).join('\r\n')}\r\nreturn "未知职业"\r\nendfunction\r\n`;
const ui = `function JPX_job_finish takes integer id returns nothing
local player p=Player(id)
if(JPX_job_done[id])then
set p=null
return
endif
set JPX_job_done[id]=true
call DialogDisplay(p,JPX_job_dialog[id],false)
call PauseUnit(tkz_000[id],false)
call tkz_Special_Survivors(id)
set p=null
endfunction
function JPX_job_click takes nothing returns nothing
local player p=GetTriggerPlayer()
local integer id=GetPlayerId(p)
if(id>=0 and id<7 and not JPX_job_done[id] and GetClickedButton()==JPX_job_keep[id])then
call DisplayTimedTextToPlayer(p,0,0,10.,"已保留当前职业。")
call JPX_job_finish(id)
endif
set p=null
endfunction
function JPX_job_tab takes nothing returns nothing
local player p=DzGetTriggerKeyPlayer()
local integer id=GetPlayerId(p)
local integer old
if(id>=0 and id<7 and JPX_job_choice[id]>0 and not JPX_job_done[id])then
set old=JPX_job_choice[id]
loop
set JPX_job_choice[id]=JPX_roll_job()
exitwhen JPX_job_choice[id]!=old
endloop
call DisplayTimedTextToPlayer(p,0,0,30.,"|cffffcc00职业重随结果：|r"+JPX_job_preview(JPX_job_choice[id]))
call JPX_job_finish(id)
endif
set p=null
endfunction
function JPX_job_open takes integer id returns nothing
local player p=Player(id)
if(GetPlayerSlotState(p)!=PLAYER_SLOT_STATE_PLAYING or GetPlayerController(p)!=MAP_CONTROL_USER or udg_IsAlive[id+1]==1)then
set p=null
return
endif
set JPX_job_choice[id]=JPX_roll_job()
set JPX_job_done[id]=false
call PauseUnit(tkz_000[id],true)
set JPX_job_dialog[id]=DialogCreate()
call DialogSetMessage(JPX_job_dialog[id],"保留职业，或按 Tab 重随一次")
set JPX_job_keep[id]=DialogAddButton(JPX_job_dialog[id],"保留当前职业",0)
call TriggerRegisterDialogEvent(JPX_job_trigger,JPX_job_dialog[id])
call DisplayTimedTextToPlayer(p,0,0,30.,"|cffffcc00当前职业：|r"+JPX_job_preview(JPX_job_choice[id]))
call DialogDisplay(p,JPX_job_dialog[id],true)
set p=null
endfunction
function JPX_InitJobReroll takes nothing returns nothing
set JPX_job_trigger=CreateTrigger()
call TriggerAddAction(JPX_job_trigger,function JPX_job_click)
set JPX_job_tab_trigger=CreateTrigger()
call DzTriggerRegisterKeyEvent(JPX_job_tab_trigger,9,1,true,null)
call TriggerAddAction(JPX_job_tab_trigger,function JPX_job_tab)
endfunction
`.replace(/\n/g, '\r\n');
source = source.replace(changedCareer, draw + preview + changedCareer + '\r\n' + ui);

const openingStart = source.indexOf('function Trig_Create_Survivors_Actions takes');
const openingEnd = source.indexOf('endfunction', openingStart) + 'endfunction'.length;
let opening = source.slice(openingStart, openingEnd);
const oldLoop = `if(udg_IsAlive[tkz_z15+1]!=1)then\r\ncall tkz_Special_Survivors(tkz_z15)\r\ncall TriggerSleepAction(0.1)\r\nendif`;
assert(opening.includes(oldLoop));
opening = opening.replace(oldLoop, `if(udg_IsAlive[tkz_z15+1]!=1)then\r\ncall JPX_job_open(tkz_z15)\r\nendif`);
source = source.slice(0, openingStart) + opening + source.slice(openingEnd);
assert(source.includes('\r\nfunction main takes nothing returns nothing\r\n'));
source = source.replace('function main takes nothing returns nothing\r\n//local trigger tkz_trigger_set=CreateTrigger()\r\nlocal integer tkz_z15\r\n', 'function main takes nothing returns nothing\r\n//local trigger tkz_trigger_set=CreateTrigger()\r\nlocal integer tkz_z15\r\ncall JPX_InitJobReroll()\r\n');
fs.writeFileSync(local('patched.j'), source.replace(/\r\n/g, '\n'));
console.log(JSON.stringify({branches: branches.length, sourceBytes: fs.statSync(local('current.j')).size, patchedBytes: fs.statSync(local('patched.j')).size}));
const check = run(path.join(root, '工具/w3x2lni/bin/w3x2lni-lua.exe'), [path.join(root, '地图解码/scripts/check_jass_jpx.lua'), local('patched.j'), local('blizzard.j')]);
assert(check.includes('RESULT errors=0'), check);
const compiler = 'C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const pjass = run(compiler + '/pjass/pjass-classic.exe', [compiler + '/jass/24/common.j', local('blizzard.j'), local('patched.j')]);
assert(pjass.includes('Parse successful:'), pjass);
fs.copyFileSync(map, local('candidate.w3x'));
run(w2l, ['putfile', local('candidate.w3x'), 'war3map.j', local('patched.j'), local('put.log')]);
run(w2l, ['mpqget', local('candidate.w3x'), 'war3map.j', local('readback.j')]);
assert.equal(md5(local('patched.j')), md5(local('readback.j')));
const diff = run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe', [path.join(root, 'outputs/computer_breeding_20261120/compare_maps.lua'), map, local('candidate.w3x')]);
assert(/RESULT .* added=0 removed=0/.test(diff), diff);
for (const line of diff.split(/\r?\n/)) {
  const entry = line.match(/^DIFF\s+(\S+)/)?.[1];
  if (entry) assert(['war3map.j', '(attributes)'].includes(entry), line);
}
assert.equal(fs.readFileSync(local('candidate.w3x')).subarray(0, 4).toString(), 'HM3W');
const report = {inputMapMd5: originalHash, outputMapMd5: md5(local('candidate.w3x')), careerCount: branches.length, syntax: check.trim(), pjass: pjass.trim(), archiveDiff: diff.trim(), installed: process.argv.includes('--apply'), inGameTested: false};
if (report.installed) {
  assert.equal(md5(map), originalHash);
  fs.copyFileSync(local('candidate.w3x'), map);
  fs.copyFileSync(local('candidate.w3x'), release);
  assert.equal(md5(map), report.outputMapMd5);
  assert.equal(md5(release), report.outputMapMd5);
}
fs.writeFileSync(local('verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
