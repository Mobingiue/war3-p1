function tkz_ground_recent_tick takes nothing returns nothing
local group scan=CreateGroup()
local unit u=null
local real now=TimerGetElapsed(krm_gametimer)
call GroupAddGroup(tkz_ground_recent,scan)
loop
set u=FirstOfGroup(scan)
exitwhen u==null
call GroupRemoveUnit(scan,u)
if GetUnitTypeId(u)==0 or now-LoadReal(tkz_ground_recent_hash,GetHandleId(u),0)>=5.0 then
call GroupRemoveUnit(tkz_ground_recent,u)
call FlushChildHashtable(tkz_ground_recent_hash,GetHandleId(u))
endif
endloop
call DestroyGroup(scan)
if FirstOfGroup(tkz_ground_recent)==null then
call PauseTimer(tkz_ground_recent_timer)
set tkz_ground_recent_active=false
endif
set scan=null
set u=null
endfunction
function tkz_ground_recent_death takes nothing returns nothing
local unit u=GetTriggerUnit()
if u!=null and GetUnitTypeId(u)!=0 then
call GroupAddUnit(tkz_ground_recent,u)
call SaveReal(tkz_ground_recent_hash,GetHandleId(u),0,TimerGetElapsed(krm_gametimer))
if not tkz_ground_recent_active then
set tkz_ground_recent_active=true
call TimerStart(tkz_ground_recent_timer,1.0,true,function tkz_ground_recent_tick)
endif
endif
set u=null
endfunction
function tkz_ground_corpse_safe takes unit u returns boolean
local integer i=0
local real life=0.0
if u==null or GetUnitTypeId(u)==0 then
return false
endif
set life=GetWidgetLife(u)
if not (life>=0.0 and life<=0.405) or UnitAlive(u) or not IsUnitType(u,UNIT_TYPE_DEAD) then
return false
endif
if IsUnitType(u,UNIT_TYPE_HERO) or IsUnitType(u,UNIT_TYPE_STRUCTURE) or IsUnitHidden(u) or IsUnitLoaded(u) or IsUnitPaused(u) or GetUnitAbilityLevel(u,'Aloc')>0 then
return false
endif
if tkz_ground_recent!=null and IsUnitInGroup(u,tkz_ground_recent) then
return false
endif
if tkz_forage_mcorpse!=null and IsUnitInGroup(u,tkz_forage_mcorpse) then
return false
endif
// Preserve survivor handles used by revival and story logic.
loop
exitwhen i>6
if u==tkz_000[i] then
return false
endif
set i=i+1
endloop
return true
endfunction
function tkz_ground_cleanup_disable takes player p returns nothing
if p!=Player(0) then
call DisplayTimedTextToPlayer(p,0,0,5.0,"只有红色玩家可以使用 -bzqc 关闭自动清理。")
return
endif
set tkz_ground_cleanup_enabled=false
if tkz_ground_cleanup_timer!=null then
call PauseTimer(tkz_ground_cleanup_timer)
endif
call DisplayTimedTextToForce(GetPlayersAll(),8.0,"自动清理已关闭，本轮待执行清理已取消。手动 -qc1 和 -qcall 仍可使用。")
endfunction
