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
assert.equal(before, '9a908b56df8972cb38eddcb74d162958c84ad3266ba8101866a17634e782edca');
assert.equal(hash(release), before);
run(w2l, ['mpqget', work, 'war3map.j', local('current.j')], path.dirname(w2l));
run(w2l, ['mpqget', work, 'scripts\\blizzard.j', local('blizzard.j')], path.dirname(w2l));
let source = fs.readFileSync(local('current.j'), 'utf8').replace(/\r?\n/g, '\n');
function once(old, next) {
  assert.equal(source.split(old).length - 1, 1, old);
  source = source.replace(old, next);
}
function replaceFunction(name, replacement) {
  const marker = `function ${name} takes`;
  const start = source.indexOf(marker);
  assert(start >= 0 && source.indexOf(marker, start + marker.length) < 0, name);
  const end = source.indexOf('endfunction', start) + 'endfunction'.length;
  assert(end > start, name);
  source = source.slice(0, start) + replacement + source.slice(end);
}

// AGH0 displayed the gene but its item life ability did not increase life.
// Use the map's proven ML ability stack, already transferred by tkz_mlife_transfer.
once(`    if(JPX_GeneHas(mask,7))then
        if(GetUnitAbilityLevel(u,'AGH0')==0)then
            call UnitAddAbility(u,'AGH0')
        endif
        if(GetUnitAbilityLevel(u,'AGV7')==0)then`,
`    if(JPX_GeneHas(mask,7))then
        if(GetUnitAbilityLevel(u,'AGV7')==0)then`);
once('"获得了"+JPX_GeneName(chosen)+"。"', '"获得了"+JPX_GeneName(chosen)+"基因。"');
once('"的背包负重增加了 1 格。"', '"获得了背包负重基因，背包负重增加了 1 格。"');
once(`        if(chosen==7)then
            call SetUnitState(evolved,UNIT_STATE_LIFE,GetUnitState(evolved,UNIT_STATE_LIFE)+10000.0)
        endif`,
`        if(chosen==7)then
            call tkz_mlife_add(evolved,10000)
        endif`);
once(`        call SaveInteger(JPX_GeneHash,GetHandleId(copyUnit),1,mask)
        call JPX_GeneApply(copyUnit,mask)`,
`        call SaveInteger(JPX_GeneHash,GetHandleId(copyUnit),1,mask)
        call JPX_GeneApply(copyUnit,mask)
        if(JPX_GeneHas(mask,7))then
            call tkz_mlife_add(copyUnit,10000)
        endif`);
once(`call tkz_video_transfer(GetOrderTargetUnit(),GetLastReplacedUnitBJ())
call JPX_GeneTransfer(GetOrderTargetUnit(),GetLastReplacedUnitBJ())`,
`call tkz_video_transfer(GetOrderTargetUnit(),GetLastReplacedUnitBJ())
call tkz_mlife_transfer(GetOrderTargetUnit(),GetLastReplacedUnitBJ())
call JPX_GeneTransfer(GetOrderTargetUnit(),GetLastReplacedUnitBJ())`);

replaceFunction('JPX_NightmareMiniWave', `function JPX_NightmareMiniWave takes nothing returns nothing
local unit array targets
local integer active=0
local integer i=0
local integer j
local integer total
local integer per
local integer remainder
local integer offset
local integer quota
local integer attempt
local integer pulled=0
local real angle
local real radius
local real x
local real y
local real tx
local real ty
local group all=CreateGroup()
local group pool=CreateGroup()
local rect bounds=GetWorldBounds()
local unit u
local unit target
if udg_DifLevel<8 or JPX_GameEnded then
call DestroyGroup(all)
call DestroyGroup(pool)
call RemoveRect(bounds)
return
endif
loop
exitwhen i>6
if GetPlayerSlotState(Player(i))==PLAYER_SLOT_STATE_PLAYING and udg_IsAlive[i+1]==0 and tkz_000[i]!=null and IsUnitAliveBJ(tkz_000[i]) then
set targets[active]=tkz_000[i]
set active=active+1
endif
set i=i+1
endloop
if active>0 then
call GroupEnumUnitsInRect(all,bounds,null)
loop
set u=FirstOfGroup(all)
exitwhen u==null
call GroupRemoveUnit(all,u)
if tkz_horn_eligible(u) and JPX_BossSlotOf(u)==0 then
call GroupAddUnit(pool,u)
endif
endloop
set total=CountUnitsInGroup(pool)
set per=R2I(I2R(total)/7.0)
set remainder=ModuloInteger(total,7)
set offset=GetRandomInt(0,6)
set i=0
loop
exitwhen i>=active
set target=targets[i]
set quota=per
if ModuloInteger(i-offset+7,7)<remainder then
set quota=quota+1
endif
set j=0
loop
exitwhen j>=quota
set u=GroupPickRandomUnit(pool)
exitwhen u==null
call GroupRemoveUnit(pool,u)
set tx=GetUnitX(target)
set ty=GetUnitY(target)
set attempt=0
loop
exitwhen attempt>=8
set angle=GetRandomReal(0.0,360.0)*bj_DEGTORAD
set radius=GetRandomReal(300.0,600.0)
set x=GetUnitX(target)+radius*Cos(angle)
set y=GetUnitY(target)+radius*Sin(angle)
if x>GetRectMinX(bounds) and x<GetRectMaxX(bounds) and y>GetRectMinY(bounds) and y<GetRectMaxY(bounds) and not IsTerrainPathable(x,y,PATHING_TYPE_WALKABILITY) then
set tx=x
set ty=y
exitwhen true
endif
set attempt=attempt+1
endloop
if IssuePointOrder(u,"attack",tx,ty) then
set pulled=pulled+1
endif
set j=j+1
endloop
set i=i+1
endloop
call DisplayTimedTextToForce(GetPlayersAll(),8.0,"|cffff6600【小股龙潮】|r 野龙分头袭向幸存者周围！（调动 "+I2S(pulled)+" 只）")
endif
call DestroyGroup(all)
call DestroyGroup(pool)
call RemoveRect(bounds)
set u=null
set target=null
set all=null
set pool=null
set bounds=null
endfunction`);

// JASS resolves functions in declaration order. Move the existing ML helpers
// before the gene transfer hooks that now call them; their bodies are unchanged.
const lifeStart = source.indexOf('//v36: 吃肉/吃树 +25 最大生命上限');
const lifeEnd = source.indexOf('//v40: 进化换单位时把吃树冷却一起带过去', lifeStart);
assert(lifeStart >= 0 && lifeEnd > lifeStart);
const lifeBlock = source.slice(lifeStart, lifeEnd);
source = source.slice(0, lifeStart) + source.slice(lifeEnd);
once('function JPX_GeneTransfer takes unit old,unit evolved returns nothing', lifeBlock + 'function JPX_GeneTransfer takes unit old,unit evolved returns nothing');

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
const report = {before, after, applied: process.argv.includes('--apply'), miniWaveSharePerSurvivor: 'one seventh of all eligible dragons', miniWaveTargetRadius: [300, 600], giantLifeVia: 'tkz_mlife_add 10000', genePromptSuffix: '基因', check: check.trim(), pjass: pjass.trim(), archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(local('verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
