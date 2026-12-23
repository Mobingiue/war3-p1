function JP6_BlastDeath takes nothing returns nothing
    local unit killer
    if JP6_BlastTarget!=null and GetTriggerUnit()==JP6_BlastTarget then
        set killer=GetKillingUnit()
        if killer==JP6_BlastCaster then
            set JP6_BlastCredit=1
        elseif killer!=null then
            set JP6_BlastCredit=-1
        endif
    endif
    set killer=null
endfunction

function JP6_BlastHit takes unit caster,unit target,real amount returns boolean
    local unit previousCaster=JP6_BlastCaster
    local unit previousTarget=JP6_BlastTarget
    local integer previousCredit=JP6_BlastCredit
    local boolean dealt
    local boolean killed
    set JP6_BlastCaster=caster
    set JP6_BlastTarget=target
    set JP6_BlastCredit=0
    set dealt=UnitDamageTarget(caster,target,amount,false,false,ATTACK_TYPE_NORMAL,DAMAGE_TYPE_UNIVERSAL,WEAPON_TYPE_WHOKNOWS)
    set killed=JP6_BlastCredit==1 or (JP6_BlastCredit==0 and dealt and not UnitAlive(target))
    set JP6_BlastCaster=previousCaster
    set JP6_BlastTarget=previousTarget
    set JP6_BlastCredit=previousCredit
    set previousCaster=null
    set previousTarget=null
    return killed
endfunction
