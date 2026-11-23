const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
function replaceFn(s,name,body){const re=new RegExp('^function '+name+' takes[^]*?^endfunction','m');assert(re.test(s),name);return s.replace(re,body.trim());}
function setMod(mods,id,type,level,value){let m=mods.find(m=>m.id===id);if(m){assert.equal(m.type,type,id);m.level=level;m.levelRaw=null;m.value=value;}else mods.push({id,type,level,value});}

fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'5b685003e5cb938bfd41b8ada8507a65');assert.equal(md5(maps[1]),before);
 for(const ext of ['j','w3a','w3h','w3u'])run(w2l,['mpqget',maps[0],'war3map.'+ext,here('current.'+ext)]);
 let j=fs.readFileSync(here('current.j'),'utf8');
 assert(j.includes('group JPX_FreezeG=CreateGroup()'));
 j=j.replace('group JPX_FreezeG=CreateGroup()\n','');
 j=replaceFn(j,'JPX_FreezeMark',`
function JPX_FreezeMark takes unit b, unit u returns nothing
    local unit d
    local integer id=GetHandleId(u)
    local integer second=R2I(TimerGetElapsed(krm_gametimer))
    if LoadInteger(JPX_hash,77,id)==second then
        return
    endif
    // The hidden attacker inherits the ice-spined dinosaur's native freezing breath.
    set d=CreateUnit(GetOwningPlayer(b),'o3K0',GetUnitX(u),GetUnitY(u),0.0)
    if d!=null then
        call SetUnitVertexColor(d,255,255,255,0)
        if IssueTargetOrder(d,"attackonce",u) then
            call SaveInteger(JPX_hash,77,id,second)
            call UnitApplyTimedLife(d,'BTLF',2.5)
        else
            call RemoveUnit(d)
        endif
    endif
    set d=null
endfunction`);
 j=replaceFn(j,'JPX_FreezeSweep','');
 assert(j.includes('    call JPX_FreezeSweep(now)\n'));
 j=j.replace('    call JPX_FreezeSweep(now)\n','');
 assert(j.includes('group JPX_FreezeG')===false && j.includes('JPX_FreezeSweep')===false);
 assert(j.includes('    // Native frost buffs expire on their own after the caster stops applying them.'));
 j=j.replace('    // Native frost buffs expire on their own after the caster stops applying them.','    // Freezing breath ends naturally after its final hit.');
 fs.writeFileSync(here('patched.j'),j);

 const a=obj.load(here('current.w3a'),8),h=obj.load(here('current.w3h'),0),u=obj.load(here('current.w3u'),0);assert(a.exact&&h.exact&&u.exact);
 const find=(m,id)=>[...m.original,...m.custom].find(x=>x.newId===id);
 const skill=find(a.model,'A3K0'),breath=find(a.model,'A0C7');assert(skill&&breath&&breath.oldId==='Afrz');
 const amods=breath.mods.map(m=>({...m,levelRaw:m.levelRaw&&Buffer.from(m.levelRaw)}));
 for(const field of ['adur','ahdu'])setMod(amods,field,2,1,5);
 setMod(amods,'anam',3,0,utf('寒冰冻气'));
 setMod(amods,'atp1',3,1,'');setMod(amods,'aub1',3,1,'');
 skill.oldId='Afrz';skill.mods=amods;
 const buffIndex=h.model.custom.findIndex(x=>x.newId==='B3K0');assert(buffIndex>=0);
 h.model.custom.splice(buffIndex,1);
 const template=find(u.model,'o03I');assert(template&&template.oldId==='otau');assert(!find(u.model,'o3K0'));
 const umods=template.mods.map(m=>({...m}));
 setMod(umods,'unam',3,0,utf('冰封攻击体'));
 setMod(umods,'uabi',3,0,'A3K0,Afrb,Aloc,Avul');
 setMod(umods,'usca',1,0,0.01);
 setMod(umods,'uico',3,0,'');setMod(umods,'ucol',2,0,0);
 setMod(umods,'uhpm',0,0,1);setMod(umods,'umvs',0,0,0);
 setMod(umods,'uaen',0,0,1);setMod(umods,'ua1b',0,0,0);setMod(umods,'ua1d',0,0,1);setMod(umods,'ua1s',0,0,1);
 setMod(umods,'ua1r',0,0,1200);setMod(umods,'ua1g',3,0,'structure');
 setMod(umods,'ufoo',0,0,0);setMod(umods,'uhom',0,0,0);setMod(umods,'usin',0,0,0);setMod(umods,'usid',0,0,0);
 u.model.custom.push({oldId:'otau',newId:'o3K0',mods:umods});
 for(const [ext,m] of [['w3a',a],['w3h',h],['w3u',u]]){const bytes=obj.serialize(m.model);assert(obj.serialize(obj.parse(bytes,m.levelBytes)).equals(bytes));fs.writeFileSync(here('patched.'+ext),bytes);}
 fs.copyFileSync(maps[0],here('candidate.w3x'));
 for(const ext of ['j','w3a','w3h','w3u']){
  run(w2l,['putfile',here('candidate.w3x'),'war3map.'+ext,here('patched.'+ext),here('put-'+ext+'.log')]);
  run(w2l,['mpqget',here('candidate.w3x'),'war3map.'+ext,here('readback.'+ext)]);
  assert(fs.readFileSync(here('readback.'+ext)).equals(fs.readFileSync(here('patched.'+ext))));
 }
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],here('candidate.w3x')]);
 assert(/RESULT entries=304 .* added=0 removed=0/.test(diff));
 assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a','war3map.w3h','war3map.w3u']);
 const after=md5(here('candidate.w3x')),apply=process.argv.includes('--apply');
 if(apply)for(const p of maps){assert.equal(md5(p),before);fs.copyFileSync(here('candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,sourceDinosaur:'o03I',nativeAbilityBase:'Afrz',nativeBuff:'Bfrz',dummy:'o3K0',attackOncePerBuildingPerSecond:true,freezingBreathDurationSeconds:5,scriptPauseRemoved:true,unusedCustomBuffRemoved:true,readback:true,diff,inGameTested:false};
 fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
