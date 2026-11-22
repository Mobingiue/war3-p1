const assert=require('assert/strict');
module.exports=function(s){
 const edit=(name,fn)=>{const old=s.match(new RegExp('^function '+name+' takes[\\s\\S]*?^endfunction','m'))?.[0];assert(old,name);const next=fn(old);assert.notEqual(next,old,name);s=s.replace(old,next);};
 const once=(a,b)=>{assert.equal(s.split(a).length,2,a.slice(0,90));s=s.replace(a,b);};
 // Create a reward first. The transaction helper charges only after successful creation.
 edit('JPX_GiveRandomSupply',f=>{assert.equal((f.match(/UnitAddItemByIdSwapped/g)||[]).length,33);return f.replace('returns nothing','returns item').replace('    local integer r=GetRandomInt(1,33)','    local integer r=GetRandomInt(1,33)\n    local integer id=0').replace(/call UnitAddItemByIdSwapped\('(....)',u\)/g,"set id='$1'").replace('endfunction',"return CreateItem(id,GetUnitX(u),GetUnitY(u))\nendfunction");});
 const supply=`function JPX_TryRandomSupply takes unit u,item ticket returns boolean
local player p
local integer pid
local item reward
if u==null or ticket==null or GetItemTypeId(ticket)!='I0AA' then
return false
endif
if GetItemUserData(ticket)==731122 then
return false
endif
set p=GetOwningPlayer(u)
set pid=GetConvertedPlayerId(p)
if pid<1 or pid>12 then
set p=null
return false
endif
if udg_QPP_AllPlayer[pid]<100 then
call DisplayTextToPlayer(p,0,0,"积分不足：兑换随机物资需要100积分。")
set p=null
return false
endif
set reward=JPX_GiveRandomSupply(u)
if reward==null then
call DisplayTextToPlayer(p,0,0,"奖励创建失败，未扣除积分。")
set p=null
return false
endif
call SetItemUserData(ticket,731122)
set udg_QPP_AllPlayer[pid]=udg_QPP_AllPlayer[pid]-100
call RemoveItem(ticket)
call MultiboardSetItemValueBJ(tkz_JurassicPark_mb,3,pid+1,I2S(udg_QPP_AllPlayer[pid]))
if not UnitAddItem(u,reward) then
call SetItemPosition(reward,GetUnitX(u),GetUnitY(u))
call DisplayTextToPlayer(p,0,0,"兑换成功！背包已满，奖励已放在脚边。")
else
call DisplayTextToPlayer(p,0,0,"兑换成功！")
endif
set reward=null
set p=null
return true
endfunction
`;
 once('function JPX_DOnItemUse takes',supply+'function JPX_DOnItemUse takes');
 edit('JPX_DOnItemUse',f=>{const start=f.indexOf("elseif(jpx_iid=='I0AA')then"),end=f.indexOf('\nset it=null',start);assert(start>0&&end>start);return f.slice(0,start)+"elseif(jpx_iid=='I0AA')then\ncall JPX_TryRandomSupply(u,it)\nendif"+f.slice(end);});
 edit('Trig_S61_Actions',f=>{const start=f.indexOf("if(GetItemTypeId(GetSoldItem())=='I0AA')then"),end=f.indexOf('\ncall RemoveItem(GetSoldItem())',start);assert(start>0&&end>start);return f.slice(0,start)+"if(GetItemTypeId(GetSoldItem())=='I0AA')then\ncall JPX_TryRandomSupply(GetBuyingUnit(),GetSoldItem())\nendif"+f.slice(end);});
 // Keep the profession marker/initial bonus, move growth from obsolete cast IDs to successful food settlement.
 edit('JPX_DOnCast',f=>{const start=f.indexOf('//食人族吞尸：攻击叠加'),end=f.indexOf('//饥荒吃树',start);assert(start>0&&end>start);return f.slice(0,start)+f.slice(end);});
 const food=`function tkz_cannibal_meat_attack takes unit u returns nothing
local item bonus=null
if u==null or GetUnitTypeId(u)==0 or not IsUnitAliveBJ(u) or GetUnitAbilityLevel(u,'A0J0')==0 then
return
endif
set bonus=CreateItem('I1CM',GetUnitX(u),GetUnitY(u))
if bonus!=null then
call UnitAddItem(u,bonus)
if GetItemTypeId(bonus)!=0 then
call RemoveItem(bonus)
endif
endif
set bonus=null
endfunction
`;
 once('function tkz_forage_meat_settle_ex takes',food+'function tkz_forage_meat_settle_ex takes');
 edit('tkz_forage_meat_settle_ex',f=>f.replace('call tkz_mlife_add(tkz_u,25)','call tkz_mlife_add(tkz_u,25)\ncall tkz_cannibal_meat_attack(tkz_u)'));
 once('吞食尸体能让你变得更加强壮，但你无法研究人类基因工程','每次成功吃肉永久增加1点攻击力，保留原有回血和成长效果；你无法研究人类基因工程');
 // Adev is a native physical spell: target validation must be explicit before its effect.
 const guard=`function tkz_devour_magic_guard takes nothing returns nothing
local unit caster=GetTriggerUnit()
local unit target=GetSpellTargetUnit()
if GetSpellAbilityId()=='A1A8' and target!=null and IsUnitType(target,UNIT_TYPE_MAGIC_IMMUNE) then
call IssueImmediateOrder(caster,"stop")
call DisplayTextToPlayer(GetOwningPlayer(caster),0,0,"无法吞噬魔法免疫单位。")
endif
set caster=null
set target=null
endfunction
`;
 once('function JPX_Start takes',guard+'function JPX_Start takes');
 edit('JPX_Start',f=>f.replace('    local trigger tkz_video_t','    local trigger devourGuard\n    local trigger tkz_video_t').replace('    set JPX_Enabled=true',`    set JPX_Enabled=true
    set devourGuard=CreateTrigger()
    call TriggerRegisterAnyUnitEventBJ(devourGuard,EVENT_PLAYER_UNIT_SPELL_CHANNEL)
    call TriggerRegisterAnyUnitEventBJ(devourGuard,EVENT_PLAYER_UNIT_SPELL_CAST)
    call TriggerAddAction(devourGuard,function tkz_devour_magic_guard)
    set devourGuard=null`));
 edit('JPX_Devour',f=>f.replace('if IsUnitAliveBJ(u) and (not IsUnitHidden(u))','if IsUnitAliveBJ(u) and (not IsUnitType(u,UNIT_TYPE_MAGIC_IMMUNE)) and (not IsUnitHidden(u))'));
 return s;
};
