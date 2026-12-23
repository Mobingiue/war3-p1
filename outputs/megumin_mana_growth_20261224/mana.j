function JP6_AddMaxMana takes unit u,integer amount returns boolean
    local integer key=GetHandleId(u)
    local integer before
    local integer after
    local real current=GetUnitState(u,UNIT_STATE_MANA)
    local real target=GetUnitState(u,UNIT_STATE_MAX_MANA)+I2R(amount)
    if amount<=0 then
        return false
    endif
    if JP6_ManaBonuses==null then
        set JP6_ManaBonuses=InitHashtable()
    endif
    set before=LoadInteger(JP6_ManaBonuses,0,key)
    if amount>2147483647-before then
        return false
    endif
    set after=before+amount
    call JP6_StatBits(u,'A6M0',before,after)
    if GetUnitState(u,UNIT_STATE_MAX_MANA)==target then
        call SaveInteger(JP6_ManaBonuses,0,key,after)
        call SetUnitState(u,UNIT_STATE_MANA,current)
        return true
    endif
    call JP6_StatBits(u,'A6M0',after,before)
    call SetUnitState(u,UNIT_STATE_MAX_MANA,target)
    call SetUnitState(u,UNIT_STATE_MANA,current)
    return GetUnitState(u,UNIT_STATE_MAX_MANA)==target
endfunction

function JP6_TestMaxMana takes player p,string raw returns nothing
    local integer id=GetPlayerId(p)
    local integer amount=S2I(raw)
    local unit u
    if not tkz_gamemode[9] or id>=7 then
        return
    endif
    if amount<=0 or I2S(amount)!=raw then
        call DisplayTimedTextToPlayer(p,0,0,6.0,"用法：-mo ll50 增加自己的幸存者法力上限。")
        return
    endif
    set u=tkz_000[id]
    if u==null or not UnitAlive(u) or GetOwningPlayer(u)!=p then
        call DisplayTimedTextToPlayer(p,0,0,6.0,"需要一名存活的幸存者。")
    elseif JP6_AddMaxMana(u,amount) then
        call DisplayTimedTextToPlayer(p,0,0,6.0,"幸存者法力上限增加 "+I2S(amount)+"。")
    else
        call DisplayTimedTextToPlayer(p,0,0,6.0,"未能增加幸存者法力上限。")
    endif
    set u=null
endfunction
