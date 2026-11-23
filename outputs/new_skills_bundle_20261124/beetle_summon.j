// One corpse summons two beetles. Each result is independently uniform across all six tiers.
function JPX_BeetleSummon takes unit b returns boolean
    local unit c=JPX_BeetleCorpse(b)
    local real x
    local real y
    local integer r
    local integer uid
    local integer i=0
    if c==null then
        return false
    endif
    set x=GetUnitX(c)
    set y=GetUnitY(c)
    call RemoveUnit(c)
    loop
        exitwhen i>=2
        set r=GetRandomInt(1,6)
        if r==1 then
            set uid='ucs1'
        elseif r==2 then
            set uid='ucs2'
        elseif r==3 then
            set uid='ucs3'
        elseif r==4 then
            set uid='u003'
        elseif r==5 then
            set uid='u004'
        else
            set uid='oJY7'
        endif
        call CreateUnit(GetOwningPlayer(b),uid,x+GetRandomReal(-120.0,120.0),y+GetRandomReal(-120.0,120.0),270.0)
        set i=i+1
    endloop
    call DestroyEffect(AddSpecialEffect("Abilities\\Spells\\Undead\\AnimateDead\\AnimateDeadTarget.mdl",x,y))
    set c=null
    return true
endfunction
