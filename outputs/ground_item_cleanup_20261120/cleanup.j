function tkz_ground_cleanup_item takes nothing returns nothing
local item it=GetEnumItem()
if it!=null and GetItemTypeId(it)!=0 and not IsItemOwned(it) then
call RemoveItem(it)
set tkz_ground_cleanup_count=tkz_ground_cleanup_count+1
endif
set it=null
endfunction
function tkz_ground_cleanup_run takes player requester returns nothing
local rect bounds=GetWorldBounds()
set tkz_ground_cleanup_count=0
call EnumItemsInRect(bounds,null,function tkz_ground_cleanup_item)
call RemoveRect(bounds)
if requester==null then
call DisplayTimedTextToForce(GetPlayersAll(),8.0,"|cffffcc00[自动物品清理]|r 已清理地图掉落物品 "+I2S(tkz_ground_cleanup_count)+" 件，背包物品保留。")
else
call DisplayTimedTextToPlayer(requester,0,0,8.0,"|cffffcc00[物品清理]|r 已清理地图掉落物品 "+I2S(tkz_ground_cleanup_count)+" 件，背包物品保留。")
endif
set bounds=null
endfunction
function tkz_ground_cleanup_periodic takes nothing returns nothing
call tkz_ground_cleanup_run(null)
endfunction
function tkz_ground_cleanup_first takes nothing returns nothing
local timer t=GetExpiredTimer()
call tkz_ground_cleanup_run(null)
call TimerStart(t,300.0,true,function tkz_ground_cleanup_periodic)
set t=null
endfunction
function tkz_ground_cleanup_init takes nothing returns nothing
local timer t=CreateTimer()
call TimerStart(t,1800.0,false,function tkz_ground_cleanup_first)
set t=null
endfunction
