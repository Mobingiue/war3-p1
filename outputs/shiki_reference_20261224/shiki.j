function JP6_ShikiVisual takes integer model,real x,real y,real facing,real height,real scale,real duration returns nothing
    local unit fx=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),model,x,y,facing)
    call UnitAddAbility(fx,'Amrf')
    call UnitRemoveAbility(fx,'Amrf')
    call SetUnitFlyHeight(fx,height,0.0)
    call SetUnitScale(fx,scale,1.0,1.0)
    call SetUnitAnimationByIndex(fx,0)
    call UnitApplyTimedLife(fx,'BTLF',duration)
    set fx=null
endfunction

function JP6_ShikiGhost takes unit caster,real facing,integer animation returns nothing
    local unit ghost=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),'s6J0',GetUnitX(caster),GetUnitY(caster),facing)
    call UnitAddAbility(ghost,'Amrf')
    call UnitRemoveAbility(ghost,'Amrf')
    call SetUnitFlyHeight(ghost,GetUnitFlyHeight(caster),0.0)
    call SetUnitAnimationByIndex(ghost,animation)
    call SetUnitTimeScale(ghost,0.0)
    call SetUnitVertexColor(ghost,255,255,255,140)
    call UnitApplyTimedLife(ghost,'BTLF',0.65)
    set ghost=null
endfunction

function JP6_ShikiFinishTimer takes timer motion,unit caster returns nothing
    if caster!=null and GetUnitTypeId(caster)!=0 then
        call SetUnitFlyHeight(caster,0.0,0.0)
    endif
    call FlushChildHashtable(JP6_ShikiMotion,GetHandleId(motion))
    call DestroyTimer(motion)
endfunction

function JP6_ShikiTick takes nothing returns nothing
    local timer motion=GetExpiredTimer()
    local integer key=GetHandleId(motion)
    local integer step=LoadInteger(JP6_ShikiMotion,key,1)+1
    local unit caster=LoadUnitHandle(JP6_ShikiMotion,key,0)
    local real startX=LoadReal(JP6_ShikiMotion,key,2)
    local real startY=LoadReal(JP6_ShikiMotion,key,3)
    local real goalX=LoadReal(JP6_ShikiMotion,key,4)
    local real goalY=LoadReal(JP6_ShikiMotion,key,5)
    local real facing=LoadReal(JP6_ShikiMotion,key,6)
    local real backX=LoadReal(JP6_ShikiMotion,key,7)
    local real backY=LoadReal(JP6_ShikiMotion,key,8)
    local real fraction
    if not JP6_Active(caster) or caster!=tkz_000[LoadInteger(JP6_ShikiMotion,key,9)] or JPX_GameEnded then
        call JP6_ShikiFinishTimer(motion,caster)
        set caster=null
        set motion=null
        return
    endif
    call SaveInteger(JP6_ShikiMotion,key,1,step)
    if step>=8 and step<=30 then
        set fraction=I2R(step-8)/22.0
        call SetUnitX(caster,startX+fraction*(backX-startX))
        call SetUnitY(caster,startY+fraction*(backY-startY))
    endif
    if step<=21 and ModuloInteger(step,3)==0 then
        call JP6_ShikiGhost(caster,facing,4)
    endif
    if step>=45 then
        set fraction=RMinBJ(1.0,I2R(step-45)/50.0)
        if step==45 then
            call SetUnitFacingTimed(caster,facing,0.0)
            call SetUnitAnimation(caster,"spell")
        endif
        if step<95 then
            call SetUnitX(caster,backX+fraction*(goalX-backX))
            call SetUnitY(caster,backY+fraction*(goalY-backY))
            call SetUnitFlyHeight(caster,1420.0*fraction*(1.0-fraction),0.0)
            if ModuloInteger(step-45,4)==0 then
                call JP6_ShikiGhost(caster,facing,15)
            endif
        else
            call JP6_ShikiFinishTimer(motion,caster)
            call SetUnitPosition(caster,goalX,goalY)
            call SetUnitFacingTimed(caster,facing,0.0)
            set goalX=GetUnitX(caster)
            set goalY=GetUnitY(caster)
            call JP6_ShikiVisual('oA75',goalX,goalY,facing,25.0,1.5,2.05)
            call JP6_ShikiVisual('s6J1',goalX,goalY,facing,25.0,4.5,2.0)
            call JP6_ShikiVisual('s6J2',goalX,goalY,facing,25.0,2.0,7.0)
            call JP6_PlayVoice(caster,8)
            call JP6_PlayVoice(caster,9)
            call JP6_JumpSlash(caster)
        endif
    endif
    set caster=null
    set motion=null
endfunction

function JP6_ShikiStart takes integer id,unit caster,real x,real y returns nothing
    local real startX=GetUnitX(caster)
    local real startY=GetUnitY(caster)
    local real angle=Atan2(y-startY,x-startX)
    local real facing=angle*bj_RADTODEG
    local real backX=startX
    local real backY=startY
    local real trialX
    local real trialY
    local integer interval=1
    local timer motion=CreateTimer()
    local integer key=GetHandleId(motion)
    loop
        exitwhen interval>10
        set trialX=startX-45.0*I2R(interval)*Cos(angle)
        set trialY=startY-45.0*I2R(interval)*Sin(angle)
        exitwhen not RectContainsCoords(bj_mapInitialPlayableArea,trialX,trialY) or IsTerrainPathable(trialX,trialY,PATHING_TYPE_WALKABILITY)
        set backX=trialX
        set backY=trialY
        set interval=interval+1
    endloop
    call SetUnitFacingTimed(caster,facing,0.0)
    call SetUnitAnimation(caster,"spell")
    call JP6_ShikiVisual('u6J4',x,y,facing,25.0,1.0,2.05)
    call JP6_PlayVoice(caster,0)
    call JP6_PlayVoice(caster,7)
    call UnitAddAbility(caster,'Amrf')
    call UnitRemoveAbility(caster,'Amrf')
    call SaveUnitHandle(JP6_ShikiMotion,key,0,caster)
    call SaveInteger(JP6_ShikiMotion,key,1,0)
    call SaveReal(JP6_ShikiMotion,key,2,startX)
    call SaveReal(JP6_ShikiMotion,key,3,startY)
    call SaveReal(JP6_ShikiMotion,key,4,x)
    call SaveReal(JP6_ShikiMotion,key,5,y)
    call SaveReal(JP6_ShikiMotion,key,6,facing)
    call SaveReal(JP6_ShikiMotion,key,7,backX)
    call SaveReal(JP6_ShikiMotion,key,8,backY)
    call SaveInteger(JP6_ShikiMotion,key,9,id)
    call TimerStart(motion,0.02,true,function JP6_ShikiTick)
    set motion=null
endfunction
