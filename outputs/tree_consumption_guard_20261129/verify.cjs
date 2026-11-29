const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const f=n=>path.join(__dirname,n),root=path.resolve(__dirname,'../..');
const before=fs.readFileSync(f('before.j'),'utf8'),after=fs.readFileSync(f('war3map.j'),'utf8');
const functions=s=>new Map([...s.matchAll(/^function (\w+) takes[^]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
const oldFns=functions(before),newFns=functions(after);
function compile(source){
  const expr=s=>s.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!');
  return source.split(/\r?\n/).map(line=>{
    let l=line.trim();if(!l||l.startsWith('//'))return '';
    if(l.startsWith('function ')){const m=l.match(/^function (\w+) takes (.*?) returns \w+$/);assert(m,l);return `function ${m[1]}(${m[2]==='nothing'?'':m[2].split(',').map(p=>p.trim().split(' ')[1]).join(',')}) {`;}
    if(l==='endfunction'||l==='endif')return '}';
    if(l==='else')return '} else {';
    if(l.startsWith('elseif'))return '} else if ('+expr(l.slice(6).replace(/then$/,''))+') {';
    if(/^if\b/.test(l))return 'if ('+expr(l.slice(2).replace(/then$/,''))+') {';
    if(l.startsWith('local '))return 'let '+expr(l.replace(/^local \w+ /,''))+';';
    if(/^(call |set )/.test(l))return expr(l.slice(l.indexOf(' ')+1))+';';
    if(l.startsWith('return'))return expr(l)+';';
    throw Error('Unsupported JASS test statement: '+l);
  }).join('\n');
}
function harness(useNew=true){
  let seq=100,event={u:null,d:null,ability:'Aeat'},reward=0,life=0;
  const table=new Map(),oldTable=new Map(),forage=new Map(),orders=[];
  const key=(p,c)=>p+':'+c;
  const ctx={tkz_tree_guard:table,tkz_Jurassic_Park:oldTable,tkz_forage_hash:forage,tkz_forage_clock:10,tkz_bug_tree:false,tkz_grow_last:null,
    tkz_forage_internal:false,tkz_SharkHash:null,tkz_forage_meat:new Set(),tkz_forage_mbusy:new Set(),UNIT_STATE_LIFE:0,UNIT_STATE_MAX_LIFE:1,
    GetHandleId:o=>o?.id||0,GetUnitTypeId:u=>u?.type||0,JPX_TID:x=>x,GetWidgetLife:o=>o?.life||0,GetDestructableTypeId:d=>d?.type||0,GetDestructableLife:d=>d?.life||0,
    GetOwningPlayer:u=>u?.owner??-1,GetPlayerId:p=>p,tkz_video_is:u=>!!u?.video,
    GetTriggerUnit:()=>event.u,GetSpellTargetDestructable:()=>event.d,GetSpellAbilityId:()=>event.ability,
    GetUnitState:(u,k)=>k===0?u.life:100,GetUnitAbilityLevel:(u,id)=>u?.abilities?.includes(id)?1:0,
    IssueImmediateOrder:(u,order)=>{orders.push(order);return true;},DisplayTimedTextToPlayer:()=>{},TriggerSleepAction:()=>{},
    AddSpecialEffectTargetUnitBJ:()=>{},DestroyEffectBJ:()=>{},GetLastCreatedEffectBJ:()=>({}),CreateTextTagUnitBJ:()=>{},GetLastCreatedTextTag:()=>({}),SetTextTagPermanentBJ:()=>{},SetTextTagLifespanBJ:()=>{},
    UnitAddItemByIdSwapped:()=>{},UnitUseItem:()=>{},GetItemOfTypeFromUnitBJ:()=>({}),tkz_mlife_add:(u,n)=>life+=n,tkz_EatTreeGrow:()=>reward++,tkz_video_transfer:()=>{},
    IsUnitInGroup:(u,g)=>g.has(u),GroupAddUnit:(g,u)=>g.add(u),GroupRemoveUnit:(g,u)=>g.delete(u),FlushChildHashtable:(t,p)=>{for(const k of t.keys())if(k.startsWith(p+':'))t.delete(k);},
  };
  for(const type of ['Integer','Boolean','Real','DestructableHandle']){
    ctx['Save'+type]=(t,p,c,v)=>t.set(key(p,c),v);
    ctx['Load'+type]=(t,p,c)=>t.get(key(p,c))??(type==='DestructableHandle'?null:type==='Boolean'?false:0);
  }
  for(const type of ['Handle','Integer','Real','Boolean'])ctx['RemoveSaved'+type]=(t,p,c)=>t.delete(key(p,c));
  vm.createContext(ctx);
  const map=useNew?newFns:oldFns;
  const selected=['tkz_forage_owner_is_player','Trig_EatTree_Actions_debug_2','Trig_EatTree_Actions_debug_1','Trig_EatTree_Actions'];
  if(useNew)selected.unshift(...[...newFns.keys()].filter(n=>n.startsWith('tkz_tree_guard_')),'tkz_forage_cd_transfer');
  for(const name of selected){assert(map.has(name),name);vm.runInContext(compile(map.get(name)),ctx);}
  const unit=(extra={})=>({id:seq++,type:'ow4A',owner:0,life:100,...extra});
  const tree=(extra={})=>({id:seq++,type:'LTlt',life:100,...extra});
  const call=(name,u,d,ability='Aeat')=>{event={u,d,ability};return ctx[name]();};
  return {ctx,table,oldTable,orders,unit,tree,call,get reward(){return reward;},get life(){return life;},
    channel:(u,d,a)=>call('Trig_EatTree_Actions_debug_2',u,d,a),effect:(u,d,a)=>call('Trig_EatTree_Actions_debug_1',u,d,a),finish:(u,d,a)=>call('Trig_EatTree_Actions',u,d,a),cancel:(u,d,a)=>call('tkz_tree_guard_endcast',u,d,a)};
}
const cases=[];
function scenario(name,test){test();cases.push(name);}
scenario('old handlers accept destroyed tree and replay queued callbacks',()=>{
  const h=harness(false),u=h.unit(),d=h.tree({life:0});
  for(let i=0;i<3;i++){h.channel(u,d);h.effect(u,d);h.finish(u,d);}
  assert.equal(h.reward,3);assert.equal(h.life,75);
});
scenario('dead tree cannot authorize growth, including queued late events',()=>{
  const h=harness(),u=h.unit(),d=h.tree({life:0});
  for(let i=0;i<100;i++){h.channel(u,d);h.effect(u,d);h.finish(u,d);}
  assert.equal(h.reward,0);assert.equal(h.life,0);assert.equal(h.table.size,0);
});
const abilities=['Aeat','A0DK','A0DM','A0DL','A0DP','A1E2'];
for(const ability of abilities)scenario('normal live tree consumed once: '+ability,()=>{
  const h=harness(),u=h.unit(),d=h.tree();
  h.channel(u,d,ability);d.life=0;h.effect(u,d,ability);h.finish(u,d,ability);h.cancel(u,d,ability);
  assert.equal(h.reward,1);assert.equal(h.life,25);
  for(let i=0;i<3;i++){h.finish(u,d,ability);h.channel(u,d,ability);h.effect(u,d,ability);h.finish(u,d,ability);}
  assert.equal(h.reward,1);assert.equal(h.life,25);
});
scenario('EFFECT without CHANNEL cannot arm a cast',()=>{
  const h=harness(),u=h.unit(),d=h.tree();h.effect(u,d);h.finish(u,d);assert.equal(h.reward,0);
});
scenario('FINISH without EFFECT cannot pay',()=>{
  const h=harness(),u=h.unit(),d=h.tree();h.channel(u,d);h.finish(u,d);assert.equal(h.reward,0);
});
scenario('interrupted before EFFECT allows retry on the living tree',()=>{
  const h=harness(),u=h.unit(),d=h.tree();h.channel(u,d);h.cancel(u,d);h.effect(u,d);h.finish(u,d);assert.equal(h.reward,0);
  h.channel(u,d);d.life=0;h.effect(u,d);h.finish(u,d);assert.equal(h.reward,1);
});
scenario('interrupted after EFFECT cannot reuse the consumed tree',()=>{
  const h=harness(),u=h.unit(),d=h.tree();h.channel(u,d);d.life=0;h.effect(u,d);h.cancel(u,d);h.finish(u,d);
  h.channel(u,d);h.effect(u,d);h.finish(u,d);assert.equal(h.reward,0);assert.equal(h.life,0);
});
scenario('two dinosaurs competing for one tree get at most one payment',()=>{
  const h=harness(),u=h.unit(),v=h.unit(),d=h.tree();h.channel(u,d);h.channel(v,d);d.life=0;
  h.effect(u,d);h.effect(v,d);h.finish(u,d);h.finish(v,d);assert.equal(h.reward,1);assert.equal(h.life,25);
});
scenario('changed target invalidates the original cast',()=>{
  const h=harness(),u=h.unit(),d=h.tree(),other=h.tree();h.channel(u,d);h.effect(u,other);h.finish(u,d);assert.equal(h.reward,0);
});
scenario('changed ability invalidates the original cast',()=>{
  const h=harness(),u=h.unit(),d=h.tree();h.channel(u,d,'Aeat');h.effect(u,d,'A0DP');h.finish(u,d,'Aeat');assert.equal(h.reward,0);
});
scenario('wrong ability at FINISH cannot consume the earlier cast',()=>{
  const h=harness(),u=h.unit(),d=h.tree();h.channel(u,d,'Aeat');d.life=0;h.effect(u,d,'Aeat');h.finish(u,d,'A0DP');h.finish(u,d,'Aeat');assert.equal(h.reward,0);
});
scenario('null or removed target is rejected',()=>{
  const h=harness(),u=h.unit();for(const d of [null,h.tree({type:0})]){h.channel(u,d);h.effect(u,d);h.finish(u,d);}assert.equal(h.reward,0);
});
scenario('old shared markers cannot grant new authorization',()=>{
  const h=harness(),u=h.unit(),d=h.tree({life:0});h.oldTable.set('15:'+u.id,true);h.oldTable.set('17:'+u.id,d.id);h.oldTable.set('16:'+d.id,true);
  h.ctx.tkz_bug_tree=true;h.effect(u,d);h.finish(u,d);assert.equal(h.reward,0);
});
for(let owner=0;owner<16;owner++)scenario('ownership guard '+owner,()=>{
  const h=harness(),u=h.unit({owner}),d=h.tree();h.channel(u,d);d.life=0;h.effect(u,d);h.finish(u,d);assert.equal(h.reward,owner<=6?1:0);
});
for(const extra of [{video:true},{life:0},{type:0}])scenario('invalid unit '+JSON.stringify(extra),()=>{
  const h=harness(),u=h.unit(extra),d=h.tree();h.channel(u,d);h.effect(u,d);h.finish(u,d);assert.equal(h.reward,0);
});
scenario('unit dies or changes owner after EFFECT',()=>{
  for(const extra of [{life:0},{owner:10},{type:0}]){const h=harness(),u=h.unit(),d=h.tree();h.channel(u,d);d.life=0;h.effect(u,d);Object.assign(u,extra);h.finish(u,d);assert.equal(h.reward,0);}
});
scenario('backpack or evolution replacement discards pending tree permission',()=>{
  const h=harness(),u=h.unit(),next=h.unit(),d=h.tree();h.channel(u,d);d.life=0;h.effect(u,d);
  h.ctx.tkz_forage_cd_transfer(u,next);h.finish(u,d);h.finish(next,d);assert.equal(h.reward,0);
});
scenario('another fresh tree still grants normal growth',()=>{
  const h=harness(),u=h.unit();for(let i=0;i<3;i++){const d=h.tree();h.channel(u,d);d.life=0;h.effect(u,d);h.finish(u,d);h.cancel(u,d);}assert.equal(h.reward,3);
});
scenario('legacy scripted tree path shares the consumed-tree lock',()=>{
  const h=harness(),u=h.unit(),d=h.tree();h.channel(u,d);assert.equal(h.ctx.tkz_tree_guard_claim_live(d),true);d.life=0;h.effect(u,d);h.finish(u,d);assert.equal(h.reward,0);assert.equal(h.ctx.tkz_tree_guard_claim_live(d),false);
});
scenario('consumed tree cannot be claimed again even if revived',()=>{
  const h=harness(),u=h.unit(),d=h.tree();h.channel(u,d);d.life=0;h.effect(u,d);h.finish(u,d);d.life=100;h.channel(u,d);h.effect(u,d);h.finish(u,d);assert.equal(h.reward,1);
});
assert(newFns.get('InitTrig_EatTree').includes('EVENT_PLAYER_UNIT_SPELL_ENDCAST'));
assert(!after.includes('tkz_bug_tree'));
assert(!after.includes('DestroyTrigger(tkz_eat_tree_debug'));
assert(!newFns.get('Trig_EatTree_Actions').includes('TriggerSleepAction'));
for(const name of ['tkz_EatTreeGrow','tkz_EatMeatGrow','tkz_forage_tree_auto','tkz_treechat_action','tkz_meat_scan_action'])assert.equal(newFns.get(name),oldFns.get(name),name);
const obj=require('./objects.cjs');
const ability=obj.parse(fs.readFileSync(f('war3map.w3a')),8).custom.find(x=>x.newId==='A1E1');
const strings=new Map([...fs.readFileSync(f('war3map.wts'),'utf8').matchAll(/STRING\s+(\d+)\s*\{\r?\n([^]*?)\r?\n\}/g)].map(m=>[+m[1],m[2]]));
const text=key=>{const ref=ability.mods.find(m=>m.id===key).value;assert(/^TRIGSTR_\d+$/.test(ref));const t=strings.get(+ref.slice(8));assert(t);return t;};
assert.equal(text('atp1'),text('aut1'));assert.equal(text('aub1'),text('auu1'));
assert(text('aub1').includes('残骸')&&text('aub1').includes('右键：开启或关闭自动吃肉'));
assert(fs.readFileSync(f('war3map.wts'),'utf8').startsWith(fs.readFileSync(f('before.wts'),'utf8')));
const report={passed:true,scenarios:cases.length,cases,actualJassHandlersExecutedInMock:true,oldDeadTreeAuthorizationDemonstrated:true,normalAndAutocastTooltipsResolved:true,inGameReproduced:false};
fs.writeFileSync(f('behavior_tests.json'),JSON.stringify(report,null,2)+'\n');
console.log('PASS: '+cases.length+' tree-consumption scenarios; normal/autocast Chinese tooltips resolve.');
