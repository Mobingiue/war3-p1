const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto'),obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n),maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock'),apply=process.argv.includes('--apply');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'}),md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
fs.mkdirSync(lock);try{
 const before=md5(maps[0]);assert.equal(before,'7d0ea2947113f424b0a909f0b9aa8ab9');assert.equal(md5(maps[1]),before);
 for(const ext of ['j','w3a'])run(w2l,['mpqget',maps[0],'war3map.'+ext,local('health-current.'+ext)]);
 run(w2l,['mpqget',maps[0],'scripts\\blizzard.j',local('blizzard.j')]);
 const original=fs.readFileSync(local('health-current.j'),'utf8'),patched=require('./transform.cjs')(original);fs.writeFileSync(local('health-patched.j'),patched);
 const r=obj.load(local('health-current.w3a'),8);assert(r.exact);const all=[...r.model.original,...r.model.custom],source=all.find(o=>o.newId==='A1G0'),ids=require('./transform.cjs').ids;
 for(const [i,id]of ids.entries()){assert(!all.some(o=>o.newId===id||o.oldId===id));assert(!original.includes("'"+id+"'"));const copy={...source,newId:id,mods:source.mods.map(m=>({...m,levelRaw:m.levelRaw?Buffer.from(m.levelRaw):null}))};copy.mods.find(m=>m.id==='Ilif').value=2**i;r.model.custom.push(copy);}
 const tip=all.find(o=>o.newId==='A104').mods.find(m=>m.id==='aub1'&&m.level===1),oldTip=tip.value;
 tip.value=Buffer.from('被动：700范围内拥有“多子多福”的友军越多，额外生命越高（含自身，最多30名）。额外生命保留各成长形态原有的族群加成基数，同时享受恐龙饮食研究的生命加成。|n每3秒刷新；同伴数量或研究等级变化时重新计算，并保持当前生命比例。','utf8').toString('latin1');
 const bytes=obj.serialize(r.model);assert(obj.serialize(obj.parse(bytes,8)).equals(bytes));fs.writeFileSync(local('health-patched.w3a'),bytes);
 const restored=obj.parse(bytes,8);restored.custom=restored.custom.filter(o=>!ids.includes(o.newId));restored.custom.find(o=>o.newId==='A104').mods.find(m=>m.id==='aub1'&&m.level===1).value=oldTip;assert(obj.serialize(restored).equals(r.buf));
 const behavior=require('./verify.cjs')(original,patched,r.model);
 const syntax=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),local('health-patched.j'),local('blizzard.j')]);assert(syntax.includes('RESULT errors=0'),syntax);
 const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',local('blizzard.j'),local('health-patched.j')]);
 fs.copyFileSync(maps[0],local('health-candidate.w3x'));
 for(const ext of ['j','w3a']){run(w2l,['putfile',local('health-candidate.w3x'),'war3map.'+ext,local('health-patched.'+ext),local(ext+'.put.log')]);run(w2l,['mpqget',local('health-candidate.w3x'),'war3map.'+ext,local('health-readback.'+ext)]);assert.equal(md5(local('health-readback.'+ext)),md5(local('health-patched.'+ext)));}
 const archiveDiff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],local('health-candidate.w3x')]);assert(/RESULT entries=304 .* added=0 removed=0/.test(archiveDiff));assert.deepEqual([...archiveDiff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a']);
 for(const p of maps)assert.equal(md5(p),before);const after=md5(local('health-candidate.w3x'));
 if(apply)for(const p of maps){fs.copyFileSync(local('health-candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,behavior,syntax,pjass,archiveDiff,newAbilities:ids,tooltipUpdated:'A104',readbackVerified:true,inGameTested:false};fs.writeFileSync(local('health-verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
