const assert=require('assert/strict');
module.exports=function(original){
 let s=original;
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 const helper=[
 'function JPX_SpawnWushengDevourers takes nothing returns nothing',
 'local integer i=0',
 'local location loc=null',
 'if not JPX_Wusheng then',
 'return',
 'endif',
 '// Five additional story devourers, each with its own random land location.',
 '// Direct creation keeps this fixed opening event independent of wild spawn caps and scaling.',
 'loop',
 'exitwhen i>=5',
 'set loc=JPX_PathableLocInRect(gg_rct_Rain)',
 "call CreateUnitAtLoc(Player(7),'o010',loc,bj_UNIT_FACING)",
 'call RemoveLocation(loc)',
 'set i=i+1',
 'endloop',
 'set loc=null',
 'endfunction',''].join('\n');
 once('function Trig_DialogDetect1_Actions takes nothing returns nothing',helper+'function Trig_DialogDetect1_Actions takes nothing returns nothing');
 once('call JPX_ApplyDinoHandicap()\nset udg_HasPlayerselected=1','call JPX_ApplyDinoHandicap()\ncall JPX_SpawnWushengDevourers()\nset udg_HasPlayerselected=1');
 return s;
};
