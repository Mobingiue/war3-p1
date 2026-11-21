const assert=require('assert/strict'),vm=require('vm');
module.exports=function(before,after){
 const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
 const a=funcs(after),b=funcs(before),names=['Trig_DialogDetect1_Actions','Trig_DialogDetect2_Actions'];
 assert.deepEqual([...b.keys()].filter(k=>a.get(k)!==b.get(k)),names);assert.equal(a.size,b.size);
 let rem=after.replace('player JPX_WushengSelector=null\n','');for(const n of names)rem=rem.replace(a.get(n),b.get(n));assert.equal(rem,before);
 const action=a.get(names[1]);let body=action.split(/\r?\n/).slice(1,-1).join('\n');
 body=body.replace(/\blocal real array (\w+)/g,'let $1=[]').replace(/\blocal (integer|player|force) /g,'let ').replace(/\bfunction (\w+)/g,'$1').replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s*(.+?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {').replace(/^\s*loop\s*$/gm,'while (true) {').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*)$/gm,'if ($1) break;');
 let clicked=null,triggerPlayer=null,timers=[],destroyed=[],disabled=[],starts=[],selected=[],messages=[];
 const noop=()=>{},ctx={JPX_Wusheng:false,JPX_WushengSelector:null,tkz_JurassicPark_mb:{},tkz_Arrival_Time:'arrival',udg_GameLengthDialogbox:'length',tkz_gametime:Array.from({length:9},(_,i)=>'button'+i),tkz_000:Array.from({length:7},(_,i)=>'survivor'+i),tkz_Dinosaur_mode_trigger:'dino',gg_snd_WelcomeTo1:0,Tka_Z1:10,Trig_Initialization_Func100002:noop,GetTriggerPlayer:()=>triggerPlayer,GetClickedButtonBJ:()=>clicked,Player:i=>i,GetPlayerId:p=>p,GetLocalPlayer:()=>0,GetPlayersEnemies:()=>[],MultiboardDisplay:noop,DisableTrigger:t=>disabled.push(t),DestroyTrigger:t=>destroyed.push(t),DestroyTimer:t=>destroyed.push(t),ForForce:noop,DestroyForce:noop,ConditionalTriggerExecute:t=>starts.push(t),DialogDisplayBJ:noop,DisplayTimedTextToPlayer:(p,x,y,t,msg)=>messages.push(msg),PlaySoundBJ:noop,SelectUnitForPlayerSingle:(u,p)=>selected.push([u,p]),IsTriggerEnabled:()=>false,TriggerSleepAction:noop,TriggerExecute:t=>starts.push(t),CreateTimerDialogBJ:()=>({}),StartTimerBJ:(t,repeat,duration)=>timers.push({t,repeat,duration}),I2S:String,R2I:Math.trunc};
 for(const n of ['DialogCloser','DialogDetect2','Create_Survivors','FixedTimedStarters','FixedTimedStoppers','Enable_Attacks','Five_Minutes_Left','CreatingResources','ResearchPlane'])ctx['gg_trg_'+n]=n;
 vm.createContext(ctx);vm.runInContext('function start(){\n'+body+'\n}',ctx);
 let cases=0;
 for(const mode of [false,true])for(let button=1;button<=8;button++){
  ctx.JPX_Wusheng=mode;ctx.JPX_WushengSelector=3;triggerPlayer=mode?null:3;clicked=mode?null:'button'+button;
  timers=[];destroyed=[];disabled=[];starts=[];selected=[];messages=[];
  ctx.start();const unlimited=mode||button===8;
  assert.equal(ctx.udg_HasPlayerselected,3);assert.deepEqual(selected,[['survivor3',3]]);
  assert(destroyed.includes('DialogCloser')&&destroyed.includes('DialogDetect2'));
  assert.deepEqual(starts,['Create_Survivors','FixedTimedStarters','FixedTimedStoppers','Enable_Attacks','CreatingResources','ResearchPlane']);
  if(unlimited){assert.equal(timers.length,0);assert(destroyed.includes('arrival'));assert(disabled.includes('Five_Minutes_Left'));}
  else assert.deepEqual(timers,[{t:'arrival',repeat:false,duration:[0,900,1800,2700,3600,5400,7200,9000][button]}]);
  if(mode)assert.equal(ctx.JPX_WushengSelector,null);cases++;
 }
 assert(a.get(names[0]).includes('if JPX_Wusheng then\nset JPX_WushengSelector=GetTriggerPlayer()\ncall TriggerExecute(gg_trg_DialogDetect2)\nelse\ncall DialogDisplayBJ(true,udg_GameLengthDialogbox,GetTriggerPlayer())\nendif'));
 return {passed:true,scenarios:cases,wushengForcesUnlimitedWithoutDialog:true,normalTimeChoicesPreserved:true,survivorsResourcesAndPlaneResearchStarted:true,automaticRescueTimerNotStarted:true,selectorPlayerPreserved:true,aircraftEscapeLogicUnchanged:true};
};
