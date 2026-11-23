const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'), here=n=>path.join(__dirname,n);
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
function replaceFn(s,name,body){const re=new RegExp('^function '+name+' takes[^]*?^endfunction','m');assert(re.test(s),name);return s.replace(re,body.trim());}

fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'afab4171c0d82b339edb448f9b798891');assert.equal(md5(maps[1]),before);
 for(const ext of ['j','w3a'])run(w2l,['mpqget',maps[0],'war3map.'+ext,here('marker-current.'+ext)]);
 let j=fs.readFileSync(here('marker-current.j'),'utf8');
 j=replaceFn(j,'JPX_FreezeUnlock',`
function JPX_FreezeLift takes unit u returns nothing
    local integer id=GetHandleId(u)
    local effect e=LoadEffectHandle(JPX_hash,73,id)
    if e!=null then
        call DestroyEffect(e)
        call RemoveSavedHandle(JPX_hash,73,id)
    endif
    if LoadInteger(JPX_hash,75,id)==1 then
        call SaveInteger(JPX_hash,75,id,0)
        if GetUnitTypeId(u)!=0 and IsUnitAliveBJ(u) then
            call PauseUnit(u,false)
        endif
    endif
    set e=null
endfunction

function JPX_FreezeUnlock takes unit u returns nothing
    call JPX_FreezeLift(u)
    if GetUnitTypeId(u)!=0 then
        if GetUnitAbilityLevel(u,'A3K0')>0 then
            call UnitRemoveAbility(u,'A3K0')
        endif
        if GetUnitAbilityLevel(u,'B3K0')>0 then
            call UnitRemoveAbility(u,'B3K0')
        endif
    endif
endfunction`);
 j=replaceFn(j,'JPX_FreezeMark',`
function JPX_FreezeMark takes unit u returns nothing
    if IsUnitInGroup(u,JPX_FreezeG) then
        return
    endif
    // A3K0 applies the visible B3K0 buff; the buff itself gates the freeze.
    if UnitAddAbility(u,'A3K0') then
        call GroupAddUnit(JPX_FreezeG,u)
    endif
endfunction`);
 j=replaceFn(j,'JPX_FreezeSweep',`
function JPX_FreezeSweep takes real now returns nothing
    local group old=CreateGroup()
    local unit u
    local integer id
    call GroupAddGroup(JPX_FreezeG,old)
    call GroupClear(JPX_FreezeG)
    loop
        set u=FirstOfGroup(old)
        exitwhen u==null
        call GroupRemoveUnit(old,u)
        if JPX_FreezeValid(u,now) then
            call GroupAddUnit(JPX_FreezeG,u)
            set id=GetHandleId(u)
            if GetUnitAbilityLevel(u,'B3K0')>0 then
                if LoadInteger(JPX_hash,75,id)!=1 then
                    call SaveInteger(JPX_hash,75,id,1)
                    call PauseUnit(u,true)
                    call SaveEffectHandle(JPX_hash,73,id,AddSpecialEffectTarget("Abilities\\\\Spells\\\\Undead\\\\FrostArmor\\\\FrostArmorTarget.mdl",u,"origin"))
                endif
            else
                call JPX_FreezeLift(u)
            endif
        else
            call JPX_FreezeUnlock(u)
        endif
    endloop
    call DestroyGroup(old)
    set old=null
    set u=null
endfunction`);
 assert(j.includes("GetUnitAbilityLevel(u,'B3K0')>0"));
 fs.writeFileSync(here('buff-patched.j'),j);
 const a=obj.load(here('marker-current.w3a'),8);assert(a.exact);
 const ability=[...a.model.original,...a.model.custom].find(x=>x.newId==='A3K0');assert(ability);
 const target=ability.mods.find(m=>m.id==='atar');assert(target);assert.equal(target.value,'self');
 target.value='self,structure,vulnerable,invulnerable';
 const item=ability.mods.findIndex(m=>m.id==='aite');assert(item>=0);ability.mods.splice(item,1);
 fs.writeFileSync(here('buff-patched.w3a'),obj.serialize(a.model));
 assert(obj.serialize(obj.parse(fs.readFileSync(here('buff-patched.w3a')),8)).equals(fs.readFileSync(here('buff-patched.w3a'))));
 fs.copyFileSync(maps[0],here('buff-candidate.w3x'));
 for(const ext of ['j','w3a']){
  run(w2l,['putfile',here('buff-candidate.w3x'),'war3map.'+ext,here('buff-patched.'+ext),here('buff-put-'+ext+'.log')]);
  run(w2l,['mpqget',here('buff-candidate.w3x'),'war3map.'+ext,here('buff-readback.'+ext)]);
  assert(fs.readFileSync(here('buff-readback.'+ext)).equals(fs.readFileSync(here('buff-patched.'+ext))));
 }
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],here('buff-candidate.w3x')]);
 assert(/RESULT entries=304 .* added=0 removed=0/.test(diff));
 assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a']);
 const after=md5(here('buff-candidate.w3x')),apply=process.argv.includes('--apply');
 if(apply)for(const p of maps){assert.equal(md5(p),before);fs.copyFileSync(here('buff-candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,visibleBuff:'B3K0',freezeRequiresVisibleBuff:true,ability:'A3K0',target:'self,structure,vulnerable,invulnerable',readback:true,diff,inGameTested:false};
 fs.writeFileSync(here('buff-verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
