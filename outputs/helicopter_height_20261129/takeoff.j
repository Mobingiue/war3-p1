function JPX_TakeoffTick takes nothing returns nothing
local timer t=GetExpiredTimer()
local integer id=GetHandleId(t)
local unit u=LoadUnitHandle(JPX_TakeoffHash,id,0)
local real elapsed=LoadReal(JPX_TakeoffHash,id,1)+0.04
if u==null or GetUnitTypeId(u)==0 or not IsUnitAliveBJ(u) then
if u!=null then
call PauseUnit(u,false)
call SetUnitTimeScale(u,1.0)
endif
call FlushChildHashtable(JPX_TakeoffHash,id)
call PauseTimer(t)
call DestroyTimer(t)
else
call SaveReal(JPX_TakeoffHash,id,1,elapsed)
if elapsed<1.0 then
call SetUnitTimeScale(u,0.1+0.9*elapsed)
else
if not LoadBoolean(JPX_TakeoffHash,id,2) then
call SaveBoolean(JPX_TakeoffHash,id,2,true)
call SetUnitTimeScale(u,1.0)
call SetUnitAnimationByIndex(u,1)
endif
if elapsed>=3.0 then
call SetUnitFlyHeight(u,500.0,0.0)
call PauseUnit(u,false)
call FlushChildHashtable(JPX_TakeoffHash,id)
call PauseTimer(t)
call DestroyTimer(t)
else
call SetUnitFlyHeight(u,250.0*(elapsed-1.0),0.0)
endif
endif
endif
set u=null
set t=null
endfunction
function JPX_StartTakeoff takes unit u returns nothing
local timer t
if u==null or not IsUnitAliveBJ(u) then
return
endif
if GetUnitAbilityLevel(u,'Amrf')==0 then
call UnitAddAbility(u,'Amrf')
call UnitRemoveAbility(u,'Amrf')
endif
call PauseUnit(u,true)
call SetUnitFlyHeight(u,0.0,0.0)
call SetUnitAnimationByIndex(u,8)
call SetUnitTimeScale(u,0.1)
set t=CreateTimer()
call SaveUnitHandle(JPX_TakeoffHash,GetHandleId(t),0,u)
call SaveReal(JPX_TakeoffHash,GetHandleId(t),1,0.0)
call TimerStart(t,0.04,true,function JPX_TakeoffTick)
set t=null
endfunction
