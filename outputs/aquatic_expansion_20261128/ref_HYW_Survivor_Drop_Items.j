function HYW_Survivor_Drop_Items takes unit whichUnit returns nothing
	if GetRandomInt(1,50)==1 then
		call UnitRemoveItemFromSlotSwapped(1,whichUnit)
	endif
	if GetRandomInt(1,50)==1 then
		call UnitRemoveItemFromSlotSwapped(2,whichUnit)
	endif
	if GetRandomInt(1,50)==1 then
		call UnitRemoveItemFromSlotSwapped(3,whichUnit)
	endif
	if GetRandomInt(1,50)==1 then
		call UnitRemoveItemFromSlotSwapped(4,whichUnit)
	endif
	if GetRandomInt(1,50)==1 then
		call UnitRemoveItemFromSlotSwapped(5,whichUnit)
	endif
	if GetRandomInt(1,50)==1 then
		call UnitRemoveItemFromSlotSwapped(6,whichUnit)
	endif
endfunction