const assert=require('assert/strict');
const functions=s=>new Map([...s.matchAll(/^function (\w+) takes[^\n]*\n[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
module.exports=function(original){
 const f=functions(original);let s=original;
 const once=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,b);};
 const init=f.get('InitTrig_tkz_wave5min');assert(init);
 // Derive the table from the actual map, not a separate hand-maintained roster.
 const bases=new Map([...f.get('JPX_BagInit').matchAll(/set JPX_BagBase\[(\d+)\]='(....)'/g)].map(m=>[+m[1],m[2]]));
 const aliases=new Map([...f.get('JPX_BagInit').matchAll(/set JPX_BagVar\[(\d+)\]='(....)'/g)].map(m=>[m[2],bases.get(Math.floor(+m[1]/3))]));
 const tid=id=>id==='oC35'?'o035':aliases.get(id)||id;
 const predicate=name=>{
  const line=f.get(name).split(/\r?\n/).find(l=>l.startsWith('return id=='));assert(line,name);
  assert(/^return id=='....'(?: or id=='....')*$/.test(line),name);
  return new Set([...line.matchAll(/id=='(....)'/g)].map(m=>m[1]));
 };
 const ancient=predicate('tkz_wave5_is_ancient'),primordial=predicate('tkz_wave5_is_primordial');
 const common=[...init.matchAll(/set tkz_wave5_common\[(\d+)\]='(....)'/g)].map(m=>({index:+m[1],id:m[2]}));
 assert.equal(common.length,104);assert(common.every((r,i)=>r.index===i));
 assert(!original.replace(init,'').match(/set tkz_wave5_common\[/));
 const safe=common.filter(r=>!ancient.has(tid(r.id))&&!primordial.has(tid(r.id)));
 assert.equal(safe.length,103);assert.deepEqual(common.filter(r=>!safe.includes(r)).map(r=>r.id),['oJXP']);
 const old=`set tkz_wave5_safe_count=0
loop
exitwhen tkz_i>=tkz_wave5_common_count
if not tkz_wave5_is_ancient(tkz_wave5_common[tkz_i]) and not tkz_wave5_is_primordial(tkz_wave5_common[tkz_i]) then
set tkz_wave5_safe_common[tkz_wave5_safe_count]=tkz_wave5_common[tkz_i]
set tkz_wave5_safe_count=tkz_wave5_safe_count+1
endif
set tkz_i=tkz_i+1
endloop`;
 assert.equal(init.split(old).length,2);
 const table='// Precomputed from the common pool; preserve the exact order and membership.\n'+safe.map((r,i)=>`set tkz_wave5_safe_common[${i}]=tkz_wave5_common[${r.index}]`).join('\n')+`\nset tkz_wave5_safe_count=${safe.length}`;
 const changed=init.replace('local integer tkz_i=0\n','').replace(old,table);
 once(init,changed);
 const boot=f.get('Tka_z09Z');assert(boot);
 assert.equal(boot.split('call ilku()').length,2);assert.equal(boot.split('call JPX_Start()').length,2);
 // ExecuteFunc runs each zero-argument initializer in a fresh JASS thread.
 // Keep the original sequence and do not introduce timers or delayed readiness.
 once(boot,boot.replace('call ilku()','call ExecuteFunc("ilku")').replace('call JPX_Start()','call ExecuteFunc("JPX_Start")'));
 return {script:s,pool:{commonCount:common.length,safeCount:safe.length,excluded:common.filter(r=>!safe.includes(r)),entries:safe}};
};
