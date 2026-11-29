const fs=require('fs'), path=require('path'), cp=require('child_process'), assert=require('assert/strict'), crypto=require('crypto');
const root=path.resolve(__dirname,'../..'), f=n=>path.join(__dirname,n);
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const baseline='df87daf1e2e7fc4bd5b66062908e5af1ee8996a7d12d4d029a7f20d9a722c19c';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const w=path.join(root,'工具/w3x2lni/w2l.exe'), lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
for(const p of maps)assert.equal(hash(p),baseline,p);
for(const [entry,out] of [['war3map.j','before.j'],['war3map.w3a','before.w3a'],['war3map.wts','before.wts'],['scripts\\blizzard.j','blizzard.j']])run(w,['mpqget',maps[0],entry,f(out)],path.dirname(w));
const original=fs.readFileSync(f('before.j'),'utf8');let s=original;
const changes=[];
function once(text,old,next){assert.equal(text.split(old).length,2,old.slice(0,120));return text.replace(old,next);}
function edit(name,fn){const re=new RegExp('^function '+name+' takes[^]*?^endfunction','m');const old=s.match(re)?.[0];assert(old,name);const next=fn(old);assert.notEqual(old,next);s=once(s,old,next);changes.push({name,before:old,after:next});}
edit('Trig_EatTree_Actions',body=>{
  body=once(body,'local integer tkz_destructable_id=LoadInteger(tkz_Jurassic_Park,17,GetHandleId(tkz_unit))\n','');
  const start=body.indexOf('if tkz_video_is(tkz_unit) then');
  const end=body.indexOf('call AddSpecialEffectTargetUnitBJ');
  assert(start>0 && end>start);
  return body.slice(0,start)+`if not tkz_tree_guard_finish(tkz_unit,krm_z15) then
set tkz_unit=null
return
endif
`+body.slice(end);
});
edit('Trig_EatTree_Actions_debug_2',()=>`function Trig_EatTree_Actions_debug_2 takes nothing returns nothing
local destructable tkz_destructable=GetSpellTargetDestructable()
local unit tkz_unit=GetTriggerUnit()
if not tkz_tree_guard_begin(tkz_unit,tkz_destructable,GetSpellAbilityId()) then
call DisplayTimedTextToPlayer(GetOwningPlayer(tkz_unit),0,0,5.,"只能吞食尚未被吃过的活树，枯树不能再次提供成长。")
call IssueImmediateOrder(tkz_unit,"stop")
set tkz_destructable=null
set tkz_unit=null
return
endif
// Preserve the existing automatic-tree cooldown and approach bookkeeping.
if tkz_forage_hash!=null then
call SaveReal(tkz_forage_hash,2,GetHandleId(tkz_unit),tkz_forage_clock+12.)
call RemoveSavedHandle(tkz_forage_hash,30,GetHandleId(tkz_unit))
call SaveInteger(tkz_forage_hash,31,GetHandleId(tkz_unit),0)
endif
set tkz_destructable=null
set tkz_unit=null
endfunction`);
edit('Trig_EatTree_Actions_debug_1',()=>`function Trig_EatTree_Actions_debug_1 takes nothing returns nothing
local destructable tkz_destructable=GetSpellTargetDestructable()
local unit tkz_unit=GetTriggerUnit()
if not tkz_tree_guard_effect(tkz_unit,tkz_destructable,GetSpellAbilityId()) then
call IssueImmediateOrder(tkz_unit,"stop")
set tkz_destructable=null
set tkz_unit=null
return
endif
set tkz_destructable=null
set tkz_unit=null
endfunction`);
edit('InitTrig_EatTree',body=>{
  body=once(body,'set gg_trg_EatTree=CreateTrigger()','local trigger cancel=CreateTrigger()\nset gg_trg_EatTree=CreateTrigger()');
  return once(body,'\nendfunction',`\ncall TriggerRegisterAnyUnitEventBJ(cancel,EVENT_PLAYER_UNIT_SPELL_ENDCAST)
call TriggerAddCondition(cancel,Condition(function Trig_EatTree_Conditions))
call TriggerAddAction(cancel,function tkz_tree_guard_endcast)
set cancel=null
endfunction`);
});
edit('tkz_forage_cd_transfer',body=>once(body,'if(tkz_o!=tkz_n)then','if(tkz_o!=tkz_n)then\ncall tkz_tree_guard_clear(tkz_old)'));
edit('tkz_forage_act_tree',body=>once(body,'call KillDestructable(tkz_d)\ncall tkz_forage_tree_settle_ex(tkz_u)','if tkz_tree_guard_claim_live(tkz_d) then\ncall KillDestructable(tkz_d)\ncall tkz_forage_tree_settle_ex(tkz_u)\nendif'));
edit('tkz_003',body=>once(body,`if(tkz_Z63Z=="-bt")and(tkz_bug_tree==false)then
set tkz_bug_tree=true
call DisplayTimedTextToPlayer(GetLocalPlayer(),0,0,Tka_Z1,"允许游戏使用恐龙卡树bug")
call DestroyTrigger(tkz_eat_tree_debug_trigger)
call DestroyTrigger(tkz_eat_tree_debug_2_trigger)
endif`,`if(tkz_Z63Z=="-bt")then
call DisplayTimedTextToPlayer(tkz_z05,0,0,Tka_Z1,"卡树漏洞已修复，无法开启重复吞食枯树。")
endif`));
const help='call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF0033-bt|r  允许本局使用恐龙卡树进化的 BUG")\n';
const helpName=[...s.matchAll(/^function (\w+) takes[^]*?^endfunction/gm)].find(m=>m[0].includes(help))?.[1];
assert(helpName);edit(helpName,body=>once(body,help,''));
// Record and reverse all edits before inserting the isolated guard helpers.
let reversed=s;for(const e of [...changes].reverse())reversed=once(reversed,e.after,e.before);assert.equal(reversed,original);
s=once(s,'boolean tkz_bug_tree=false','hashtable tkz_tree_guard=InitHashtable()');
const guard=fs.readFileSync(f('guard.j'),'utf8').replace(/\r\n/g,'\n');
s=once(s,'function tkz_forage_cd_transfer takes',guard+'\nfunction tkz_forage_cd_transfer takes');
assert(!s.includes('tkz_bug_tree'));
assert(!s.includes('call DestroyTrigger(tkz_eat_tree_debug'));
fs.writeFileSync(f('war3map.j'),s);
fs.writeFileSync(f('changes.json'),JSON.stringify(changes,null,2)+'\n');

// Both normal and autocast tooltip states use explicit UTF-8 WTS strings.
const obj=require('./objects.cjs');
const input=fs.readFileSync(f('before.w3a')), model=obj.parse(input,8);
assert.deepEqual(obj.serialize(model),input);
const expected=obj.parse(input,8);
let wts=fs.readFileSync(f('before.wts'),'utf8');
let next=Math.max(...[...wts.matchAll(/^STRING\s+(\d+)/gm)].map(m=>+m[1]))+1;
const strings=[];
function textRef(value){const id=next++;strings.push({id,value});wts+='\r\nSTRING '+id+'\r\n{\r\n'+value+'\r\n}\r\n';return 'TRIGSTR_'+id;}
const title=textRef('吃肉(|cffffcc00C|r)');
const description=textRef('吞食附近生物的残骸，恢复生命并积蓄成长，让恐龙有机会进化为更强大的形态。|n|n|cffffcc00左键：吞食附近尸体。|n右键：开启或关闭自动吃肉。|r|n自动吃肉仅在空闲且附近没有敌人时进行。');
const tooltipChanges=[];
for(const key of ['atp1','aut1','aub1','auu1']){
  const mod=model.custom.find(x=>x.newId==='A1E1').mods.find(m=>m.id===key && m.level===1);
  assert(mod,key);
  const value=['atp1','aut1'].includes(key)?title:description;
  tooltipChanges.push({ability:'A1E1',field:key,before:Buffer.from(mod.value,'latin1').toString('utf8'),after:value});
  mod.value=value;
  expected.custom.find(x=>x.newId==='A1E1').mods.find(m=>m.id===key && m.level===1).value=value;
}
const output=obj.serialize(model);assert.deepEqual(obj.parse(output,8),expected);
fs.writeFileSync(f('war3map.w3a'),output);fs.writeFileSync(f('war3map.wts'),wts);
fs.writeFileSync(f('tooltip_changes.json'),JSON.stringify({changes:tooltipChanges,strings},null,2)+'\n');
const reference=fs.readFileSync(path.join(root,'地图解码/samples/ref2/war3map.j'),'utf8');
const names=['tkz_v51_issue_target_order','Trig_EatTree_Actions','Trig_EatTree_Actions_debug_1','Trig_EatTree_Actions_debug_2','InitTrig_EatTree'];
fs.writeFileSync(f('reference_bazai.j'),names.map(name=>{const m=reference.match(new RegExp('^function '+name+' takes[^]*?^endfunction','m'));assert(m,name);return m[0];}).join('\n\n')+'\n');
const behavior=run(process.execPath,[f('verify.cjs')]);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),f('blizzard.j')]);
assert(/RESULT errors=0 warnings=2/.test(check),check);fs.writeFileSync(f('jass_check.txt'),check);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);
for(const ext of ['j','w3a','wts']){
  run(w,['putfile',candidate,'war3map.'+ext,f('war3map.'+ext),f('put_'+ext+'.log')],path.dirname(w));
  run(w,['mpqget',candidate,'war3map.'+ext,f('readback.'+ext)],path.dirname(w));
  assert.equal(hash(f('readback.'+ext)),hash(f('war3map.'+ext)));
}
const archiveDiff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);
for(const line of archiveDiff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map\.j|war3map\.w3a|war3map\.wts)\t/.test(line),line);
assert(archiveDiff.includes('added=0 removed=0'));
const result={passed:true,before:baseline,after:hash(candidate),reference:'地图解码/samples/ref2/war3map.j',referenceSha256:hash(path.join(root,'地图解码/samples/ref2/war3map.j')),behavior,jass:check,archiveDiff,inGameTested:false};
fs.writeFileSync(f('verification.json'),JSON.stringify(result,null,2)+'\n');
if(process.argv.includes('--deploy')){for(const p of maps)assert.equal(hash(p),baseline);for(const p of maps){fs.copyFileSync(candidate,p);assert.equal(hash(p),result.after);}}
console.log(behavior,check,archiveDiff,result.after);
