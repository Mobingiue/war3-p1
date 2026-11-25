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
assert.equal(before, '76b29c2d8a0cc0c7ca009d0525fa09af74e62cef1a40d93dba8d03c5b0ff98e5');
assert.equal(hash(release), before);
run(w2l, ['mpqget', work, 'war3map.j', local('current.j')], path.dirname(w2l));
run(w2l, ['mpqget', work, 'scripts\\blizzard.j', local('blizzard.j')], path.dirname(w2l));
let source = fs.readFileSync(local('current.j'), 'utf8').replace(/\r?\n/g, '\n');
const old = `function JPX_GeneOnOrder takes nothing returns nothing
    local integer slot=GetIssuedOrderId()-852008
    local unit caster=GetTriggerUnit()
    local unit target=GetOrderTargetUnit()
    local item it=null
    if(caster==null)or(slot<0)or(slot>5)then
        set caster=null
        set target=null
        return
    endif
    set it=UnitItemInSlot(caster,slot)
    if(it!=null)and(GetItemTypeId(it)=='IGEN')then
        call IssueImmediateOrder(caster,"stop")
        call JPX_GeneUse(caster,target)
    endif
    set caster=null
    set target=null
    set it=null
endfunction`;
const replacement = `// Leave the native target-order callback before issuing the marker spell.
function JPX_GeneOnOrderDeferred takes nothing returns nothing
    local timer t=GetExpiredTimer()
    local integer key=GetHandleId(t)
    local unit caster=LoadUnitHandle(JPX_GeneHash,key,20)
    local unit target=LoadUnitHandle(JPX_GeneHash,key,21)
    if(caster!=null)and(GetUnitTypeId(caster)!=0)and(target!=null)and(GetUnitTypeId(target)!=0)then
        call JPX_GeneUse(caster,target)
    endif
    call FlushChildHashtable(JPX_GeneHash,key)
    call DestroyTimer(t)
    set caster=null
    set target=null
    set t=null
endfunction

function JPX_GeneOnOrder takes nothing returns nothing
    local integer slot=GetIssuedOrderId()-852008
    local unit caster=GetTriggerUnit()
    local unit target=GetOrderTargetUnit()
    local item it=null
    local timer t=null
    if(caster==null)or(slot<0)or(slot>5)then
        set caster=null
        set target=null
        return
    endif
    set it=UnitItemInSlot(caster,slot)
    if(it!=null)and(GetItemTypeId(it)=='IGEN')then
        if(JPX_GeneHash==null)then
            set JPX_GeneHash=InitHashtable()
        endif
        set t=CreateTimer()
        call SaveUnitHandle(JPX_GeneHash,GetHandleId(t),20,caster)
        call SaveUnitHandle(JPX_GeneHash,GetHandleId(t),21,target)
        call TimerStart(t,0.01,false,function JPX_GeneOnOrderDeferred)
    endif
    set caster=null
    set target=null
    set it=null
    set t=null
endfunction`;
assert.equal(source.split(old).length - 1, 1);
source = source.replace(old, replacement);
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
const report = {before, after, applied: process.argv.includes('--apply'), delayedOrderSeconds: 0.01, check: check.trim(), pjass: pjass.trim(), archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(local('verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
