// Test-build-only shortcut. Called through the existing synchronized -mo handler.
function tkz_ClearArchiveTestWin takes nothing returns nothing
local player p=GetTriggerPlayer()
local integer pid=GetPlayerId(p)
local integer i=0
if not tkz_gamemode[9] or JPX_GameEnded or pid<0 or pid>6 then
set p=null
return
endif
if p==udg_Dinosaurs_Player or GetPlayerController(p)!=MAP_CONTROL_USER or GetPlayerSlotState(p)!=PLAYER_SLOT_STATE_PLAYING then
set p=null
return
endif
set JPX_GameEnded=true
set tkz_escape_finished=true
call PauseTimer(JPX_Tick)
call PauseTimer(JPX_WindTimer)
call PauseTimer(JPX_EggTimer)
call PauseTimer(udg_Timer5min)
call DisableTrigger(gg_trg_WinCheck)
call DisableTrigger(tkz_EnterHelicopter_trigger)
call DisableTrigger(gg_trg_Timesup)
call DisplayTimedTextToForce(GetPlayersAll(),10.0,"存档测试版：直接结算幸存者胜利，并提交本局通关次数 +1。")
loop
exitwhen i>6
if GetPlayerSlotState(Player(i))==PLAYER_SLOT_STATE_PLAYING and GetPlayerController(Player(i))==MAP_CONTROL_USER and Player(i)!=udg_Dinosaurs_Player then
call tkz_ClearArchiveVictory(Player(i))
endif
set i=i+1
endloop
set p=null
endfunction
