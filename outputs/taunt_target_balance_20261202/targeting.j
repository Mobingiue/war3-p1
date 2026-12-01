// A tower is a fallback target when a closer armed shelter or allied dinosaur is present.
function JPX_IsDefenseTower takes integer raw returns boolean
local integer id=JPX_TID(raw)
return id=='h02D' or id=='h03D' or id=='h03E' or id=='h03L' or id=='h03U' or id=='hZZW' or id=='hZZX' or id=='hZZY' or id=='h03K' or id=='h031' or id=='h02R' or id=='h02K' or id=='h01T' or id=='h01O' or id=='h01G' or id=='h019' or id=='h018' or id=='h00M' or id=='h005'
endfunction
function JPX_TowerFrontCandidate takes unit u,unit attacker,unit tower returns boolean
local integer id=JPX_TID(GetUnitTypeId(u))
if u==tower or not UnitAlive(u) or IsUnitHidden(u) or IsUnitLoaded(u) or IsUnitPaused(u) or GetUnitAbilityLevel(u,'Aloc')>0 or not IsPlayerAlly(GetOwningPlayer(u),GetOwningPlayer(tower)) or not IsUnitEnemy(u,GetOwningPlayer(attacker)) then
return false
endif
if id=='o003' or id=='o00I' or id=='o00V' or id=='o02O' or id=='o0RF' then
return true
endif
if IsUnitType(u,UNIT_TYPE_STRUCTURE) or IsUnitType(u,UNIT_TYPE_HERO) or IsUnitType(u,UNIT_TYPE_MECHANICAL) or IsUnitType(u,UNIT_TYPE_FLYING) or GetUnitMoveSpeed(u)<=0. or IsUnitInGroup(u,tkz_unit_lead) then
return false
endif
return JPX_BagIdx(id)>=0
endfunction
function JPX_TowerPreferFront takes nothing returns nothing
local unit attacker=GetAttacker()
local unit tower=GetTriggerUnit()
local group nearby
local unit candidate
local unit best=null
local real ax
local real ay
local real dx
local real dy
local real distance
local real limit
if not JPX_IsLiveDragon(attacker) or tower==null or not JPX_IsDefenseTower(GetUnitTypeId(tower)) or IsUnitInGroup(attacker,tkz_fort_aggro) then
set attacker=null
set tower=null
return
endif
set ax=GetUnitX(attacker)
set ay=GetUnitY(attacker)
set dx=GetUnitX(tower)-ax
set dy=GetUnitY(tower)-ay
set limit=dx*dx+dy*dy
set nearby=CreateGroup()
call GroupEnumUnitsInRange(nearby,ax,ay,900.,null)
loop
set candidate=FirstOfGroup(nearby)
exitwhen candidate==null
call GroupRemoveUnit(nearby,candidate)
if JPX_TowerFrontCandidate(candidate,attacker,tower) then
set dx=GetUnitX(candidate)-ax
set dy=GetUnitY(candidate)-ay
set distance=dx*dx+dy*dy
if distance<limit then
set limit=distance
set best=candidate
endif
endif
endloop
if best!=null then
call IssueTargetOrder(attacker,"attack",best)
endif
call DestroyGroup(nearby)
set nearby=null
set attacker=null
set tower=null
set candidate=null
set best=null
endfunction
function JPX_TowerFrontInit takes nothing returns nothing
local trigger t=CreateTrigger()
call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_ATTACKED)
call TriggerAddAction(t,function JPX_TowerPreferFront)
set t=null
endfunction
