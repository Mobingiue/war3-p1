const assert=require('assert/strict'),vm=require('vm'),routes=require('./routes.json');
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
function translate(f){
 const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1],params=lines[0].match(/ takes (.*?) returns /)[1];
 const args=params==='nothing'?'':params.split(',').map(p=>p.trim().split(/\s+/)[1]).join(',');
 const body=lines.slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'')
 .replace(/\blocal integer array (\w+)/g,'let $1=[]')
 .replace(/\blocal (integer|real|boolean|location|group|unit|trigger|string) (\w+)([^\n]*)/g,(_,t,n,tail)=>'let '+n+(tail||'=null'))
 .replace(/\bfunction (\w+)/g,'$1').replace(/\bset /g,'').replace(/\bcall /g,'')
 .replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||')
 .replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*elseif\s*(.*?)\s*then\s*$/gm,'} else if ($1) {')
 .replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {')
 .replace(/^\s*loop\s*$/gm,'while(true){').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*?)\s*$/gm,'if ($1) break;');
 return `function ${name}(${args}){\n${body}\n}`;
}
module.exports=function(before,after){
 const a=funcs(after),b=funcs(before),changed=new Set(['JPX_OnUnitDeath','JPX_SpawnBoss','Trig_ISLANDHOMEAUTO_Actions','Trig_ship_area_Actions','tkz_ground_cleanup_periodic']);
 for(const r of routes){changed.add('Trig_'+r.start+'_Actions');for(const n of r.endings||[])changed.add('Trig_'+n+'_Actions');if(r.special)changed.add(r.special.action);}
 assert.deepEqual([...b.keys()].filter(n=>a.get(n)!==b.get(n)).sort(),[...changed].sort());
 let rem=after;for(const [n,f]of a)if(!b.has(n))rem=rem.replace(f+'\n','');for(const n of changed)rem=rem.replace(a.get(n),b.get(n));
 rem=rem.replace('integer JPX_WushengStory=0\nboolean JPX_WushengStoryStarted=false\nboolean JPX_WushengStoryLaunched=false\nboolean JPX_WushengStoryEntered=false\n','');
 // Helper insertion follows an existing endfunction and adds one separating newline.
 assert.equal(rem.replace('endfunction\n\nfunction JPX_ShortAcquireType', 'endfunction\nfunction JPX_ShortAcquireType'),before);
 let dying=null,roll=0,executed=[],bindings=[],enabled=[],wins=[],messages=[],ended=0,paused=[];
 const c={JPX_Wusheng:true,JPX_FinalSpawned:true,JPX_WushengFinalPackSpawned:true,JPX_GameEnded:false,JPX_FinalDefeated:false,JPX_WushengStory:0,JPX_WushengStoryStarted:false,JPX_WushengStoryLaunched:false,JPX_BossUnit:Array(30).fill(null),JPX_BossFinal:Array(30).fill(false),JPX_BossType:Array(30).fill(0),JPX_EggUnit:null,tkz_escape_active:false,tkz_escape_finished:false,udg_Dinosaurs_Player:10,tkz_000:Array.from({length:7},(_,id)=>({id,alive:true})),Rikka0:Array.from({length:15},(_,i)=>'Rikka'+i),JPX_Tick:'tick',JPX_WindTimer:'wind',JPX_EggTimer:'egg',udg_Timer5min:'boarding',
 IsUnitAliveBJ:u=>!!u&&u.alive,GetDyingUnit:()=>dying,GetUnitName:u=>'Boss'+u.id,JPX_CleanupBoss:()=>{},JPX_BossName:t=>'type'+t,GetPlayersAll:()=>[],DisplayTimedTextToForce:(p,t,m)=>messages.push(m),Player:i=>i,GetPlayerSlotState:()=>1,GetPlayerController:()=>0,PLAYER_SLOT_STATE_PLAYING:1,MAP_CONTROL_USER:0,GetItemTypeId:item=>item?.alive?'item':0,CountLivingPlayerUnitsOfTypeId:()=>1,GetRandomInt:(lo,hi)=>{assert(lo<=hi);return lo+roll%(hi-lo+1);},DisableTrigger:t=>{},EnableTrigger:t=>enabled.push(t),TriggerClearActions:t=>bindings=bindings.filter(x=>x.t!==t),TriggerAddAction:(t,f)=>bindings.push({t,f}),TriggerExecute:t=>executed.push(t),PauseTimer:t=>paused.push(t),CustomVictoryBJ:p=>wins.push(p),JPX_EndingPlay:()=>ended++};
 for(const m of after.matchAll(/\b(gg_(?:trg|unit|item)_\w+|tkz_EnterHelicopter_trigger)\b/g))if(!(m[1] in c))c[m[1]]=m[1].includes('_trg_')||m[1].endsWith('_trigger')?m[1]:{alive:true};
 for(const r of routes)for(const n of r.endings||[])c['Trig_'+n+'_Actions']=()=>{};
 c.flyflyfly_win=()=>{};c.airflyspace_win=()=>{};
 vm.createContext(c);for(const n of ['JPX_WushengFinalsClear','JPX_WushengStoryWin','JPX_WushengLaunchStory','JPX_WushengTryStory','JPX_OnUnitDeath'])vm.runInContext(translate(a.get(n)),c);
 c.ExecuteFunc=n=>{assert.equal(n,'JPX_WushengLaunchStory');c[n]();};
 function reset(){c.JPX_Wusheng=true;c.JPX_GameEnded=false;c.JPX_FinalDefeated=false;c.JPX_FinalSpawned=true;c.JPX_WushengFinalPackSpawned=true;c.JPX_WushengStory=0;c.JPX_WushengStoryStarted=false;c.JPX_WushengStoryLaunched=false;c.JPX_BossUnit=Array(30).fill(null);c.JPX_BossFinal=Array(30).fill(false);executed=[];bindings=[];enabled=[];wins=[];messages=[];paused=[];ended=0;c.tkz_escape_active=false;}
 // Each possible final slot alone must block unlock until its death, including extended slots.
 let cases=0;
 for(let slot=1;slot<=29;slot++){reset();const u={id:slot,alive:true};c.JPX_BossUnit[slot]=u;c.JPX_BossFinal[slot]=true;c.JPX_WushengTryStory();assert(!c.JPX_WushengStoryStarted);u.alive=false;dying=u;c.JPX_OnUnitDeath();assert.equal(executed.length,1);assert(!c.JPX_GameEnded);assert.equal(wins.length,0);c.JPX_WushengTryStory();assert.equal(executed.length,1);cases++;}
 // Ten terminal enemies: the egg boss plus every extra terminal species. Nonterminal bosses do not block.
 for(let order=0;order<10;order++){
  reset();const slots=[5,21,22,23,24,25,26,27,28,29];slots.push(...slots.splice(0,order));c.JPX_BossUnit[1]={id:1,alive:true};
  for(const slot of slots){c.JPX_BossUnit[slot]={id:slot,alive:true};c.JPX_BossFinal[slot]=true;}
  for(let i=0;i<slots.length;i++){dying=c.JPX_BossUnit[slots[i]];dying.alive=false;c.JPX_OnUnitDeath();assert.equal(executed.length,i===9?1:0);}
  assert(!c.JPX_GameEnded);cases++;
 }
 // Simultaneous deaths and repeated callbacks schedule only one quest.
 reset();for(const slot of [5,21,29]){c.JPX_BossUnit[slot]={id:slot,alive:false};c.JPX_BossFinal[slot]=true;}
 for(const slot of [5,21,29]){dying=c.JPX_BossUnit[slot];c.JPX_OnUnitDeath();}assert.equal(executed.length,1);
 // Every quest selects exactly its original starter and restores only its own endings.
 for(const r of routes){reset();roll=r.id-1;c.JPX_WushengTryStory();assert.equal(c.JPX_WushengStory,r.id);assert.deepEqual(executed,['gg_trg_'+r.start]);const expected=(r.endings||[]).map(n=>'gg_trg_'+n);if(r.special)expected.push(c.Rikka0[r.id===7?11:14]);assert.deepEqual(bindings.map(x=>x.t),expected);if(r.special)assert(!enabled.includes(expected[0]));assert(!c.JPX_GameEnded);c.JPX_WushengStoryWin(r.id===1?2:1);assert.equal(wins.length,0);c.JPX_WushengStoryWin(r.id);assert.equal(wins.length,7);assert(c.JPX_GameEnded);c.JPX_WushengStoryWin(r.id);assert.equal(wins.length,7);cases++;}
 // Damaged/removed key objects are filtered, while two spawn-based quests remain available.
 reset();const objects=['gg_item_I02E_0041','gg_unit_n00Q_0103','gg_unit_ojgn_0096','gg_unit_h021_0027','gg_unit_o019_0038','gg_unit_o019_0039','gg_unit_nzep_0040'];for(const n of objects)c[n].alive=false;c.CountLivingPlayerUnitsOfTypeId=()=>0;
 for(const i of [0,1]){reset();roll=i;c.JPX_WushengTryStory();assert.equal(c.JPX_WushengStory,i===0?2:7);}for(const n of objects)c[n].alive=true;c.CountLivingPlayerUnitsOfTypeId=()=>1;
 // Guard endgame, non-Wusheng, unborn final pack, and a still-living final at the victory boundary.
 for(const key of ['JPX_GameEnded','JPX_Wusheng','JPX_FinalSpawned','JPX_WushengFinalPackSpawned']){reset();c[key]=key==='JPX_GameEnded';c.JPX_WushengTryStory();assert.equal(executed.length,0);}
 reset();c.JPX_WushengStoryStarted=true;c.JPX_WushengStory=1;c.JPX_BossUnit[29]={alive:true};c.JPX_BossFinal[29]=true;c.JPX_WushengStoryWin(1);assert.equal(wins.length,0);
 // Ordinary mode retains immediate ending; an active helicopter keeps its existing evacuation path.
 for(const active of [false,true]){reset();c.JPX_Wusheng=false;c.tkz_escape_active=active;dying={id:5,alive:false};c.JPX_BossUnit[5]=dying;c.JPX_BossFinal[5]=true;c.JPX_OnUnitDeath();assert.equal(ended,active?0:1);assert(c.JPX_FinalDefeated);assert.equal(executed.length,0);}
 // Run actual starter prefixes through their guard, stopping before original quest work.
 for(const r of routes){const f=a.get('Trig_'+r.start+'_Actions'),prefix=f.slice(0,f.indexOf('set JPX_WushengStoryEntered=true'))+'set JPX_WushengStoryEntered=true\nendif\ncall TriggerExecute("started")\nendfunction';vm.runInContext(translate(prefix),c);reset();c.JPX_WushengStoryEntered=false;c['Trig_'+r.start+'_Actions']();assert.equal(executed.length,0);c.JPX_WushengStoryStarted=true;c.JPX_WushengStory=r.id;c['Trig_'+r.start+'_Actions']();c['Trig_'+r.start+'_Actions']();assert.deepEqual(executed,['started']);}
 // End calls are at the successful completion point, including conditional flight callbacks.
 for(const r of routes){for(const n of r.endings||[])assert.equal(a.get('Trig_'+n+'_Actions'),b.get('Trig_'+n+'_Actions').replace(/\nendfunction$/,`\ncall JPX_WushengStoryWin(${r.id})\nendfunction`));if(r.special)assert(a.get(r.special.action).includes(`call JPX_WushengStoryWin(${r.id})\nendif`));}
 assert.equal(a.get('tkz_ground_cleanup_disable'),b.get('tkz_ground_cleanup_disable'));assert.equal(a.get('MoZ_Action'),b.get('MoZ_Action'));
 assert(a.get('tkz_ground_cleanup_periodic').includes('输入 -bzqc 关闭自动清理（仅红色玩家可用）'));
 assert.equal(a.get('JPX_Start'),b.get('JPX_Start'));assert.equal(a.get('Trig_WinCheck_Actions'),b.get('Trig_WinCheck_Actions'));
 return {passed:true,trackedFinalSlotsChecked:29,tenBossDeathOrders:10,questsChecked:9,coreScenarios:cases,onlyOneQuestAfterAllFinals:true,bossKillDoesNotWin:true,questCompletionWinsOnce:true,unavailableQuestsFiltered:true,otherDifficultiesAndHelicopterPreserved:true,cleanupChangeTextOnly:true,inGameTested:false};
};
