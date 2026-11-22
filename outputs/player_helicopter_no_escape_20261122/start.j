function tkz_player_helicopter_start takes unit craft,unit driver returns nothing
local player owner=GetOwningPlayer(craft)
local integer pid=GetPlayerId(owner)
local integer did
local integer i=0
local integer fuel=0
local integer used=0
local item it=null
local unit plane=null
local real ratio
if craft==null or GetUnitTypeId(craft)!='h045' or pid<0 or pid>6 or not IsUnitAliveBJ(craft) then
return
endif
if driver==null then
return
endif
set did=GetPlayerId(GetOwningPlayer(driver))
if did<0 or did>6 then
return
endif
if driver!=tkz_000[did] or not IsUnitAliveBJ(driver) or IsUnitLoaded(driver) or IsUnitHidden(driver) or not IsUnitAlly(driver,owner) or GetPlayerTechCountSimple('R028',GetOwningPlayer(driver))<1 then
call DisplayTextToPlayer(owner,0,0,"请指定一名存活、未装载且掌握直升机驾驶的友方幸存者。")
return
endif
loop
exitwhen i>=6
if GetItemTypeId(UnitItemInSlot(craft,i))=='I03P' then
set fuel=fuel+1
endif
set i=i+1
endloop
if fuel<3 then
call DisplayTextToPlayer(owner,0,0,"请先将3桶航空燃料放入直升机的物品栏。")
return
endif
set plane=CreateUnit(owner,'h1PF',GetUnitX(craft),GetUnitY(craft),GetUnitFacing(craft))
if plane==null then
call DisplayTextToPlayer(owner,0,0,"直升机启动失败，燃料与机体均已保留。")
return
endif
set ratio=GetUnitState(craft,UNIT_STATE_LIFE)/GetUnitState(craft,UNIT_STATE_MAX_LIFE)
call SetUnitState(plane,UNIT_STATE_LIFE,GetUnitState(plane,UNIT_STATE_MAX_LIFE)*ratio)
set i=0
loop
exitwhen i>=6
set it=UnitItemInSlot(craft,i)
if it!=null then
if GetItemTypeId(it)=='I03P' and used<3 then
call RemoveItem(it)
set used=used+1
else
call UnitRemoveItem(craft,it)
if not UnitAddItem(plane,it) then
call SetItemPosition(it,GetUnitX(plane),GetUnitY(plane))
endif
endif
endif
set i=i+1
endloop
call RemoveUnit(craft)
call IssueTargetOrder(plane,"load",driver)
call SelectUnitForPlayerSingle(plane,owner)
call DisplayTextToPlayer(owner,0,0,"直升机已启动：可作战、装载与卸载乘员，不会启动撤离剧情。")
set it=null
set plane=null
set owner=null
endfunction
