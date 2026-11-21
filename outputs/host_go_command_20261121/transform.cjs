const assert=require('assert/strict');
module.exports=function(original){
 let s=original;
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 once('boolean udg_Savethetrees=false','boolean udg_Savethetrees=false\nboolean JPX_LimitsApplied=false');
 once('function Trig_Limits_Actions takes nothing returns nothing\n','function Trig_Limits_Actions takes nothing returns nothing\nif JPX_LimitsApplied then\nreturn\nendif\nset JPX_LimitsApplied=true\n');
 const anchor='if(tkz_z05==tkz_choose_mode_player)then\nif(tkz_Z63Z=="-dc")and(tkz_dinosaur_create_in_home)then';
 const go=[
 'if(tkz_z05==tkz_choose_mode_player)then',
 'if(tkz_Z63Z=="-go")then',
 'if not udg_Savethetrees then',
 'call TriggerExecute(gg_trg_Trees)',
 'endif',
 'if not JPX_LimitsApplied then',
 'call TriggerExecute(gg_trg_Limits)',
 'endif',
 'endif',
 'if((tkz_Z63Z=="-dc")or(tkz_Z63Z=="-go"))and(tkz_dinosaur_create_in_home)then'
 ].join('\n');once(anchor,go);
 once('"命令合集","|cffff0000-qc|r','"命令合集","|cffff0000-go|r 仅主机（选择难度的玩家）输入有效。一键执行 -stt、-limits、-dc；已生效的项目不重复叠加，龙巢守卫正常出龙。\\n|cffff0000-qc|r');
 return s;
};
