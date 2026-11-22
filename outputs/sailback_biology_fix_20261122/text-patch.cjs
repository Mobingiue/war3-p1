const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto'),obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n),maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'}),md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
fs.mkdirSync(lock);try{
 const before=md5(maps[0]);assert.equal(before,'0d7ab606e4528fbcbe7133119bbdc4c9');assert.equal(md5(maps[1]),before);
 run(w2l,['mpqget',maps[0],'war3map.w3a',local('text-current.w3a')]);
 const r=obj.load(local('text-current.w3a'),8);assert(r.exact);const unit=r.model.custom.find(o=>o.newId==='A104'),m=unit.mods.find(m=>m.id==='aub1'&&m.level===1),old=m.value;
 const text='帆背龙彼此守望，族群越兴旺，个体便越坚韧。更完善的饲养与照料，也能让这份生命力愈发旺盛。';assert(!/[0-9%]|范围|层数|刷新|冷却/.test(text));m.value=Buffer.from(text,'utf8').toString('latin1');
 const bytes=obj.serialize(r.model);m.value=old;assert(obj.serialize(r.model).equals(r.buf));assert(obj.serialize(obj.parse(bytes,8)).equals(bytes));fs.writeFileSync(local('text-patched.w3a'),bytes);
 fs.copyFileSync(maps[0],local('text-candidate.w3x'));run(w2l,['putfile',local('text-candidate.w3x'),'war3map.w3a',local('text-patched.w3a'),local('text.put.log')]);run(w2l,['mpqget',local('text-candidate.w3x'),'war3map.w3a',local('text-readback.w3a')]);assert(fs.readFileSync(local('text-readback.w3a')).equals(bytes));
 const archiveDiff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],local('text-candidate.w3x')]);assert(/RESULT entries=304 .* added=0 removed=0/.test(archiveDiff));assert.deepEqual([...archiveDiff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.w3a']);
 const after=md5(local('text-candidate.w3x'));for(const p of maps)assert.equal(md5(p),before);const apply=process.argv.includes('--apply');if(apply)for(const p of maps){fs.copyFileSync(local('text-candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,installed:apply,field:'A104.aub1[1]',text,onlyTooltipChanged:true,readbackVerified:true,archiveDiff};fs.writeFileSync(local('text-verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
