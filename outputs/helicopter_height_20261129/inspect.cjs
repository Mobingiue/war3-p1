const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe'),map=path.join(root,'侏罗纪公园-始祖复苏.w3x');
for(const ext of ['j','w3u','w3a','w3t','wts'])cp.execFileSync(w,['mpqget',map,'war3map.'+ext,f('before.'+ext)],{cwd:path.dirname(w)});
const src=fs.readFileSync(path.join(root,'outputs/aquatic_expansion_20261128/inspect.cjs'),'utf8');
const parse=eval('('+src.slice(src.indexOf('function parse('),src.indexOf("\nfor(const ext of ['w3u'"))+')');
const strings={};for(const m of fs.readFileSync(f('before.wts'),'utf8').matchAll(/STRING (\d+)[^{]*\{\r?\n([^]*?)\r?\n\}/g))strings[+m[1]]=m[2];
for(const ext of ['w3u','w3a','w3t']){const rows=parse(f('before.'+ext),ext);fs.writeFileSync(f('before_'+ext+'.json'),JSON.stringify(rows,null,2));for(const r of rows)if(r.id==='I07B'||r.id==='IqSB'||r.mods.some(m=>typeof m.value==='string'&&m.value.split(',').includes('I07B')))console.log(ext,JSON.stringify({...r,mods:r.mods.map(m=>({...m,value:typeof m.value==='string'?m.value.replace(/TRIGSTR_(\d+)/g,(_,n)=>strings[+n]??_):m.value}))}));}
