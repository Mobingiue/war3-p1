const fs=require('fs'),path=require('path'),assert=require('assert');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8'),write=(n,s)=>fs.writeFileSync(file(n),s);
let j=read('current.j');
function edit(name,fn){const re=new RegExp('^function '+name+' takes[\\s\\S]*?^endfunction','m'),m=j.match(re);assert(m,name);j=j.replace(m[0],fn(m[0]));}
// Native upgrade speed effects already exist. Do not overwrite their base while a sprint aura is active.
assert.equal(j.split('call TimerStart(CreateTimer(),10,true,function tkz_rspeed)').length,2);
j=j.replace('call TimerStart(CreateTimer(),10,true,function tkz_rspeed)\n','');
edit('tkz_rspeed',()=> '');
edit('Trig_Run_Conditions',s=>s.replace('return true','return GetUnitAbilityLevel(GetTriggerUnit(),\'A001\')>0'));
edit('Trig_Stop_Running_Conditions',s=>s.replace('return true','return GetUnitAbilityLevel(GetTriggerUnit(),\'A001\')>0 or GetUnitAbilityLevel(GetTriggerUnit(),\'A0EP\')>0'));
edit('Trig_Run_Actions',()=>`function Trig_Run_Actions takes nothing returns nothing
local unit u=GetTriggerUnit()
if Trig_Run_Func001C() then
// Repeated on-orders must not reapply the speed aura.
if GetUnitAbilityLevel(u,'A0EP')==0 then
call UnitAddAbility(u,'A0EP')
endif
set udg_Running[GetConvertedPlayerId(GetOwningPlayer(u))]=true
else
call UnitRemoveAbility(u,'A0EP')
call UnitRemoveAbility(u,'B02C')
set udg_Running[GetConvertedPlayerId(GetOwningPlayer(u))]=false
call IssueImmediateOrder(u,"stop")
call DisplayTimedTextToPlayer(GetOwningPlayer(u),0,0,5.0,"你跑不动了!")
endif
set u=null
endfunction`);
edit('Trig_Out_of_Breath_Func002A',()=>`function Trig_Out_of_Breath_Func002A takes nothing returns nothing
local unit u=GetEnumUnit()
local integer p=GetConvertedPlayerId(GetOwningPlayer(u))
if u==null or GetWidgetLife(u)<=0.405 or GetUnitAbilityLevel(u,'A001')==0 then
set u=null
return
endif
// Inspect this survivor only; never re-enumerate the entire group from its callback.
if UnitHasBuffBJ(u,'B000') then
if GetUnitState(u,UNIT_STATE_MANA)<1.0 then
call IssueImmediateOrder(u,"unimmolation")
call UnitRemoveAbility(u,'A0EP')
call UnitRemoveAbility(u,'B02C')
set udg_Running[p]=false
call SetUnitManaBJ(u,1.0)
call DisplayTimedTextToPlayer(GetOwningPlayer(u),0,0,5.0,"没力气再跑了.请先停止跑步")
else
set udg_Running[p]=true
call Trig_Out_of_Breath_Func002Func001Func014A()
endif
elseif GetUnitAbilityLevel(u,'A0EP')>0 then
// Native mana exhaustion can clear immolation without an issued off-order.
call UnitRemoveAbility(u,'A0EP')
call UnitRemoveAbility(u,'B02C')
set udg_Running[p]=false
endif
set u=null
endfunction`);
edit('MoZ_Action',s=>{
 const old='if(StringCase(MoZ_c,false)=="-qc")then\ncall MoZ_Clean(GetTriggerPlayer())\nreturn\nendif';assert(s.includes(old));
 return s.replace(old,'if(StringCase(MoZ_c,false)=="-qcall")then\nif GetTriggerPlayer()==Player(0) then\ncall MoZ_Clean(GetTriggerPlayer())\nelse\ncall DisplayTimedTextToPlayer(GetTriggerPlayer(),0,0,5.0,"只有红色玩家可以使用 -qcall 全清理。")\nendif\nreturn\nendif');
});
edit('MoZ_Clean',s=>{const anchor='if(MoZ_cleaning)then';assert(s.includes(anchor));return s.replace(anchor,'if MoZ_p!=Player(0) then\nreturn\nendif\n'+anchor);});
edit('Tka_z09Z',s=>{const old='call TriggerRegisterPlayerChatEvent(Tka_t,Player(Tka_Z75),"-qc",false)';assert(s.includes(old));return s.replace(old,'call TriggerRegisterPlayerChatEvent(Tka_t,Player(Tka_Z75),"-qcall",true)\ncall TriggerRegisterPlayerChatEvent(Tka_t,Player(Tka_Z75),"-qc1",true)');});
write('patched.j',j);
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const units=obj.load(file('current.w3u'),0);assert(units.exact);
const wts=new Map([...read('current.wts').matchAll(/STRING\s+(\d+)\s*(?:\/\/[^\n]*\s*)?\{\r?\n([\s\S]*?)\r?\n\}/g)].map(m=>[+m[1],m[2]]));
const dec=s=>Buffer.from(s,'latin1').toString('utf8').replace(/TRIGSTR_(\d+)/g,(_,n)=>wts.get(+n)||_);
const scaled=[];
for(const u of [...units.model.original,...units.model.custom])if(dec(u.mods.find(m=>m.id==='unam')?.value||'')==='远古狂暴棘龙'){
 const changes={id:u.newId};
 for(const field of ['usca','ussc']){const m=u.mods.find(m=>m.id===field);assert(m);changes[field]={before:m.value,after:m.value/2};m.value/=2;}
 scaled.push(changes);
}
assert.deepEqual(scaled.map(x=>x.id).sort(),['oJXJ','j063','j064','j065'].sort());
write('patched.w3u',obj.serialize(units.model));assert(obj.load(file('patched.w3u'),0).exact);
write('scale_changes.json',JSON.stringify(scaled,null,2));
write('manifest.json',JSON.stringify({files:[{entry:'war3map.j',source:'patched.j'},{entry:'war3map.w3u',source:'patched.w3u'}],units:scaled.map(x=>x.id)},null,2));
let deploy=fs.readFileSync(path.join(__dirname,'../ground_item_cleanup_20261120/deploy.ps1'),'utf8');
deploy=deploy.replace('3641452DE9ABE3F68460D6C9DC0DC4C4','A1AEA7CAB82EFAA9C21AE6F8C29B5D56').replace(/ground_item_cleanup/g,'sprint_qcall');
deploy=deploy.replace("foreach($ext in @('j'))","foreach($ext in @('j','w3u'))").replace("@('war3map.j','(attributes)'","@('war3map.j','war3map.w3u','(attributes)'");write('deploy.ps1',deploy);
fs.copyFileSync(path.join(__dirname,'../computer_breeding_20261120/compare_maps.lua'),file('compare_maps.lua'));
console.log('Removed periodic speed overwrite, isolated sprint/breath checks, restricted exact -qcall to red.');
