function JPX_RexChargeStop takes timer tm returns nothing
    local integer id=GetHandleId(tm)
    local unit marker
    local integer i=0
    local group hit=LoadGroupHandle(JPX_RexChargeHash,id,3)
    loop
        exitwhen i>=7
        set marker=LoadUnitHandle(JPX_RexChargeHash,id,10+i)
        if marker!=null then
            call RemoveUnit(marker)
        endif
        set i=i+1
    endloop
    if hit!=null then
        call DestroyGroup(hit)
    endif
    call FlushChildHashtable(JPX_RexChargeHash,id)
    call PauseTimer(tm)
    call DestroyTimer(tm)
    set marker=null
    set hit=null
endfunction

function JPX_RexChargeHit takes unit caster, group hit returns nothing
    local group candidates=CreateGroup()
    local unit u
    local real x=GetUnitX(caster)
    local real y=GetUnitY(caster)
    call GroupEnumUnitsInRange(candidates,x,y,180.0,null)
    loop
        set u=FirstOfGroup(candidates)
        exitwhen u==null
        call GroupRemoveUnit(candidates,u)
        if IsUnitEnemy(u,GetOwningPlayer(caster)) and IsUnitAliveBJ(u) and (not IsUnitInvulnerable(u)) and (not IsUnitInGroup(u,hit)) then
            call GroupAddUnit(hit,u)
            call UnitDamageTarget(caster,u,10000.0,true,false,ATTACK_TYPE_CHAOS,DAMAGE_TYPE_UNIVERSAL,WEAPON_TYPE_WHOKNOWS)
        endif
    endloop
    call DestroyGroup(candidates)
    set candidates=null
    set u=null
endfunction

function JPX_RexChargeStep takes nothing returns nothing
    local timer tm=GetExpiredTimer()
    local integer id=GetHandleId(tm)
    local unit caster=LoadUnitHandle(JPX_RexChargeHash,id,0)
    local group hit=LoadGroupHandle(JPX_RexChargeHash,id,3)
    local integer step=LoadInteger(JPX_RexChargeHash,id,8)+1
    local real x=LoadReal(JPX_RexChargeHash,id,4)
    local real y=LoadReal(JPX_RexChargeHash,id,5)
    local real ex=LoadReal(JPX_RexChargeHash,id,6)
    local real ey=LoadReal(JPX_RexChargeHash,id,7)
    if caster==null or (not IsUnitAliveBJ(caster)) then
        call JPX_RexChargeStop(tm)
    else
        call SaveInteger(JPX_RexChargeHash,id,8,step)
        call SetUnitX(caster,x+(ex-x)*I2R(step)/18.0)
        call SetUnitY(caster,y+(ey-y)*I2R(step)/18.0)
        call JPX_RexChargeHit(caster,hit)
        if step>=18 then
            call JPX_RexChargeStop(tm)
        endif
    endif
    set caster=null
    set hit=null
    set tm=null
endfunction

function JPX_RexChargeWarnTick takes nothing returns nothing
    local timer tm=GetExpiredTimer()
    local integer id=GetHandleId(tm)
    local unit caster=LoadUnitHandle(JPX_RexChargeHash,id,0)
    local unit target=LoadUnitHandle(JPX_RexChargeHash,id,1)
    local unit marker
    local real x
    local real y
    local real dx
    local real dy
    local real distance
    local real angle
    local integer i
    local integer tick=LoadInteger(JPX_RexChargeHash,id,8)+1
    if caster==null or target==null or (not IsUnitAliveBJ(caster)) or (not IsUnitAliveBJ(target)) or (not IsUnitEnemy(target,GetOwningPlayer(caster))) then
        call JPX_RexChargeStop(tm)
    else
        set x=GetUnitX(caster)
        set y=GetUnitY(caster)
        set dx=GetUnitX(target)-x
        set dy=GetUnitY(target)-y
        set distance=SquareRoot(dx*dx+dy*dy)
        if distance<1.0 then
            set distance=1.0
            set dx=Cos(GetUnitFacing(caster)*bj_DEGTORAD)
            set dy=Sin(GetUnitFacing(caster)*bj_DEGTORAD)
        endif
        set angle=Atan2(dy,dx)
        set distance=1400.0
        set i=0
        loop
            exitwhen i>=7
            set marker=LoadUnitHandle(JPX_RexChargeHash,id,10+i)
            if marker!=null then
                call SetUnitX(marker,x+Cos(angle)*I2R(i)*200.0)
                call SetUnitY(marker,y+Sin(angle)*I2R(i)*200.0)
                call SetUnitFacing(marker,angle*bj_RADTODEG)
            endif
            set i=i+1
        endloop
        call SetUnitFacing(caster,angle*bj_RADTODEG)
        call SaveInteger(JPX_RexChargeHash,id,8,tick)
        if tick>=30 then
            call SaveReal(JPX_RexChargeHash,id,4,x)
            call SaveReal(JPX_RexChargeHash,id,5,y)
            call SaveReal(JPX_RexChargeHash,id,6,x+Cos(angle)*distance)
            call SaveReal(JPX_RexChargeHash,id,7,y+Sin(angle)*distance)
            call SaveInteger(JPX_RexChargeHash,id,8,0)
            set i=0
            loop
                exitwhen i>=7
                set marker=LoadUnitHandle(JPX_RexChargeHash,id,10+i)
                if marker!=null then
                    call RemoveUnit(marker)
                    call RemoveSavedHandle(JPX_RexChargeHash,id,10+i)
                endif
                set i=i+1
            endloop
            call SaveGroupHandle(JPX_RexChargeHash,id,3,CreateGroup())
            call SetUnitAnimation(caster,"attack")
            call PauseTimer(tm)
            call TimerStart(tm,0.04,true,function JPX_RexChargeStep)
        endif
    endif
    set caster=null
    set target=null
    set marker=null
    set tm=null
endfunction

function JPX_RexChargeCast takes nothing returns nothing
    local unit caster=GetTriggerUnit()
    local unit target
    local unit marker
    local integer i=0
    local timer tm
    local integer id
    local real x
    local real y
    local real angle
    if GetSpellAbilityId()!='A3RC' then
        set caster=null
        return
    endif
    if GetUnitTypeId(caster)!='oJZ1' and GetUnitTypeId(caster)!='oJZa' then
        set caster=null
        return
    endif
    set target=GetSpellTargetUnit()
    if target==null or not IsUnitAliveBJ(target) then
        set caster=null
        set target=null
        return
    endif
    set tm=CreateTimer()
    set id=GetHandleId(tm)
    set x=GetUnitX(caster)
    set y=GetUnitY(caster)
    set angle=Atan2(GetUnitY(target)-y,GetUnitX(target)-x)
    loop
        exitwhen i>=7
        set marker=CreateUnit(GetOwningPlayer(caster),'oRCH',x+Cos(angle)*I2R(i)*200.0,y+Sin(angle)*I2R(i)*200.0,angle*bj_RADTODEG)
        if marker!=null then
            call SetUnitScale(marker,1.7,1.7,1.7)
            call SaveUnitHandle(JPX_RexChargeHash,id,10+i,marker)
        endif
        set i=i+1
    endloop
    call SaveUnitHandle(JPX_RexChargeHash,id,0,caster)
    call SaveUnitHandle(JPX_RexChargeHash,id,1,target)
    call SaveInteger(JPX_RexChargeHash,id,8,0)
    call TimerStart(tm,0.10,true,function JPX_RexChargeWarnTick)
    set caster=null
    set target=null
    set marker=null
    set tm=null
endfunction
