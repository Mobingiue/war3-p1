const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dir=__dirname;
const source=fs.readFileSync(path.join(dir,'current.j'),'utf8');
const targets=['steal_area','relife','moon','weapon_area','food_area','THUNDER','fire','story','bizzard','T1TRAP','typhoon','wind','sunny','weting','carpark_area','TREASURE','cloud','incomemusic3','incomemusic2','incomemusic','incomemusic4','Incoming12','locust','Incomingnear','Incomingnearbaby','unclear_weapon_______u'];
const allowed=new Set(targets.map(x=>'gg_trg_'+x));
const changed=[],seen=new Set();
const head='if(not JPX_FinalDefeated)then\nreturn\nendif\n';
let result=source.replace(/^function (Trig_RandomEvent(?:_\w+)?_Actions) takes[^\n]*\n[\s\S]*?^endfunction/gm,(whole,name)=>{
 const first=whole.indexOf('\n')+1;
 assert(whole.slice(first).startsWith(head),name+' missing original gate');
 const body=whole.slice(first+head.length,-'endfunction'.length);
 const lines=body.match(/[^\n]*\n|[^\n]+$/g)||[];
 const chunks=[];
 for(let i=0;i<lines.length;i++){
  let part=lines[i];
  if(/^if\b|^if\(/.test(part.trim())){
   let depth=1;
   while(depth){assert(i+1<lines.length);const line=lines[++i];part+=line;const code=line.trim();if(/^if\b|^if\(/.test(code))depth++;if(code==='endif')depth--;}
  }
  const calls=[...part.matchAll(/call (?:Conditional)?TriggerExecute\((gg_trg_\w+)\)/g)].map(m=>m[1]);
  const selected=calls.some(x=>allowed.has(x));
  if(selected){assert(calls.every(x=>allowed.has(x)));calls.forEach(x=>seen.add(x));}
  const last=chunks.at(-1);
  if(last&&last.selected===selected)last.text+=part;else chunks.push({selected,text:part});
 }
 if(!chunks.some(c=>c.selected))return whole;
 const rendered=chunks.map(c=>c.selected?c.text:'if JPX_FinalDefeated then // tkz_event_gate_keep\n'+c.text+'endif // tkz_event_gate_keep\n').join('');
 // In the post-final state the exact old statements and their order remain.
 assert.equal(rendered.replace(/^if JPX_FinalDefeated then \/\/ tkz_event_gate_keep\n|^endif \/\/ tkz_event_gate_keep\n/gm,''),body);
 const next=whole.slice(0,first)+rendered+'endfunction';
 const beforeCalls=[...body.matchAll(/call (?:Conditional)?TriggerExecute\((gg_trg_\w+)\)/g)].map(m=>m[1]);
 const afterCalls=[...next.matchAll(/call (?:Conditional)?TriggerExecute\((gg_trg_\w+)\)/g)].map(m=>m[1]);assert.deepEqual(afterCalls,beforeCalls);
 changed.push({name,unlocked:beforeCalls.filter(x=>allowed.has(x)),retained:beforeCalls.filter(x=>!allowed.has(x))});
 return next;
});
assert.equal(changed.length,6);
assert.deepEqual([...seen].sort(),[...allowed].sort());
const beforeFns=new Map([...source.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
const afterFns=new Map([...result.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
assert.equal(beforeFns.size,afterFns.size);
for(const [n,t] of beforeFns)if(!changed.some(c=>c.name===n))assert.equal(afterFns.get(n),t,'unrelated function changed: '+n);
// Verify every event call's eligibility before and after the final boss is defeated.
for(const c of changed){let gates=[];for(const line of afterFns.get(c.name).split('\n')){const code=line.trim();if(/^if\b|^if\(/.test(code))gates.push(code);if(/^endif/.test(code))gates.pop();const m=code.match(/call (?:Conditional)?TriggerExecute\((gg_trg_\w+)\)/);if(m){assert.equal(gates.some(x=>x.includes('tkz_event_gate_keep')),!allowed.has(m[1]),c.name+':'+m[1]);}}assert.equal(gates.length,0);}
fs.writeFileSync(path.join(dir,'patched.j'),result);
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({files:[{entry:'war3map.j',source:'patched.j'}],targets,changed,checks:{unchangedOtherFunctions:true,unchangedBranchStatements:true,all26TargetsUnlocked:true}},null,2));
let deploy=fs.readFileSync(path.join(dir,'../dojo_page1_time_20261120/deploy.ps1'),'utf8')
 .replaceAll('dojo_page1_time','unlock_events')
 .replace("'61719ECE768D55F37F9DAA1F053DF36C'","'0980D692A5EB7B3A8F08724452308850'")
 .replace("@('j','w3q')","@('j')")
 .replaceAll("CheckJass (Join-Path $PSScriptRoot 'locked_current.j')","CheckJass (Join-Path $PSScriptRoot 'patched.j')")
 .replace("$engine=& $classic $common $freshLib (Join-Path $PSScriptRoot 'locked_current.j')","$engine=& $classic $common $freshLib (Join-Path $PSScriptRoot 'patched.j')")
 .replace("@('war3map.w3q','(attributes)','(listfile)')","@('war3map.j','(attributes)','(listfile)')");
fs.writeFileSync(path.join(dir,'deploy.ps1'),'\ufeff'+deploy.replace(/^\ufeff/,''));
fs.copyFileSync(path.join(dir,'../dojo_page1_time_20261120/compare_maps.lua'),path.join(dir,'compare_maps.lua'));
console.log(JSON.stringify({targetCount:targets.length,functions:changed.map(c=>({name:c.name,unlocked:c.unlocked.length,retained:c.retained}))},null,2));
