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
assert.equal(before, 'e888f386321d28952187db6c0812d3a8dc72d7b8fe4c5df07111c9e0601cbda9');
assert.equal(hash(release), before);
run(w2l, ['mpqget', work, 'war3map.j', local('current.j')], path.dirname(w2l));
run(w2l, ['mpqget', work, 'scripts\\blizzard.j', local('blizzard.j')], path.dirname(w2l));
let source = fs.readFileSync(local('current.j'), 'utf8').replace(/\r?\n/g, '\n');
function replaceFunction(name, change) {
  const marker = `function ${name} takes`;
  const start = source.indexOf(marker);
  assert(start >= 0 && source.indexOf(marker, start + marker.length) < 0, name);
  const end = source.indexOf('endfunction', start) + 'endfunction'.length;
  assert(end > start, name);
  const old = source.slice(start, end);
  const next = change(old);
  assert.notEqual(next, old, name);
  source = source.slice(0, start) + next + source.slice(end);
}
function once(s, old, next) {
  assert.equal(s.split(old).length - 1, 1, old);
  return s.replace(old, next);
}
replaceFunction('JPX_GeneUse', s => {
  s = once(s, 'takes unit caster,unit u returns nothing', 'takes unit caster,unit u,item used returns boolean');
  s = once(s, '    local integer slot=0\n    local item it=null', '    local item it=used');
  s = once(s, `    loop
        exitwhen slot>5
        set it=UnitItemInSlot(caster,slot)
        exitwhen it!=null and GetItemTypeId(it)=='IGEN'
        set slot=slot+1
    endloop
`, '');
  s = once(s, '    if(it!=null)then\n        call RemoveItem(it)', "    if(it!=null)and(GetItemTypeId(it)=='IGEN')then\n        call RemoveItem(it)");
  s = s.replace(/\breturn\n/g, 'return false\n');
  s = once(s, '    set it=null\nendfunction', '    set it=null\n    return true\nendfunction');
  return s;
});
const refund = `// Restore the exact bottle whose target order was issued. The item engine may
// already have spent its charge or moved the empty bottle to the ground.
function JPX_GeneRefund takes unit caster,item used,integer charges returns nothing
    local item restored=used
    if(charges<1)then
        set charges=1
    endif
    if(restored==null)or(GetItemTypeId(restored)!='IGEN')then
        if(caster==null)or(GetUnitTypeId(caster)==0)then
            return
        endif
        set restored=CreateItem('IGEN',GetUnitX(caster),GetUnitY(caster))
    endif
    if(restored!=null)then
        call SetItemCharges(restored,charges)
        if(caster!=null)and(GetUnitTypeId(caster)!=0)and(not UnitHasItem(caster,restored))then
            call UnitAddItem(caster,restored)
        endif
    endif
    set restored=null
endfunction

`;
source = once(source, 'function JPX_GeneOnOrderDeferred takes nothing returns nothing', refund + 'function JPX_GeneOnOrderDeferred takes nothing returns nothing');
replaceFunction('JPX_GeneOnOrderDeferred', s => {
  s = once(s, '    local unit target=LoadUnitHandle(JPX_GeneHash,key,21)', `    local unit target=LoadUnitHandle(JPX_GeneHash,key,21)
    local item used=LoadItemHandle(JPX_GeneHash,key,22)
    local integer charges=LoadInteger(JPX_GeneHash,key,23)
    local boolean success=false`);
  s = once(s, `        call JPX_GeneUse(caster,target)`, `        set success=JPX_GeneUse(caster,target,used)`);
  s = once(s, '    call FlushChildHashtable(JPX_GeneHash,key)', `    if(not success)then
        call JPX_GeneRefund(caster,used,charges)
    endif
    call FlushChildHashtable(JPX_GeneHash,key)`);
  s = once(s, '    set target=null\n    set t=null', '    set target=null\n    set used=null\n    set t=null');
  return s;
});
replaceFunction('JPX_GeneOnOrder', s => once(s,
  '        call SaveUnitHandle(JPX_GeneHash,GetHandleId(t),21,target)',
  `        call SaveUnitHandle(JPX_GeneHash,GetHandleId(t),21,target)
        call SaveItemHandle(JPX_GeneHash,GetHandleId(t),22,it)
        call SaveInteger(JPX_GeneHash,GetHandleId(t),23,GetItemCharges(it))`));
source = once(source, "if(sid=='AGE0')then\ncall JPX_GeneUse(u,tg)\nendif\n", '');
assert(!source.includes('call JPX_GeneUse(caster,target)'));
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
const report = {before, after, applied: process.argv.includes('--apply'), exactItemTracked: true, failedUseRestoresCharges: true, check: check.trim(), pjass: pjass.trim(), archiveDiff: diff.trim(), inGameTested: false};
fs.writeFileSync(local('verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
