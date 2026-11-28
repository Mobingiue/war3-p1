function tkz_v300_final_archive_tick takes nothing returns nothing
local integer step=tkz_v300_final_archive_step
local integer pid=0
local integer v=0
local player p=null
local string raw=""
local string key=""
local string label=""
local boolean ok=false
if(step>=14)then
call PauseTimer(tkz_v300_final_archive_timer)
return
endif
if(step<7)then
set pid=step
set key="jpfinbosskill"
set label="历史总积分"
else
set pid=step-7
set key="jpfinbossr2"
set label="新榜积分"
endif
set p=Player(pid)
if GetPlayerController(p)==MAP_CONTROL_USER and GetPlayerSlotState(p)==PLAYER_SLOT_STATE_PLAYING and GetLocalPlayer()==p then
set raw=DzAPI_Map_GetServerValue(p,key)
if raw==null or raw=="" then
set v=0
else
set v=S2I(raw)
endif
if v<0 then
set v=0
endif
if v<=1000000000-tkz_v300_final_archive_add then
set v=v+tkz_v300_final_archive_add
else
set v=1000000000
endif
set ok=DzAPI_Map_SaveServerValue(p,key,I2S(v))
if ok then
call DisplayTimedTextToPlayer(p,0,0,8.00,"|CFFFFD700终焉积分 +"+I2S(tkz_v300_final_archive_add)+"，"+label+"："+I2S(v)+"。|r")
else
call DisplayTimedTextToPlayer(p,0,0,8.00,"|CFFFF8080终焉积分存档暂时失败；本局金币、木材、掉落与称号奖励不受影响。|r")
endif
endif
set tkz_v300_final_archive_step=tkz_v300_final_archive_step+1
if tkz_v300_final_archive_step>=14 then
call PauseTimer(tkz_v300_final_archive_timer)
endif
set p=null
set raw=null
set key=null
set label=null
endfunction

function tkz_v300_award_final_boss_archive takes nothing returns nothing
if tkz_v300_final_archive_awarded then
return
endif
set tkz_v300_final_archive_awarded=true
if tkz_gamemode[9] then
return
endif
set tkz_v300_final_archive_add=1
if udg_DifLevel==8 then
set tkz_v300_final_archive_add=6
elseif tkz_abyss_mode then
set tkz_v300_final_archive_add=4
elseif udg_DifLevel==7 then
set tkz_v300_final_archive_add=2
endif
set tkz_v300_final_archive_step=0
call TimerStart(tkz_v300_final_archive_timer,0.80,true,function tkz_v300_final_archive_tick)
endfunction