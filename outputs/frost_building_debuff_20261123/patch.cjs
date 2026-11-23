const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const assert = require('assert/strict');
const crypto = require('crypto');
const obj = require('../gameplay_fixes_20261122/objtool.cjs');

const root = path.resolve(__dirname, '../..');
const here = name => path.join(__dirname, name);
const maps = ['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x', '侏罗纪公园-始祖复苏.w3x'].map(p => path.join(root, p));
const w2l = path.join(root, '工具/w3x2lni/w2l.exe');
const lock = path.join(root, 'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const md5 = p => crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run = (exe, args) => cp.execFileSync(exe, args, {cwd:path.dirname(w2l), encoding:'utf8'});
const utf = s => Buffer.from(s, 'utf8').toString('latin1');
const replaceFn = (s, name, body) => {
  const re = new RegExp('^function ' + name + ' takes[^]*?^endfunction', 'm');
  assert(re.test(s), name);
  return s.replace(re, body.trim());
};
const mod = (id, type, level, value) => ({id, type, level, value});

fs.mkdirSync(lock);
try {
  const before = md5(maps[0]);
  assert.equal(before, '915afdf7fbde99b1bc7f12d0a422751c');
  assert.equal(md5(maps[1]), before);
  for (const ext of ['j', 'w3a', 'w3h']) run(w2l, ['mpqget', maps[0], 'war3map.' + ext, here('current.' + ext)]);
  let j = fs.readFileSync(here('current.j'), 'utf8');
  const oldJ = j;
  assert(j.includes('group JPX_WindG=null'));
  j = j.replace('group JPX_WindG=null', 'group JPX_WindG=null\ngroup JPX_FreezeG=CreateGroup()');

  j = replaceFn(j, 'JPX_FreezeVisualClear', `
function JPX_FreezeUnlock takes unit u returns nothing
    local integer id=GetHandleId(u)
    local effect e=LoadEffectHandle(JPX_hash,73,id)
    if e!=null then
        call DestroyEffect(e)
        call RemoveSavedHandle(JPX_hash,73,id)
    endif
    if GetUnitTypeId(u)!=0 then
        if GetUnitAbilityLevel(u,'A3K0')>0 then
            call UnitRemoveAbility(u,'A3K0')
        endif
        if IsUnitAliveBJ(u) then
            call PauseUnit(u,false)
        endif
    endif
    set e=null
endfunction

function JPX_FreezeMark takes unit u returns nothing
    local integer id=GetHandleId(u)
    if IsUnitInGroup(u,JPX_FreezeG) then
        return
    endif
    // The building carries its own frost debuff. One mark means one pause, even with several casters.
    if UnitAddAbility(u,'A3K0') then
        call GroupAddUnit(JPX_FreezeG,u)
        call PauseUnit(u,true)
        call SaveEffectHandle(JPX_hash,73,id,AddSpecialEffectTarget("Abilities\\\\Spells\\\\Undead\\\\FrostArmor\\\\FrostArmorTarget.mdl",u,"origin"))
    endif
endfunction

function JPX_FreezeValid takes unit u, real now returns boolean
    local group casters=CreateGroup()
    local unit c
    local real dx
    local real dy
    local boolean valid=false
    if GetUnitTypeId(u)==0 or not IsUnitAliveBJ(u) or GetUnitAbilityLevel(u,'A3K0')<=0 or ModuloReal(now,10.0)>=8.0 then
        call DestroyGroup(casters)
        set casters=null
        return false
    endif
    call GroupAddGroup(JPX_SkillCasterG,casters)
    loop
        set c=FirstOfGroup(casters)
        exitwhen c==null
        call GroupRemoveUnit(casters,c)
        if IsUnitAliveBJ(c) and GetUnitAbilityLevel(c,'A1D0')>0 and IsUnitEnemy(u,GetOwningPlayer(c)) then
            set dx=GetUnitX(u)-GetUnitX(c)
            set dy=GetUnitY(u)-GetUnitY(c)
            if dx*dx+dy*dy<=810000.0 then
                set valid=true
                exitwhen true
            endif
        endif
    endloop
    call DestroyGroup(casters)
    set casters=null
    set c=null
    return valid
endfunction

function JPX_FreezeSweep takes real now returns nothing
    local group old=CreateGroup()
    local unit u
    call GroupAddGroup(JPX_FreezeG,old)
    call GroupClear(JPX_FreezeG)
    loop
        set u=FirstOfGroup(old)
        exitwhen u==null
        call GroupRemoveUnit(old,u)
        if JPX_FreezeValid(u,now) then
            call GroupAddUnit(JPX_FreezeG,u)
        else
            call JPX_FreezeUnlock(u)
        endif
    endloop
    call DestroyGroup(old)
    set old=null
    set u=null
endfunction`);

  j = replaceFn(j, 'JPX_SkillRelease', `
function JPX_SkillRelease takes unit b returns nothing
    local integer id=GetHandleId(b)
    local group g=LoadGroupHandle(JPX_hash,70,id)
    if g!=null then
        call JPX_ReleaseGroup(g,true,true)
        call GroupClear(g)
    endif
    // Frost is owned by each affected building and swept after the caster scan.
    set g=null
endfunction`);

  j = replaceFn(j, 'JPX_FreezeUnit', `
function JPX_FreezeUnit takes unit b returns nothing
    local location loc=GetUnitLoc(b)
    local group g=CreateGroup()
    local unit u
    set JPX_FilterMode=1
    set JPX_FilterCaster=b
    call GroupEnumUnitsInRangeOfLoc(g,loc,900.0,JPX_filter)
    set JPX_FilterCaster=null
    loop
        set u=FirstOfGroup(g)
        exitwhen u==null
        call GroupRemoveUnit(g,u)
        call JPX_FreezeMark(u)
    endloop
    call DestroyEffect(AddSpecialEffectLoc("Abilities\\\\Spells\\\\Undead\\\\FrostNova\\\\FrostNovaTarget.mdl",loc))
    call DestroyGroup(g)
    call RemoveLocation(loc)
    set g=null
    set loc=null
    set u=null
endfunction`);

  j = replaceFn(j, 'JPX_FreezeCycle', `
function JPX_FreezeCycle takes unit b, real now returns nothing
    local integer id=GetHandleId(b)
    local integer cyc=R2I(now/10.0)
    if ModuloReal(now,10.0)<8.0 and LoadInteger(JPX_hash,74,id)!=cyc then
        call SaveInteger(JPX_hash,74,id,cyc)
        call JPX_FreezeUnit(b)
    endif
endfunction`);
  assert(j.includes('    call DestroyGroup(scan)\n    set scan=null\n    set b=null\n    set c=null\nendfunction'));
  j = j.replace('    call DestroyGroup(scan)\n    set scan=null\n    set b=null\n    set c=null\nendfunction', '    call JPX_FreezeSweep(now)\n    call DestroyGroup(scan)\n    set scan=null\n    set b=null\n    set c=null\nendfunction');
  assert.notEqual(j,oldJ);
  fs.writeFileSync(here('patched.j'),j);

  const a=obj.load(here('current.w3a'),8), h=obj.load(here('current.w3h'),0);
  assert(a.exact && h.exact);
  const find=(m,id)=>[...m.original,...m.custom].find(x=>x.newId===id);
  assert(!find(a.model,'A3K0') && !find(h.model,'B3K0'));
  const aura=find(a.model,'A1D0');
  assert.equal(aura.oldId,'Aasl');
  const amods=aura.mods.map(x=>({...x,levelRaw:x.levelRaw && Buffer.from(x.levelRaw)}));
  const set=(mods,id,value)=>{const x=mods.find(m=>m.id===id);assert(x,id);x.value=value;};
  set(amods,'anam',utf('冰封'));
  set(amods,'atp1','');
  set(amods,'aub1','');
  set(amods,'aart','');
  set(amods,'aare',1.0);
  set(amods,'abuf','B3K0');
  set(amods,'atar','self');
  amods.push(mod('aite',0,0,1));
  a.model.custom.push({oldId:'Aasl',newId:'A3K0',mods:amods});
  const baseBuff=find(h.model,'B030');
  assert.equal(baseBuff.oldId,'Basl');
  const bmods=baseBuff.mods.map(x=>({...x}));
  set(bmods,'fart','ReplaceableTextures\\CommandButtons\\BTNGlacier.blp');
  set(bmods,'fnam',utf('冰封'));
  set(bmods,'ftip',utf('冰封'));
  set(bmods,'fube',utf('冰棘龙的寒气封住了这座建筑。'));
  h.model.custom.push({oldId:'Basl',newId:'B3K0',mods:bmods});
  for(const [ext,m] of [['w3a',a],['w3h',h]]){
    const bytes=obj.serialize(m.model);
    assert(obj.serialize(obj.parse(bytes,m.levelBytes)).equals(bytes));
    fs.writeFileSync(here('patched.'+ext),bytes);
  }
  const reverseA=obj.parse(fs.readFileSync(here('patched.w3a')),8);
  reverseA.custom.pop();
  assert(obj.serialize(reverseA).equals(a.buf));
  const reverseH=obj.parse(fs.readFileSync(here('patched.w3h')),0);
  reverseH.custom.pop();
  assert(obj.serialize(reverseH).equals(h.buf));

  fs.copyFileSync(maps[0],here('candidate.w3x'));
  for(const ext of ['j','w3a','w3h']){
    run(w2l,['putfile',here('candidate.w3x'),'war3map.'+ext,here('patched.'+ext),here('put-'+ext+'.log')]);
    run(w2l,['mpqget',here('candidate.w3x'),'war3map.'+ext,here('readback.'+ext)]);
    assert(fs.readFileSync(here('readback.'+ext)).equals(fs.readFileSync(here('patched.'+ext))));
  }
  const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],here('candidate.w3x')]);
  assert(/RESULT entries=304 .* added=0 removed=0/.test(diff));
  assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a','war3map.w3h']);
  const after=md5(here('candidate.w3x'));
  const apply=process.argv.includes('--apply');
  if(apply)for(const p of maps){assert.equal(md5(p),before);fs.copyFileSync(here('candidate.w3x'),p);assert.equal(md5(p),after);}
  const report={before,after,installed:apply,changes:['global building-owned frost mark','one pause per building','live caster/range/cycle sweep','new A3K0/B3K0 debuff'],readback:true,diff,inGameTested:false};
  fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
} finally { fs.rmdirSync(lock); }
