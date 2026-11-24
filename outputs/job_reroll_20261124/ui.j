function JPX_job_finish takes integer id returns nothing
if(JPX_job_done[id])then
return
endif
set JPX_job_done[id]=true
call tkz_Special_Survivors(id)
endfunction
function JPX_job_offer takes integer id returns nothing
local player p=Player(id)
if(GetPlayerSlotState(p)==PLAYER_SLOT_STATE_PLAYING and GetPlayerController(p)==MAP_CONTROL_USER and JPX_job_choice[id]==0)then
set JPX_job_choice[id]=JPX_roll_job()
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cffffcc00当前职业：|r"+JPX_job_preview(JPX_job_choice[id]))
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40按 Tab 可重新随机职业，默认 1 次。|r")
endif
set p=null
endfunction
function JPX_job_offer_all takes nothing returns nothing
local integer id=0
loop
call JPX_job_offer(id)
set id=id+1
exitwhen id==7
endloop
endfunction
function JPX_job_tab takes nothing returns nothing
local player p=DzGetTriggerKeyPlayer()
local integer id=GetPlayerId(p)
local integer old
if(id>=0 and id<7 and JPX_job_choice[id]>0 and not JPX_job_done[id] and not JPX_job_used[id])then
set old=JPX_job_choice[id]
loop
set JPX_job_choice[id]=JPX_roll_job()
exitwhen JPX_job_choice[id]!=old
endloop
set JPX_job_used[id]=true
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cffffcc00职业重随结果：|r"+JPX_job_preview(JPX_job_choice[id]))
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40职业重随机次数已用完。|r")
if(JPX_job_started[id])then
call JPX_job_finish(id)
endif
endif
set p=null
endfunction
function JPX_job_order takes nothing returns nothing
local unit u=GetTriggerUnit()
local integer id=GetPlayerId(GetOwningPlayer(u))
if(id>=0 and id<7 and JPX_job_started[id] and not JPX_job_done[id] and u==tkz_000[id])then
call JPX_job_finish(id)
endif
set u=null
endfunction
function JPX_job_open takes integer id returns nothing
local player p=Player(id)
if(GetPlayerSlotState(p)!=PLAYER_SLOT_STATE_PLAYING or GetPlayerController(p)!=MAP_CONTROL_USER or udg_IsAlive[id+1]==1)then
set p=null
return
endif
call JPX_job_offer(id)
set JPX_job_started[id]=true
if(JPX_job_used[id])then
call JPX_job_finish(id)
else
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cff00ff40按 Tab 重随职业 1 次；首次操作幸存者会保留当前职业。|r")
endif
set p=null
endfunction
function JPX_InitJobReroll takes nothing returns nothing
local integer id=0
set JPX_job_tab_trigger=CreateTrigger()
call DzTriggerRegisterKeyEvent(JPX_job_tab_trigger,9,1,true,null)
call TriggerAddAction(JPX_job_tab_trigger,function JPX_job_tab)
set JPX_job_order_trigger=CreateTrigger()
loop
call TriggerRegisterPlayerUnitEvent(JPX_job_order_trigger,Player(id),EVENT_PLAYER_UNIT_ISSUED_ORDER,null)
call TriggerRegisterPlayerUnitEvent(JPX_job_order_trigger,Player(id),EVENT_PLAYER_UNIT_ISSUED_POINT_ORDER,null)
call TriggerRegisterPlayerUnitEvent(JPX_job_order_trigger,Player(id),EVENT_PLAYER_UNIT_ISSUED_TARGET_ORDER,null)
set id=id+1
exitwhen id==7
endloop
call TriggerAddAction(JPX_job_order_trigger,function JPX_job_order)
endfunction
