const assert=require('assert/strict');
module.exports=function(original){
 let s=original;
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 once('integer udg_DifLevel=0','// Wusheng uses nightmare balance; only its early-wave selection differs.\nboolean JPX_Wusheng=false\ninteger udg_DifLevel=0');
 const button='set tkz_Difficulty[8]=DialogAddButtonBJ(udg_DiffChoose,"侏罗纪恶梦模式 (7 个疯子)")';
 once(button,button+'\nset tkz_Difficulty[9]=DialogAddButtonBJ(udg_DiffChoose,"无生")');
 once('set udg_DifLevel=tkz_z15','set JPX_Wusheng=(tkz_z15==9)\nset udg_DifLevel=IMinBJ(tkz_z15,8)');
 for(const [a,b] of [
  ["set tkz_Nest_protection[8]='o042'","set tkz_Nest_protection[9]=tkz_Nest_protection[8]"],
  ['set tkz_DifLevel_string[8]="|cFF7E0000侏罗纪恶梦模式|r"','set tkz_DifLevel_string[9]="|cFF7E0000无生|r"'],
  ['set tkz_DifLevel_string2[8]="! 放弃吧!你没有存活的机会!"','set tkz_DifLevel_string2[9]="! 前30分钟即可刷出后期大龙，其他规则沿用恶梦。"']
 ])once(a,a+'\n'+b);
 const info='call DisplayTimedTextToPlayer(GetTriggerPlayer(),0,0,Tka_Z1,"|cffffcc00游戏难度：|r"+tkz_DifLevel_string[udg_DifLevel])';
 once(info,'if JPX_Wusheng then\n'+info.replace('[udg_DifLevel]','[9]')+'\nelse\n'+info+'\nendif');
 const head='function tkz_wave5_bonus_type takes integer wn returns integer\nlocal integer id=0\nif wn<=6 then';
 once(head,head.replace('if wn<=6 then','// Restore the historical unrestricted bonus pool only before minute 30 in Wusheng.\nif wn<=6 and not (JPX_Wusheng and TimerGetElapsed(krm_gametimer)<1800.0) then'));
 const egg='call tkz_wave5_fire(IMaxBJ(1,tkz_wave5_n))';
 once(egg,'// Historical egg waves forced the late-game stage even during the opening.\nif JPX_Wusheng and TimerGetElapsed(krm_gametimer)<1800.0 then\ncall tkz_wave5_fire(IMaxBJ(7,tkz_wave5_n))\nelse\n'+egg+'\nendif');
 return s;
};
