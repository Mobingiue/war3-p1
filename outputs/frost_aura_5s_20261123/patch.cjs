const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
function changeFn(s,name,body){const re=new RegExp('^function '+name+' takes[^]*?^endfunction','m');assert(re.test(s),name);return s.replace(re,body.trim());}
function removeFn(s,name){return changeFn(s,name,'');}

fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'916777823263e407aabc9c75af203109');assert.equal(md5(maps[1]),before);
 for(const ext of ['j','w3a','w3h'])run(w2l,['mpqget',maps[0],'war3map.'+ext,here('current.'+ext)]);
 let j=fs.readFileSync(here('current.j'),'utf8');
 assert(j.includes('group JPX_FreezeG=CreateGroup()'));
 j=j.replace('group JPX_FreezeG=CreateGroup()\n','');
 for(const name of ['JPX_FreezeLift','JPX_FreezeUnlock','JPX_FreezeValid','JPX_FreezeSweep'])j=removeFn(j,name);
 j=changeFn(j,'JPX_FreezeMark',`
function JPX_FreezeMark takes unit b, unit u returns nothing
    local unit d
    local integer id=GetHandleId(u)
    local integer second=R2I(TimerGetElapsed(krm_gametimer))
    if LoadInteger(JPX_hash,77,id)==second then
        return
    endif
    // A live ice boss reapplies the native frost stun every second.
    set d=CreateUnit(GetOwningPlayer(b),'h026',GetUnitX(u),GetUnitY(u),0.0)
    if d!=null then
        if UnitAddAbility(d,'A3K0') and IssueTargetOrder(d,"thunderbolt",u) then
            call SaveInteger(JPX_hash,77,id,second)
            call UnitApplyTimedLife(d,'BTLF',3.0)
        else
            call RemoveUnit(d)
        endif
    endif
    set d=null
endfunction`);
 j=changeFn(j,'JPX_FreezeCycle',`
function JPX_FreezeCycle takes unit b, real now returns nothing
    local integer id=GetHandleId(b)
    local integer second=R2I(now)
    if LoadInteger(JPX_hash,74,id)!=second then
        call SaveInteger(JPX_hash,74,id,second)
        call JPX_FreezeUnit(b)
    endif
endfunction`);
 assert(j.includes('    call JPX_FreezeSweep(now)\n'));
 j=j.replace('    call JPX_FreezeSweep(now)\n','');
 assert(j.includes('    // Frost is owned by each affected building and swept after the caster scan.'));
 j=j.replace('    // Frost is owned by each affected building and swept after the caster scan.','    // Native frost buffs expire on their own after the caster stops applying them.');
 assert(!j.includes('JPX_FreezeG')&&!j.includes('JPX_FreezeUnlock')&&!j.includes('JPX_FreezeSweep'));
 fs.writeFileSync(here('patched.j'),j);
 const a=obj.load(here('current.w3a'),8),h=obj.load(here('current.w3h'),0);assert(a.exact&&h.exact);
 const find=(m,id)=>[...m.original,...m.custom].find(x=>x.newId===id);
 const spell=find(a.model,'A3K0');assert(spell&&spell.oldId==='ACtb');
 for(const id of ['adur','ahdu']){const m=spell.mods.find(x=>x.id===id&&x.level===1);assert(m&&m.value===8);m.value=5;}
 assert(spell.mods.some(m=>m.id==='abuf'&&m.value==='B3K0'));
 const buff=find(h.model,'B3K0');assert(buff&&buff.oldId==='BSTN');
 assert(buff.mods.some(m=>m.id==='fart'&&m.value==='ReplaceableTextures\\CommandButtons\\BTNGlacier.blp'));
 buff.mods.push({id:'ftat',type:3,level:0,value:'Abilities\\Spells\\Undead\\FrostArmor\\FrostArmorTarget.mdl'});
 buff.mods.push({id:'fta0',type:3,level:0,value:'origin'});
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
 const report={before,after,installed:apply,casters:['oJZ6','oJZf'],applicationIntervalSeconds:1,buff:'B3K0',buffDurationSeconds:5,effectFromNativeDebuff:true,deathCleanup:false,periodicCycleRemoved:true,readback:true,diff,inGameTested:false};
 fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
