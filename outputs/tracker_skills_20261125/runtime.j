function JPX_NineDashTick takes nothing returns nothing
local timer tm=GetExpiredTimer()
local integer key=GetHandleId(tm)
local unit u=LoadUnitHandle(JPX_nine_hash,key,0)
local integer tick=LoadInteger(JPX_nine_hash,key,5)+1
local real x0=LoadReal(JPX_nine_hash,key,1)
local real y0=LoadReal(JPX_nine_hash,key,2)
local real x1=LoadReal(JPX_nine_hash,key,3)
local real y1=LoadReal(JPX_nine_hash,key,4)
local real q=I2R(tick)/10.0
if(u==null or GetUnitTypeId(u)==0 or GetWidgetLife(u)<=0.405)then
call FlushChildHashtable(JPX_nine_hash,key)
call DestroyTimer(tm)
set tm=null
set u=null
return
endif
if(q>1.0)then
set q=1.0
endif
call SetUnitX(u,x0+(x1-x0)*q)
call SetUnitY(u,y0+(y1-y0)*q)
if(tick>=10)then
call SetUnitPosition(u,x1,y1)
call ResetUnitAnimation(u)
call DestroyEffect(AddSpecialEffect("Abilities\\Spells\\NightElf\\Blink\\BlinkTarget.mdl",GetUnitX(u),GetUnitY(u)))
call FlushChildHashtable(JPX_nine_hash,key)
call DestroyTimer(tm)
else
call SaveInteger(JPX_nine_hash,key,5,tick)
endif
set tm=null
set u=null
endfunction

function JPX_NineStartDash takes unit u,real x,real y returns nothing
local timer tm=CreateTimer()
local integer key=GetHandleId(tm)
local real x0=GetUnitX(u)
local real y0=GetUnitY(u)
call SetUnitFacing(u,Atan2(y-y0,x-x0)*bj_RADTODEG)
call SetUnitAnimation(u,"walk")
call DestroyEffect(AddSpecialEffect("Abilities\\Spells\\NightElf\\Blink\\BlinkCaster.mdl",x0,y0))
call SaveUnitHandle(JPX_nine_hash,key,0,u)
call SaveReal(JPX_nine_hash,key,1,x0)
call SaveReal(JPX_nine_hash,key,2,y0)
call SaveReal(JPX_nine_hash,key,3,x)
call SaveReal(JPX_nine_hash,key,4,y)
call SaveInteger(JPX_nine_hash,key,5,0)
call TimerStart(tm,0.04,true,function JPX_NineDashTick)
set tm=null
endfunction

function JPX_NineRuneEnd takes nothing returns nothing
local timer tm=GetExpiredTimer()
local integer key=GetHandleId(tm)
local effect fx=LoadEffectHandle(JPX_nine_hash,key,0)
if(fx!=null)then
call DestroyEffect(fx)
endif
call FlushChildHashtable(JPX_nine_hash,key)
call DestroyTimer(tm)
set fx=null
set tm=null
endfunction

function JPX_NineRune takes real x,real y returns nothing
local effect fx=AddSpecialEffect("war3mapImported\\TrackerFlameRune.mdx",x,y)
local timer tm=CreateTimer()
call SaveEffectHandle(JPX_nine_hash,GetHandleId(tm),0,fx)
call TimerStart(tm,2.0,false,function JPX_NineRuneEnd)
set fx=null
set tm=null
endfunction
