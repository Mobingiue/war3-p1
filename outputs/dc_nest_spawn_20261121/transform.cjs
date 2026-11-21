const assert=require('assert/strict');
module.exports=function(original){
 let s=original;
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 function edit(name,fn){const f=s.match(new RegExp('^function '+name+' takes[\\s\\S]*?^endfunction','m'))?.[0];assert(f,name);const next=fn(f);assert.notEqual(next,f,name);once(f,next);}
 edit('tkz_CreateNUnitsAtLocEx',f=>{
  f=f.replace('function tkz_CreateNUnitsAtLocEx takes','function tkz_CreateNUnitsAtLocPolicy takes').replace('boolean tkz_check_rarity returns group','boolean tkz_check_rarity,boolean tkz_check_visibility returns group');
  f=f.replace('local integer tkz_try=0','local integer tkz_try=0\nlocal integer tkz_shadow_tries=0');
  f=f.replace('if(JPX_SpawnCapHit())then','if(JPX_SpawnCapHit())then\ncall GroupClear(bj_lastCreatedGroup)');
  f=f.replace('if(loc==null)then\nreturn bj_lastCreatedGroup','if(loc==null)then\ncall GroupClear(bj_lastCreatedGroup)\nreturn bj_lastCreatedGroup');
  const gate='if(GetPlayerId(whichPlayer)>=7)and(GetPlayerId(whichPlayer)<=10)and(TimerGetElapsed(krm_gametimer)>=200.00)then';assert(f.includes(gate));
  f=f.replace(gate,'if tkz_check_visibility and (GetPlayerId(whichPlayer)>=7)and(GetPlayerId(whichPlayer)<=10)and(TimerGetElapsed(krm_gametimer)>=200.00)then');
  const retry='call RemoveLocation(loc)\nset loc=JPX_PathableLocInRect(gg_rct_Rain)';assert(f.includes(retry));
  f=f.replace(retry,'// Stop searching when the map has no hidden land; never create a visible wild spawn.\nset tkz_shadow_tries=tkz_shadow_tries+1\nif tkz_shadow_tries>=32 then\ncall RemoveLocation(loc)\ncall GroupClear(bj_lastCreatedGroup)\nreturn bj_lastCreatedGroup\nendif\n'+retry);
  const wrappers=[
   '',
   'function tkz_CreateNUnitsAtLocEx takes integer count,integer unitId,player whichPlayer,location loc,real face,boolean tkz_check_rarity returns group',
   'return tkz_CreateNUnitsAtLocPolicy(count,unitId,whichPlayer,loc,face,tkz_check_rarity,true)',
   'endfunction',
   'function tkz_CreateNestUnitsAtLoc takes integer count,integer unitId,player whichPlayer,location loc,real face returns group',
   '// Nest defenders keep their local spawn. Rarity, spawn caps and terrain validation still apply.',
   'return tkz_CreateNUnitsAtLocPolicy(count,unitId,whichPlayer,loc,face,true,false)',
   'endfunction'
  ].join('\n');return f+wrappers;
 });
 const names=['Trig_VelociraptorNestAttackedNormal_Actions','Trig_VelociraptorNestAttackedSpells_Actions',...Array.from({length:5},(_,i)=>'Trig_VelociraptorNestAtteckedNest'+(i+1)+'_Actions')];
 let sites=0;
 for(const name of names)edit(name,f=>f.replace(/call tkz_CreateNUnitsAtLoc\(udg_VelcoExited,udg_VelcoType,Player\(10\),GetUnitLoc\(udg_VelcoNestArray\[(\d)\]\),bj_UNIT_FACING\)\ncall SetUnitAcquireRangeBJ\(GetLastCreatedUnit\(\),([\d.]+)\)/g,(_,i,range)=>{
  sites++;
  return 'set udg_VelcoExited=IMinBJ(udg_VelcoExited,udg_VelcNumberInNest['+i+'])\nset udg_VelcoExited=CountUnitsInGroup(tkz_CreateNestUnitsAtLoc(udg_VelcoExited,udg_VelcoType,Player(10),GetUnitLoc(udg_VelcoNestArray['+i+']),bj_UNIT_FACING))\nif udg_VelcoExited>0 then\ncall SetUnitAcquireRangeBJ(GetLastCreatedUnit(),'+range+')\nendif';
 }));
 assert.equal(sites,15);
 once('现在任何恐龙都不会再生成在玩家视野范围内','野外刷龙将避开玩家视野；龙巢守卫仍会在巢穴附近出现');
 return s;
};
