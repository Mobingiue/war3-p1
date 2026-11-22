const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto'),obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n),maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'}),md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
fs.mkdirSync(lock);try{
 const before=md5(maps[0]);assert.equal(before,'ccc4ffcdc931e428aaaa908c1ad57456');assert.equal(md5(maps[1]),before);
 for(const ext of ['w3u','j'])run(w2l,['mpqget',maps[0],'war3map.'+ext,local('current.'+ext)]);
 const j=fs.readFileSync(local('current.j'),'utf8').replace(/\r\n/g,'\n'),unitFn=j.match(/^function JPX_UnitId takes[^]*?^endfunction/m)[0];
 const term=unitFn.split('\n    endif\n    if t==0 then')[0],ids=[...term.matchAll(/return '(.{4})'/g)].map(m=>m[1]);assert.deepEqual(ids,['oJZ9','oJZa','oJZb','oJZc','oJZd','oJZe','oJZf','oJZg','oJZh']);
 const bag=j.match(/^function JPX_BagInit takes[^]*?^endfunction/m)[0],bases=Object.fromEntries([...bag.matchAll(/set JPX_BagBase\[(\d+)\]='(.{4})'/g)].map(m=>[m[1],m[2]]));
 const variants=[...bag.matchAll(/set JPX_BagVar\[(\d+)\]='(.{4})'/g)].filter(m=>ids.includes(bases[Math.floor(+m[1]/3)])).map(m=>m[2]);
 const defs={};let section;for(const line of fs.readFileSync(path.join(root,'工具/w3x2lni/data/zhCN-1.24.4/prebuilt/Custom/unit.ini'),'utf8').split(/\r?\n/)){const h=line.match(/^\[(.{4})\]$/);if(h){section=defs[h[1]]={};continue;}const m=line.match(/^weapson=(\d+)/);if(section&&m)section.weapson=+m[1];}
 const r=obj.load(local('current.w3u'),0);assert(r.exact);const all=[...r.model.original,...r.model.custom],changes=[],unchanged=[];
 for(const id of [...ids,...variants]){const u=all.find(o=>o.newId===id);assert(u,id);assert.equal(u.mods.find(m=>m.id==='uaen')?.value??defs[u.oldId]?.weapson,1,'Unexpected additional attack: '+id);const m=u.mods.find(m=>m.id==='ua1c');assert(m&&(m.type===1||m.type===2));const name=Buffer.from(u.mods.find(m=>m.id==='unam').value,'latin1').toString('utf8');
  if(m.value>Math.fround(0.3)){changes.push({id,name,before:m.value,after:Math.fround(0.3)});m.value=0.3;}else unchanged.push({id,name,interval:m.value});
 }
 assert.equal(changes.length,7);assert.equal(unchanged.length,2);
 const bytes=obj.serialize(r.model),restored=obj.parse(bytes,0);assert(obj.serialize(restored).equals(bytes));
 for(const c of changes){const m=restored.custom.find(o=>o.newId===c.id).mods.find(m=>m.id==='ua1c');assert.equal(m.value,Math.fround(0.3));m.value=c.before;}assert(obj.serialize(restored).equals(r.buf));
 fs.writeFileSync(local('patched.w3u'),bytes);fs.copyFileSync(maps[0],local('candidate.w3x'));run(w2l,['putfile',local('candidate.w3x'),'war3map.w3u',local('patched.w3u'),local('put.log')]);run(w2l,['mpqget',local('candidate.w3x'),'war3map.w3u',local('readback.w3u')]);assert(fs.readFileSync(local('readback.w3u')).equals(bytes));
 const archiveDiff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],local('candidate.w3x')]);assert(/RESULT entries=304 .* added=0 removed=0/.test(archiveDiff));assert.deepEqual([...archiveDiff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.w3u']);
 const after=md5(local('candidate.w3x')),apply=process.argv.includes('--apply');for(const p of maps)assert.equal(md5(p),before);if(apply)for(const p of maps){fs.copyFileSync(local('candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,terminalIds:ids,backpackVariants:variants,changes,unchanged,onlyPrimaryAttackIntervalChanged:true,readbackVerified:true,archiveDiff,inGameTested:false};fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
