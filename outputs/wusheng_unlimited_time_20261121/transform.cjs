const assert=require('assert/strict');
module.exports=function(original){
 let s=original;
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 function edit(name,fn){const f=s.match(new RegExp('^function '+name+' takes[\\s\\S]*?^endfunction','m'))?.[0];assert(f);const next=fn(f);assert.notEqual(next,f);once(f,next);}
 once('boolean JPX_Wusheng=false','boolean JPX_Wusheng=false\nplayer JPX_WushengSelector=null');
 edit('Trig_DialogDetect1_Actions',f=>{
  const line='call DialogDisplayBJ(true,udg_GameLengthDialogbox,GetTriggerPlayer())';assert.equal(f.split(line).length,2);
  return f.replace(line,'if JPX_Wusheng then\nset JPX_WushengSelector=GetTriggerPlayer()\ncall TriggerExecute(gg_trg_DialogDetect2)\nelse\n'+line+'\nendif');
 });
 edit('Trig_DialogDetect2_Actions',f=>{
  f=f.replace('local force tkz_force','local force tkz_force\nlocal player tkz_picker=GetTriggerPlayer()\nif JPX_Wusheng then\nset tkz_picker=JPX_WushengSelector\nset JPX_WushengSelector=null\nendif');
  // Capture the selector explicitly; automatic TriggerExecute need not supply a dialog event player.
  f=f.replaceAll('GetTriggerPlayer()','tkz_picker').replace('local player tkz_picker=tkz_picker','local player tkz_picker=GetTriggerPlayer()');
  const old='if(GetClickedButtonBJ()==tkz_gametime[tkz_z15])then';assert(f.includes(old));
  f=f.replace(old,'if(JPX_Wusheng and tkz_z15==8)or((not JPX_Wusheng)and(GetClickedButtonBJ()==tkz_gametime[tkz_z15]))then');
  return f.replace('\nendfunction','\nset tkz_picker=null\nendfunction');
 });
 return s;
};
