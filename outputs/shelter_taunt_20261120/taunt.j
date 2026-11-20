function tkz_shelter_taunt_cast takes unit building returns nothing
local group targets=CreateGroup()
local unit enemy=null
local integer count=0
call GroupEnumUnitsInRange(targets,GetUnitX(building),GetUnitY(building),450.0,null)
loop
set enemy=FirstOfGroup(targets)
exitwhen enemy==null or count>=10
call GroupRemoveUnit(targets,enemy)
if GetWidgetLife(enemy)>0.405 and IsUnitEnemy(enemy,GetOwningPlayer(building)) and not IsUnitType(enemy,UNIT_TYPE_STRUCTURE) and not IsUnitHidden(enemy) and not IsUnitLoaded(enemy) and not IsUnitPaused(enemy) and GetUnitAbilityLevel(enemy,'Aloc')==0 then
if IssueTargetOrder(enemy,"attack",building) then
set count=count+1
endif
endif
endloop
if count>0 then
call DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\NightElf\\BattleRoar\\RoarCaster.mdl",building,"origin"))
endif
call DestroyGroup(targets)
set targets=null
set enemy=null
endfunction
function tkz_shelter_taunt_stop takes timer t,unit building,group cargo returns nothing
call DestroyGroup(cargo)
call FlushChildHashtable(tkz_shelter_taunt_hash,GetHandleId(building))
call FlushChildHashtable(tkz_shelter_taunt_hash,GetHandleId(t))
call PauseTimer(t)
call DestroyTimer(t)
endfunction
function tkz_shelter_taunt_tick takes nothing returns nothing
local timer t=GetExpiredTimer()
local unit building=LoadUnitHandle(tkz_shelter_taunt_hash,GetHandleId(t),0)
local group cargo=LoadGroupHandle(tkz_shelter_taunt_hash,GetHandleId(building),0)
local group scan=null
local unit passenger=null
local integer id=JPX_TID(GetUnitTypeId(building))
if building==null or GetUnitTypeId(building)==0 or GetWidgetLife(building)<=0.405 then
call tkz_shelter_taunt_stop(t,building,cargo)
else
set scan=CreateGroup()
call GroupAddGroup(cargo,scan)
loop
set passenger=FirstOfGroup(scan)
exitwhen passenger==null
call GroupRemoveUnit(scan,passenger)
if GetUnitTypeId(passenger)==0 or GetWidgetLife(passenger)<=0.405 or not IsUnitInTransport(passenger,building) then
call GroupRemoveUnit(cargo,passenger)
endif
endloop
call DestroyGroup(scan)
if FirstOfGroup(cargo)==null then
call tkz_shelter_taunt_stop(t,building,cargo)
elseif (id=='o02O' or id=='o0RF') and not IsUnitPaused(building) then
call tkz_shelter_taunt_cast(building)
endif
endif
set t=null
set building=null
set cargo=null
set scan=null
set passenger=null
endfunction
function tkz_shelter_taunt_load takes nothing returns nothing
local unit building=GetTransportUnit()
local unit passenger=GetLoadedUnit()
local integer id=JPX_TID(GetUnitTypeId(building))
local integer key=GetHandleId(building)
local group cargo=null
local timer t=null
// Track lower shelter tiers too, so an occupied upgrade starts taunting without reloading.
if id=='o003' or id=='o00I' or id=='o00V' or id=='o02O' or id=='o0RF' then
set cargo=LoadGroupHandle(tkz_shelter_taunt_hash,key,0)
if cargo==null then
set cargo=CreateGroup()
set t=CreateTimer()
call SaveGroupHandle(tkz_shelter_taunt_hash,key,0,cargo)
call SaveUnitHandle(tkz_shelter_taunt_hash,GetHandleId(t),0,building)
call TimerStart(t,5.0,true,function tkz_shelter_taunt_tick)
endif
call GroupAddUnit(cargo,passenger)
endif
set building=null
set passenger=null
set cargo=null
set t=null
endfunction
function tkz_shelter_taunt_init takes nothing returns nothing
local trigger t=CreateTrigger()
set tkz_shelter_taunt_hash=InitHashtable()
call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_LOADED)
call TriggerAddAction(t,function tkz_shelter_taunt_load)
set t=null
endfunction
