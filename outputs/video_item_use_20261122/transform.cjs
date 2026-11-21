const assert=require('assert/strict'),mapping=require('./mapping.json');
module.exports=function(s){
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 const handler=`function tkz_video_on_spell takes nothing returns nothing
local integer aid=GetSpellAbilityId()
local integer iid=0
local integer slot=0
local unit caster=GetTriggerUnit()
local item it=null
${mapping.map((r,i)=>`${i?'elseif':'if'} aid=='${r.ability}' then\nset iid='${r.item}'`).join('\n')}
else
set caster=null
return
endif
loop
exitwhen slot>=6
set it=UnitItemInSlot(caster,slot)
if GetItemTypeId(it)==iid then
call tkz_video_use(caster,it)
set it=null
set caster=null
return
endif
set slot=slot+1
endloop
set it=null
set caster=null
endfunction
`;
 once('function JPX_DOnItemUse takes',handler+'function JPX_DOnItemUse takes');
 once("    if jpx_iid=='I02P' or jpx_iid=='I02Q' or jpx_iid=='I02R' or jpx_iid=='I031' then\n        call tkz_video_use(u,it)\n    elseif jpx_iid=='I04V'", "    if jpx_iid=='I04V'");
 once('function JPX_Start takes nothing returns nothing\n    local trigger tkz_flare_t','function JPX_Start takes nothing returns nothing\n    local trigger tkz_video_t\n    local trigger tkz_flare_t');
 once('    call TriggerAddAction(tkz_jpx_trg_itemuse,function JPX_DOnItemUse)',`    call TriggerAddAction(tkz_jpx_trg_itemuse,function JPX_DOnItemUse)
    set tkz_video_t=CreateTrigger()
    call TriggerRegisterAnyUnitEventBJ(tkz_video_t,EVENT_PLAYER_UNIT_SPELL_EFFECT)
    call TriggerAddAction(tkz_video_t,function tkz_video_on_spell)
    set tkz_video_t=null`);
 return s;
};
