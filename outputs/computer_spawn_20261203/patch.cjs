const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=name=>path.join(__dirname,name);
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const w=path.join(root,'工具/w3x2lni/w2l.exe');
const baseline='995bc80675548cb04938f4dab36d17f727a5be52c16e3015afdbe1784afd7aae';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a.slice(0,90));return s.replace(a,b)};
for(const map of maps)assert.equal(hash(map),baseline,map);
const temps=['before.j','war3map.j','candidate.w3x','readback.j','blizzard.j','put.log'];
try {
  run(w,['mpqget',maps[0],'war3map.j',f('before.j')],path.dirname(w));
  let j=fs.readFileSync(f('before.j'),'utf8');
  j=once(j,'hashtable tkz_breeding_hash=null\n','');
  j=once(j,`function tkz_breeding_tree_expire takes nothing returns nothing\nlocal timer t=GetExpiredTimer()\ncall RemoveDestructable(LoadDestructableHandle(tkz_breeding_hash,GetHandleId(t),0))\ncall FlushChildHashtable(tkz_breeding_hash,GetHandleId(t))\ncall DestroyTimer(t)\nset t=null\nendfunction\n`,'');
  j=once(j,'local timer t=null\nif (id==\'hBmt\' or id==\'hBtr\')','if (id==\'hBmt\' or id==\'hBtr\')');
  j=once(j,`if (id=='hBmt' or id=='hBtr') and GetUnitTypeId(computer)=='h00S' then\nif id=='hBmt' then\nset rally=GetUnitRallyPoint(computer)`,`if (id=='hBmt' or id=='hBtr') and GetUnitTypeId(computer)=='h00S' then\nset rally=GetUnitRallyPoint(computer)`);
  j=once(j,'<=1000000.0 then\nset x=GetLocationX(rally)','<=2250000.0 then\nset x=GetLocationX(rally)');
  j=once(j,`call RemoveLocation(rally)\nendif\nset roll=GetRandomInt(1,6)`,`call RemoveLocation(rally)\nendif\nif id=='hBmt' then\nset roll=GetRandomInt(1,6)`);
  j=once(j,`set t=CreateTimer()\ncall SaveDestructableHandle(tkz_breeding_hash,GetHandleId(t),0,tree)\ncall TimerStart(t,25.0,false,function tkz_breeding_tree_expire)\n`,'');
  j=once(j,'set tree=null\nset t=null\nendfunction\nfunction tkz_breeding_init','set tree=null\nendfunction\nfunction tkz_breeding_init');
  j=once(j,'set tkz_breeding_hash=InitHashtable()\n','');
  assert(!j.includes('tkz_breeding_hash')&&!j.includes('tkz_breeding_tree_expire'));
  fs.writeFileSync(f('war3map.j'),j);
  fs.copyFileSync(maps[0],f('candidate.w3x'));
  run(w,['putfile',f('candidate.w3x'),'war3map.j',f('war3map.j'),f('put.log')],path.dirname(w));
  run(w,['mpqget',f('candidate.w3x'),'war3map.j',f('readback.j')],path.dirname(w));
  assert.equal(hash(f('readback.j')),hash(f('war3map.j')));
  run(w,['mpqget',maps[0],'scripts\\blizzard.j',f('blizzard.j')],path.dirname(w));
  const pjass='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
  const syntax=run(pjass,[path.join(root,'工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j'),f('blizzard.j'),f('war3map.j')]);
  assert(syntax.includes('Parse successful:')&&!syntax.includes('Parse failed:'),syntax);
  const lua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
  const diff=run(lua,[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],f('candidate.w3x')]);
  for(const line of diff.split(/\r?\n/)){if(line.startsWith('ADDED\t')||line.startsWith('REMOVED\t'))throw Error(line);if(line.startsWith('DIFF\t'))assert(['(attributes)','(listfile)','war3map.j'].includes(line.split('\t')[1]),line)}
  const result={passed:true,before:baseline,after:hash(f('candidate.w3x')),script:hash(f('war3map.j')),radius:1500,treeExpires:false,syntax:'pjass-classic passed',archiveDiff:diff.trim(),inGameTested:false};
  if(process.argv.includes('--deploy'))for(const map of maps){assert.equal(hash(map),baseline);fs.copyFileSync(f('candidate.w3x'),map);assert.equal(hash(map),result.after)}
  fs.writeFileSync(f('verification.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({deployed:process.argv.includes('--deploy'),after:result.after,archiveDiff:result.archiveDiff},null,2));
} finally {for(const name of temps)if(fs.existsSync(f(name)))fs.rmSync(f(name))}
