const assert=require('assert/strict');
module.exports=function(original){
 let s=original;
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 function edit(name,fn){const re=new RegExp('^function '+name+' takes[\\s\\S]*?^endfunction','m');const old=s.match(re)?.[0];assert(old,name);const next=fn(old);assert.notEqual(next,old,name);once(old,next);}
 once('boolean JPX_Wusheng=false','boolean JPX_Wusheng=false\nboolean JPX_WushengFinalPackSpawned=false');
 // Slots 1..5 are eggs, 10..18 are debug bosses, 20 is the extra ancestral boss.
 // Reserve 21..29 for the additional terminal roster without overwriting any of them.
 for(const name of ['JPX_BossLoop','JPX_OnUnitDeath','JPX_TickActions'])edit(name,f=>f.replace('exitwhen i>20','exitwhen i>20 and (not JPX_Wusheng or i>29)'));
 edit('JPX_BossSlotOf',f=>f.replace('exitwhen i>5','exitwhen i>5 and (not JPX_Wusheng or i>29)'));
 const helper=[
 'function JPX_SpawnWushengFinalPack takes nothing returns nothing',
 'local integer t=0',
 'local location loc=null',
 'if not JPX_Wusheng or JPX_WushengFinalPackSpawned or JPX_GameEnded then',
 'return',
 'endif',
 'set JPX_WushengFinalPackSpawned=true',
 'loop',
 'exitwhen t>8',
 'set loc=JPX_PathableLocInRect(gg_rct_Rain)',
 'call JPX_SpawnBoss(21+t,t,true,loc)',
 'call RemoveLocation(loc)',
 'set t=t+1',
 'endloop',
 'set loc=null',
 'endfunction',''].join('\n');
 once('function JPX_OpenEgg takes',helper+'function JPX_OpenEgg takes');
 edit('JPX_EggHatch',f=>f.replace('call JPX_OpenEgg(20,false,loc)','call JPX_OpenEgg(20,false,loc)\n        call JPX_SpawnWushengFinalPack()'));
 edit('JPX_OnUnitDeath',f=>f.replace('if JPX_BossFinal[i] then','if JPX_BossFinal[i] then\n                if JPX_Wusheng then\n                    call DisplayTimedTextToForce(GetPlayersAll(),8.0,"|cff00ff00【"+GetUnitName(d)+"】已被击败！|r 无生不会因击败终局之敌而胜利，必须登机撤离。")\n                    set d=null\n                    return\n                endif'));
 edit('JPX_SpawnBoss',f=>{
  const msg='call DisplayTimedTextToForce(GetPlayersAll(),10.0,"|cffff0000终局之敌降临！|r【"+GetUnitName(b)+"】苏醒了！击败它，才能终结这场始祖复苏的噩梦！")';
  assert(f.includes(msg));return f.replace(msg,'if JPX_Wusheng then\n            call DisplayTimedTextToForce(GetPlayersAll(),10.0,"|cffff0000终局之敌降临！|r【"+GetUnitName(b)+"】苏醒了！无生必须乘直升机撤离，击败终局之敌不会直接胜利。")\n        else\n            '+msg+'\n        endif');
 });
 return s;
};
