// Inventory target orders (852008..852013) arrive before item charges change.
// Handle this item here so a successful injection removes the whole bottle.
function JPX_GeneOnOrder takes nothing returns nothing
    local integer slot=GetIssuedOrderId()-852008
    local unit caster=GetTriggerUnit()
    local unit target=GetOrderTargetUnit()
    local item it=null
    if(caster==null)or(slot<0)or(slot>5)then
        set caster=null
        set target=null
        return
    endif
    set it=UnitItemInSlot(caster,slot)
    if(it!=null)and(GetItemTypeId(it)=='IGEN')then
        call IssueImmediateOrder(caster,"stop")
        call JPX_GeneUse(caster,target)
    endif
    set caster=null
    set target=null
    set it=null
endfunction
