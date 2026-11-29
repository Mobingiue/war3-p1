const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe');
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const expected='5458cd856c72a01e0a7b9b51f4fe12dfd2a4d92eed74718674465339acf6d87b';for(const p of maps)assert.equal(hash(p),expected);
run(process.execPath,[f('inspect.cjs')]);const rows=JSON.parse(fs.readFileSync(f('before_w3u.json'))),changes=[];
const snipers=rows.filter(r=>r.mods.some(m=>m.key==='unam'&&/狙杀者/.test(m.value)));
const sharkIds=['jcs0','jcs1','jcs2','jcs3','jcs4','jcs5','jcs6','w009','w00X','w01G','w01X','w021','w022','w023','w02H','w02I','w02R','wF0X','aqS0','aqS1','aqS2','aqS3','aqS4','aqS5','aqS6','aqD0'];
assert.equal(snipers.length,20);assert.equal(sharkIds.length,26);
function set(r,key,value){const m=r.mods.find(m=>m.key===key);assert(m,r.id+' '+key);changes.push({id:r.id,key,before:m.value,after:value});m.value=value;}
for(const r of snipers){for(const key of ['ua1r','uacq']){const m=r.mods.find(x=>x.key===key);assert.equal(m.value,1200,r.id+' '+key);set(r,key,1000);}const upgrade=r.mods.find(m=>m.key==='upgr');assert.equal(upgrade.value,'R00B,Rhri');set(r,'upgr','R00B');}
for(const id of sharkIds){const r=rows.find(x=>x.id===id);assert(r);const m=r.mods.find(x=>x.key==='upgr');assert(m);assert.equal(m.value,'',id);set(r,'upgr','R00B');}
const i=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;},chunks=[fs.readFileSync(f('before.w3u')).subarray(0,4)];
for(let table=0;table<2;table++){const subset=rows.filter(r=>r.table===table);chunks.push(i(subset.length));for(const r of subset){chunks.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),i(r.mods.length));for(const m of r.mods){chunks.push(Buffer.from(m.key),i(m.type));if(m.type===3)chunks.push(Buffer.from(m.value+'\0'));else if(m.type===0)chunks.push(i(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);chunks.push(b);}chunks.push(Buffer.from(m.tail,'latin1'));}}}
fs.writeFileSync(f('war3map.w3u'),Buffer.concat(chunks));fs.writeFileSync(f('changes.json'),JSON.stringify(changes,null,2));
run(process.execPath,[f('verify.cjs')]);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);run(w,['putfile',candidate,'war3map.w3u',f('war3map.w3u'),f('put.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.w3u',f('readback.w3u')],path.dirname(w));assert.equal(hash(f('readback.w3u')),hash(f('war3map.w3u')));
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.w3u)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:expected},null,2));fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),archiveDiff:diff,inGameTested:false},null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: all 20 sniper variants 1000 range and no Rhri; 26 active shark variants gain R00B; MPQ readback matched.\n');fs.copyFileSync(path.join(root,'outputs/story_stone_gate_20261129/deploy.ps1'),f('deploy.ps1'));console.log(diff);
