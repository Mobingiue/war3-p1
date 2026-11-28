const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const f=n=>path.join(__dirname,n),src=fs.readFileSync(f('war3map.j'),'utf8');
const body=n=>{const b=src.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'));assert(b,n);return b[0];};
// Execute the actual changed JASS bodies against controlled platform/engine mocks.
function js(block){
 return block.split('\n').map(line=>{
  let l=line.trim();if(!l||l.startsWith('//'))return '';
  // Preserve string literals, including the translated player-facing text.
  l=l.split(/("(?:\\.|[^"\\])*")/).map((part,i)=>i%2?part:part.replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||')).join('');
  if(l.startsWith('function ')){const m=l.match(/^function (\w+) takes (.*?) returns \w+/);return 'function '+m[1]+'('+(m[2]==='nothing'?'':m[2].split(',').map(p=>p.trim().split(/\s+/)[1]).join(','))+'){';}
  if(l==='endfunction'||l==='endif'||l==='endloop')return '}';
  if(l==='loop')return 'while(true){';
  if(l.startsWith('exitwhen '))return 'if('+l.slice(9)+')break;';
  if(l.startsWith('elseif '))return '} else if('+l.slice(7,-5)+'){';
  if(/^if\b/.test(l))return 'if('+l.slice(2).replace(/then$/,'').trim()+'){';
  if(l==='else')return '} else {';
  if(l.startsWith('local '))return l.replace(/^local \w+ array (\w+)$/,'let $1=[]').replace(/^local \w+ /,'let ')+';';
  if(l.startsWith('set '))return l.slice(4)+';';
  if(l.startsWith('call '))return l.slice(5).replace(/\bfunction (\w+)/g,'$1')+';';
  if(l.startsWith('return'))return l+';';
  throw Error('Unhandled JASS: '+l);
 }).join('\n');
}
const names=[...src.matchAll(/^function (tkz_ClearArchive\w+) takes/gm)].map(m=>m[1]);
names.push('JPX_WushengFinalsClear','JPX_WushengTryStory','JPX_WushengLaunchStory','JPX_WushengStoryWin','Trig_WinCheck_Actions','MoZ_Action');
const blocks=names.map(body);
let checks=0;
function context(){
 const c={};const all=blocks.join('\n');
 for(const m of all.matchAll(/\b(?:JPX_|tkz_|udg_|gg_|bj_|MAP_|PLAYER_)\w+|\bRikka0\b/g))c[m[0]]=null;
 for(const m of all.matchAll(/\b(\w+)\s*\[/g))c[m[1]]=[];
 for(const m of all.matchAll(/\b(\w+)\(/g))if(!names.includes(m[1]))c[m[1]]=()=>null;
 for(const m of all.matchAll(/\bfunction (\w+)\)/g))c[m[1]]=()=>null;
 Object.assign(c,{
  localPlayer:0,triggerPlayer:0,chat:'-mo win',cloud:'7',readError:0,writeOk:true,writes:[],victories:[],defeats:[],messages:[],launched:[],
  tkz_ClearArchiveKey:'Ijpclearcount',udg_Dinosaurs_Player:7,MAP_CONTROL_USER:1,PLAYER_SLOT_STATE_PLAYING:1,
  Player:p=>p,GetPlayerId:p=>p,GetLocalPlayer:()=>c.localPlayer,
  GetTriggerPlayer:()=>c.triggerPlayer,GetEventPlayerChatString:()=>c.chat,
  StringCase:(s,upper)=>upper?s.toUpperCase():s.toLowerCase(),SubStringBJ:(s,a,b)=>s.slice(a-1,b),
  GetPlayerController:p=>p===5?0:1,GetPlayerSlotState:p=>p===6?0:1,
  DzAPI_Map_GetServerValueErrorCode:()=>c.readError,
  DzAPI_Map_GetServerValue:()=>{if(c.errorAfterRead)c.readError=1;return c.cloud;},
  DzAPI_Map_SaveServerValue:(...a)=>{c.writes.push(a);return c.writeOk;},
  I2S:n=>String(n),S2I:s=>parseInt(s,10)||0,StringLength:s=>s.length,SubString:(s,a,b)=>s.slice(a,b),
  DisplayTimedTextToPlayer:(...a)=>c.messages.push(a.at(-1)),DisplayTimedTextToForce:()=>{},
  CustomVictoryBJ:p=>c.victories.push(p),CustomDefeatBJ:p=>c.defeats.push(p),
  IsUnitAliveBJ:u=>!!u?.alive,GetUnitTypeId:u=>u?1:0,GetItemTypeId:u=>u?1:0,
  CountLivingPlayerUnitsOfTypeId:()=>1,GetRandomInt:(a,b)=>c.randomChoice??a,
  ExecuteFunc:n=>{c.launched.push(n);},TriggerExecute:t=>c.executed.push(t),executed:[],
  JPX_FinalSpawned:true,JPX_Wusheng:false,JPX_WushengFinalPackSpawned:false,
  JPX_WushengStoryStarted:false,JPX_GameEnded:false,tkz_escape_active:false,tkz_escape_event_started:false,
 });
 vm.createContext(c);vm.runInContext(blocks.map(js).join('\n'),c);return c;
}
function check(fn){fn();checks++;}
check(()=>{const c=context();for(const [s,n] of [[null,0],['',0],['0',0],['0012',12],['12345',12345],['1000000000',1000000000],['1000000001',-1],['2147483647',-1],['999999999999',-1],['-1',-1],['2.5',-1],['a',-1],[' 1',-1]])assert.equal(c.tkz_ClearArchiveParse(s),n,s);});
for(const p of [0,1,2,3,4])check(()=>{const c=context();c.localPlayer=p;c.tkz_ClearArchiveAward(p);c.tkz_ClearArchiveAward(p);assert.deepEqual(c.writes,[[p,'Ijpclearcount','8']]);assert.equal(c.tkz_ClearArchiveCount[p],8);assert(c.tkz_ClearArchiveSaved[p]);});
for(const p of [-1,5,6,7,10])check(()=>{const c=context();c.localPlayer=p;c.tkz_ClearArchiveAward(p);assert.equal(c.writes.length,0);});
check(()=>{const c=context();c.tkz_ClearArchiveAward(1);assert.equal(c.writes.length,0);assert(!c.tkz_ClearArchiveSettled[1]);});
check(()=>{const c=context();c.udg_Dinosaurs_Player=0;c.tkz_ClearArchiveAward(0);assert.equal(c.writes.length,0);});
for(const settings of [{readError:1},{cloud:'bad'},{cloud:'-1'},{cloud:'1000000000'},{errorAfterRead:true}])check(()=>{const c=context();Object.assign(c,settings);c.tkz_ClearArchiveVictory(0);assert.equal(c.writes.length,0);assert.deepEqual(c.victories,[0]);});
check(()=>{const c=context();c.tkz_gamemode[9]=true;c.tkz_ClearArchiveVictory(0);assert.deepEqual(c.writes,[[0,'Ijpclearcount','8']]);assert.deepEqual(c.victories,[0]);});
check(()=>{const c=context();c.writeOk=false;c.tkz_ClearArchiveAward(0);c.tkz_ClearArchiveAward(0);assert.equal(c.writes.length,1);assert(!c.tkz_ClearArchiveSaved[0]);assert.equal(c.tkz_ClearArchiveCount[0],7);});
check(()=>{const c=context();c.cloud='';c.tkz_ClearArchiveAward(0);assert.deepEqual(c.writes,[[0,'Ijpclearcount','1']]);});
for(const wusheng of [false,true])for(const pack of [false,true])for(const alive of [false,true])check(()=>{
 const c=context();c.JPX_Wusheng=wusheng;c.JPX_WushengFinalPackSpawned=pack;c.JPX_BossFinal[20]=true;c.JPX_BossUnit[20]={alive};
 const clear=!(wusheng&&!pack)&&!alive;assert.equal(c.JPX_WushengFinalsClear(),clear);
 c.JPX_WushengTryStory();c.JPX_WushengTryStory();assert.equal(c.launched.length,clear?1:0);assert.equal(c.writes.length,0);
});
check(()=>{const c=context();c.JPX_FinalSpawned=false;c.JPX_WushengTryStory();assert.equal(c.launched.length,0);});
for(const flag of ['tkz_escape_active','tkz_escape_event_started'])check(()=>{const c=context();c[flag]=true;c.JPX_WushengTryStory();assert(c.JPX_FinalDefeated);assert(!c.JPX_WushengStoryStarted);assert.equal(c.launched.length,0);});
check(()=>{const c=context();c.JPX_BossFinal[29]=true;c.JPX_BossUnit[29]={alive:true};assert(!c.JPX_WushengFinalsClear());c.JPX_BossUnit[29]=null;assert(c.JPX_WushengFinalsClear());});
const entries=['hill','Enderevent','WaterFall','unshiprepar','tankstart','swisland','airdragon','airflyspace','ISLANDHOMESTART'];
for(let i=0;i<9;i++){
 check(()=>{const c=context();c.JPX_WushengStoryStarted=true;c.randomChoice=i;
  for(const key of ['gg_item_I02E_0041','gg_unit_n00Q_0103','gg_unit_ojgn_0096','gg_unit_h021_0027','gg_unit_o019_0038','gg_unit_o019_0039','gg_unit_nzep_0040'])c[key]={alive:true};
  for(const n of entries)c['gg_trg_'+n]=n;
  c.JPX_WushengLaunchStory();c.JPX_WushengLaunchStory();assert.equal(c.JPX_WushengStory,i+1);assert.deepEqual(c.executed,[entries[i]]);
 });
 // Execute each real entry's guard up to its first gameplay call.
 const n='Trig_'+entries[i]+'_Actions',b=body(n);const end=b.indexOf('set JPX_WushengStoryEntered=true')+'set JPX_WushengStoryEntered=true'.length;
 const guard=b.slice(0,end)+'\ncall accepted()\nendfunction';
 for(const started of [false,true])for(const selected of [i+1,0])for(const entered of [false,true])check(()=>{
  const c=context();let accepted=0;c.accepted=()=>accepted++;Object.assign(c,{JPX_WushengStoryStarted:started,JPX_WushengStory:selected,JPX_WushengStoryEntered:entered});
  vm.runInContext(js(guard),c);c[n]();assert.equal(accepted,started&&selected===i+1&&!entered?1:0);
 });
}
check(()=>{const c=context();c.JPX_WushengStoryStarted=true;c.JPX_WushengStory=2;c.udg_Dinosaurs_Player=3;
 for(let i=0;i<7;i++)c.tkz_000[i]={alive:i!==2};
 c.JPX_WushengStoryWin(1);assert.equal(c.victories.length,0);c.JPX_WushengStoryWin(2);c.JPX_WushengStoryWin(2);
 assert.deepEqual(c.victories,[0,1,4]);assert.deepEqual(c.writes,[[0,'Ijpclearcount','8']]);
});
check(()=>{const c=context();c.tkz_escape_active=true;c.tkz_escape_craft={alive:true};c.udg_HasBoarded[1]=1;c.udg_HasBoarded[3]=1;
 c.Trig_WinCheck_Actions();c.Trig_WinCheck_Actions();assert.deepEqual(c.victories,[0,2]);assert.deepEqual(c.defeats,[1,3,4]);assert.equal(c.writes.length,1);
});
// Only the two survivor win sites route through the archive wrapper. Dinosaur victory remains unchanged.
assert.equal((src.match(/call tkz_ClearArchiveVictory\(Player\(i\)\)/g)||[]).length,3);
assert.equal((src.match(/call CustomVictoryBJ\(/g)||[]).length,3);
assert(!body('JPX_OnUnitDeath').includes('call JPX_EndingPlay()'));
assert(!body('JPX_EndingPlay').includes('CustomVictoryBJ'));
assert(body('Trig_ISLANDHOMEAUTO_Actions').includes('if JPX_WushengStoryStarted and JPX_WushengStory==9 then'));
for(const n of ['tkz_escape_begin','Trig_airfly_Actions'])assert(body(n).includes('or JPX_WushengStoryStarted then'));
for(const command of ['-mo win','-mo WIN','/mo win'])for(const enabled of [false,true])check(()=>{
 const c=context();c.chat=command;c.tkz_gamemode[9]=enabled;c.udg_Dinosaurs_Player=3;
 c.MoZ_Action();c.MoZ_Action();
 assert.deepEqual(c.victories,enabled?[0,1,2,4]:[]);assert.equal(c.writes.length,enabled?1:0);
 assert.equal(!!c.JPX_GameEnded,enabled);
});
for(const command of ['-mo winx','-mo win extra','-mo 0'])check(()=>{
 const c=context();c.chat=command;c.tkz_gamemode[9]=true;c.MoZ_Action();assert.equal(c.victories.length,0);assert.equal(c.writes.length,0);
});
for(const pid of [0,1,2,3,4])check(()=>{
 const c=context();c.tkz_gamemode[9]=true;c.localPlayer=pid;c.MoZ_Action();assert.deepEqual(c.writes,[[pid,'Ijpclearcount','8']]);
});
for(const pid of [5,6,7,10,-1])check(()=>{
 const c=context();c.tkz_gamemode[9]=true;c.triggerPlayer=pid;c.MoZ_Action();assert.equal(c.victories.length,0);assert.equal(c.writes.length,0);
});
check(()=>{const c=context();c.tkz_gamemode[9]=true;c.udg_Dinosaurs_Player=0;c.MoZ_Action();assert.equal(c.victories.length,0);});
check(()=>{const c=context();c.tkz_gamemode[9]=true;c.readError=1;c.MoZ_Action();assert.equal(c.writes.length,0);assert.deepEqual(c.victories,[0,1,2,3,4]);});
check(()=>{const c=context();c.tkz_gamemode[9]=true;c.writeOk=false;c.MoZ_Action();assert.equal(c.writes.length,1);assert(!c.tkz_ClearArchiveSaved[0]);assert.deepEqual(c.victories,[0,1,2,3,4]);});
check(()=>{const c=context();c.tkz_gamemode[9]=false;c.tkz_ClearArchiveTestWin();assert.equal(c.victories.length,0);});
fs.writeFileSync(f('behavior.json'),JSON.stringify({passed:true,checks,executedActualJassBodies:true,cloudIOmocked:true,gameEngineMocked:true,inGameTested:false,platformTested:false},null,2));
console.log('PASS: '+checks+' archive, ending, eligibility and duplicate-settlement checks.');
