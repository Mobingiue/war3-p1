const assert=require('assert/strict');
module.exports=function(s){
 const helper=`function JPX_WushengPeriodicHorn takes nothing returns nothing
local group g=null
local rect bounds=null
if not JPX_Wusheng or JPX_GameEnded then
return
endif
set tkz_w_horn_n=0
set tkz_w_horn_pick=null
set g=CreateGroup()
set bounds=GetWorldBounds()
call GroupEnumUnitsInRect(g,bounds,null)
call RemoveRect(bounds)
call ForGroup(g,function tkz_wave5_horn_enum)
call DestroyGroup(g)
if tkz_w_horn_pick!=null then
call DisplayTimedTextToForce(GetPlayersAll(),8.0,"|cffff6600【无生】15分钟号角已自动吹响，野龙将进攻标记的帐篷！|r")
call tkz_horn_cast(tkz_w_horn_pick)
endif
set tkz_w_horn_pick=null
set g=null
set bounds=null
endfunction
`;
 const header='function InitTrig_tkz_wave5min takes nothing returns nothing\n';assert.equal(s.split(header).length,2);
 s=s.replace(header,helper+header+'local trigger horn=null\n');
 const ending='call TriggerAddAction(tkz_wave5_trg,function Trig_tkz_wave5min_Actions)\nendfunction';assert.equal(s.split(ending).length,2);
 s=s.replace(ending,`call TriggerAddAction(tkz_wave5_trg,function Trig_tkz_wave5min_Actions)
set horn=CreateTrigger()
call TriggerRegisterTimerEventPeriodic(horn,900.0)
call TriggerAddAction(horn,function JPX_WushengPeriodicHorn)
set horn=null
endfunction`);
 const old='沿用恶梦设定并强制无限制时间。清完全部终局Boss后随机开启一个原有胜利任务';
 assert.equal(s.split(old).length,2);
 s=s.replace(old,'沿用恶梦设定并强制无限制时间，每15分钟额外自动吹响一次号角（需要有存活的玩家帐篷）。清完全部终局Boss后随机开启一个原有胜利任务');
 return s;
};
