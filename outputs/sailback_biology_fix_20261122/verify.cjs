const assert=require('assert/strict'),vm=require('vm');
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[^]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
function translate(f){
 const lines=f.split(/\r?\n/),name=lines[0].split(' ')[1],params=lines[0].match(/ takes (.*?) returns /)[1];
 const args=params==='nothing'?'':params.split(',').map(p=>p.trim().split(/\s+/)[1]).join(',');
 return `function ${name}(${args}){\n`+lines.slice(1,-1).join('\n').replace(/\/\/[^\n]*/g,'').replace(/\blocal (integer|real|boolean|unit|player|group) (\w+)([^\n]*)/g,(_,t,n,v)=>'let '+n+(v||'=null')).replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bfunction tkz_ub_fanbei_filter/g,'tkz_ub_fanbei_filter').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*elseif\s*(.*?)\s*then\s*$/gm,'} else if ($1) {').replace(/^\s*else\s*$/gm,'} else {').replace(/^\s*endif\s*$/gm,'}').replace(/^\s*loop\s*$/gm,'while(true){').replace(/^\s*endloop\s*$/gm,'}').replace(/^\s*exitwhen (.*?)\s*$/gm,'if ($1) break;').replace(/m=m\/2/g,'m=Math.trunc(m/2)')+'\n}';
}
module.exports=function(before,after,abilities){
 const a=funcs(after),b=funcs(before);assert.deepEqual([...b.keys()].filter(k=>a.get(k)!==b.get(k)).sort(),['tkz_ub_duozi_tick','tkz_ub_init']);assert.deepEqual([...a.keys()].filter(k=>!b.has(k)),['tkz_duozi_hp_bonus']);
 const init=a.get('tkz_ub_init'),old=[...init.matchAll(/set tkz_duozi_ab\[\d+\]='(.{4})'/g)].map(m=>m[1]),ids=[...init.matchAll(/set tkz_duozi_hp_ab\[\d+\]='(.{4})'/g)].map(m=>m[1]);assert.equal(old.length,30);assert.equal(ids.length,20);
 const hp=Object.fromEntries([...abilities.original,...abilities.custom].map(o=>[o.newId,o.mods.find(m=>m.id==='Ilif'&&m.level===1)?.value]));
 ids.forEach((id,i)=>assert.equal(hp[id],2**i));
 const u={kind:0,level:0,count:1,life:1,max:1,ab:new Set()},g=[],g2=[];let adds=0,removes=0;
 const c={UNIT_STATE_LIFE:'life',UNIT_STATE_MAX_LIFE:'max',tkz_duozi_hp_ab:ids,tkz_duozi_ab:old,tkz_ub_g:g,tkz_ub_g2:g2,tkz_ub_fanbei_filter:()=>true,Filter:x=>x,GetPlayableMapRect:()=>0,GetUnitX:()=>0,GetUnitY:()=>0,GroupEnumUnitsInRect:a=>a.push(u),GroupEnumUnitsInRange:a=>a.push(...Array.from({length:u.count},()=>({ally:true})),{ally:false},{ally:false}),FirstOfGroup:a=>a[0]||null,GroupRemoveUnit:(a,x)=>a.splice(a.indexOf(x),1),GroupClear:a=>{a.length=0;},GetOwningPlayer:()=>0,IsUnitAlly:v=>v.ally,GetPlayerTechCountSimple:()=>u.level,GetUnitState:(u,k)=>u[k],SetUnitState:(u,k,v)=>{u[k]=v;},GetUnitAbilityLevel:(u,id)=>u.ab.has(id)?1:0,UnitAddAbility:(u,id)=>{assert(!u.ab.has(id));u.ab.add(id);u.max+=hp[id]||0;adds++;},UnitRemoveAbility:(u,id)=>{assert(u.ab.has(id));u.ab.delete(id);u.max-=hp[id]||0;removes++;},SetUnitAbilityLevel:()=>{},tkz_duozi_grp:u=>u.kind,ModuloInteger:(x,y)=>x%y,I2R:x=>x,R2I:Math.trunc};
 vm.createContext(c);vm.runInContext(translate(a.get('tkz_duozi_hp_bonus'))+'\n'+translate(a.get('tkz_ub_duozi_tick')),c);
 const amounts=[9000,900,450,225,150,84];amounts.forEach((value,i)=>assert.equal(hp[old[i*5]],value));let cases=0;
 for(let kind=0;kind<6;kind++)for(let count=1;count<=30;count++)for(let level=0;level<=20;level++){
  u.kind=kind;u.count=count;u.level=level;u.ab=new Set(old.slice(kind*5,kind*5+5).filter((id,i)=>(count&(1<<i))!==0));
  const other=1234,base=50000,nativeGain=level?Math.round(base*(0.1+0.08*(level-1))):0;
  u.max=base+nativeGain+other+amounts[kind]*count;u.life=u.max*0.37;
  c.tkz_ub_duozi_tick();const bonus=Math.floor((amounts[kind]*count*(100+(level?10+8*(level-1):0))+50)/100);
  assert.equal(u.max,base+nativeGain+other+bonus);assert(Math.abs(u.life/u.max-0.37)<1e-9);assert(!old.some(id=>u.ab.has(id)));
  const addCount=adds,removeCount=removes;c.tkz_ub_duozi_tick();assert.equal(adds,addCount);assert.equal(removes,removeCount);
  // Same unit: fewer allies, changed research, and another tick must remove stale bits.
  u.count=1;u.level=0;c.tkz_ub_duozi_tick();assert.equal(u.max,base+nativeGain+other+amounts[kind]);assert(Math.abs(u.life/u.max-0.37)<1e-9);
  cases++;
 }
 assert.equal(c.tkz_duozi_hp_bonus(0,30,20),707400);assert.equal(c.tkz_duozi_hp_bonus(0,99,99),707400);
 return {cases,repeatTickHasNoAccumulation:true,oldFixedBonusRemoved:true,allyCountAndResearchTransitions:true,lifeRatioAndOtherBonusesPreserved:true,nativeAbilitiesRequireGameTest:true};
};
