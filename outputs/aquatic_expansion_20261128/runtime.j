function tkz_aqStackFamily takes integer id returns integer
if id=='IGEN' then
return 2
endif
if id=='I001' or id=='I01S' or id=='I2N0' or id=='I2N1' then
return 1
endif
return 0
endfunction

function tkz_aqStackTick takes nothing returns nothing
local timer t=GetExpiredTimer()
local unit u=LoadUnitHandle(tkz_aqHash,GetHandleId(t),0)
local item net=null
local item gene=null
local item it=null
local item keep=null
local integer i=0
local integer kind
local integer a
local integer b
call FlushChildHashtable(tkz_aqHash,GetHandleId(t))
call DestroyTimer(t)
if u!=null and GetUnitTypeId(u)!=0 and not tkz_net_refreshing then
loop
exitwhen i>=6
set it=UnitItemInSlot(u,i)
set kind=tkz_aqStackFamily(GetItemTypeId(it))
set keep=null
if kind==1 then
if net==null then
set net=it
else
set keep=net
endif
elseif kind==2 then
if gene==null then
set gene=it
else
set keep=gene
endif
endif
if keep!=null and keep!=it then
set a=GetItemCharges(keep)
set b=GetItemCharges(it)
if a>0 and b>0 and a<=1000000000-b then
call SetItemCharges(keep,a+b)
call RemoveItem(it)
endif
endif
set i=i+1
endloop
endif
set u=null
set t=null
set it=null
set keep=null
set net=null
set gene=null
endfunction

function tkz_aqStackPickup takes nothing returns nothing
local timer t
if tkz_net_refreshing or tkz_aqStackFamily(GetItemTypeId(GetManipulatedItem()))==0 then
return
endif
set t=CreateTimer()
call SaveUnitHandle(tkz_aqHash,GetHandleId(t),0,GetTriggerUnit())
call TimerStart(t,0.03,false,function tkz_aqStackTick)
set t=null
endfunction

function tkz_aqNestIndex takes unit u returns integer
local integer i=0
loop
exitwhen i>=3
if tkz_aqNest[i]==u and u!=null then
return i
endif
set i=i+1
endloop
return -1
endfunction

function tkz_aqNestRelease takes integer index,boolean attacked,unit enemy returns nothing
local integer count
local integer i=0
local integer attempt
local integer id=tkz_aqNestType(udg_VelcoType)
local real angle
local real radius
local real now=TimerGetElapsed(krm_gametimer)
local unit u=null
if index<0 or index>=3 or JPX_GameEnded then
return
endif
if not IsUnitAliveBJ(tkz_aqNest[index]) or tkz_aqNestReserve[index]<=0 or id==0 then
return
endif
if attacked then
if now<tkz_aqNestCombatReady then
return
endif
set tkz_aqNestCombatReady=now+10.0
set count=JPX_ScaleSpawn(GetRandomInt(1,3)+udg_ExtraVelco,25)
else
if now<tkz_aqNestReady[index] then
return
endif
set tkz_aqNestReady[index]=now+11.0
set count=GetRandomInt(1,3)
endif
set count=IMinBJ(count,tkz_aqNestReserve[index])
loop
exitwhen i>=count
set u=null
set attempt=0
loop
exitwhen attempt>=16 or u!=null
set angle=GetRandomReal(0.0,6.283185)
set radius=GetRandomReal(144.0,288.0)
set u=tkz_SpawnAt(Player(10),id,GetUnitX(tkz_aqNest[index])+radius*Cos(angle),GetUnitY(tkz_aqNest[index])+radius*Sin(angle),GetRandomReal(0.0,360.0),true,true,0)
set attempt=attempt+1
endloop
if u!=null then
set tkz_aqNestReserve[index]=tkz_aqNestReserve[index]-1
if attacked then
call JPX_SetDinoAcquireRange(u,750.0)
else
call JPX_SetDinoAcquireRange(u,500.0)
endif
if enemy!=null and IsUnitAliveBJ(enemy) then
call IssueTargetOrder(u,"attack",enemy)
endif
endif
set i=i+1
endloop
set u=null
endfunction

function tkz_aqNestNear takes nothing returns nothing
local integer index=LoadInteger(tkz_aqHash,GetHandleId(GetTriggeringTrigger()),1)
local unit u=GetTriggerUnit()
if u!=null and IsUnitAliveBJ(u) and IsUnitEnemy(u,Player(9)) and not IsUnitType(u,UNIT_TYPE_STRUCTURE) then
call tkz_aqNestRelease(index,false,u)
endif
set u=null
endfunction

function tkz_aqNestDamaged takes nothing returns nothing
local unit u=GetEventDamageSource()
if GetEventDamage()>0.0 and u!=null and IsUnitEnemy(u,Player(9)) then
call tkz_aqNestRelease(tkz_aqNestIndex(GetTriggerUnit()),true,u)
endif
set u=null
endfunction

function tkz_aqSharkUpdate takes unit u,real now returns nothing
local integer id
local integer i=0
local integer pid=GetPlayerId(GetOwningPlayer(u))
local integer attempt=0
local unit target=null
local unit candidate=null
local unit fresh=null
local real best=1000000000000.0
local real d
local real angle
local real radius
local real x
local real y
if now<900.0 or tkz_aqConverted>=2 or pid<7 or pid>10 or not IsUnitAliveBJ(u) or IsUnitIllusion(u) then
return
endif
set id=tkz_aqRexType(JPX_TID(GetUnitTypeId(u)))
if id==0 or not JPX_HormHiddenFromTeam(GetUnitX(u),GetUnitY(u)) then
return
endif
loop
exitwhen i>6
set candidate=tkz_000[i]
if GetPlayerSlotState(Player(i))==PLAYER_SLOT_STATE_PLAYING and Player(i)!=udg_Dinosaurs_Player and candidate!=null and IsUnitAliveBJ(candidate) then
set d=(GetUnitX(candidate)-GetUnitX(u))*(GetUnitX(candidate)-GetUnitX(u))+(GetUnitY(candidate)-GetUnitY(u))*(GetUnitY(candidate)-GetUnitY(u))
if d<best then
set best=d
set target=candidate
endif
endif
set i=i+1
endloop
if target!=null then
loop
exitwhen attempt>=24 or fresh!=null
set angle=GetRandomReal(0.0,6.283185)
set radius=GetRandomReal(900.0,1800.0)
set x=GetUnitX(target)+radius*Cos(angle)
set y=GetUnitY(target)+radius*Sin(angle)
// Put land replacements on connected, hidden, genuinely dry land.
if IsTerrainPathable(x,y,PATHING_TYPE_FLOATABILITY) then
set fresh=tkz_SpawnAt(GetOwningPlayer(u),id,x,y,GetRandomReal(0.0,360.0),true,false,2)
endif
set attempt=attempt+1
endloop
if fresh!=null then
call SetUnitState(fresh,UNIT_STATE_LIFE,GetUnitState(fresh,UNIT_STATE_MAX_LIFE)*GetUnitState(u,UNIT_STATE_LIFE)/RMaxBJ(1.0,GetUnitState(u,UNIT_STATE_MAX_LIFE)))
call IssuePointOrder(fresh,"attack",GetUnitX(target),GetUnitY(target))
call RemoveUnit(u)
set tkz_aqConverted=tkz_aqConverted+1
endif
endif
set target=null
set candidate=null
set fresh=null
endfunction

function tkz_aqTick takes nothing returns nothing
local integer i=tkz_aqCursor
local integer j
local integer id
local integer attempt
local real now=TimerGetElapsed(krm_gametimer)
local real angle
local unit u=null
local trigger t=null
if JPX_GameEnded then
call PauseTimer(tkz_aqTimer)
return
endif
if udg_DifLevel<=0 then
return
endif
if not IsUnitAliveBJ(tkz_aqAnimal[i]) then
if tkz_aqAnimalReady[i]==0.0 then
set tkz_aqAnimalReady[i]=now+180.0
endif
if tkz_aqAnimal[i]==null or now>=tkz_aqAnimalReady[i] then
set u=tkz_SpawnAt(Player(PLAYER_NEUTRAL_PASSIVE),'nsea',tkz_aqAnimalX[i],tkz_aqAnimalY[i],GetRandomReal(0.0,360.0),true,true,0)
if u!=null then
set tkz_aqAnimal[i]=u
set tkz_aqAnimalReady[i]=0.0
// Keep the 40 food-source animals at their fixed shallow-water points.
call PauseUnit(u,true)
endif
endif
endif
set tkz_aqCursor=ModuloInteger(i+1,40)
set i=ModuloInteger(i,3)
if tkz_aqNest[i]==null then
set u=tkz_SpawnAt(Player(9),'aqN0',tkz_aqNestX[i],tkz_aqNestY[i],270.0,true,true,0)
if u!=null then
set tkz_aqNest[i]=u
set tkz_aqNestReserve[i]=10+udg_DifLevel*2+GetRandomInt(1,5)
set t=CreateTrigger()
call SaveInteger(tkz_aqHash,GetHandleId(t),1,i)
call TriggerRegisterUnitInRange(t,u,500.0,null)
call TriggerAddAction(t,function tkz_aqNestNear)
set t=CreateTrigger()
call TriggerRegisterUnitEvent(t,u,EVENT_UNIT_DAMAGED)
call TriggerAddAction(t,function tkz_aqNestDamaged)
endif
elseif IsUnitAliveBJ(tkz_aqNest[i]) and now>=200.0 and not tkz_aqNestScout[i] then
set attempt=0
set u=null
loop
exitwhen attempt>=12 or u!=null
set angle=GetRandomReal(0.0,6.283185)
set u=tkz_SpawnAt(Player(9),'aqS0',tkz_aqNestX[i]+224.0*Cos(angle),tkz_aqNestY[i]+224.0*Sin(angle),270.0,true,true,0)
set attempt=attempt+1
endloop
set tkz_aqNestScout[i]=u!=null
endif
set j=ModuloInteger(tkz_aqCursor,12)
if not IsUnitAliveBJ(tkz_aqLife[j]) and now>=tkz_aqLifeReady[j] then
set id='aqL0'
if ModuloInteger(j,2)==1 then
set id='ow4A'
endif
set u=tkz_SpawnAt(Player(9),id,tkz_aqLifeX[j],tkz_aqLifeY[j],GetRandomReal(0.0,360.0),true,true,0)
if u!=null then
set tkz_aqLife[j]=u
set tkz_aqLifeReady[j]=now+300.0
endif
endif
set u=null
set t=null
endfunction

function tkz_aqInit takes nothing returns nothing
local trigger t=CreateTrigger()
set tkz_aqHash=InitHashtable()
@POINTS@
@META@
call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_PICKUP_ITEM)
call TriggerAddAction(t,function tkz_aqStackPickup)
set t=CreateTrigger()
call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_ATTACKED)
call TriggerAddAction(t,function tkz_aqPlesioAttacked)
set t=CreateTrigger()
call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_DEATH)
call TriggerAddAction(t,function tkz_aqPlesioDeath)
set tkz_aqTimer=CreateTimer()
call TimerStart(tkz_aqTimer,0.5,true,function tkz_aqTick)
set t=null
endfunction
