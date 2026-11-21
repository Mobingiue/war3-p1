const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync(path.join(__dirname,'patched.j'),'utf8');
const functions=new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
const names=['Trig_EnterHelicopter_Actions','Trig_WinCheck_Conditions','Trig_WinCheck_Actions','Trig_Timesup_Func001C','Trig_Timesup_Func001Func001C','Trig_Timesup_Actions'];
function translate(f){const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1];let body=lines.slice(1,-1).join('\n');body=body.replace(/\/\/[^\n]*/g,'').replace(/\blocal (integer|real|unit|group) /g,'let ').replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*else\s*$/gm,'} else {').replace(/^\s*loop\s*$/gm,'while (true) {').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*)$/gm,'if ($1) break;');return 'function '+name+'(){\n'+body+'\n}';}
let wins=[],losses=[],delays=[],orders=[],players=2;
const noop=()=>{},craft={alive:true,id:'hgyr',x:0,y:0};
const ctx={tkz_escape_active:false,tkz_escape_finished:false,tkz_escape_craft:craft,JPX_GameEnded:false,tkz_escape_timerdialog:null,udg_N_SurvRescued:0,udg_IsAlive:[],udg_HasBoarded:[],udg_HelicopterEnd_Unit:[],tkz_000:[],udg_Dinosaurs_PlayerWin:0,udg_Dinosaurs_Player:9,Tka_Z1:10,PLAYER_SLOT_STATE_PLAYING:1,MAP_CONTROL_USER:1,PLAYER_NEUTRAL_PASSIVE:15,
GetTriggerUnit:()=>craft,GetUnitX:u=>u.x,GetUnitY:u=>u.y,IsUnitAliveBJ:u=>u.alive,IsUnitHidden:u=>!!u.hidden,ShowUnit:(u,show)=>u.hidden=!show,SetUnitInvulnerable:noop,EnableTrigger:noop,DisplayTimedTextToForce:noop,GetPlayersAll:()=>[],GetPlayerName:p=>'P'+p,Player:i=>i,GetTriggeringTrigger:()=>null,DisableTrigger:noop,PauseTimer:noop,DestroyTimerDialog:noop,GetUnitTypeId:u=>u?u.id:0,SetUnitOwner:noop,SetUnitPathing:noop,SetUnitMoveSpeed:noop,SetUnitFlyHeight:noop,StopSoundBJ:noop,PlaySoundBJ:noop,TriggerSleepAction:t=>delays.push(t),IssuePointOrder:(u,o)=>orders.push(o),GetRectCenterX:()=>0,GetRectCenterY:()=>0,GetPlayerSlotState:p=>p<players?1:0,GetPlayerController:()=>1,CustomVictoryBJ:p=>wins.push(p),CustomDefeatBJ:p=>losses.push(p),GetLocalPlayer:()=>0,DisplayTimedTextToPlayer:noop};
for(const key of ['gg_trg_WinCheck','tkz_EnterHelicopter_trigger','udg_Timer5min','JPX_Tick','JPX_WindTimer','JPX_EggTimer','gg_snd_Helicopter','gg_snd_jpark','gg_rct_Exit'])ctx[key]=key;
ctx.TriggerExecute=t=>{assert.equal(t,'gg_trg_WinCheck');ctx.Trig_WinCheck_Actions()};
vm.createContext(ctx);for(const n of names)vm.runInContext(translate(functions.get(n)),ctx);
function reset(active){wins=[];losses=[];delays=[];orders=[];Object.assign(ctx,{tkz_escape_active:active,tkz_escape_finished:false,JPX_GameEnded:false,udg_N_SurvRescued:0,udg_IsAlive:[0,0,0,1,1,1,1,1],udg_HasBoarded:Array(8).fill(0),udg_HelicopterEnd_Unit:[],tkz_escape_craft:craft,tkz_000:Array.from({length:7},(_,i)=>({alive:i<2,hidden:false,id:'h000',x:i===0?0:500,y:0}))});}
const cases=[];
for(let difficulty=1;difficulty<=9;difficulty++){
 // One boards, another misses the deadline: timer executes WinCheck without its early-exit condition.
 reset(true);ctx.udg_DifLevel=Math.min(difficulty,8);ctx.JPX_Wusheng=difficulty===9;
 ctx.Trig_EnterHelicopter_Actions();assert.equal(ctx.udg_N_SurvRescued,1);assert.equal(ctx.Trig_WinCheck_Conditions(),false);
 ctx.Trig_Timesup_Actions();assert.deepEqual(wins,[0]);assert.deepEqual(losses,[1]);assert.deepEqual(orders,['move']);assert.deepEqual(delays,[4,10]);assert(ctx.tkz_escape_finished);
 const n=wins.length;ctx.Trig_WinCheck_Actions();assert.equal(wins.length,n);
 // All remaining survivors board: periodic WinCheck can leave early.
 reset(true);ctx.tkz_000[1].x=20;ctx.Trig_EnterHelicopter_Actions();assert.equal(ctx.Trig_WinCheck_Conditions(),true);ctx.Trig_WinCheck_Actions();assert.deepEqual(wins,[0,1]);assert.deepEqual(losses,[]);
 // Nobody boards: timeout takes the defeat branch.
 reset(true);ctx.Trig_Timesup_Actions();assert.deepEqual(wins,[]);assert.deepEqual(losses,[0]);
 cases.push({difficulty,partialBoardingTimeout:'boarded wins, other player loses',allBoarded:'early departure',noneBoarded:'defeat'});
}
const good=['Trig_Five_Minutes_Left_Actions','Trig_airflyreadytowin_Actions','Trig_airflyoilreadyout_Actions'];
for(const name of good)assert(functions.get(name).includes('call ExecuteFunc("tkz_escape_begin")'));
const pilot=functions.get('Trig_S38_Actions');assert(pilot.includes('call StartTimerBJ(udg_Timer5min,false,300.00)'));assert(!pilot.includes('tkz_escape_begin'));assert(!pilot.includes('set tkz_escape_active=true'));
// S38 records the pilot as boarded, but never activates the escape system.
reset(false);ctx.udg_N_SurvRescued=1;ctx.udg_HasBoarded[1]=1;ctx.tkz_000[0].hidden=true;ctx.tkz_000[1].x=20;
ctx.Trig_EnterHelicopter_Actions();assert.equal(ctx.udg_HasBoarded[2],0);
ctx.Trig_Timesup_Actions();assert.deepEqual(wins,[]);assert.deepEqual(losses,[]);assert.equal(ctx.tkz_escape_finished,false);
const report={passed:true,sourceMapMD5:'a65bec516abb9ea2d9e0e3da02d15229',scope:'Script execution with engine APIs stubbed, not an in-game test',difficultyCases:cases,workingEntrances:good,confirmedMissingActivation:{function:'Trig_S38_Actions',prerequisite:'No earlier rescue event has set tkz_escape_active=true',effect:'Other survivors cannot board; pilot is counted as boarded, but timer expiry returns from WinCheck without victory/defeat',modified:false}};
fs.writeFileSync(path.join(__dirname,'escape_audit.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
