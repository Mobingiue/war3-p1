// Additional primordial skills. All timers are owned by JPX_NewHash.
function JPX_NewActive takes unit u returns boolean
    local rect r=GetPlayableMapRect()
    if u==null or GetUnitTypeId(u)==0 or not IsUnitAliveBJ(u) or IsUnitHidden(u) or IsUnitLoaded(u) then
        return false
    endif
    return GetUnitX(u)>=GetRectMinX(r) and GetUnitX(u)<=GetRectMaxX(r) and GetUnitY(u)>=GetRectMinY(r) and GetUnitY(u)<=GetRectMaxY(r)
endfunction

function JPX_KeepInside takes unit u returns nothing
    local rect r=GetPlayableMapRect()
    local real x
    local real y
    if u==null or GetUnitTypeId(u)==0 or not IsUnitAliveBJ(u) or IsUnitHidden(u) or IsUnitLoaded(u) then
        return
    endif
    set x=GetUnitX(u)
    set y=GetUnitY(u)
    // A swallowed unit is parked far outside the playable map; do not pull it back.
    if x<GetRectMinX(r)-100.0 or x>GetRectMaxX(r)+100.0 or y<GetRectMinY(r)-100.0 or y>GetRectMaxY(r)+100.0 then
        return
    endif
    if x<GetRectMinX(r)+256.0 then
        set x=GetRectMinX(r)+256.0
    elseif x>GetRectMaxX(r)-256.0 then
        set x=GetRectMaxX(r)-256.0
    endif
    if y<GetRectMinY(r)+256.0 then
        set y=GetRectMinY(r)+256.0
    elseif y>GetRectMaxY(r)-256.0 then
        set y=GetRectMaxY(r)-256.0
    endif
    call SetUnitX(u,x)
    call SetUnitY(u,y)
endfunction

function JPX_BoundsTick takes nothing returns nothing
    local group g=CreateGroup()
    local unit u
    call GroupAddGroup(JPX_UnpathG,g)
    loop
        set u=FirstOfGroup(g)
        exitwhen u==null
        call GroupRemoveUnit(g,u)
        if GetUnitTypeId(u)==0 or not IsUnitAliveBJ(u) then
            call GroupRemoveUnit(JPX_UnpathG,u)
        else
            call JPX_KeepInside(u)
        endif
    endloop
    call DestroyGroup(g)
    set g=null
    set u=null
endfunction

function JPX_DomainApply takes unit u, real now returns nothing
    local integer id=GetHandleId(u)
    if not IsUnitAliveBJ(u) or IsUnitType(u,UNIT_TYPE_STRUCTURE) then
        return
    endif
    call SaveReal(JPX_NewHash,1,id,now+10.0)
    if GetUnitAbilityLevel(u,'A3FR')==0 then
        call UnitAddAbility(u,'A3FR')
        call GroupAddUnit(JPX_DomainG,u)
    endif
endfunction

function JPX_DomainArea takes unit b, real x, real y, real radius, real dmg, real now returns nothing
    local group g=CreateGroup()
    local unit u
    call GroupEnumUnitsInRange(g,x,y,radius,null)
    loop
        set u=FirstOfGroup(g)
        exitwhen u==null
        call GroupRemoveUnit(g,u)
        if IsUnitEnemy(u,GetOwningPlayer(b)) and IsUnitAliveBJ(u) then
            if not IsUnitType(u,UNIT_TYPE_STRUCTURE) then
                call JPX_DomainApply(u,now)
            endif
            if dmg>0.0 then
                call UnitDamageTarget(b,u,dmg,true,false,ATTACK_TYPE_CHAOS,DAMAGE_TYPE_UNIVERSAL,WEAPON_TYPE_WHOKNOWS)
            endif
        endif
    endloop
    call DestroyGroup(g)
    set g=null
    set u=null
endfunction

function JPX_DomainTick takes real now returns nothing
    local group g=CreateGroup()
    local group old=CreateGroup()
    local unit u
    local integer id
    call GroupAddGroup(JPX_DomainG,old)
    loop
        set u=FirstOfGroup(old)
        exitwhen u==null
        call GroupRemoveUnit(old,u)
        if GetUnitTypeId(u)==0 or not IsUnitAliveBJ(u) or now>=LoadReal(JPX_NewHash,1,GetHandleId(u)) then
            call UnitRemoveAbility(u,'A3FR')
            call GroupRemoveUnit(JPX_DomainG,u)
        endif
    endloop
    call DestroyGroup(old)
    call GroupEnumUnitsInRect(g,GetPlayableMapRect(),null)
    loop
        set u=FirstOfGroup(g)
        exitwhen u==null
        call GroupRemoveUnit(g,u)
        set id=GetUnitTypeId(u)
        if (id=='oJZ3' or id=='oJZc') and JPX_NewActive(u) then
            call JPX_DomainArea(u,GetUnitX(u),GetUnitY(u),300.0,0.0,now)
        endif
    endloop
    call DestroyGroup(g)
    set old=null
    set g=null
    set u=null
endfunction

function JPX_QuakeVisual takes real x, real y returns nothing
    local unit v=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),'o3QW',x,y,0.0)
    call UnitApplyTimedLife(v,'BTLF',2.0)
    set v=null
endfunction

function JPX_QuakeTick takes nothing returns nothing
    local timer tm=GetExpiredTimer()
    local integer id=GetHandleId(tm)
    local unit b=LoadUnitHandle(JPX_NewHash,id,1)
    local integer tick=LoadInteger(JPX_NewHash,id,2)+1
    local integer wave
    local integer i=0
    local real d
    local real x
    local real y
    local real now=TimerGetElapsed(krm_gametimer)
    local real dmg=2000.0
    if not JPX_NewActive(b) or tick>10 then
        call FlushChildHashtable(JPX_NewHash,id)
        call PauseTimer(tm)
        call DestroyTimer(tm)
        set tm=null
        set b=null
        return
    endif
    call SaveInteger(JPX_NewHash,id,2,tick)
    if tick>=2 then
        set wave=(tick-2)/3+1
        set d=700.0+400.0*I2R(wave-1)
        if GetUnitTypeId(b)=='oJZc' then
            set dmg=4000.0
        endif
        loop
            exitwhen i>=4
            if i==0 then
                set x=GetUnitX(b)+d
                set y=GetUnitY(b)
            elseif i==1 then
                set x=GetUnitX(b)
                set y=GetUnitY(b)+d
            elseif i==2 then
                set x=GetUnitX(b)-d
                set y=GetUnitY(b)
            else
                set x=GetUnitX(b)
                set y=GetUnitY(b)-d
            endif
            if ModuloInteger(tick-2,3)==0 then
                call JPX_QuakeVisual(x,y)
            endif
            call JPX_DomainArea(b,x,y,150.0,dmg,now)
            set i=i+1
        endloop
    endif
    if tick==10 then
        call FlushChildHashtable(JPX_NewHash,id)
        call PauseTimer(tm)
        call DestroyTimer(tm)
    endif
    set b=null
    set tm=null
endfunction

function JPX_SkillsCast takes nothing returns nothing
    local integer aid=GetSpellAbilityId()
    local unit b=GetTriggerUnit()
    local timer tm
    local integer id
    local integer i
    local integer count
    local real a
    local real x
    local real y
    local unit u
    if aid=='A3BQ' and JPX_NewActive(b) then
        call JPX_QuakeVisual(GetUnitX(b),GetUnitY(b))
        set tm=CreateTimer()
        set id=GetHandleId(tm)
        call SaveUnitHandle(JPX_NewHash,id,1,b)
        call SaveInteger(JPX_NewHash,id,2,0)
        call TimerStart(tm,1.0,true,function JPX_QuakeTick)
    elseif aid=='A3WS' and JPX_NewActive(b) then
        set i=0
        set count=5
        if GetUnitTypeId(b)=='oJZ9' then
            set count=10
        endif
        loop
            exitwhen i>=count
            set a=6.283185307*I2R(i)/I2R(count)
            set x=GetUnitX(b)+250.0*Cos(a)
            set y=GetUnitY(b)+250.0*Sin(a)
            set u=CreateUnit(GetOwningPlayer(b),'oJXM',x,y,a*57.29577951)
            call UnitApplyTimedLife(u,'BTLF',10.0)
            set i=i+1
        endloop
    elseif aid=='A3LP' and JPX_NewActive(b) then
        call PlaySoundOnUnitBJ(gg_snd_DragonPissed1,100,b)
        call DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\NightElf\\BattleRoar\\RoarCaster.mdl",b,"origin"))
        set id=GetHandleId(b)
        call SaveReal(JPX_NewHash,2,id,TimerGetElapsed(krm_gametimer)+1.0)
        call SaveReal(JPX_NewHash,3,id,TimerGetElapsed(krm_gametimer)+3.0)
        call SaveBoolean(JPX_NewHash,4,id,false)
    endif
    set tm=null
    set b=null
    set u=null
endfunction

function JPX_LeapSpreadTick takes nothing returns nothing
    local timer tm=GetExpiredTimer()
    local integer id=GetHandleId(tm)
    local unit b=LoadUnitHandle(JPX_NewHash,id,1)
    local real x=LoadReal(JPX_NewHash,id,2)
    local real y=LoadReal(JPX_NewHash,id,3)
    local integer tick=LoadInteger(JPX_NewHash,id,4)+1
    local real d=30.0*I2R(tick)
    local integer i=0
    local real a
    local real px
    local real py
    local real dx
    local real dy
    local unit missile
    local unit u
    local effect fx
    local group hits
    local group scan=CreateGroup()
    call SaveInteger(JPX_NewHash,id,4,tick)
    if tick>10 then
        loop
            exitwhen i>=6
            set fx=LoadEffectHandle(JPX_NewHash,id,30+i)
            if fx!=null then
                call DestroyEffect(fx)
            endif
            set missile=LoadUnitHandle(JPX_NewHash,id,10+i)
            call RemoveUnit(missile)
            set hits=LoadGroupHandle(JPX_NewHash,id,20+i)
            call DestroyGroup(hits)
            set i=i+1
        endloop
        call DestroyGroup(scan)
        call FlushChildHashtable(JPX_NewHash,id)
        call PauseTimer(tm)
        call DestroyTimer(tm)
        set tm=null
        set b=null
        set missile=null
        set hits=null
        set scan=null
        set fx=null
        return
    endif
    loop
        exitwhen i>=6
        set a=6.283185307*I2R(i)/6.0
        set px=x+d*Cos(a)
        set py=y+d*Sin(a)
        set missile=LoadUnitHandle(JPX_NewHash,id,10+i)
        set hits=LoadGroupHandle(JPX_NewHash,id,20+i)
        call SetUnitX(missile,px)
        call SetUnitY(missile,py)
        set fx=LoadEffectHandle(JPX_NewHash,id,30+i)
        if fx!=null then
            call DestroyEffect(fx)
        endif
        set fx=AddSpecialEffect("Abilities\\Spells\\Orc\\Shockwave\\ShockwaveMissile.mdl",px,py)
        call SaveEffectHandle(JPX_NewHash,id,30+i,fx)
        call GroupEnumUnitsInRange(scan,px,py,110.0,null)
        loop
            set u=FirstOfGroup(scan)
            exitwhen u==null
            call GroupRemoveUnit(scan,u)
            set dx=GetUnitX(u)-x
            set dy=GetUnitY(u)-y
            if IsUnitEnemy(u,GetOwningPlayer(b)) and IsUnitAliveBJ(u) and dx*dx+dy*dy<=90000.0 and not IsUnitInGroup(u,hits) then
                call GroupAddUnit(hits,u)
                call UnitDamageTarget(b,u,3000.0,true,false,ATTACK_TYPE_CHAOS,DAMAGE_TYPE_UNIVERSAL,WEAPON_TYPE_WHOKNOWS)
            endif
        endloop
        set i=i+1
    endloop
    call DestroyGroup(scan)
    set tm=null
    set b=null
    set missile=null
    set u=null
    set hits=null
    set scan=null
    set fx=null
endfunction

function JPX_LeapWave takes unit b, real x, real y returns nothing
    local unit missile
    local timer tm
    local integer id
    local integer i=0
    local real a
    set tm=CreateTimer()
    set id=GetHandleId(tm)
    call SaveUnitHandle(JPX_NewHash,id,1,b)
    call SaveReal(JPX_NewHash,id,2,x)
    call SaveReal(JPX_NewHash,id,3,y)
    call SaveInteger(JPX_NewHash,id,4,0)
    loop
        exitwhen i>=6
        set a=6.283185307*I2R(i)/6.0
        set missile=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),'o3SW',x,y,a*57.29577951)
        call SaveUnitHandle(JPX_NewHash,id,10+i,missile)
        call SaveGroupHandle(JPX_NewHash,id,20+i,CreateGroup())
        set i=i+1
    endloop
    call TimerStart(tm,0.1,true,function JPX_LeapSpreadTick)
    set missile=null
    set tm=null
endfunction

function JPX_LeapTick takes nothing returns nothing
    local timer tm=GetExpiredTimer()
    local integer id=GetHandleId(tm)
    local unit b=LoadUnitHandle(JPX_NewHash,id,1)
    local unit target=LoadUnitHandle(JPX_NewHash,id,2)
    local unit marker=LoadUnitHandle(JPX_NewHash,id,3)
    local integer tick=LoadInteger(JPX_NewHash,id,4)+1
    local real x
    local real y
    local real q
    local rect r=GetPlayableMapRect()
    if not JPX_NewActive(b) then
        call RemoveUnit(marker)
        call FlushChildHashtable(JPX_NewHash,id)
        call PauseTimer(tm)
        call DestroyTimer(tm)
        set tm=null
        set b=null
        set target=null
        set marker=null
        return
    endif
    call SaveInteger(JPX_NewHash,id,4,tick)
    if target!=null and GetUnitTypeId(target)!=0 then
        set x=GetUnitX(target)
        set y=GetUnitY(target)
        call SaveReal(JPX_NewHash,id,5,x)
        call SaveReal(JPX_NewHash,id,6,y)
    else
        set x=LoadReal(JPX_NewHash,id,5)
        set y=LoadReal(JPX_NewHash,id,6)
    endif
    if x<GetRectMinX(r)+256.0 then
        set x=GetRectMinX(r)+256.0
    elseif x>GetRectMaxX(r)-256.0 then
        set x=GetRectMaxX(r)-256.0
    endif
    if y<GetRectMinY(r)+256.0 then
        set y=GetRectMinY(r)+256.0
    elseif y>GetRectMaxY(r)-256.0 then
        set y=GetRectMaxY(r)-256.0
    endif
    if tick<=10 then
        call SetUnitX(marker,x)
        call SetUnitY(marker,y)
    endif
    if tick==10 then
        call RemoveUnit(marker)
        call SaveReal(JPX_NewHash,id,7,GetUnitX(b))
        call SaveReal(JPX_NewHash,id,8,GetUnitY(b))
        call SaveBoolean(JPX_NewHash,id,9,IsUnitPaused(b))
        if (x-GetUnitX(b))*(x-GetUnitX(b))+(y-GetUnitY(b))*(y-GetUnitY(b))>1.0 then
            call SetUnitFacing(b,Atan2(y-GetUnitY(b),x-GetUnitX(b))*57.29577951)
        endif
        call PauseUnit(b,true)
        call UnitAddAbility(b,'Amrf')
        call UnitRemoveAbility(b,'Amrf')
        call SetUnitAnimation(b,"attack")
    elseif tick>10 then
        set q=I2R(tick-10)/5.0
        if (x-GetUnitX(b))*(x-GetUnitX(b))+(y-GetUnitY(b))*(y-GetUnitY(b))>1.0 then
            call SetUnitFacing(b,Atan2(y-GetUnitY(b),x-GetUnitX(b))*57.29577951)
        endif
        call SetUnitX(b,LoadReal(JPX_NewHash,id,7)+(x-LoadReal(JPX_NewHash,id,7))*q)
        call SetUnitY(b,LoadReal(JPX_NewHash,id,8)+(y-LoadReal(JPX_NewHash,id,8))*q)
        call SetUnitFlyHeight(b,1200.0*q*(1.0-q),0.0)
    endif
    if tick>=15 then
        call SetUnitFlyHeight(b,0.0,0.0)
        if not LoadBoolean(JPX_NewHash,id,9) then
            call PauseUnit(b,false)
        endif
        call SetUnitAnimation(b,"stand")
        call JPX_LeapWave(b,x,y)
        call FlushChildHashtable(JPX_NewHash,id)
        call PauseTimer(tm)
        call DestroyTimer(tm)
    endif
    set tm=null
    set b=null
    set target=null
    set marker=null
endfunction

function JPX_LeapDamaged takes nothing returns nothing
    local unit b=GetTriggerUnit()
    local unit source=GetEventDamageSource()
    local integer id=GetHandleId(b)
    local real now=TimerGetElapsed(krm_gametimer)
    local timer tm
    local unit marker
    local integer tid
    if GetEventDamage()<=0.0 or source==null or not IsUnitEnemy(source,GetOwningPlayer(b)) or not JPX_NewActive(b) then
        set b=null
        set source=null
        return
    endif
    if now<LoadReal(JPX_NewHash,2,id) or now>LoadReal(JPX_NewHash,3,id) or LoadBoolean(JPX_NewHash,4,id) then
        set b=null
        set source=null
        return
    endif
    call SaveBoolean(JPX_NewHash,4,id,true)
    set marker=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),'o3LP',GetUnitX(source),GetUnitY(source),0.0)
    set tm=CreateTimer()
    set tid=GetHandleId(tm)
    call SaveUnitHandle(JPX_NewHash,tid,1,b)
    call SaveUnitHandle(JPX_NewHash,tid,2,source)
    call SaveUnitHandle(JPX_NewHash,tid,3,marker)
    call SaveInteger(JPX_NewHash,tid,4,0)
    call SaveReal(JPX_NewHash,tid,5,GetUnitX(source))
    call SaveReal(JPX_NewHash,tid,6,GetUnitY(source))
    call TimerStart(tm,0.2,true,function JPX_LeapTick)
    set b=null
    set source=null
    set marker=null
    set tm=null
endfunction

function JPX_NewSkillTick takes real now returns nothing
    local group g=CreateGroup()
    local unit u
    local integer id
    local integer i=0
    call GroupEnumUnitsInRect(g,GetPlayableMapRect(),null)
    loop
        set u=FirstOfGroup(g)
        exitwhen u==null
        call GroupRemoveUnit(g,u)
        set id=GetUnitTypeId(u)
        if (id=='oJZ5' or id=='oJZe') and not IsUnitInGroup(u,JPX_LeapRegistered) then
            call TriggerRegisterUnitEvent(JPX_LeapDamageTrig,u,EVENT_UNIT_DAMAGED)
            call GroupAddUnit(JPX_LeapRegistered,u)
        endif
    endloop
    call DestroyGroup(g)
    call JPX_DomainTick(now)
    loop
        exitwhen i>6
        set u=tkz_000[i]
        if u!=null and GetUnitTypeId(u)!=0 and GetPlayerTechCountSimple('R3TC',Player(i))>0 then
            if GetUnitAbilityLevel(u,'A3TC')==0 then
                call UnitAddAbility(u,'A3TC')
            endif
            if not IsUnitInGroup(u,JPX_TaijiRegistered) then
                call TriggerRegisterUnitEvent(JPX_TaijiDamageTrig,u,EVENT_UNIT_DAMAGED)
                call GroupAddUnit(JPX_TaijiRegistered,u)
            endif
        endif
        set i=i+1
    endloop
    set g=null
    set u=null
endfunction

function JPX_TaijiDamaged takes nothing returns nothing
    local unit u=GetTriggerUnit()
    local real d=GetEventDamage()
    if u!=null and d>50.0 and GetUnitAbilityLevel(u,'A3TC')>0 then
        call SetUnitState(u,UNIT_STATE_LIFE,GetUnitState(u,UNIT_STATE_LIFE)+d-50.0)
    endif
    set u=null
endfunction
