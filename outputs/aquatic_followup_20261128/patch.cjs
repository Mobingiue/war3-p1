const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),prev=path.join(root,'outputs/aquatic_expansion_20261128');
const maps=JSON.parse(fs.readFileSync(path.join(prev,'baseline.json'))).maps;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const before='eb075de64e33ef48cec53d84a2bf797a4846eb34062ee80cb490d603454fb591';
for(const m of maps)assert.equal(hash(m),before,'Map baseline changed');
const w=path.join(root,'工具/w3x2lni/w2l.exe');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
run(w,['mpqget',maps[0],'war3map.w3u',f('before.w3u')],path.dirname(w));
const original=fs.readFileSync(f('before.w3u')),b=Buffer.from(original),changes=[];
const ids=new Set(['aqL0','aqL1','aqL2','aqL3','aqL4']);
const metadata=JSON.parse(fs.readFileSync(path.join(prev,'object_changes.json')));
for(const row of metadata.bagRows||[])if(ids.has(row.id))for(const id of row.variants)ids.add(id);
// Read the actual installed rows to include every inventory form using this model.
let p=4;const int=()=>{const v=b.readInt32LE(p);p+=4;return v;};
const four=()=>{const v=b.toString('latin1',p,p+4);p+=4;return v;};
for(let table=0;table<2;table++){const count=int();for(let i=0;i<count;i++){
 const base=four(),custom=four(),id=table?custom:base,n=int(),mods=[];
 for(let j=0;j<n;j++){const key=four(),type=int(),offset=p;let value;
 if(type===3){const end=b.indexOf(0,p);assert(end>=p);value=b.toString('utf8',p,end);p=end+1;}
 else if(type===0)value=int();else{value=b.readFloatLE(p);p+=4;}
 four();mods.push({key,type,value,offset});}
 if(mods.some(m=>m.key==='umdl'&&m.value==='Aquatic\\Diplodocus.mdl')){
  const scale=mods.find(m=>m.key==='usca');assert(scale&&[1,2].includes(scale.type));
  b.writeFloatLE(scale.value/2,scale.offset);changes.push({id,before:scale.value,after:b.readFloatLE(scale.offset),offset:scale.offset});
 }
}}
assert.equal(p,b.length);assert.equal(changes.length,20);assert.equal(new Set(changes.map(c=>c.id)).size,20);
for(const id of ['aqL0','aqL1','aqL2','aqL3','aqL4'])assert(changes.some(c=>c.id===id));
const allowed=new Set(changes.flatMap(c=>[0,1,2,3].map(n=>c.offset+n)));
for(let i=0;i<b.length;i++)if(b[i]!==original[i])assert(allowed.has(i));
fs.writeFileSync(f('war3map.w3u'),b);fs.writeFileSync(f('scale_changes.json'),JSON.stringify(changes,null,2));
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);
run(w,['putfile',candidate,'war3map.w3u',f('war3map.w3u'),f('put.log')],path.dirname(w));
run(w,['mpqget',candidate,'war3map.w3u',f('readback.w3u')],path.dirname(w));assert.equal(hash(f('readback.w3u')),hash(f('war3map.w3u')));
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);
for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.w3u)\t/.test(line),line);
assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:before},null,2));
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before,after:hash(candidate),archiveDiff:diff,inGameTested:false},null,2));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,unitForms:20,onlyModelScaleChanged:true,inGameTested:false},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: all 20 long-neck forms have half model scale; only scale bytes changed.\n');
fs.copyFileSync(path.join(prev,'deploy.ps1'),f('deploy.ps1'));
console.log(JSON.stringify(changes.map(({id,before,after})=>({id,before,after})),null,2));console.log(diff);
