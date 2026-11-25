// One pending mutation per dinosaur. Genes 2..11 persist in the bit mask;
// gene 1 changes the inventory tier once and has no command-card icon.
function JPX_GeneBit takes integer n returns integer
    local integer b=1
    loop
        exitwhen n<=1
        set b=b*2
        set n=n-1
    endloop
    return b
endfunction

function JPX_GeneHas takes integer mask,integer n returns boolean
    return ModuloInteger(mask/JPX_GeneBit(n),2)==1
endfunction

function JPX_GeneApply takes unit u,integer mask returns nothing
    if(u==null)then
        return
    endif
    if(JPX_GeneHas(mask,2))and(GetUnitAbilityLevel(u,'AGU0')==0)then
        call UnitAddAbility(u,'AGU0')
    endif
    if(JPX_GeneHas(mask,3))and(not IsUnitType(u,UNIT_TYPE_RANGED_ATTACKER))and(GetUnitAbilityLevel(u,'AGC0')==0)then
        call UnitAddAbility(u,'AGC0')
    endif
    if(JPX_GeneHas(mask,4))and(GetUnitAbilityLevel(u,'AGW0')==0)then
        call UnitAddAbility(u,'AGW0')
    endif
    if(JPX_GeneHas(mask,5))then
        if(GetUnitAbilityLevel(u,'AGM0')==0)then
            call UnitAddAbility(u,'AGM0')
        endif
        if(GetUnitAbilityLevel(u,'AGV5')==0)then
            call UnitAddAbility(u,'AGV5')
        endif
    endif
    if(JPX_GeneHas(mask,6))then
        if(GetUnitAbilityLevel(u,'AGL0')==0)then
            call UnitAddAbility(u,'AGL0')
        endif
        if(GetUnitAbilityLevel(u,'AGV6')==0)then
            call UnitAddAbility(u,'AGV6')
        endif
    endif
    if(JPX_GeneHas(mask,7))then
        if(GetUnitAbilityLevel(u,'AGH0')==0)then
            call UnitAddAbility(u,'AGH0')
        endif
        if(GetUnitAbilityLevel(u,'AGV7')==0)then
            call UnitAddAbility(u,'AGV7')
        endif
    endif
    if(JPX_GeneHas(mask,8))then
        if(GetUnitAbilityLevel(u,'AGR0')==0)then
            call UnitAddAbility(u,'AGR0')
        endif
        if(GetUnitAbilityLevel(u,'AGV8')==0)then
            call UnitAddAbility(u,'AGV8')
        endif
    endif
    if(JPX_GeneHas(mask,9))and(GetUnitAbilityLevel(u,'AGT0')==0)then
        call UnitAddAbility(u,'AGT0')
    endif
    if(JPX_GeneHas(mask,10))then
        if(GetUnitAbilityLevel(u,'AGA0')==0)then
            call UnitAddAbility(u,'AGA0')
        endif
        if(GetUnitAbilityLevel(u,'AGVA')==0)then
            call UnitAddAbility(u,'AGVA')
        endif
    endif
    if(JPX_GeneHas(mask,11))then
        if(GetUnitAbilityLevel(u,'AGS0')==0)then
            call UnitAddAbility(u,'AGS0')
        endif
        if(GetUnitAbilityLevel(u,'AGVB')==0)then
            call UnitAddAbility(u,'AGVB')
        endif
    endif
endfunction

function JPX_GeneName takes integer n returns string
    if(n==1)then
        return "背包负重"
    elseif(n==2)then
        return "坚韧皮肤"
    elseif(n==3)then
        return "撕裂爪"
    elseif(n==4)then
        return "复仇之嗥"
    elseif(n==5)then
        return "极速"
    elseif(n==6)then
        return "嗜血"
    elseif(n==7)then
        return "巨物"
    elseif(n==8)then
        return "恢复"
    elseif(n==9)then
        return "魔法免疫"
    elseif(n==10)then
        return "坚守"
    endif
    return "狂暴"
endfunction

function JPX_GenePrepare takes unit u,integer targetId returns integer
    local integer id
    local integer mask
    local integer n=1
    local integer count=0
    local integer chosen=0
    if(u==null)or(JPX_GeneHash==null)then
        return 0
    endif
    set id=GetHandleId(u)
    if(not LoadBoolean(JPX_GeneHash,id,0))then
        return 0
    endif
    set mask=LoadInteger(JPX_GeneHash,id,1)
    loop
        exitwhen n>11
        if(n==1)then
            if(JPX_BagRecAdded(u)<2)and(JPX_DinoBagTier(u)>0)and(JPX_BagIdx(JPX_TID(targetId))>=0)and((not JPX_BagUnlocked[GetPlayerId(GetOwningPlayer(u))])or(JPX_BagRecAdded(u)==0))then
                set count=count+1
                if(GetRandomInt(1,count)==1)then
                    set chosen=n
                endif
            endif
        elseif(not JPX_GeneHas(mask,n))then
            if(n!=3)or(not IsUnitType(u,UNIT_TYPE_RANGED_ATTACKER))then
                set count=count+1
                if(GetRandomInt(1,count)==1)then
                    set chosen=n
                endif
            endif
        endif
        set n=n+1
    endloop
    if(chosen>0)then
        call SaveInteger(JPX_GeneHash,id,2,chosen)
    endif
    if(chosen==1)then
        return 1
    endif
    return 0
endfunction

function JPX_GeneBagExtra takes unit u returns integer
    if(u!=null)and(JPX_GeneHash!=null)then
        if(LoadInteger(JPX_GeneHash,GetHandleId(u),2)==1)then
            return 1
        endif
    endif
    return 0
endfunction

function JPX_GeneTransfer takes unit old,unit evolved returns nothing
    local integer oldId
    local integer newId
    local integer mask
    local integer chosen
    if(old==null)or(evolved==null)or(JPX_GeneHash==null)then
        return
    endif
    set oldId=GetHandleId(old)
    set newId=GetHandleId(evolved)
    set mask=LoadInteger(JPX_GeneHash,oldId,1)
    set chosen=LoadInteger(JPX_GeneHash,oldId,2)
    if(chosen>=2)then
        set mask=mask+JPX_GeneBit(chosen)
        call DisplayTimedTextToPlayer(GetOwningPlayer(evolved),0,0,8.0,"|cff66ff66[基因突变]|r "+GetUnitName(evolved)+"获得了"+JPX_GeneName(chosen)+"。")
    elseif(chosen==1)then
        call DisplayTimedTextToPlayer(GetOwningPlayer(evolved),0,0,8.0,"|cff66ff66[基因突变]|r "+GetUnitName(evolved)+"的背包负重增加了 1 格。")
    endif
    if(mask>0)then
        call SaveInteger(JPX_GeneHash,newId,1,mask)
        call JPX_GeneApply(evolved,mask)
        if(chosen==7)then
            call SetUnitState(evolved,UNIT_STATE_LIFE,GetUnitState(evolved,UNIT_STATE_LIFE)+10000.0)
        endif
    endif
    if(chosen==0)and(LoadBoolean(JPX_GeneHash,oldId,0))then
        call SaveBoolean(JPX_GeneHash,newId,0,true)
    endif
    call RemoveSavedBoolean(JPX_GeneHash,oldId,0)
    call RemoveSavedInteger(JPX_GeneHash,oldId,1)
    call RemoveSavedInteger(JPX_GeneHash,oldId,2)
endfunction

function JPX_GeneCopy takes unit source,unit copyUnit returns nothing
    local integer mask
    if(source==null)or(copyUnit==null)or(JPX_GeneHash==null)then
        return
    endif
    set mask=LoadInteger(JPX_GeneHash,GetHandleId(source),1)
    if(mask>0)then
        call SaveInteger(JPX_GeneHash,GetHandleId(copyUnit),1,mask)
        call JPX_GeneApply(copyUnit,mask)
    endif
endfunction

function JPX_GeneUse takes unit caster,unit u returns nothing
    local integer id
    local integer slot=0
    local item it=null
    if(caster==null)then
        return
    endif
    if(u==null)or(GetOwningPlayer(u)!=GetOwningPlayer(caster))or(IsUnitType(u,UNIT_TYPE_STRUCTURE))or((JPX_BagIdx(JPX_TID(GetUnitTypeId(u)))<0)and(GetUnitRace(u)!=RACE_ORC))then
        call DisplayTimedTextToPlayer(GetOwningPlayer(caster),0,0,6.0,"生物进化药剂只能注入自己可进化的恐龙。")
        return
    endif
    if(JPX_GeneHash==null)then
        set JPX_GeneHash=InitHashtable()
    endif
    set id=GetHandleId(u)
    if(LoadBoolean(JPX_GeneHash,id,0))then
        call DisplayTimedTextToPlayer(GetOwningPlayer(caster),0,0,6.0,"这只恐龙已经注入药剂，等待下一次进化。")
        return
    endif
    loop
        exitwhen slot>5
        set it=UnitItemInSlot(caster,slot)
        exitwhen it!=null and GetItemTypeId(it)=='IGEN'
        set slot=slot+1
    endloop
    call SaveBoolean(JPX_GeneHash,id,0,true)
    if(it!=null)then
        call RemoveItem(it)
    endif
    call DisplayTimedTextToPlayer(GetOwningPlayer(caster),0,0,6.0,"已注入生物进化药剂：下一次进化将发生一次基因突变。")
    set it=null
endfunction
