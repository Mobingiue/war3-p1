function JPX_NineMessage takes integer id,string name,integer left returns nothing
call DisplayTextToPlayer(Player(id),0,0,"成功"+name+"一次，剩余训练"+I2S(left)+"次")
endfunction

function JPX_NineSetAbility takes unit u,integer aid,integer level returns nothing
if(level<=0)then
call UnitRemoveAbility(u,aid)
elseif(GetUnitAbilityLevel(u,aid)==0)then
call UnitAddAbility(u,aid)
call SetUnitAbilityLevel(u,aid,level)
call UnitMakeAbilityPermanent(u,true,aid)
else
call SetUnitAbilityLevel(u,aid,level)
endif
endfunction

function JPX_NineBits takes unit u,integer value,integer kind returns nothing
local integer bit=0
local integer aid=0
local integer maxbit=16
if(kind==0)then
set maxbit=12
endif
loop
exitwhen bit>=maxbit
if(kind==0)then
set aid='A4K0'+bit
elseif(kind==1)then
set aid='A4L0'+bit
elseif(kind==2)then
set aid='A4M0'+bit
else
set aid='A4N0'+bit
endif
if(bit>=10)then
set aid=aid+7
endif
if(ModuloInteger(value,2)==1)then
if(GetUnitAbilityLevel(u,aid)==0)then
call UnitAddAbility(u,aid)
call UnitMakeAbilityPermanent(u,true,aid)
endif
else
call UnitRemoveAbility(u,aid)
endif
set value=value/2
set bit=bit+1
endloop
endfunction

function JPX_NineTrainingBits takes unit u,integer value,integer kind returns nothing
local integer bit=0
local integer aid=0
if(u==null)then
return
endif
loop
exitwhen bit>=7
if(kind==0)then
set aid='A4P0'+bit
elseif(kind==1)then
set aid='A4Q0'+bit
elseif(kind==2)then
set aid='A4R0'+bit
else
set aid='A4S0'+bit
endif
if(ModuloInteger(value,2)==1)then
if(GetUnitAbilityLevel(u,aid)==0)then
call UnitAddAbility(u,aid)
call UnitMakeAbilityPermanent(u,true,aid)
endif
else
call UnitRemoveAbility(u,aid)
endif
set value=value/2
set bit=bit+1
endloop
endfunction

function JPX_NineApply takes integer id returns nothing
local unit u=tkz_000[id]
if(u==null)then
return
endif
if(JPX_job_choice[id]==147)then
call JPX_NineSetAbility(u,'A4J0',1)
call JPX_NineTrainingBits(u,JPX_nine_push[id],0)
call JPX_NineTrainingBits(u,JPX_nine_sit[id],1)
call JPX_NineTrainingBits(u,JPX_nine_squat[id],2)
call JPX_NineTrainingBits(u,JPX_nine_run[id],3)
elseif(JPX_job_choice[id]==148)then
call JPX_NineSetAbility(u,'A4J1',1)
call JPX_NineBits(u,JPX_nine_brand[id],0)
elseif(JPX_job_choice[id]==149)then
call JPX_NineSetAbility(u,'A4J2',1)
call JPX_NineSetAbility(u,'A4J3',1)
elseif(JPX_job_choice[id]==151)then
call JPX_NineBits(u,JPX_nine_basic[id],1)
call JPX_NineBits(u,JPX_nine_basic[id],2)
call JPX_NineBits(u,JPX_nine_basic[id],3)
elseif(JPX_job_choice[id]==152)then
call JPX_NineSetAbility(u,'A4J4',1)
endif
set u=null
endfunction

function JPX_NineProgress takes integer id,integer kind returns nothing
if(kind==0 and JPX_nine_push[id]<100)then
set JPX_nine_push[id]=JPX_nine_push[id]+1
call JPX_NineMessage(id,"100 个俯卧撑",100-JPX_nine_push[id])
elseif(kind==1 and JPX_nine_sit[id]<100)then
set JPX_nine_sit[id]=JPX_nine_sit[id]+1
call JPX_NineMessage(id,"100 个仰卧起坐",100-JPX_nine_sit[id])
elseif(kind==2 and JPX_nine_squat[id]<100)then
set JPX_nine_squat[id]=JPX_nine_squat[id]+1
call JPX_NineMessage(id,"100 个深蹲",100-JPX_nine_squat[id])
elseif(kind==3 and JPX_nine_run[id]<100)then
set JPX_nine_run[id]=JPX_nine_run[id]+1
call JPX_NineMessage(id,"跑步十公里",100-JPX_nine_run[id])
endif
if(kind==0)then
call JPX_NineTrainingBits(tkz_000[id],JPX_nine_push[id],0)
elseif(kind==1)then
call JPX_NineTrainingBits(tkz_000[id],JPX_nine_sit[id],1)
elseif(kind==2)then
call JPX_NineTrainingBits(tkz_000[id],JPX_nine_squat[id],2)
else
call JPX_NineTrainingBits(tkz_000[id],JPX_nine_run[id],3)
endif
endfunction

function JPX_NineAttack takes nothing returns nothing
local unit u=GetAttacker()
local integer id=GetPlayerId(GetOwningPlayer(u))
if(id>=0 and id<7 and JPX_job_choice[id]==147 and u==tkz_000[id] and JPX_nine_push[id]<100)then
set JPX_nine_attackCount[id]=JPX_nine_attackCount[id]+1
if(JPX_nine_attackCount[id]>=10)then
set JPX_nine_attackCount[id]=0
call JPX_NineProgress(id,0)
endif
endif
set u=null
endfunction

function JPX_NineHurt takes nothing returns nothing
local unit u=GetTriggerUnit()
local integer id=GetPlayerId(GetOwningPlayer(u))
if(id>=0 and id<7 and JPX_job_choice[id]==147 and u==tkz_000[id] and GetEventDamage()>0 and JPX_nine_sit[id]<100)then
set JPX_nine_hurtCount[id]=JPX_nine_hurtCount[id]+1
if(JPX_nine_hurtCount[id]>=5)then
set JPX_nine_hurtCount[id]=0
call JPX_NineProgress(id,1)
endif
endif
set u=null
endfunction

function JPX_NineToggle takes unit u returns nothing
local integer id=GetPlayerId(GetOwningPlayer(u))
if(id>=0 and id<7 and JPX_job_choice[id]==147 and u==tkz_000[id] and JPX_nine_squat[id]<100)then
set JPX_nine_switchCount[id]=JPX_nine_switchCount[id]+1
if(JPX_nine_switchCount[id]>=5)then
set JPX_nine_switchCount[id]=0
call JPX_NineProgress(id,2)
endif
endif
set u=null
endfunction

function JPX_NineStunEnd takes nothing returns nothing
local timer t=GetExpiredTimer()
local unit u=LoadUnitHandle(JPX_nine_hash,GetHandleId(t),0)
if(u!=null and GetUnitTypeId(u)!=0)then
call PauseUnit(u,false)
endif
call FlushChildHashtable(JPX_nine_hash,GetHandleId(t))
call DestroyTimer(t)
set t=null
set u=null
endfunction

function JPX_NineWaltzEnd takes nothing returns nothing
local timer t=GetExpiredTimer()
local integer id=LoadInteger(JPX_nine_hash,GetHandleId(t),0)
local unit u=LoadUnitHandle(JPX_nine_hash,GetHandleId(t),1)
if(u!=null and GetUnitTypeId(u)!=0)then
call SetUnitInvulnerable(u,JPX_nine_waltzInvul[id])
call SetUnitMoveSpeed(u,JPX_nine_waltzSpeed[id])
endif
call FlushChildHashtable(JPX_nine_hash,GetHandleId(t))
call DestroyTimer(t)
set t=null
set u=null
endfunction

function JPX_NineSpell takes nothing returns nothing
local integer aid=GetSpellAbilityId()
local unit caster=GetTriggerUnit()
local integer id=GetPlayerId(GetOwningPlayer(caster))
local item it=null
local integer gain=0
local unit u=null
local group g=null
local real x=GetSpellTargetX()
local real y=GetSpellTargetY()
local timer t=null
if(id<0 or id>=7 or caster!=tkz_000[id])then
set caster=null
return
endif
if(aid=='A4J1' and JPX_job_choice[id]==148)then
set it=UnitItemInSlot(caster,0)
if(it==null or GetWidgetLife(caster)<=50)then
call DisplayTextToPlayer(Player(id),0,0,"烙印需要第一格物品与超过 50 点生命。")
else
set gain=JPX_NineItemAttack(GetItemTypeId(it))
if(gain>3000-JPX_nine_brand[id])then
set gain=3000-JPX_nine_brand[id]
endif
call SetWidgetLife(caster,GetWidgetLife(caster)-50)
call RemoveItem(it)
set JPX_nine_brand[id]=JPX_nine_brand[id]+gain
call JPX_NineApply(id)
endif
elseif(aid=='A4J2' and JPX_job_choice[id]==149)then
set g=CreateGroup()
call GroupEnumUnitsInRange(g,x,y,30,null)
loop
set u=FirstOfGroup(g)
exitwhen u==null
call GroupRemoveUnit(g,u)
if(IsUnitEnemy(u,Player(id)) and GetWidgetLife(u)>0 and GetWidgetLife(u)<300)then
call SetUnitPosition(u,GetUnitX(caster),GetUnitY(caster))
exitwhen true
endif
endloop
if(u==null)then
call SetUnitPosition(caster,x,y)
endif
call DestroyGroup(g)
elseif(aid=='A4J3' and JPX_job_choice[id]==149)then
set g=CreateGroup()
call GroupEnumUnitsInRange(g,x,y,200,null)
loop
set u=FirstOfGroup(g)
exitwhen u==null
call GroupRemoveUnit(g,u)
if(IsUnitEnemy(u,Player(id)) and GetWidgetLife(u)>0)then
call UnitDamageTarget(caster,u,500,true,false,ATTACK_TYPE_NORMAL,DAMAGE_TYPE_MAGIC,WEAPON_TYPE_WHOKNOWS)
call PauseUnit(u,true)
set t=CreateTimer()
call SaveUnitHandle(JPX_nine_hash,GetHandleId(t),0,u)
call TimerStart(t,2,false,function JPX_NineStunEnd)
endif
endloop
call DestroyGroup(g)
elseif(aid=='A4J4' and JPX_job_choice[id]==152)then
set JPX_nine_waltzInvul[id]=GetUnitAbilityLevel(caster,'Avul')>0
set JPX_nine_waltzSpeed[id]=GetUnitMoveSpeed(caster)
call SetUnitInvulnerable(caster,true)
call SetUnitMoveSpeed(caster,522)
set t=CreateTimer()
call SaveInteger(JPX_nine_hash,GetHandleId(t),0,id)
call SaveUnitHandle(JPX_nine_hash,GetHandleId(t),1,caster)
call TimerStart(t,20,false,function JPX_NineWaltzEnd)
endif
set caster=null
set it=null
set u=null
set g=null
set t=null
endfunction

function JPX_NineTechId takes integer n returns integer
if(n==0)then
return 'R01Y'
elseif(n==1)then
return 'R01X'
elseif(n==2)then
return 'R01L'
elseif(n==3)then
return 'R01U'
elseif(n==4)then
return 'R01M'
elseif(n==5)then
return 'R02N'
elseif(n==6)then
return 'R1LF'
endif
return 'R3TC'
endfunction

function JPX_NineUnlock takes integer id returns nothing
local integer n=0
local integer selected=-1
local integer available=0
local integer mask=JPX_nine_techMask[id]
local integer tech=0
local integer pow=1
loop
exitwhen n>=8
if(ModuloInteger(mask/pow,2)==0 and GetPlayerTechCountSimple(JPX_NineTechId(n),Player(id))==0)then
set available=available+1
if(GetRandomInt(1,available)==1)then
set selected=n
endif
endif
set pow=pow*2
set n=n+1
endloop
if(selected<0)then
return
endif
set tech=JPX_NineTechId(selected)
set pow=1
set n=0
loop
exitwhen n>=selected
set pow=pow*2
set n=n+1
endloop
set JPX_nine_techMask[id]=mask+pow
call SetPlayerTechResearchedSwap(tech,1,Player(id))
if(tech=='R02N')then
call JPX_DojoMagicImmune(tkz_000[id],true)
elseif(tech=='R1LF')then
call tkz_long_fist_player(Player(id))
endif
call DisplayTextToPlayer(Player(id),0,0,"基本功突破：解锁一项武馆第二页科技。")
endfunction

function JPX_NineDamage takes nothing returns nothing
local unit target=GetTriggerUnit()
local unit source=GetEventDamageSource()
local integer id=0
local real hp=0
local real bonus=0
if(JPX_nine_extraDamage or source==null or target==null or GetEventDamage()<=0)then
return
endif
set id=GetPlayerId(GetOwningPlayer(target))
if(id<7 or id>11 or IsUnitType(target,UNIT_TYPE_STRUCTURE) or not IsUnitEnemy(target,GetOwningPlayer(source)))then
return
endif
if(UnitHasItemOfTypeBJ(source,'I4J0')==false)then
return
endif
set hp=GetUnitState(target,UNIT_STATE_MAX_LIFE)
if(hp>20000)then
set hp=20000
endif
set bonus=GetEventDamage()*hp/20000
if(bonus>0)then
set JPX_nine_extraDamage=true
call UnitDamageTarget(source,target,bonus,true,false,ATTACK_TYPE_NORMAL,DAMAGE_TYPE_UNIVERSAL,WEAPON_TYPE_WHOKNOWS)
set JPX_nine_extraDamage=false
endif
set target=null
set source=null
endfunction

function JPX_NineTrack takes nothing returns nothing
local unit u=GetEnumUnit()
local integer key=GetHandleId(u)
if(not HaveSavedBoolean(JPX_nine_hash,key,9))then
call SaveBoolean(JPX_nine_hash,key,9,true)
call TriggerRegisterUnitEvent(JPX_nine_damageTrigger,u,EVENT_UNIT_DAMAGED)
endif
set u=null
endfunction

function JPX_NineTick takes nothing returns nothing
local integer id=0
local unit u=null
local real dx=0
local real dy=0
local real distance=0
local group g=CreateGroup()
set JPX_nine_tickCount=JPX_nine_tickCount+1
if(JPX_nine_tickCount>=4)then
set JPX_nine_tickCount=0
if(JPX_nine_giantActive)then
call GroupEnumUnitsInRect(g,bj_mapInitialPlayableArea,null)
call ForGroup(g,function JPX_NineTrack)
endif
endif
call DestroyGroup(g)
loop
exitwhen id>=7
set u=tkz_000[id]
if(u!=null and GetUnitTypeId(u)!=0)then
if(JPX_nine_lastUnit[id]!=u)then
set JPX_nine_lastUnit[id]=u
call TriggerRegisterUnitEvent(JPX_nine_hurtTrigger,u,EVENT_UNIT_DAMAGED)
call JPX_NineApply(id)
set JPX_nine_lastX[id]=GetUnitX(u)
set JPX_nine_lastY[id]=GetUnitY(u)
endif
if(JPX_job_choice[id]==147)then
set dx=GetUnitX(u)-JPX_nine_lastX[id]
set dy=GetUnitY(u)-JPX_nine_lastY[id]
set distance=SquareRoot(dx*dx+dy*dy)
if(udg_Running[id+1] and distance<750 and JPX_nine_run[id]<100)then
set JPX_nine_distance[id]=JPX_nine_distance[id]+distance
if(JPX_nine_distance[id]>=3000)then
set JPX_nine_distance[id]=JPX_nine_distance[id]-3000
call JPX_NineProgress(id,3)
endif
endif
set JPX_nine_lastX[id]=GetUnitX(u)
set JPX_nine_lastY[id]=GetUnitY(u)
elseif(JPX_job_choice[id]==151)then
loop
exitwhen udg_DinoKills[id+1]<(JPX_nine_basic[id]+1)*10
set JPX_nine_basic[id]=JPX_nine_basic[id]+1
if(JPX_nine_basic[id]<65536)then
call JPX_NineApply(id)
endif
call JPX_NineUnlock(id)
endloop
endif
endif
set id=id+1
endloop
set u=null
set g=null
endfunction

function JPX_NineInit takes nothing returns nothing
local integer id=0
local trigger t=null
if(JPX_nine_hash!=null)then
return
endif
set JPX_nine_hash=InitHashtable()
set JPX_nine_damageTrigger=CreateTrigger()
call TriggerAddAction(JPX_nine_damageTrigger,function JPX_NineDamage)
set JPX_nine_hurtTrigger=CreateTrigger()
call TriggerAddAction(JPX_nine_hurtTrigger,function JPX_NineHurt)
set t=CreateTrigger()
call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_ATTACKED)
call TriggerAddAction(t,function JPX_NineAttack)
set t=CreateTrigger()
set id=0
loop
exitwhen id>=7
call TriggerRegisterPlayerUnitEvent(t,Player(id),EVENT_PLAYER_UNIT_SPELL_EFFECT,null)
set id=id+1
endloop
call TriggerAddAction(t,function JPX_NineSpell)
call TimerStart(CreateTimer(),0.25,true,function JPX_NineTick)
set t=null
endfunction
