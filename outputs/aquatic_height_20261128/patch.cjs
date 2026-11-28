const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),baseline=JSON.parse(fs.readFileSync(f('baseline.json'))),models=JSON.parse(fs.readFileSync(f('models_audit.json'))),rows=JSON.parse(fs.readFileSync(f('units.json')));
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
for(const m of baseline.maps)assert.equal(hash(m),baseline.sha256);
const value=(r,k)=>r.mods.find(m=>m.key===k)?.value,changes=[];
const targetModels=new Map(models.filter(m=>/S67kk|boss_Shark|yellow_shark|SharkNest/i.test(m.model)).map(m=>[m.model.toLowerCase(),m]));
for(const r of rows){const model=targetModels.get((value(r,'umdl')||'').toLowerCase());if(!model)continue;
 const scale=value(r,'usca');assert(Number.isFinite(scale)&&scale>0);
 const minZ=Math.min(...model.geos.map(g=>g.min[2])),height=Math.ceil(Math.max(0,-minZ)*scale+8);
 const before=structuredClone(r.mods);let m=r.mods.find(m=>m.key==='umvh');if(!m){m={key:'umvh',type:2,tail:'\0\0\0\0'};r.mods.push(m);}m.type=2;m.value=height;
 changes.push({id:r.id,name:value(r,'unam'),model:model.model,scale,minZ,beforeHeight:before.find(m=>m.key==='umvh')?.value??0,height,meshFloorAfter:minZ*scale+height});
 assert(minZ*scale+height>=8-1e-6&&minZ*scale+height<9.01);
 const oldOther=before.filter(m=>m.key!=='umvh'),newOther=r.mods.filter(m=>m.key!=='umvh');assert.deepEqual(newOther,oldOther);
}
assert.equal(changes.filter(c=>c.id.startsWith('aqS')).length,7);assert(changes.some(c=>c.id==='aqN0'));for(let i=0;i<8;i++)assert(changes.some(c=>c.id==='jcs'+i));assert(!changes.some(c=>/^o8C/.test(c.id)));
const ib=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;},out=[fs.readFileSync(f('before.w3u')).subarray(0,4)];
for(let table=0;table<2;table++){const rs=rows.filter(r=>r.table===table);out.push(ib(rs.length));for(const r of rs){out.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),ib(r.mods.length));for(const m of r.mods){out.push(Buffer.from(m.key,'latin1'),ib(m.type));if(m.type===3)out.push(Buffer.from(m.value+'\0'));else if(m.type===0)out.push(ib(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);out.push(b);}out.push(Buffer.from(m.tail,'latin1'));}}}
fs.writeFileSync(f('war3map.w3u'),Buffer.concat(out));
const w=path.join(root,'工具/w3x2lni/w2l.exe'),candidate=f('candidate.w3x');fs.copyFileSync(baseline.maps[0],candidate);
run(w,['putfile',candidate,'war3map.w3u',f('war3map.w3u'),f('put.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.w3u',f('readback.w3u')],path.dirname(w));assert.equal(hash(f('war3map.w3u')),hash(f('readback.w3u')));
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),baseline.maps[0],candidate]);
for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.w3u)\t/.test(line),line);
assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('height_changes.json'),JSON.stringify(changes,null,2));
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:baseline.sha256,after:hash(candidate),archiveDiff:diff,inGameTested:false},null,2));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,forms:changes.length,allEightMegalodonStages:true,allSevenNestSharks:true,onlyHeightChanged:true,mosaUnchanged:true,minimumRestMeshClearance:8,inGameTested:false},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: all shark model users and nest height corrected; only movement height fields changed; archive readback verified.\n');
fs.copyFileSync(path.join(root,'outputs/shark_nest_visual_20261128/deploy.ps1'),f('deploy.ps1'));
console.log(changes.map(c=>({id:c.id,height:c.height,floor:c.meshFloorAfter})));console.log(diff);
