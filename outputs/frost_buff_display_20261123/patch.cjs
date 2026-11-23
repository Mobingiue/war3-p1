const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
function replaceFn(s,name,body){const re=new RegExp('^function '+name+' takes[^]*?^endfunction','m');assert(re.test(s),name);return s.replace(re,body.trim());}
function setMod(mods,id,value){let m=mods.find(x=>x.id===id);assert(m,id);m.value=value;}
function addMod(mods,id,type,level,value){assert(!mods.some(x=>x.id===id),id);mods.push({id,type,level,value});}

fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'0e47124346f7afb369c5ddf76f6bba87');assert.equal(md5(maps[1]),before);
 for(const ext of ['j','w3a','w3h'])run(w2l,['mpqget',maps[0],'war3map.'+ext,here('current.'+ext)]);
 let j=fs.readFileSync(here('current.j'),'utf8');
 j=replaceFn(j,'JPX_FreezeLift',`
function JPX_FreezeLift takes unit u returns nothing
    local integer id=GetHandleId(u)
    local effect e=LoadEffectHandle(JPX_hash,73,id)
    if e!=null then
        call DestroyEffect(e)
        call RemoveSavedHandle(JPX_hash,73,id)
    endif
    call RemoveSavedReal(JPX_hash,76,id)
    set e=null
endfunction`);
 j=replaceFn(j,'JPX_FreezeUnlock',`
function JPX_FreezeUnlock takes unit u returns nothing
    call JPX_FreezeLift(u)
    if GetUnitTypeId(u)!=0 then
        // The native stun buff owns the disabled state; removing it restores the building.
        if GetUnitAbilityLevel(u,'B3K0')>0 then
            call UnitRemoveAbility(u,'B3K0')
        endif
    endif
endfunction`);
 j=replaceFn(j,'JPX_FreezeMark',`
function JPX_FreezeMark takes unit b, unit u returns nothing
    local unit d
    if IsUnitInGroup(u,JPX_FreezeG) or GetUnitAbilityLevel(u,'B3K0')>0 then
        return
    endif
    // A hidden flying caster applies an actual stun buff to the building.
    set d=CreateUnit(GetOwningPlayer(b),'h026',GetUnitX(u),GetUnitY(u),0.0)
    if d!=null then
        if UnitAddAbility(d,'A3K0') and IssueTargetOrder(d,"thunderbolt",u) then
            call GroupAddUnit(JPX_FreezeG,u)
            call SaveReal(JPX_hash,76,GetHandleId(u),TimerGetElapsed(krm_gametimer)+2.0)
            call UnitApplyTimedLife(d,'BTLF',3.0)
        else
            call RemoveUnit(d)
        endif
    endif
    set d=null
endfunction`);
 j=replaceFn(j,'JPX_FreezeValid',`
function JPX_FreezeValid takes unit u, real now returns boolean
    local group casters=CreateGroup()
    local unit c
    local real dx
    local real dy
    local boolean valid=false
    if GetUnitTypeId(u)==0 or not IsUnitAliveBJ(u) or ModuloReal(now,10.0)>=8.0 then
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
endfunction`);
 j=replaceFn(j,'JPX_FreezeSweep',`
function JPX_FreezeSweep takes real now returns nothing
    local group old=CreateGroup()
    local unit u
    local integer id
    local real pending
    call GroupAddGroup(JPX_FreezeG,old)
    call GroupClear(JPX_FreezeG)
    loop
        set u=FirstOfGroup(old)
        exitwhen u==null
        call GroupRemoveUnit(old,u)
        set id=GetHandleId(u)
        if JPX_FreezeValid(u,now) then
            if GetUnitAbilityLevel(u,'B3K0')>0 then
                call GroupAddUnit(JPX_FreezeG,u)
                if LoadEffectHandle(JPX_hash,73,id)==null then
                    call SaveEffectHandle(JPX_hash,73,id,AddSpecialEffectTarget("Abilities\\\\Spells\\\\Undead\\\\FrostArmor\\\\FrostArmorTarget.mdl",u,"origin"))
                endif
            elseif now<LoadReal(JPX_hash,76,id) then
                // Wait for the native projectile and buff application.
                call GroupAddUnit(JPX_FreezeG,u)
            else
                call JPX_FreezeUnlock(u)
            endif
        else
            // A bolt may already be in flight when its caster dies. Keep the target
            // under cleanup until the projectile can no longer apply the buff.
            set pending=LoadReal(JPX_hash,76,id)
            call JPX_FreezeUnlock(u)
            if now<pending then
                call SaveReal(JPX_hash,76,id,pending)
                call GroupAddUnit(JPX_FreezeG,u)
            endif
        endif
    endloop
    call DestroyGroup(old)
    set old=null
    set u=null
endfunction`);
 assert(j.includes('call JPX_FreezeMark(u)'));
 j=j.replace('call JPX_FreezeMark(u)','call JPX_FreezeMark(b,u)');
 assert(!j.includes("call PauseUnit(u,true)\n                    call SaveEffectHandle(JPX_hash,73"));
 fs.writeFileSync(here('patched.j'),j);

 const a=obj.load(here('current.w3a'),8),h=obj.load(here('current.w3h'),0);assert(a.exact&&h.exact);
 const find=(m,id)=>[...m.original,...m.custom].find(x=>x.newId===id);
 const target=find(a.model,'A3K0'),stun=find(a.model,'A1KT');assert(target&&stun&&stun.oldId==='ACtb');
 // Reuse the map's already working structure-targeting Thunderbolt as the native stun template.
 const mods=stun.mods.map(m=>({...m,levelRaw:m.levelRaw&&Buffer.from(m.levelRaw)}));
 setMod(mods,'anam',utf('冰封'));
 setMod(mods,'atp1','');setMod(mods,'aub1','');setMod(mods,'ahky','');
 setMod(mods,'Htb1',0.0);setMod(mods,'acdn',0.0);
 setMod(mods,'adur',8.0);setMod(mods,'ahdu',8.0);
 setMod(mods,'amsp',3000);setMod(mods,'aran',1200.0);
 setMod(mods,'atar','ground,structure,enemies,vulnerable,invulnerable');
 addMod(mods,'abuf',3,1,'B3K0');
 addMod(mods,'amat',3,0,'Abilities\\Weapons\\LichMissile\\LichMissile.mdl');
 target.oldId='ACtb';target.mods=mods;
 const buff=find(h.model,'B3K0');assert(buff&&buff.oldId==='Basl');buff.oldId='BSTN';
 for(const [ext,m] of [['w3a',a],['w3h',h]]){
  const bytes=obj.serialize(m.model);assert(obj.serialize(obj.parse(bytes,m.levelBytes)).equals(bytes));
  fs.writeFileSync(here('patched.'+ext),bytes);
 }
 fs.copyFileSync(maps[0],here('candidate.w3x'));
 for(const ext of ['j','w3a','w3h']){
  run(w2l,['putfile',here('candidate.w3x'),'war3map.'+ext,here('patched.'+ext),here('put-'+ext+'.log')]);
  run(w2l,['mpqget',here('candidate.w3x'),'war3map.'+ext,here('readback.'+ext)]);
  assert(fs.readFileSync(here('readback.'+ext)).equals(fs.readFileSync(here('patched.'+ext))));
 }
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],here('candidate.w3x')]);
 assert(/RESULT entries=304 .* added=0 removed=0/.test(diff));
 assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a','war3map.w3h']);
 const after=md5(here('candidate.w3x')),apply=process.argv.includes('--apply');
 if(apply)for(const p of maps){assert.equal(md5(p),before);fs.copyFileSync(here('candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,referenceMapMd5:'0e47124346f7afb369c5ddf76f6bba87',abilityBase:'ACtb',buffBase:'BSTN',buffId:'B3K0',dummyUnit:'h026',nativeStun:true,manualPauseRemoved:true,readback:true,diff,inGameTested:false};
 fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
