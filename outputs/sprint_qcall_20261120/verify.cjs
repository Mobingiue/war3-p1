const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8'),source=read('patched.j');
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
const before=funcs(read('current.j')),after=funcs(source);
function convert(s){return s.split(/\r?\n/).map(l=>{
 l=l.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!').replace(/\bfunction (\w+)(?=\))/g,'$1');
 if(l.startsWith('function ')){const m=l.match(/^function (\w+) takes (.*?) returns \w+$/);return 'function '+m[1]+'('+(m[2]==='nothing'?'':m[2].split(',').map(x=>x.trim().split(' ')[1]).join(','))+'){';}
 if(l==='endfunction'||l==='endif'||l==='endloop')return '}';if(l==='loop')return 'while(true){';if(l.startsWith('exitwhen '))return 'if('+l.slice(9)+')break;';
 const c=l.match(/^(if|elseif)\s*(.*?)\s*then(?:\/\/.*)?$/);if(c)return (c[1]==='elseif'?'} else ':'')+'if('+c[2]+'){';
 if(l==='else')return '} else {';
 if(l.startsWith('local '))return l.replace(/^local \w+ /,'let ')+';';
 return l.replace(/^(set |call )/,'')+';';
}).join('\n');}
let u,order='',chat='',player=0,adds=0,full=0,itemOnly=0,warnings=0;
const ctx={UNIT_STATE_MANA:'mana',udg_Running:[],tkz_gamemode:[],MoZ_cleaning:false,GetTriggerUnit:()=>u,GetEnumUnit:()=>u,GetOwningPlayer:u=>u.owner,GetConvertedPlayerId:p=>p+1,GetIssuedOrderIdBJ:()=>order,String2OrderIdBJ:s=>s,Alive:u=>u.life>0.405,GetWidgetLife:u=>u.life,GetUnitAbilityLevel:(u,id)=>u.abilities.has(id)?1:0,UnitAddAbility:(u,id)=>{adds++;u.abilities.add(id);},UnitAddAbilityBJ:(id,u)=>ctx.UnitAddAbility(u,id),UnitRemoveAbility:(u,id)=>u.abilities.delete(id),UnitRemoveAbilityBJ:(id,u)=>u.abilities.delete(id),UnitRemoveBuffBJ:(id,u)=>u.abilities.delete(id),UnitHasBuffBJ:(u,id)=>u.abilities.has(id),GetUnitState:(u,f)=>u[f],SetUnitManaBJ:(u,n)=>u.mana=n,Trig_Run_Func001C:()=>u.mana>=3,IssueImmediateOrder:(u,o)=>{if(o==='unimmolation')u.abilities.delete('B000');return true;},DisplayTimedTextToPlayer:()=>{},Trig_Out_of_Breath_Func002Func001Func014A:()=>warnings++,GetEventPlayerChatString:()=>chat,GetTriggerPlayer:()=>player,Player:i=>i,StringCase:(s,upper)=>upper?s.toUpperCase():s.toLowerCase(),SubStringBJ:(s,a,b)=>s.slice(a-1,b),tkz_ground_cleanup_run:()=>itemOnly++,MoZ_Clean:()=>full++};
vm.createContext(ctx);
for(const name of ['Trig_Run_Conditions','Trig_Stop_Running_Conditions','Trig_Run_Actions','Trig_Stop_Running_Actions','Trig_Out_of_Breath_Func002A','MoZ_Action'])vm.runInContext(convert(after.get(name)),ctx);
u={owner:0,life:100,mana:100,abilities:new Set(['A001'])};order='immolation';assert(ctx.Trig_Run_Conditions());for(let i=0;i<100;i++)ctx.Trig_Run_Actions();assert.equal(adds,1);
for(let i=0;i<100;i++){ctx.Trig_Stop_Running_Actions();assert(!u.abilities.has('A0EP'));assert.equal(ctx.udg_Running[1],false);ctx.Trig_Run_Actions();assert(u.abilities.has('A0EP'));}assert.equal(adds,101);
u.abilities.add('B000');u.mana=0;ctx.Trig_Out_of_Breath_Func002A();assert(!u.abilities.has('A0EP'));assert(!u.abilities.has('B000'));assert.equal(ctx.udg_Running[1],false);assert.equal(u.mana,1);
u.mana=100;u.abilities.add('A0EP');ctx.Trig_Out_of_Breath_Func002A();assert(!u.abilities.has('A0EP'));
u.abilities.clear();assert(!ctx.Trig_Run_Conditions());order='unimmolation';assert(!ctx.Trig_Stop_Running_Conditions());
for(player=0;player<12;player++){chat='-qcall';ctx.MoZ_Action();chat='-qc1';ctx.MoZ_Action();chat='-qc';ctx.MoZ_Action();}assert.equal(full,1);assert.equal(itemOnly,12);
vm.runInContext(convert(after.get('MoZ_Clean')),ctx);player=1;ctx.MoZ_Clean(1);assert.equal(ctx.MoZ_cleaning,false);
assert(!source.includes('tkz_rspeed'));assert(!after.get('Trig_Out_of_Breath_Func002A').includes('ForGroup'));
for(const name of ['Trig_Run_Actions','Trig_Stop_Running_Actions','Trig_Out_of_Breath_Func002A'])assert(!after.get(name).includes('SetUnitMoveSpeed'));
for(const name of ['tkz_long_fist_acquire','tkz_ground_cleanup_run','tkz_ground_cleanup_first','tkz_forage_ai_eat_off','tkz_forage_ai_eat_off_tick'])assert.equal(after.get(name),before.get(name));
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js'),a=obj.load(path.join(__dirname,'current.w3u'),0).model,b=obj.load(path.join(__dirname,'patched.w3u'),0).model;
let changes=0;for(const group of ['original','custom'])for(let i=0;i<a[group].length;i++){const x=a[group][i],y=b[group][i];assert.equal(x.newId,y.newId);if(JSON.stringify(x)!==JSON.stringify(y)){assert(['oJXJ','j063','j064','j065'].includes(x.newId));changes++;for(let k=0;k<x.mods.length;k++){const v=x.mods[k],w=y.mods[k];if(['usca','ussc'].includes(v.id))assert.equal(w.value,v.value/2);else assert.deepEqual(w,v);}}}assert.equal(changes,4);
const report={sprintOnIdempotent:true,repeated100OnOffCycles:true,noPeriodicBaseSpeedOverwrite:true,exhaustionAndStaleAuraCleanup:true,nonRunningAbilitiesExcluded:true,qcallRedOnly:true,qcRetired:true,qc1AllPlayersPreserved:true,longFistAndPriorFixesUnchanged:true,scaledVariants:4,modelScale:[4.16,2.08],inGameTested:false};fs.writeFileSync(path.join(__dirname,'verification.json'),JSON.stringify(report,null,2));console.log(report);
