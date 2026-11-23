function JPX_RexChargeStop takes timer tm returns nothing
    local integer id=GetHandleId(tm)
    local unit marker=LoadUnitHandle(JPX_RexChargeHash,id,2)
    local group hit=LoadGroupHandle(JPX_RexChargeHash,id,3)
    if marker!=null then
        call RemoveUnit(marker)
    endif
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
    call GroupEnumUnitsInRange(candidates,GetUnitX(caster),GetUnitY(caster),230.0,null)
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
    local real nx=x+(ex-x)*I2R(step)/18.0
    local real ny=y+(ey-y)*I2R(step)/18.0
    local rect bounds
    if caster==null or (not IsUnitAliveBJ(caster)) then
        call JPX_RexChargeStop(tm)
    else
        set bounds=GetWorldBounds()
        if nx<GetRectMinX(bounds)+16.0 or nx>GetRectMaxX(bounds)-16.0 or ny<GetRectMinY(bounds)+16.0 or ny>GetRectMaxY(bounds)-16.0 then
            call RemoveRect(bounds)
            call JPX_RexChargeStop(tm)
        else
            call RemoveRect(bounds)
            call SaveInteger(JPX_RexChargeHash,id,8,step)
            call SetUnitX(caster,nx)
            call SetUnitY(caster,ny)
            call JPX_RexChargeHit(caster,hit)
            if step>=18 then
                call JPX_RexChargeStop(tm)
            endif
        endif
    endif
    set bounds=null
    set caster=null
    set hit=null
    set tm=null
endfunction

function JPX_RexChargeWarnTick takes nothing returns nothing
    local timer tm=GetExpiredTimer()
    local integer id=GetHandleId(tm)
    local unit caster=LoadUnitHandle(JPX_RexChargeHash,id,0)
    local unit target=LoadUnitHandle(JPX_RexChargeHash,id,1)
    local unit marker=LoadUnitHandle(JPX_RexChargeHash,id,2)
    local real x
    local real y
    local real tx
    local real ty
    local real dx
    local real dy
    local real angle
    local integer tick=LoadInteger(JPX_RexChargeHash,id,8)+1
    if caster==null or (not IsUnitAliveBJ(caster)) then
        call JPX_RexChargeStop(tm)
    else
        set x=GetUnitX(caster)
        set y=GetUnitY(caster)
        if target!=null and GetUnitTypeId(target)!=0 then
            set tx=GetUnitX(target)
            set ty=GetUnitY(target)
            call SaveReal(JPX_RexChargeHash,id,20,tx)
            call SaveReal(JPX_RexChargeHash,id,21,ty)
        else
            set tx=LoadReal(JPX_RexChargeHash,id,20)
            set ty=LoadReal(JPX_RexChargeHash,id,21)
        endif
        set dx=tx-x
        set dy=ty-y
        if dx*dx+dy*dy<1.0 then
            set dx=Cos(GetUnitFacing(caster)*bj_DEGTORAD)
            set dy=Sin(GetUnitFacing(caster)*bj_DEGTORAD)
        endif
        set angle=Atan2(dy,dx)
        call SetUnitX(marker,x)
        call SetUnitY(marker,y)
        call SetUnitFacingTimed(marker,angle*bj_RADTODEG,0.0)
        call SetUnitFacingTimed(caster,angle*bj_RADTODEG,0.0)
        call SaveInteger(JPX_RexChargeHash,id,8,tick)
        if tick>=30 then
            call SaveReal(JPX_RexChargeHash,id,4,x)
            call SaveReal(JPX_RexChargeHash,id,5,y)
            call SaveReal(JPX_RexChargeHash,id,6,x+Cos(angle)*1400.0)
            call SaveReal(JPX_RexChargeHash,id,7,y+Sin(angle)*1400.0)
            call SaveInteger(JPX_RexChargeHash,id,8,0)
            call RemoveUnit(marker)
            call RemoveSavedHandle(JPX_RexChargeHash,id,2)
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
    local timer tm
    local integer id
    local real x
    local real y
    local real tx
    local real ty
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
    if target==null then
        set caster=null
        return
    endif
    set x=GetUnitX(caster)
    set y=GetUnitY(caster)
    set tx=GetUnitX(target)
    set ty=GetUnitY(target)
    set angle=Atan2(ty-y,tx-x)
    set marker=CreateUnit(GetOwningPlayer(caster),'oRCH',x,y,angle*bj_RADTODEG)
    if marker==null then
        set caster=null
        set target=null
        return
    endif
    call SetUnitFacingTimed(marker,angle*bj_RADTODEG,0.0)
    set tm=CreateTimer()
    set id=GetHandleId(tm)
    call SaveUnitHandle(JPX_RexChargeHash,id,0,caster)
    call SaveUnitHandle(JPX_RexChargeHash,id,1,target)
    call SaveUnitHandle(JPX_RexChargeHash,id,2,marker)
    call SaveReal(JPX_RexChargeHash,id,20,tx)
    call SaveReal(JPX_RexChargeHash,id,21,ty)
    call SaveInteger(JPX_RexChargeHash,id,8,0)
    call TimerStart(tm,0.10,true,function JPX_RexChargeWarnTick)
    set caster=null
    set target=null
    set marker=null
    set tm=null
endfunction
