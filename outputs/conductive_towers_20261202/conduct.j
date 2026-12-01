// A4CD: the initial weapon hit plus two distinct chain-lightning targets.
function JPX_ConductNext takes unit source,unit from,unit first,unit second returns nothing
local group nearby=CreateGroup()
local unit candidate
local real dx
local real dy
local real distance
local real limit=250000.
set JPX_ConductPicked=null
call GroupEnumUnitsInRange(nearby,GetUnitX(from),GetUnitY(from),500.,null)
loop
set candidate=FirstOfGroup(nearby)
exitwhen candidate==null
call GroupRemoveUnit(nearby,candidate)
if candidate!=first and candidate!=second and UnitAlive(candidate) and IsUnitEnemy(candidate,GetOwningPlayer(source)) and not IsUnitType(candidate,UNIT_TYPE_STRUCTURE) and not IsUnitHidden(candidate) and not IsUnitLoaded(candidate) and GetUnitAbilityLevel(candidate,'Aloc')==0 and IsUnitVisible(candidate,GetOwningPlayer(source)) then
set dx=GetUnitX(candidate)-GetUnitX(from)
set dy=GetUnitY(candidate)-GetUnitY(from)
set distance=dx*dx+dy*dy
if distance<limit then
set limit=distance
set JPX_ConductPicked=candidate
endif
endif
endloop
call DestroyGroup(nearby)
set nearby=null
set candidate=null
endfunction
function JPX_ConductExpire takes nothing returns nothing
local timer t=GetExpiredTimer()
local integer id=GetHandleId(t)
local lightning first=LoadLightningHandle(JPX_ConductHash,id,0)
local lightning second=LoadLightningHandle(JPX_ConductHash,id,1)
if first!=null then
call DestroyLightning(first)
endif
if second!=null then
call DestroyLightning(second)
endif
call FlushChildHashtable(JPX_ConductHash,id)
call DestroyTimer(t)
set first=null
set second=null
set t=null
endfunction
function JPX_ConductOnDamage takes unit source,unit primary,real damage returns nothing
local unit second
local unit third
local lightning firstBolt=null
local lightning secondBolt=null
local timer t
local integer id
local real now
if JPX_ConductBusy or JPX_ConductHash==null or source==null or primary==null or damage<=0. or GetUnitAbilityLevel(source,'A4CD')==0 then
return
endif
set id=GetHandleId(source)
set now=TimerGetElapsed(krm_gametimer)
if HaveSavedReal(JPX_ConductHash,0,id) and now-LoadReal(JPX_ConductHash,0,id)<0.10 then
return
endif
call SaveReal(JPX_ConductHash,0,id,now)
call JPX_ConductNext(source,primary,primary,null)
set second=JPX_ConductPicked
set JPX_ConductPicked=null
if second==null then
return
endif
set JPX_ConductBusy=true
set firstBolt=AddLightning("CLPB",true,GetUnitX(primary),GetUnitY(primary),GetUnitX(second),GetUnitY(second))
call UnitDamageTarget(source,second,damage*0.50,false,false,ATTACK_TYPE_MAGIC,DAMAGE_TYPE_LIGHTNING,WEAPON_TYPE_WHOKNOWS)
call JPX_ConductNext(source,second,primary,second)
set third=JPX_ConductPicked
set JPX_ConductPicked=null
if third!=null then
set secondBolt=AddLightning("CLPB",true,GetUnitX(second),GetUnitY(second),GetUnitX(third),GetUnitY(third))
call UnitDamageTarget(source,third,damage*0.25,false,false,ATTACK_TYPE_MAGIC,DAMAGE_TYPE_LIGHTNING,WEAPON_TYPE_WHOKNOWS)
endif
set JPX_ConductBusy=false
set t=CreateTimer()
if firstBolt!=null then
call SaveLightningHandle(JPX_ConductHash,GetHandleId(t),0,firstBolt)
endif
if secondBolt!=null then
call SaveLightningHandle(JPX_ConductHash,GetHandleId(t),1,secondBolt)
endif
call TimerStart(t,0.30,false,function JPX_ConductExpire)
set second=null
set third=null
set firstBolt=null
set secondBolt=null
set t=null
endfunction
