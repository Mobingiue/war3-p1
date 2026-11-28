function tkz_StoryGroundLoc takes rect r returns location
local integer n=0
local real x
local real y
loop
exitwhen n>=12
set x=GetRandomReal(GetRectMinX(r),GetRectMaxX(r))
set y=GetRandomReal(GetRectMinY(r),GetRectMaxY(r))
if tkz_SpawnSpotOk('h000',x,y,true,false) then
return Location(x,y)
endif
set n=n+1
endloop
set x=GetRectCenterX(r)
set y=GetRectCenterY(r)
if tkz_SpawnSpotOk('h000',x,y,true,false) then
return Location(x,y)
endif
// STATIC_FALLBACKS
endfunction

function tkz_StoryKeepItem takes item it returns boolean
local integer id=GetItemTypeId(it)
local integer i=100
if id=='I02B' then
return true
endif
if not JPX_WushengStoryStarted or JPX_GameEnded then
return false
endif
if JPX_WushengStory==7 and id=='I02C' then
return true
endif
if JPX_WushengStory==8 then
if id=='I02M' then
return true
endif
loop
exitwhen i>105
if id!=0 and id==udg_InBunker[i] then
return true
endif
set i=i+1
endloop
endif
return false
endfunction

function tkz_StoryKeyGround takes location l returns nothing
if GetItemTypeId(gg_item_I02B_0030)==0 then
set gg_item_I02B_0030=CreateItem('I02B',GetLocationX(l),GetLocationY(l))
else
call SetItemPosition(gg_item_I02B_0030,GetLocationX(l),GetLocationY(l))
endif
call RemoveLocation(l)
endfunction

function Trig_airdragoncheck takes nothing returns boolean
local group g=CreateGroup()
local unit u=null
local integer n=0
local integer p
if not JPX_WushengStoryStarted or JPX_WushengStory!=7 or udg_DinoKills[101]<=0 then
call DestroyGroup(g)
set g=null
return false
endif
call GroupClear(udg_ProtectUnitsGG)
call GroupEnumUnitsInRect(g,GetPlayableMapRect(),null)
loop
set u=FirstOfGroup(g)
exitwhen u==null
call GroupRemoveUnit(g,u)
set p=GetPlayerId(GetOwningPlayer(u))
if JPX_TID(GetUnitTypeId(u))=='o017' and p>=0 and p<7 and IsUnitAliveBJ(u) and not IsUnitIllusion(u) and not tkz_video_is(u) then
call GroupAddUnit(udg_ProtectUnitsGG,u)
set n=n+1
endif
endloop
call DestroyGroup(g)
if n>=udg_DinoKills[101] then
call DisableTrigger(Rikka0[10])
call TriggerExecute(gg_trg_airdragon________2)
endif
set u=null
set g=null
return false
endfunction
