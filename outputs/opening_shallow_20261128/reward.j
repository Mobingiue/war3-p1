function tkz_SharkNestGiftTick takes nothing returns nothing
local timer t=GetExpiredTimer()
local integer h=GetHandleId(t)
local player p=LoadPlayerHandle(tkz_aqHash,h,1)
local real x=LoadReal(tkz_aqHash,h,2)
local real y=LoadReal(tkz_aqHash,h,3)
local integer attempt=0
local real angle
local real radius
local real px=x
local real py=y
local unit u=null
if p==null or JPX_GameEnded or GetPlayerSlotState(p)!=PLAYER_SLOT_STATE_PLAYING then
call FlushChildHashtable(tkz_aqHash,h)
call PauseTimer(t)
call DestroyTimer(t)
set t=null
set p=null
return
endif
loop
exitwhen attempt>=16 or u!=null
// w009 is the existing captured/owned small megalodon, not a hostile guard.
set u=tkz_SpawnAt(p,'w009',px,py,270.0,true,true,0)
set attempt=attempt+1
set angle=I2R(attempt)*137.5*bj_DEGTORAD
set radius=96.0+I2R(attempt)*24.0
set px=x+radius*Cos(angle)
set py=y+radius*Sin(angle)
endloop
if u!=null then
call FlushChildHashtable(tkz_aqHash,h)
call PauseTimer(t)
call DestroyTimer(t)
endif
// A temporarily occupied shore keeps the reward pending instead of losing it
// or putting the shark in deep water. At most three nests can have a pending gift.
set u=null
set p=null
set t=null
endfunction

function tkz_SharkNestGift takes unit nest,unit killer returns nothing
local player p=null
local timer t=null
local integer h
if nest==null or killer==null then
return
endif
set p=GetOwningPlayer(killer)
if GetPlayerId(p)<0 or GetPlayerId(p)>6 then
set p=null
return
endif
// Demolished nest pathing must not block its own reward location.
call SetUnitPathing(nest,false)
set t=CreateTimer()
set h=GetHandleId(t)
call SavePlayerHandle(tkz_aqHash,h,1,p)
call SaveReal(tkz_aqHash,h,2,GetUnitX(nest))
call SaveReal(tkz_aqHash,h,3,GetUnitY(nest))
call TimerStart(t,0.5,true,function tkz_SharkNestGiftTick)
set p=null
set t=null
endfunction
