const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),w2l=path.join(root,'工具/w3x2lni/w2l.exe');
const maps=['侏罗纪公园-始祖复苏.w3x','D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'];
const hashes=maps.map(p=>({path:p,md5:crypto.createHash('md5').update(fs.readFileSync(path.join(root,p))).digest('hex')}));
if(!process.argv.includes('--reuse'))for(const entry of ['war3map.j','war3map.w3a','war3map.w3u','war3map.w3t','war3map.w3q','war3map.wts','blizzard.j'])cp.execFileSync(w2l,['mpqget',path.join(root,maps[0]),entry,path.join(__dirname,entry)],{cwd:path.dirname(w2l),stdio:'pipe'});
const s=fs.readFileSync(path.join(__dirname,'war3map.j'),'utf8');
const functions=[...s.matchAll(/^function (\w+) takes[^]*?^endfunction/gm)].map(m=>({name:m[1],line:s.slice(0,m.index).split('\n').length,body:m[0]}));
fs.writeFileSync(path.join(__dirname,'functions.json'),JSON.stringify(functions,null,2));
fs.writeFileSync(path.join(__dirname,'maps.json'),JSON.stringify(hashes,null,2));
const f=functions.find(f=>f.name==='tkz_Special_Survivors');
let jobs=[];for(const m of f.body.matchAll(/^if\(GetRandomInt\(1,(\d+)\)==(\d+)\)then[^]*?^return\s*\nendif/gm)){
const b=m[0],texts=[...b.matchAll(/call tkz_save_your_job\([^\n]*?,"([^]*?)"\)/g)].map(x=>x[1]);
jobs.push({index:jobs.length+1,line:f.line+f.body.slice(0,m.index).split('\n').length-1,enabled:+m[2]>=1&&+m[2]<=+m[1],texts,body:b});}
fs.writeFileSync(path.join(__dirname,'jobs.json'),JSON.stringify(jobs,null,2));
const obj=require('../gameplay_fixes_20261122/objtool.cjs'),objects={};
const wts=fs.readFileSync(path.join(__dirname,'war3map.wts'),'utf8'),strings=Object.fromEntries([...wts.matchAll(/STRING (\d+)[^{]*\{\s*([^]*?)\r?\n\}/g)].map(m=>[+m[1],m[2]]));
const decode=v=>/^TRIGSTR_\d+$/.test(v)?strings[+v.slice(8)]??v:Buffer.from(v,'latin1').toString('utf8');
for(const [ext,n]of [['w3a',8],['w3q',8],['w3u',0],['w3t',0]]){const r=obj.load(path.join(__dirname,'war3map.'+ext),n);if(!r.exact)throw Error('roundtrip '+ext);objects[ext]=Object.fromEntries([...r.model.original,...r.model.custom].map(o=>[o.newId==='\0\0\0\0'?o.oldId:o.newId,{base:o.oldId,mods:o.mods.map(m=>({field:m.id,level:m.level,value:typeof m.value==='string'?decode(m.value):m.value}))}]));}
fs.writeFileSync(path.join(__dirname,'objects.json'),JSON.stringify(objects,null,2));
console.log(JSON.stringify({hashes,functions:functions.length,jobs:jobs.length,enabled:jobs.filter(j=>j.enabled).length}));
