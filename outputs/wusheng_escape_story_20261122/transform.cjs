const assert=require('assert/strict'),routes=require('./routes.json');
module.exports=function(s){
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 function edit(n,fn){const re=new RegExp('^function '+n+' takes[\\s\\S]*?^endfunction','m'),m=s.match(re);assert(m,n);s=s.replace(re,()=>fn(m[0]));}
 function afterLocals(f,code){const a=f.split('\n');let i=1;while(i<a.length&&/^\s*local /.test(a[i]))i++;a.splice(i,0,code);return a.join('\n');}
 once('boolean JPX_Wusheng=false\n','boolean JPX_Wusheng=false\ninteger JPX_WushengStory=0\nboolean JPX_WushengStoryStarted=false\nboolean JPX_WushengStoryLaunched=false\nboolean JPX_WushengStoryEntered=false\n');
 const helpers=`function JPX_WushengFinalsClear takes nothing returns boolean
local integer i=1
if not JPX_FinalSpawned or not JPX_WushengFinalPackSpawned then
return false
endif
loop
exitwhen i>29
if JPX_BossFinal[i] and JPX_BossUnit[i]!=null and IsUnitAliveBJ(JPX_BossUnit[i]) then
return false
endif
set i=i+1
endloop
return true
endfunction
function JPX_WushengStoryWin takes integer story returns nothing
local integer i=0
if not JPX_Wusheng or not JPX_WushengStoryStarted or JPX_WushengStory!=story or JPX_GameEnded or not JPX_WushengFinalsClear() then
return
endif
set JPX_GameEnded=true
set tkz_escape_finished=true
call PauseTimer(JPX_Tick)
call PauseTimer(JPX_WindTimer)
call PauseTimer(JPX_EggTimer)
call DisableTrigger(gg_trg_WinCheck)
call DisableTrigger(tkz_EnterHelicopter_trigger)
call PauseTimer(udg_Timer5min)
loop
exitwhen i>6
if GetPlayerSlotState(Player(i))==PLAYER_SLOT_STATE_PLAYING and GetPlayerController(Player(i))==MAP_CONTROL_USER and Player(i)!=udg_Dinosaurs_Player and IsUnitAliveBJ(tkz_000[i]) then
call CustomVictoryBJ(Player(i),true,true)
endif
set i=i+1
endloop
endfunction
`;
 const pos=s.indexOf('endfunction',s.indexOf('function JPX_TID '))+11;
 s=s.slice(0,pos)+'\n'+helpers+s.slice(pos);
 for(const r of routes){
  // Other difficulties retain their original actions. In Wusheng only the selected quest may start.
  edit('Trig_'+r.start+'_Actions',f=>{
   const deferred=[];
   f=f.replace(/^local (location|trigger) (\w+)=(\w+\([^\n]*\))$/gm,(_,type,name,init)=>{deferred.push(`set ${name}=${init}`);return `local ${type} ${name}=null`;});
   return afterLocals(f,`if JPX_Wusheng then\nif not JPX_WushengStoryStarted or JPX_WushengStory!=${r.id} or JPX_WushengStoryEntered then\nreturn\nendif\nset JPX_WushengStoryEntered=true\nendif`+(deferred.length?'\n'+deferred.join('\n'):''));
  });
  for(const n of r.endings||[])edit('Trig_'+n+'_Actions',f=>f.replace(/\nendfunction$/,`\ncall JPX_WushengStoryWin(${r.id})\nendfunction`));
  if(r.special)edit(r.special.action,f=>{
   const marker=r.id===7?'call TriggerSleepAction(11.00)\nendif':'call TriggerSleepAction(10.00)\nendif';
   assert.equal(f.split(marker).length,2);return f.replace(marker,marker.replace('\nendif',`\ncall JPX_WushengStoryWin(${r.id})\nendif`));
  });
 }
 // The periodic ship discovery would pause/reset the same quest ship after launch.
 edit('Trig_ship_area_Actions',f=>afterLocals(f,'if JPX_Wusheng then\nreturn\nendif'));
 // The chosen nest mission ends with its original nest-clearing ending, not another random mission.
 edit('Trig_ISLANDHOMEAUTO_Actions',f=>afterLocals(f,`if JPX_Wusheng and JPX_WushengStory==9 then
call TriggerExecute(gg_trg_ISLANDHOME)
call DisableTrigger(GetTriggeringTrigger())
return
endif`));
 const dispatch=`function JPX_WushengLaunchStory takes nothing returns nothing
local integer array choices
local integer count=0
local integer story=0
if not JPX_Wusheng or not JPX_WushengStoryStarted or JPX_WushengStoryLaunched or JPX_GameEnded or not JPX_WushengFinalsClear() then
return
endif
set JPX_WushengStoryLaunched=true
${routes.map(r=>`if ${r.available} then\nset choices[count]=${r.id}\nset count=count+1\nendif`).join('\n')}
set story=choices[GetRandomInt(0,count-1)]
set JPX_WushengStory=story
${routes.map((r,i)=>`${i===0?'if':'elseif'} story==${r.id} then
call DisplayTimedTextToForce(GetPlayersAll(),15.0,"|cff00ff00【无生撤离剧情】${r.name}|r：完成任务即可胜利。")
${(r.endings||[]).map(n=>`call TriggerClearActions(gg_trg_${n})\ncall TriggerAddAction(gg_trg_${n},function Trig_${n}_Actions)\ncall EnableTrigger(gg_trg_${n})`).join('\n')}
${r.special?`call TriggerClearActions(${r.special.trigger})\ncall TriggerAddAction(${r.special.trigger},function ${r.special.action})`:''}
call TriggerExecute(gg_trg_${r.start})`).join('\n')}
endif
endfunction
function JPX_WushengTryStory takes nothing returns nothing
if not JPX_Wusheng or JPX_WushengStoryStarted or JPX_GameEnded or not JPX_WushengFinalsClear() then
return
endif
set JPX_WushengStoryStarted=true
set JPX_FinalDefeated=true
// Avoid overlapping timed escape stories; ordinary survival and the selected quest continue.
call DisableTrigger(gg_trg_RandomEndEvent30min)
call DisableTrigger(gg_trg_RandomEndEvent60min)
call DisableTrigger(gg_trg_EventStart)
call DisplayTimedTextToForce(GetPlayersAll(),15.0,"全部终局之敌已被击败！正在开启一个原有胜利剧情，完成任务即可离开无生。")
call ExecuteFunc("JPX_WushengLaunchStory")
endfunction
`;
 once('function JPX_OnUnitDeath takes',dispatch+'function JPX_OnUnitDeath takes');
 once('无生不会因击败终局之敌而胜利，必须登机撤离。','清除全部终局之敌后，将随机开启一个原有胜利剧情；也可乘飞机撤离。');
 once('                    set d=null\n                    return\n                endif\n                set JPX_FinalDefeated=true','                    call JPX_WushengTryStory()\n                    set d=null\n                    return\n                endif\n                set JPX_FinalDefeated=true');
 once('无生必须乘直升机撤离，击败终局之敌不会直接胜利。','无生击败全部终局之敌后将随机开启胜利剧情，也可乘直升机撤离。');
 once('自动清理即将开始，将会在30s后清理所有物品和尸体。','自动清理即将开始，将会在30s后清理所有物品和尸体。\\n输入 -bzqc 关闭自动清理（仅红色玩家可用）。');
 return s;
};
