const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe'),previous=path.join(root,'outputs/shark_nest_visual_20261128');
const baseline=JSON.parse(fs.readFileSync(path.join(previous,'baseline.json'))),expected=JSON.parse(fs.readFileSync(path.join(previous,'package_validation.json'))).after;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');for(const p of baseline.maps)assert.equal(hash(p),expected);fs.writeFileSync(f('baseline.json'),JSON.stringify({maps:baseline.maps,sha256:expected},null,2));
function extract(entry,file){cp.execFileSync(w,['mpqget',baseline.maps[0],entry,f(file)],{cwd:path.dirname(w)});}
extract('war3map.w3u','before.w3u');extract('war3map.j','before.j');
const b=fs.readFileSync(f('before.w3u'));let p=4;const rows=[],int=()=>{const x=b.readInt32LE(p);p+=4;return x;},four=()=>{const x=b.toString('latin1',p,p+4);p+=4;return x;};
for(let table=0;table<2;table++){const n=int();for(let i=0;i<n;i++){const base=four(),custom=four(),count=int(),mods=[];for(let j=0;j<count;j++){const key=four(),type=int();let value;if(type===3){const e=b.indexOf(0,p);assert(e>=p);value=b.toString('utf8',p,e);p=e+1;}else if(type===0)value=int();else{value=b.readFloatLE(p);p+=4;}mods.push({key,type,value,tail:four()});}rows.push({table,base,custom,id:table?custom:base,mods});}}assert.equal(p,b.length);fs.writeFileSync(f('units.json'),JSON.stringify(rows));
const value=(r,k)=>r.mods.find(m=>m.key===k)?.value;
const units=rows.filter(r=>/鲨|沧龙/.test(value(r,'unam')||''));
fs.writeFileSync(f('units_audit.json'),JSON.stringify(units.map(r=>({id:r.id,base:r.base,name:value(r,'unam'),model:value(r,'umdl'),scale:value(r,'usca'),height:value(r,'umvh'),floor:value(r,'umvf'),move:value(r,'umvt')})),null,2));
const models=[...new Set(units.map(r=>value(r,'umdl')).filter(Boolean))],report=[];
for(const [i,model]of models.entries()){
 const file='model_'+i+'.mdx';extract(model.replace(/\.mdl$/i,'.mdx'),file);const b=fs.readFileSync(f(file)),geos=[],nodes=[],seq=[],textures=[];
 for(let p=4;p<b.length;){const tag=b.toString('ascii',p,p+4),n=b.readUInt32LE(p+4);
 if(tag==='GEOS')for(let q=p+8;q<p+8+n;){const len=b.readUInt32LE(q),ct=b.readUInt32LE(q+8),pts=[];for(let j=0;j<ct;j++)pts.push([0,4,8].map(off=>b.readFloatLE(q+12+j*12+off)));geos.push({count:ct,min:[0,1,2].map(k=>Math.min(...pts.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...pts.map(p=>p[k]))),z50:pts.map(p=>p[2]).sort((a,b)=>a-b)[Math.floor(ct/2)]});q+=len;}
 if(tag==='SEQS')for(let q=p+8;q<p+8+n;q+=132)seq.push({name:b.toString('ascii',q,b.indexOf(0,q)),start:b.readUInt32LE(q+80),end:b.readUInt32LE(q+84)});
 if(tag==='TEXS')for(let q=p+8;q<p+8+n;q+=268)textures.push(b.toString('ascii',q+4,b.indexOf(0,q+4)));
 if(['BONE','HELP'].includes(tag))for(let q=p+8;q<p+8+n;){const len=b.readUInt32LE(q),tracks=[];let k=q+96;while(k<q+len){const tag=b.toString('ascii',k,k+4),ct=b.readUInt32LE(k+4),inter=b.readUInt32LE(k+8),dim=tag==='KGRT'?4:3,keys=[];let v=k+16;for(let j=0;j<ct;j++){keys.push({time:b.readUInt32LE(v),values:Array.from({length:dim},(_,i)=>b.readFloatLE(v+4+4*i))});v+=4+dim*4*(inter>1?3:1);}tracks.push({tag,global:b.readInt32LE(k+12),keys});k=v;}nodes.push({id:b.readInt32LE(q+84),parent:b.readInt32LE(q+88),tracks});q+=len+(tag==='BONE'?8:0);}
 p+=8+n;}
 report.push({model,file,geos,nodes,seq,textures});
}
fs.writeFileSync(f('models_audit.json'),JSON.stringify(report,null,2));console.log(report.map(r=>({model:r.model,geos:r.geos,sequences:r.seq.length})));console.log('units',units.length,'models',models.length);
