function JP6_Active takes unit u returns boolean
    return u!=null and UnitAlive(u) and not IsUnitHidden(u) and not IsUnitLoaded(u)
endfunction

function JP6_Dragon takes unit u returns boolean
    local integer raw
    if not JP6_Active(u) or IsUnitIllusion(u) or IsUnitType(u,UNIT_TYPE_STRUCTURE) then
        return false
    endif
    set raw=JPX_PlaguedBase(GetUnitTypeId(u))
    return JPX_DragonTypes!=null and LoadBoolean(JPX_DragonTypes,0,raw)
endfunction

function JP6_HealTarget takes unit source,unit target returns boolean
    local integer id
    if not JP6_Active(target) or not IsUnitAlly(target,GetOwningPlayer(source)) then
        return false
    endif
    set id=GetPlayerId(GetOwningPlayer(target))
    return id<7 and (target==tkz_000[id] or JP6_Dragon(target))
endfunction

function JP6_Enemy takes unit caster,unit target returns boolean
    return JP6_Active(target) and IsUnitEnemy(target,GetOwningPlayer(caster)) and GetUnitAbilityLevel(target,'Aloc')==0
endfunction

function JP6_Art takes integer model,real x,real y,real facing,real scale,real duration returns nothing
    local unit fx=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),model,x,y,facing)
    call SetUnitScale(fx,scale,scale,scale)
    call UnitApplyTimedLife(fx,'BTLF',duration)
    set fx=null
endfunction

function JP6_StatBits takes unit u,integer family,integer before,integer after returns nothing
    local integer bit=0
    local integer bonusId
    local integer enabled
    loop
        exitwhen before==0 and after==0
        set enabled=ModuloInteger(after,2)
        if ModuloInteger(before,2)!=enabled then
            set bonusId=family+bit
            if bit>=10 then
                set bonusId=bonusId+7
            endif
            call JPX_NineSetAbility(u,bonusId,enabled)
        endif
        set bit=bit+1
        set before=before/2
        set after=after/2
    endloop
endfunction

function JP6_SyncStats takes integer id,unit u returns nothing
    local integer job=JPX_job_choice[id]
    local real amount=JP6_Growth[id]-JP6_Applied[id]
    local real current
    local real maximum
    if amount<=0.0 then
        return
    endif
    if job==156 then
        call SetUnitState(u,ConvertUnitState(0x12),GetUnitState(u,ConvertUnitState(0x12))+amount)
    elseif job==157 or job==159 then
        set current=GetWidgetLife(u)
        set maximum=GetUnitState(u,UNIT_STATE_MAX_LIFE)
        call SetUnitState(u,UNIT_STATE_MAX_LIFE,maximum+amount)
        if GetUnitState(u,UNIT_STATE_MAX_LIFE)==maximum then
            call JP6_StatBits(u,'6H00',R2I(JP6_Applied[id]),R2I(JP6_Growth[id]))
        endif
        call SetWidgetLife(u,current)
    elseif job==158 or job==161 then
        set current=GetUnitState(u,UNIT_STATE_MANA)
        set maximum=GetUnitState(u,UNIT_STATE_MAX_MANA)
        call SetUnitState(u,UNIT_STATE_MAX_MANA,maximum+amount)
        if GetUnitState(u,UNIT_STATE_MAX_MANA)==maximum then
            call JP6_StatBits(u,'6M00',R2I(JP6_Applied[id]),R2I(JP6_Growth[id]))
        endif
        call SetUnitState(u,UNIT_STATE_MANA,current)
    endif
    set JP6_Applied[id]=JP6_Growth[id]
endfunction

function JP6_Grow takes integer id,real amount returns nothing
    set JP6_Growth[id]=JP6_Growth[id]+amount
    if JP6_Body[id]==tkz_000[id] and JP6_Body[id]!=null and UnitAlive(JP6_Body[id]) then
        call JP6_SyncStats(id,JP6_Body[id])
    endif
endfunction

function JP6_Bounty takes player p,integer points returns nothing
    local integer id=GetPlayerId(p)
    if id<7 and JPX_job_done[id] then
        if JPX_job_choice[id]==156 then
            call JP6_Grow(id,6.0)
        elseif JPX_job_choice[id]==159 and points>0 then
            call JP6_Grow(id,I2R(points))
        endif
    endif
endfunction

function JP6_Feed takes unit dragon returns nothing
    local integer id=GetPlayerId(GetOwningPlayer(dragon))
    if id<7 and JPX_job_done[id] and JPX_job_choice[id]==158 and JP6_Dragon(dragon) then
        call JP6_Grow(id,2.0)
    endif
endfunction

function JP6_FireStop takes integer id returns nothing
    if JP6_Fire[id]!=null then
        call DestroyEffect(JP6_Fire[id])
        set JP6_Fire[id]=null
    endif
    set JP6_HealLeft[id]=0
endfunction

function JP6_OnHurt takes nothing returns nothing
    local unit u=GetTriggerUnit()
    local integer id=GetPlayerId(GetOwningPlayer(u))
    if id<7 and u==JP6_Body[id] and GetEventDamage()>0.0 then
        call JP6_FireStop(id)
    endif
    set u=null
endfunction

function JP6_FireTick takes integer id,unit u,real now returns nothing
    local boolean low=GetWidgetLife(u)<=0.20*GetUnitState(u,UNIT_STATE_MAX_LIFE)
    if low and not JP6_Low[id] and now>=JP6_Ready[id] then
        call JP6_Grow(id,50.0)
        set JP6_Ready[id]=now+30.0
        set JP6_HealLeft[id]=10
        set JP6_HealNext[id]=now+1.0
        set JP6_Fire[id]=AddSpecialEffectTarget("JPFX\\Kotori-3.mdx",u,"origin")
    endif
    set JP6_Low[id]=low
    if JP6_HealLeft[id]>0 and now>=JP6_HealNext[id] then
        call SetWidgetLife(u,RMinBJ(GetUnitState(u,UNIT_STATE_MAX_LIFE),GetWidgetLife(u)+30.0))
        set JP6_HealNext[id]=JP6_HealNext[id]+1.0
        set JP6_HealLeft[id]=JP6_HealLeft[id]-1
        if JP6_HealLeft[id]==0 then
            call JP6_FireStop(id)
        endif
    endif
endfunction

function JP6_WendyTick takes integer id,unit source,real now returns nothing
    local unit target=JP6_WendyTarget[id]
    local real maximum
    local real rate
    if JP6_WendyLeft[id]>0 and now>=JP6_WendyNext[id] then
        if JP6_HealTarget(source,target) then
            set maximum=GetUnitState(target,UNIT_STATE_MAX_LIFE)
            set rate=0.05+0.01*I2R(IMinBJ(20,GetPlayerTechCount(GetOwningPlayer(source),'R00B',true)))
            call SetWidgetLife(target,RMinBJ(maximum,GetWidgetLife(target)+maximum*rate))
            call DestroyEffect(AddSpecialEffectTarget("JPFX\\Windy-7.mdx",target,"origin"))
            set JP6_WendyLeft[id]=JP6_WendyLeft[id]-1
            set JP6_WendyNext[id]=JP6_WendyNext[id]+1.0
        else
            set JP6_WendyLeft[id]=0
        endif
        if JP6_WendyLeft[id]==0 then
            set JP6_WendyTarget[id]=null
        endif
    endif
    set target=null
endfunction

function JP6_Damage takes unit caster,unit victim,real amount returns nothing
    call UnitDamageTarget(caster,victim,amount,false,false,ATTACK_TYPE_NORMAL,DAMAGE_TYPE_UNIVERSAL,WEAPON_TYPE_WHOKNOWS)
endfunction

function JP6_JumpSlash takes unit caster returns nothing
    local real x=GetUnitX(caster)
    local real y=GetUnitY(caster)
    local real attack=GetUnitState(caster,ConvertUnitState(0x12))
    local group targets=CreateGroup()
    local unit target
    call DestroyEffect(AddSpecialEffect("Abilities\\Spells\\NightElf\\Blink\\BlinkTarget.mdl",x,y))
    call SetUnitAnimation(caster,"attack")
    call GroupEnumUnitsInRange(targets,x,y,260.0,null)
    loop
        set target=FirstOfGroup(targets)
        exitwhen target==null or not UnitAlive(caster)
        call GroupRemoveUnit(targets,target)
        if JP6_Enemy(caster,target) then
            call JP6_Damage(caster,target,0.20*GetWidgetLife(target)+2.0*attack)
        endif
    endloop
    call DestroyGroup(targets)
    set targets=null
    set target=null
endfunction

function JP6_JumpTick takes integer id,unit caster,real now returns nothing
    local real fraction=RMinBJ(1.0,(now-JP6_JumpAt[id])/0.30)
    if not JP6_Active(caster) or caster!=tkz_000[id] then
        set JP6_Jump[id]=null
        if caster!=null and GetUnitTypeId(caster)!=0 then
            call SetUnitFlyHeight(caster,0.0,0.0)
        endif
        return
    endif
    call SetUnitFlyHeight(caster,480.0*fraction*(1.0-fraction),0.0)
    if fraction>=1.0 then
        set JP6_Jump[id]=null
        call SetUnitPosition(caster,JP6_JumpX[id],JP6_JumpY[id])
        call JP6_JumpSlash(caster)
    else
        call SetUnitX(caster,JP6_JumpStartX[id]+fraction*(JP6_JumpX[id]-JP6_JumpStartX[id]))
        call SetUnitY(caster,JP6_JumpStartY[id]+fraction*(JP6_JumpY[id]-JP6_JumpStartY[id]))
    endif
endfunction

function JP6_Punch takes unit caster,unit aim returns nothing
    local real x=GetUnitX(caster)
    local real y=GetUnitY(caster)
    local real angle=Atan2(GetUnitY(aim)-y,GetUnitX(aim)-x)
    local real dx
    local real dy
    local real damage=GetUnitState(caster,UNIT_STATE_MAX_LIFE)
    local group targets=CreateGroup()
    local unit target
    call SetUnitFacing(caster,angle*bj_RADTODEG)
    call JP6_Art('u6J1',x,y,angle*bj_RADTODEG,1.0,1.0)
    call JP6_Art('u6J2',x+140.0*Cos(angle),y+140.0*Sin(angle),angle*bj_RADTODEG,1.0,2.5)
    call GroupEnumUnitsInRange(targets,x,y,350.0,null)
    loop
        set target=FirstOfGroup(targets)
        exitwhen target==null or not UnitAlive(caster)
        call GroupRemoveUnit(targets,target)
        set dx=GetUnitX(target)-x
        set dy=GetUnitY(target)-y
        if JP6_Enemy(caster,target) and (target==aim or dx*Cos(angle)+dy*Sin(angle)>=0.707107*SquareRoot(dx*dx+dy*dy)) then
            call JP6_Damage(caster,target,damage)
        endif
    endloop
    call DestroyGroup(targets)
    set targets=null
    set target=null
endfunction

function JP6_Rail takes integer id,unit caster,real x,real y returns nothing
    local real sx=GetUnitX(caster)
    local real sy=GetUnitY(caster)
    local real angle=Atan2(y-sy,x-sx)
    local real ux=Cos(angle)
    local real uy=Sin(angle)
    local real dx
    local real dy
    local real forward
    local real nearest
    local integer hit=0
    local group targets=CreateGroup()
    local group remaining=CreateGroup()
    local group swap
    local unit target
    local unit best
    call JP6_Art('u6J3',sx,sy,angle*bj_RADTODEG,0.65,1.0)
    call JP6_Art('u6J4',sx+600.0*ux,sy+600.0*uy,angle*bj_RADTODEG,0.65,0.55)
    call JP6_Art('u6J5',sx+1200.0*ux,sy+1200.0*uy,angle*bj_RADTODEG,0.8,1.0)
    if JP6_RailBolt[id]!=null then
        call DestroyLightning(JP6_RailBolt[id])
    endif
    set JP6_RailBolt[id]=AddLightning("CLPB",true,sx,sy,sx+1200.0*ux,sy+1200.0*uy)
    set JP6_RailEnd[id]=TimerGetElapsed(krm_gametimer)+0.35
    call GroupEnumUnitsInRange(targets,sx+600.0*ux,sy+600.0*uy,610.0,null)
    loop
        exitwhen hit==5 or not UnitAlive(caster)
        set best=null
        set nearest=1201.0
        loop
            set target=FirstOfGroup(targets)
            exitwhen target==null
            call GroupRemoveUnit(targets,target)
            set dx=GetUnitX(target)-sx
            set dy=GetUnitY(target)-sy
            set forward=dx*ux+dy*uy
            if JP6_Enemy(caster,target) and forward>=0.0 and forward<=1200.0 and RAbsBJ(dx*uy-dy*ux)<=100.0 then
                call GroupAddUnit(remaining,target)
                if forward<nearest then
                    set nearest=forward
                    set best=target
                endif
            endif
        endloop
        exitwhen best==null
        call GroupRemoveUnit(remaining,best)
        call JP6_Damage(caster,best,1000.0)
        set hit=hit+1
        set swap=targets
        set targets=remaining
        set remaining=swap
    endloop
    call DestroyGroup(targets)
    call DestroyGroup(remaining)
    set targets=null
    set remaining=null
    set swap=null
    set target=null
    set best=null
endfunction

function JP6_BlastRadius takes real mana returns real
    return 200.0+10.0*SquareRoot(mana)
endfunction

function JP6_ClearCircle takes integer id returns nothing
    if JP6_Circle[id]!=null then
        call RemoveUnit(JP6_Circle[id])
        set JP6_Circle[id]=null
    endif
endfunction

function JP6_BlastDeath takes nothing returns nothing
    if JP6_BlastTarget!=null and GetTriggerUnit()==JP6_BlastTarget and GetKillingUnit()==JP6_BlastCaster then
        call JP6_Grow(GetPlayerId(GetOwningPlayer(JP6_BlastCaster)),10.0)
    endif
endfunction

function JP6_Blast takes integer id,unit caster returns nothing
    local real mana=GetUnitState(caster,UNIT_STATE_MANA)
    local real radius=JP6_BlastRadius(mana)
    local real x=JP6_X[id]
    local real y=JP6_Y[id]
    local group targets
    local unit target
    call JP6_ClearCircle(id)
    if mana<=0.0 or JP6_Used[id] or not JP6_Active(caster) then
        return
    endif
    set JP6_Used[id]=true
    call SetUnitState(caster,UNIT_STATE_MANA,0.0)
    call JP6_Art('u6J7',x,y,0.0,radius/300.0,1.0)
    call JP6_Art('u6J8',x,y,0.0,radius/300.0,1.0)
    set targets=CreateGroup()
    call GroupEnumUnitsInRange(targets,x,y,radius,null)
    loop
        set target=FirstOfGroup(targets)
        exitwhen target==null or not UnitAlive(caster)
        call GroupRemoveUnit(targets,target)
        if JP6_Enemy(caster,target) then
            set JP6_BlastCaster=caster
            set JP6_BlastTarget=target
            call JP6_Damage(caster,target,10.0*mana)
            set JP6_BlastCaster=null
            set JP6_BlastTarget=null
        endif
    endloop
    call DestroyGroup(targets)
    if UnitAlive(caster) then
        call SetWidgetLife(caster,RMinBJ(GetWidgetLife(caster),40.0))
        if not IsUnitPaused(caster) then
            call PauseUnit(caster,true)
            call SetUnitAnimation(caster,"death")
            set JP6_Down[id]=caster
            set JP6_StandAt[id]=TimerGetElapsed(krm_gametimer)+3.0
        endif
    endif
    set targets=null
    set target=null
endfunction

function JP6_Spell takes nothing returns nothing
    local unit caster=GetTriggerUnit()
    local integer id=GetPlayerId(GetOwningPlayer(caster))
    local integer aid=GetSpellAbilityId()
    local eventid ev=GetTriggerEventId()
    local unit target=GetSpellTargetUnit()
    local real x=GetSpellTargetX()
    local real y=GetSpellTargetY()
    local real mana
    if id<7 and caster==JP6_Body[id] and aid==JP6_Ability[JPX_job_choice[id]] and not JPX_GameEnded then
        if ev==EVENT_PLAYER_UNIT_SPELL_CAST and aid=='A6J2' and not JP6_HealTarget(caster,target) then
            call IssueImmediateOrder(caster,"stop")
            call DisplayTimedTextToPlayer(Player(id),0,0,3.0,"只能治疗友方幸存者或驯龙。")
        elseif ev==EVENT_PLAYER_UNIT_SPELL_CAST and aid=='A6J0' and (not RectContainsCoords(bj_mapInitialPlayableArea,x,y) or IsTerrainPathable(x,y,PATHING_TYPE_WALKABILITY)) then
            call IssueImmediateOrder(caster,"stop")
            call DisplayTimedTextToPlayer(Player(id),0,0,3.0,"请选择可落脚的位置。")
        elseif ev==EVENT_PLAYER_UNIT_SPELL_EFFECT and aid=='A6J0' then
            if RectContainsCoords(bj_mapInitialPlayableArea,x,y) and not IsTerrainPathable(x,y,PATHING_TYPE_WALKABILITY) then
                call DestroyEffect(AddSpecialEffect("Abilities\\Spells\\NightElf\\Blink\\BlinkCaster.mdl",GetUnitX(caster),GetUnitY(caster)))
                call SetUnitFacing(caster,Atan2(y-GetUnitY(caster),x-GetUnitX(caster))*bj_RADTODEG)
                call UnitAddAbility(caster,'Amrf')
                call UnitRemoveAbility(caster,'Amrf')
                call SetUnitFlyHeight(caster,35.0,0.0)
                set JP6_Jump[id]=caster
                set JP6_JumpAt[id]=TimerGetElapsed(krm_gametimer)
                set JP6_JumpStartX[id]=GetUnitX(caster)
                set JP6_JumpStartY[id]=GetUnitY(caster)
                set JP6_JumpX[id]=x
                set JP6_JumpY[id]=y
            endif
        elseif ev==EVENT_PLAYER_UNIT_SPELL_EFFECT and aid=='A6J2' and JP6_HealTarget(caster,target) then
            set JP6_WendyTarget[id]=target
            set JP6_WendyLeft[id]=4
            set JP6_WendyNext[id]=TimerGetElapsed(krm_gametimer)+1.0
        elseif ev==EVENT_PLAYER_UNIT_SPELL_EFFECT and aid=='A6J3' and JP6_Enemy(caster,target) then
            call JP6_Punch(caster,target)
        elseif ev==EVENT_PLAYER_UNIT_SPELL_EFFECT and aid=='A6J4' then
            call JP6_Rail(id,caster,x,y)
        elseif aid=='A6J5' then
            if ev==EVENT_PLAYER_UNIT_SPELL_CAST and (JP6_Used[id] or GetUnitState(caster,UNIT_STATE_MANA)<=0.0) then
                call IssueImmediateOrder(caster,"stop")
                call DisplayTimedTextToPlayer(Player(id),0,0,3.0,"爆裂魔法需要法力，每天正午恢复一次。")
            elseif ev==EVENT_PLAYER_UNIT_SPELL_EFFECT and not JP6_Used[id] then
                set mana=GetUnitState(caster,UNIT_STATE_MANA)
                if mana>0.0 then
                    call JP6_ClearCircle(id)
                    set JP6_X[id]=x
                    set JP6_Y[id]=y
                    set JP6_Circle[id]=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),'u6J6',x,y,0.0)
                    call SetUnitScale(JP6_Circle[id],JP6_BlastRadius(mana)/367.3,JP6_BlastRadius(mana)/367.3,1.0)
                endif
            elseif ev==EVENT_PLAYER_UNIT_SPELL_FINISH and JP6_Circle[id]!=null then
                call JP6_Blast(id,caster)
            elseif ev==EVENT_PLAYER_UNIT_SPELL_ENDCAST then
                call JP6_ClearCircle(id)
            endif
        endif
    endif
    set target=null
    set caster=null
endfunction

function JP6_Noon takes nothing returns nothing
    local integer id=0
    loop
        exitwhen id>=7
        set JP6_Used[id]=false
        if JPX_job_choice[id]==161 and JP6_Body[id]!=null and UnitAlive(JP6_Body[id]) then
            call JPX_NineSetAbility(JP6_Body[id],'A6J5',1)
        endif
        set id=id+1
    endloop
endfunction

function JP6_Tick takes nothing returns nothing
    local integer id=0
    local integer job
    local unit u
    local real now=TimerGetElapsed(krm_gametimer)
    local real scale
    loop
        exitwhen id>=7
        set job=JPX_job_choice[id]
        if JPX_job_done[id] and job>=156 and job<=161 then
            set u=tkz_000[id]
            if JP6_Down[id]!=null and (now>=JP6_StandAt[id] or not UnitAlive(JP6_Down[id])) then
                call PauseUnit(JP6_Down[id],false)
                if UnitAlive(JP6_Down[id]) then
                    call ResetUnitAnimation(JP6_Down[id])
                endif
                set JP6_Down[id]=null
            endif
            if JP6_Jump[id]!=null then
                call JP6_JumpTick(id,JP6_Jump[id],now)
            endif
            if JP6_RailBolt[id]!=null and now>=JP6_RailEnd[id] then
                call DestroyLightning(JP6_RailBolt[id])
                set JP6_RailBolt[id]=null
            endif
            if u!=JP6_Body[id] then
                call JP6_FireStop(id)
                call JP6_ClearCircle(id)
                set JP6_Low[id]=false
                if u==null or UnitAlive(u) then
                    set JP6_Body[id]=u
                    set JP6_Applied[id]=0.0
                    if u!=null then
                        if job==157 then
                            call TriggerRegisterUnitEvent(JP6_KotoriDamage,u,EVENT_UNIT_DAMAGED)
                        endif
                        if job!=161 or not JP6_Used[id] then
                            call JPX_NineSetAbility(u,JP6_Ability[job],1)
                        endif
                    endif
                endif
            endif
            if not JPX_GameEnded and JP6_Active(u) then
                call JP6_SyncStats(id,u)
                if job==157 then
                    call JP6_FireTick(id,u,now)
                elseif job==158 then
                    call JP6_WendyTick(id,u,now)
                elseif job==161 then
                    if JP6_Circle[id]!=null then
                        set scale=JP6_BlastRadius(GetUnitState(u,UNIT_STATE_MANA))/367.3
                        call SetUnitScale(JP6_Circle[id],scale,scale,1.0)
                    endif
                    if JP6_Used[id] and JP6_Down[id]==null then
                        call UnitRemoveAbility(u,'A6J5')
                    elseif not JP6_Used[id] and GetUnitAbilityLevel(u,'A6J5')==0 then
                        call JPX_NineSetAbility(u,'A6J5',1)
                    endif
                endif
            else
                call JP6_FireStop(id)
                call JP6_ClearCircle(id)
                set JP6_Low[id]=false
                set JP6_WendyLeft[id]=0
                set JP6_WendyTarget[id]=null
            endif
        endif
        set id=id+1
    endloop
    set u=null
endfunction

function JP6_Init takes nothing returns nothing
    local trigger spells
    local trigger deaths
    local trigger noon
    if JP6_KotoriDamage!=null then
        return
    endif
    call JP6_InitDragonTypes()
    set JP6_Ability[156]='A6J0'
    set JP6_Ability[157]='A6J1'
    set JP6_Ability[158]='A6J2'
    set JP6_Ability[159]='A6J3'
    set JP6_Ability[160]='A6J4'
    set JP6_Ability[161]='A6J5'
    set JP6_KotoriDamage=CreateTrigger()
    call TriggerAddAction(JP6_KotoriDamage,function JP6_OnHurt)
    set spells=CreateTrigger()
    call TriggerRegisterAnyUnitEventBJ(spells,EVENT_PLAYER_UNIT_SPELL_CAST)
    call TriggerRegisterAnyUnitEventBJ(spells,EVENT_PLAYER_UNIT_SPELL_EFFECT)
    call TriggerRegisterAnyUnitEventBJ(spells,EVENT_PLAYER_UNIT_SPELL_FINISH)
    call TriggerRegisterAnyUnitEventBJ(spells,EVENT_PLAYER_UNIT_SPELL_ENDCAST)
    call TriggerAddAction(spells,function JP6_Spell)
    set deaths=CreateTrigger()
    call TriggerRegisterAnyUnitEventBJ(deaths,EVENT_PLAYER_UNIT_DEATH)
    call TriggerAddAction(deaths,function JP6_BlastDeath)
    set noon=CreateTrigger()
    call TriggerRegisterGameStateEventTimeOfDay(noon,EQUAL,12.0)
    call TriggerAddAction(noon,function JP6_Noon)
    call TimerStart(CreateTimer(),0.10,true,function JP6_Tick)
    set spells=null
    set deaths=null
    set noon=null
endfunction
