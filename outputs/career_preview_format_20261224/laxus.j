function JP6_Punch takes unit caster,real aimX,real aimY returns nothing
    local real x=GetUnitX(caster)
    local real y=GetUnitY(caster)
    local real angle=Atan2(aimY-y,aimX-x)
    local real facing
    local real forwardX
    local real forwardY
    local real dx
    local real dy
    local real distanceSquared
    local real damage=GetUnitState(caster,UNIT_STATE_MAX_LIFE)
    local group targets=CreateGroup()
    local unit target
    if aimX==x and aimY==y then
        set angle=GetUnitFacing(caster)*bj_DEGTORAD
    endif
    set facing=angle*bj_RADTODEG
    set forwardX=Cos(angle)
    set forwardY=Sin(angle)
    call SetUnitFacing(caster,facing)
    call SetUnitAnimation(caster,"attack")
    call JP6_Art('u6J1',x,y,facing,1.0,1.0)
    call JP6_Art('u6J2',aimX,aimY,facing,1.0,2.5)
    call JP6_PlayVoice(caster,3)
    call GroupEnumUnitsInRange(targets,x,y,2400.0,null)
    loop
        set target=FirstOfGroup(targets)
        exitwhen target==null or not UnitAlive(caster)
        call GroupRemoveUnit(targets,target)
        set dx=GetUnitX(target)-x
        set dy=GetUnitY(target)-y
        set distanceSquared=dx*dx+dy*dy
        if JP6_Enemy(caster,target) and distanceSquared<=5760000.0 and dx*forwardX+dy*forwardY>=0.8660254*SquareRoot(distanceSquared) then
            call UnitDamageTarget(caster,target,damage,false,false,ATTACK_TYPE_CHAOS,DAMAGE_TYPE_UNIVERSAL,WEAPON_TYPE_WHOKNOWS)
        endif
    endloop
    call DestroyGroup(targets)
    set targets=null
    set target=null
endfunction
