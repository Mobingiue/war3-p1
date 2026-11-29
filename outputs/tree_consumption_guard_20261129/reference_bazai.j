function tkz_v51_issue_target_order takes unit u,string order,widget target returns boolean
if not tkz_v51_unit_alive(u) or target==null or GetWidgetLife(target)<=0.405 then
return false
endif
return IssueTargetOrder(u,order,target)
endfunction

function Trig_EatTree_Actions takes nothing returns nothing
local unit tkz_unit=GetTriggerUnit()
local integer tkz_z15=GetUnitTypeId(tkz_unit)
local integer krm_z15=GetSpellAbilityId()
local integer tkz_destructable_id=LoadInteger(tkz_Jurassic_Park,17,GetHandleId(tkz_unit))
local integer tkz_roll=0
local item it=null
if(tkz_bug_tree==false)then
if(LoadBoolean(tkz_Jurassic_Park,15,GetHandleId(tkz_unit))!=true)or(tkz_destructable_id==0)or(LoadBoolean(tkz_Jurassic_Park,16,tkz_destructable_id)!=true)then
call DisplayTimedTextToPlayer(GetOwningPlayer(tkz_unit),0,0,10.,"此版本禁止卡树! 如想卡树请要求场主输入-bt")
call IssueImmediateOrder(tkz_unit,"stop")
set tkz_unit=null
return
endif
call SaveBoolean(tkz_Jurassic_Park,15,GetHandleId(tkz_unit),false)
endif
call SaveBoolean(tkz_Jurassic_Park,16,tkz_destructable_id,true)
call AddSpecialEffectTargetUnitBJ("chest",tkz_unit,"Abilities\\Weapons\\IllidanMissile\\IllidanMissile.mdl")
call DestroyEffectBJ(GetLastCreatedEffectBJ())
if(UnitItemInSlotBJ(tkz_unit,1)!=null)then
call UnitRemoveItemFromSlotSwapped(1,tkz_unit)
set it=GetLastRemovedItem()
endif
call CreateTextTagUnitBJ("Yummy!",tkz_unit,0,10,100,100,100,0)
call SetTextTagPermanentBJ(GetLastCreatedTextTag(),false)
call SetTextTagLifespanBJ(GetLastCreatedTextTag(),4.00)
if(tkz_skin_id_is_base(tkz_z15,'h000'))or(tkz_z15=='hJER')or(tkz_z15=='hJRG')or(tkz_z15=='hJKR')or(tkz_z15=='hJKG')then
call UnitAddItemByIdSwapped('I06D',tkz_unit)
call UnitUseItem(tkz_unit,GetItemOfTypeFromUnitBJ(tkz_unit,'I06D'))
else
call UnitAddItemByIdSwapped('I02J',tkz_unit)
call UnitUseItem(tkz_unit,GetItemOfTypeFromUnitBJ(tkz_unit,'I02J'))
endif
if it!=null and GetItemTypeId(it)!=0 and tkz_v51_unit_alive(tkz_unit) then
call IssueTargetItemOrder(tkz_unit,"smart",it)
endif
call tkz_Dinosaur_Growingup('nsno',6,'n00O')
call tkz_Dinosaur_Growingup('n00O',12,'n00P')
call tkz_Dinosaur_Growingup('n00S',12,'n00T')
call tkz_Dinosaur_Growingup('n00T',32,'n00U')
call tkz_Dinosaur_Growingup('o04A',13,'o04B')
call tkz_Dinosaur_Growingup('o04B',18,'o04C')
call tkz_Dinosaur_Growingup('o04C',25,'o04E')
call tkz_Dinosaur_Growingup('o04E',55,'oB01')
call tkz_Dinosaur_Growingup('oZZD',3,'o00E')
call tkz_Dinosaur_Growingup('o00E',5,'o01W')
call tkz_Dinosaur_Growingup('o01W',13,'oZZA')
call tkz_Dinosaur_Growingup('oZZA',16,'oZZB')
call tkz_Dinosaur_Growingup('oZZB',20,'oZZC')
call tkz_Dinosaur_Growingup('oZZC',45,'oTGV')
call tkz_Dinosaur_Growingup('o027',4,'o00B')
call tkz_Dinosaur_Growingup('o00B',11,'o01Q')
call tkz_Dinosaur_Growingup('o01Q',13,'o026')
if(GetRandomInt(1,15)==1)then
call tkz_Dinosaur_Growingup('o026',1,'o02B')
elseif(GetRandomInt(1,120)==1)then
call tkz_Dinosaur_Growingup('o026',1,'o036')
endif
call tkz_Dinosaur_Growingup('o02B',20,'o02X')
call tkz_Dinosaur_Growingup('o02X',50,'oTRX')
call tkz_Dinosaur_Growingup('o036',70,'oFJ1')
call tkz_Dinosaur_Growingup('o02F',2,'o006')
if(tkz_z15=='o006')then
set tkz_roll=GetRandomInt(1,100)
if(tkz_roll<=25)then
call tkz_Dinosaur_Growingup('o006',1,'o02M')
elseif(tkz_roll<=27)then
call tkz_Dinosaur_Growingup('o006',1,'o03X')
endif
endif
call tkz_Dinosaur_Growingup('o02M',8,'o02N')
call tkz_Dinosaur_Growingup('o02N',12,'o02U')
call tkz_Dinosaur_Growingup('o02U',18,'o02W')
call tkz_Dinosaur_Growingup('o02W',35,'oSG1')
call tkz_Dinosaur_Growingup('o03X',60,'oRA1')
set it=null
set tkz_unit=null
endfunction

function Trig_EatTree_Actions_debug_1 takes nothing returns nothing
local destructable tkz_destructable=GetSpellTargetDestructable()
local unit tkz_unit=GetTriggerUnit()
if(GetHandleId(tkz_destructable)==0)then
call DisplayTimedTextToPlayer(GetOwningPlayer(tkz_unit),0,0,10.,"此版本禁止卡树! 如想卡树请要求场主输入-bt")
call IssueImmediateOrder(tkz_unit,"stop")
endif
call SaveBoolean(tkz_Jurassic_Park,16,GetHandleId(tkz_destructable),true)
call SaveBoolean(tkz_Jurassic_Park,15,GetHandleId(tkz_unit),true)
set tkz_destructable=null
set tkz_unit=null
endfunction

function Trig_EatTree_Actions_debug_2 takes nothing returns nothing
local destructable tkz_destructable=GetSpellTargetDestructable()
local unit tkz_unit=GetTriggerUnit()
call SaveInteger(tkz_Jurassic_Park,17,GetHandleId(tkz_unit),GetHandleId(tkz_destructable))
if(LoadBoolean(tkz_Jurassic_Park,16,GetHandleId(tkz_destructable)))or(GetHandleId(tkz_destructable)==0)then
call DisplayTimedTextToPlayer(GetOwningPlayer(tkz_unit),0,0,10.,"此版本禁止卡树! 如想卡树请要求场主输入-bt")
call IssueImmediateOrder(tkz_unit,"stop")
endif
set tkz_destructable=null
set tkz_unit=null
endfunction

function InitTrig_EatTree takes nothing returns nothing
set gg_trg_EatTree=CreateTrigger()
call TriggerRegisterAnyUnitEventBJ(gg_trg_EatTree,EVENT_PLAYER_UNIT_SPELL_FINISH)
call TriggerAddCondition(gg_trg_EatTree,Condition(function Trig_EatTree_Conditions))
call TriggerAddAction(gg_trg_EatTree,function Trig_EatTree_Actions)
call TriggerRegisterAnyUnitEventBJ(tkz_eat_tree_debug_trigger,EVENT_PLAYER_UNIT_SPELL_EFFECT)
call TriggerAddCondition(tkz_eat_tree_debug_trigger,Condition(function Trig_EatTree_Conditions))
call TriggerAddAction(tkz_eat_tree_debug_trigger,function Trig_EatTree_Actions_debug_1)
call TriggerRegisterAnyUnitEventBJ(tkz_eat_tree_debug_2_trigger,EVENT_PLAYER_UNIT_SPELL_CHANNEL)
call TriggerAddCondition(tkz_eat_tree_debug_2_trigger,Condition(function Trig_EatTree_Conditions))
call TriggerAddAction(tkz_eat_tree_debug_2_trigger,function Trig_EatTree_Actions_debug_2)
endfunction
