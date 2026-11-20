function tkz_forage_ai_eat_off_tick takes nothing returns nothing
local timer t=GetExpiredTimer()
local integer key=GetHandleId(t)
local unit u=LoadUnitHandle(tkz_forage_order_guard,key,0)
local integer uid=GetHandleId(u)
local integer order=0
local boolean previous=tkz_forage_internal
if u!=null and GetUnitTypeId(u)!=0 and GetWidgetLife(u)>0.405 and not IsUnitLoaded(u) and not tkz_forage_owner_is_player(u) then
set tkz_forage_internal=true
if GetUnitAbilityLevel(u,'A1E1')>0 then
call IssueImmediateOrder(u,"raisedeadoff")
endif
// Do not cancel attack/move orders received after the rejected eating order.
set order=GetUnitCurrentOrder(u)
if order==OrderId("raisedead") or order==OrderId("cannibalize") or order==OrderId("eattree") then
call IssueImmediateOrder(u,"stop")
endif
set tkz_forage_internal=previous
endif
call RemoveSavedHandle(tkz_forage_order_guard,uid,1)
call FlushChildHashtable(tkz_forage_order_guard,key)
call DestroyTimer(t)
set u=null
set t=null
endfunction
function tkz_forage_ai_eat_off takes unit tkz_u returns nothing
local timer t=null
local integer uid=GetHandleId(tkz_u)
if tkz_u==null or GetUnitTypeId(tkz_u)==0 or GetWidgetLife(tkz_u)<=0.405 or tkz_forage_owner_is_player(tkz_u) or tkz_forage_internal then
return
endif
if tkz_forage_order_guard==null then
set tkz_forage_order_guard=InitHashtable()
endif
if HaveSavedHandle(tkz_forage_order_guard,uid,1) then
return
endif
set t=CreateTimer()
call SaveUnitHandle(tkz_forage_order_guard,GetHandleId(t),0,tkz_u)
call SaveTimerHandle(tkz_forage_order_guard,uid,1,t)
// Leave the native issued-order event before sending any replacement orders.
call TimerStart(t,0.01,false,function tkz_forage_ai_eat_off_tick)
set t=null
endfunction
