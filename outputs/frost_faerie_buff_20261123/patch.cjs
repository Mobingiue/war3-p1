const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
function replaceFn(s,name,body){const re=new RegExp('^function '+name+' takes[^]*?^endfunction','m');assert(re.test(s),name);return s.replace(re,body.trim());}
function setMod(mods,id,value){const m=mods.find(x=>x.id===id);assert(m,id);m.value=value;}

fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'2ecb79259a72a023e2a606fc9ba84618');assert.equal(md5(maps[1]),before);
 for(const ext of ['j','w3a','w3h'])run(w2l,['mpqget',maps[0],'war3map.'+ext,here('current.'+ext)]);
 let j=fs.readFileSync(here('current.j'),'utf8');
 assert(j.includes('group JPX_WindG=null'));
 j=j.replace('group JPX_WindG=null','group JPX_WindG=null\ngroup JPX_FreezeG=CreateGroup()');
 j=replaceFn(j,'JPX_FreezeMark',`
function JPX_FreezeMark takes unit b, unit u returns nothing
    local unit d
    local integer id=GetHandleId(u)
    local integer second=R2I(TimerGetElapsed(krm_gametimer))
    if LoadInteger(JPX_hash,77,id)==second then
        return
    endif
    // Faerie Fire accepts structures and applies a visible negative buff.
    set d=CreateUnit(GetOwningPlayer(b),'h026',GetUnitX(u),GetUnitY(u),0.0)
    if d!=null then
        if UnitAddAbility(d,'A3K0') and IssueTargetOrder(d,"faeriefire",u) then
            call SaveInteger(JPX_hash,77,id,second)
            call SaveReal(JPX_hash,76,id,TimerGetElapsed(krm_gametimer)+2.0)
            call GroupAddUnit(JPX_FreezeG,u)
            call UnitApplyTimedLife(d,'BTLF',3.0)
        else
            call RemoveUnit(d)
        endif
    endif
    set d=null
endfunction`);
 const sweep=`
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
        set id=GetHandleId(u)
        if GetUnitTypeId(u)!=0 and IsUnitAliveBJ(u) and GetUnitAbilityLevel(u,'B3K0')>0 then
            call GroupAddUnit(JPX_FreezeG,u)
            if LoadInteger(JPX_hash,75,id)!=1 then
                call PauseUnit(u,true)
                call SaveInteger(JPX_hash,75,id,1)
            endif
        elseif now<LoadReal(JPX_hash,76,id) and LoadInteger(JPX_hash,75,id)!=1 then
            // The spell order was accepted; wait for its buff to land.
            call GroupAddUnit(JPX_FreezeG,u)
        else
            if LoadInteger(JPX_hash,75,id)==1 then
                if GetUnitTypeId(u)!=0 then
                    call PauseUnit(u,false)
                endif
                call SaveInteger(JPX_hash,75,id,0)
            endif
            call RemoveSavedReal(JPX_hash,76,id)
        endif
    endloop
    call DestroyGroup(old)
    set old=null
    set u=null
endfunction`;
 assert(j.includes('function JPX_FreezeCycle takes unit b, real now returns nothing'));
 j=j.replace('function JPX_FreezeCycle takes unit b, real now returns nothing',sweep.trim()+'\n\nfunction JPX_FreezeCycle takes unit b, real now returns nothing');
 assert(j.includes('    call DestroyGroup(scan)\n    set scan=null\n    set b=null\n    set c=null\nendfunction'));
 j=j.replace('    call DestroyGroup(scan)\n    set scan=null\n    set b=null\n    set c=null\nendfunction','    call JPX_FreezeSweep(now)\n    call DestroyGroup(scan)\n    set scan=null\n    set b=null\n    set c=null\nendfunction');
 assert(j.includes('IssueTargetOrder(d,"faeriefire",u)')&&j.includes("GetUnitAbilityLevel(u,'B3K0')>0"));
 fs.writeFileSync(here('patched.j'),j);
 const a=obj.load(here('current.w3a'),8),h=obj.load(here('current.w3h'),0);assert(a.exact&&h.exact);
 const find=(m,id)=>[...m.original,...m.custom].find(x=>x.newId===id);
 const spell=find(a.model,'A3K0'),fae=find(a.model,'A04U');assert(spell&&fae&&fae.oldId==='Afae');
 const mods=fae.mods.map(m=>({...m,levelRaw:m.levelRaw&&Buffer.from(m.levelRaw)}));
 setMod(mods,'anam',utf('冰封'));setMod(mods,'abuf','B3K0');
 setMod(mods,'aart','');setMod(mods,'auar','');setMod(mods,'atp1','');setMod(mods,'aub1','');setMod(mods,'aut1','');setMod(mods,'auu1','');
 setMod(mods,'acdn',0);setMod(mods,'amcs',0);setMod(mods,'Fae1',0);setMod(mods,'adur',5);setMod(mods,'ahdu',5);setMod(mods,'aran',1200);
 setMod(mods,'atar','neutral,friend,allies,ground,structure,air,ward,enemies,vulnerable,invulnerable');
 spell.oldId='Afae';spell.mods=mods;
 const buff=find(h.model,'B3K0');assert(buff&&buff.oldId==='BSTN');buff.oldId='Bfae';
 assert(buff.mods.some(m=>m.id==='fart'&&m.value==='ReplaceableTextures\\CommandButtons\\BTNGlacier.blp'));
 for(const [ext,m] of [['w3a',a],['w3h',h]]){const bytes=obj.serialize(m.model);assert(obj.serialize(obj.parse(bytes,m.levelBytes)).equals(bytes));fs.writeFileSync(here('patched.'+ext),bytes);}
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
 const report={before,after,installed:apply,spellBase:'Afae',buffBase:'Bfae',buffId:'B3K0',targetStructures:true,oneSecondRefresh:true,fiveSecondBuff:true,pauseOnlyWithBuff:true,unpauseAfterBuffExpires:true,readback:true,diff,inGameTested:false};
 fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
