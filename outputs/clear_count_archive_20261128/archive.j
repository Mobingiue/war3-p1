// KK integer archive. The I prefix is the official StoreInteger/GetStoredInteger
// convention. Like the Bazai archive, all cloud IO is local to the owning player.
// Local archive variables are used only for display and cloud IO, never gameplay.
function tkz_ClearArchiveParse takes string raw returns integer
local integer n=0
local integer i=0
local integer digit
local integer size
local string ch
if raw==null or raw=="" then
return 0
endif
set size=StringLength(raw)
if size>10 then
return -1
endif
loop
exitwhen i>=size
set ch=SubString(raw,i,i+1)
set digit=S2I(ch)
if I2S(digit)!=ch or n>100000000 or (n==100000000 and digit>0) then
set ch=null
return -1
endif
set n=n*10+digit
set i=i+1
endloop
set ch=null
return n
endfunction

function tkz_ClearArchiveRead takes player p returns boolean
local integer pid=GetPlayerId(p)
local integer value
if p!=GetLocalPlayer() or pid<0 or pid>6 then
return false
endif
set tkz_ClearArchiveLoaded[pid]=false
if DzAPI_Map_GetServerValueErrorCode(p)!=0 then
return false
endif
set value=tkz_ClearArchiveParse(DzAPI_Map_GetServerValue(p,tkz_ClearArchiveKey))
if DzAPI_Map_GetServerValueErrorCode(p)!=0 or value<0 then
return false
endif
set tkz_ClearArchiveCount[pid]=value
set tkz_ClearArchiveLoaded[pid]=true
return true
endfunction

function tkz_ClearArchiveShow takes player p returns nothing
local integer pid=GetPlayerId(p)
if p!=GetLocalPlayer() or pid<0 or pid>6 or GetPlayerController(p)!=MAP_CONTROL_USER then
return
endif
if tkz_ClearArchiveSaved[pid] then
call DisplayTimedTextToPlayer(p,0,0,10.0,"|cffffcc00通关局数："+I2S(tkz_ClearArchiveCount[pid])+"（本局已记录）。|r")
elseif tkz_ClearArchiveRead(p) then
call DisplayTimedTextToPlayer(p,0,0,10.0,"|cffffcc00通关局数："+I2S(tkz_ClearArchiveCount[pid])+"。|r")
else
call DisplayTimedTextToPlayer(p,0,0,10.0,"|cffff8080通关存档暂不可用；请在 KK 对战平台内游戏并确认读档正常。|r")
endif
if tkz_gamemode[9] then
call DisplayTimedTextToPlayer(p,0,0,10.0,"测试模式不计入通关局数。")
endif
endfunction

function tkz_ClearArchiveAward takes player p returns nothing
local integer pid=GetPlayerId(p)
local integer value
local boolean ok
if pid<0 or pid>6 or p!=GetLocalPlayer() then
return
endif
if GetPlayerController(p)!=MAP_CONTROL_USER or GetPlayerSlotState(p)!=PLAYER_SLOT_STATE_PLAYING or p==udg_Dinosaurs_Player or tkz_ClearArchiveSettled[pid] then
return
endif
// One settlement attempt per player per match, even if several endings fire.
set tkz_ClearArchiveSettled[pid]=true
if tkz_gamemode[9] then
call DisplayTimedTextToPlayer(p,0,0,10.0,"本局为测试模式，不计入通关局数。")
return
endif
if not tkz_ClearArchiveRead(p) then
call DisplayTimedTextToPlayer(p,0,0,10.0,"|cffff8080本局已通关，但存档读取失败；未覆盖已有通关记录。|r")
return
endif
set value=tkz_ClearArchiveCount[pid]
if value>=1000000000 then
call DisplayTimedTextToPlayer(p,0,0,10.0,"通关局数已达到存档上限，本局胜利不受影响。")
return
endif
set value=value+1
set ok=DzAPI_Map_SaveServerValue(p,tkz_ClearArchiveKey,I2S(value))
if ok then
set tkz_ClearArchiveCount[pid]=value
set tkz_ClearArchiveSaved[pid]=true
call DisplayTimedTextToPlayer(p,0,0,10.0,"|cffffcc00通关局数 +1，累计："+I2S(value)+"。存档已提交。|r")
else
call DisplayTimedTextToPlayer(p,0,0,10.0,"|cffff8080本局已通关，但通关次数存档提交失败。|r")
endif
endfunction

function tkz_ClearArchiveVictory takes player p returns nothing
call tkz_ClearArchiveAward(p)
call CustomVictoryBJ(p,true,true)
endfunction

function tkz_ClearArchiveChat takes nothing returns nothing
call tkz_ClearArchiveShow(GetTriggerPlayer())
endfunction

function tkz_ClearArchiveLoad takes nothing returns nothing
local timer t=GetExpiredTimer()
local player p=GetLocalPlayer()
// Timer destruction is identical on every client; only display/IO are local.
call DestroyTimer(t)
if GetPlayerSlotState(p)==PLAYER_SLOT_STATE_PLAYING then
call tkz_ClearArchiveShow(p)
endif
set t=null
set p=null
endfunction

function tkz_ClearArchiveInit takes nothing returns nothing
local trigger t=CreateTrigger()
local integer i=0
loop
exitwhen i>6
call TriggerRegisterPlayerChatEvent(t,Player(i),"-wins",true)
set i=i+1
endloop
call TriggerAddAction(t,function tkz_ClearArchiveChat)
call TimerStart(CreateTimer(),3.0,false,function tkz_ClearArchiveLoad)
set t=null
endfunction
