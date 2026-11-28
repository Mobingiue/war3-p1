const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe');
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');assert.equal(hash(maps[0]),hash(maps[1]));
const entries=['war3map.j','war3map.w3u','war3map.w3a','war3map.w3t','war3map.w3q','war3map.w3h','war3map.wts','war3map.wpm','war3map.w3e','scripts\\blizzard.j','(listfile)'];
for(const e of entries)cp.execFileSync(w,['mpqget',maps[0],e,f('current_'+e.replaceAll('\\','_'))],{cwd:path.dirname(w)});
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:hash(maps[0])},null,2));
const s=fs.readFileSync(f('current_war3map.j'),'utf8'),functions={};for(const m of s.matchAll(/^function (\w+) takes[^]*?^endfunction/gm))functions[m[1]]=m[0];fs.writeFileSync(f('functions.json'),JSON.stringify(functions));
function parse(file,ext){const b=fs.readFileSync(file);let p=4;const rows=[];const int=()=>{const n=b.readInt32LE(p);p+=4;return n;},id=()=>{const t=b.toString('latin1',p,p+4);p+=4;return t;};for(let table=0;table<2;table++){let n=int();for(let i=0;i<n;i++){const base=id(),custom=id(),count=int(),mods=[];for(let j=0;j<count;j++){const key=id(),type=int();let level=0,data=0;if(['w3a','w3q','w3d'].includes(ext)){level=int();data=int();}let value;if(type===3){let end=b.indexOf(0,p);assert(end>=p);value=b.toString('utf8',p,end);p=end+1;}else if(type===0)value=int();else{value=b.readFloatLE(p);p+=4;}const tail=id();mods.push({key,type,level,data,value,tail});}rows.push({base,id:table?custom:base,custom,table,mods});}}assert.equal(p,b.length);return rows;}
for(const ext of ['w3u','w3a','w3t','w3q','w3h'])fs.writeFileSync(f('current_'+ext+'.json'),JSON.stringify(parse(f('current_war3map.'+ext),ext),null,2));
const ref=path.join(root,'其他地图参考/巨兽/BF4510176B056D7AE1B628BDAE6A200D.w3x');
for(const e of ['war3map.j','war3map.w3u','war3map.w3a','war3map.w3t','war3map.wts','(listfile)'])cp.execFileSync(w,['mpqget',ref,e,f('ref_'+e)],{cwd:path.dirname(w)});
for(const ext of ['w3u','w3a','w3t'])fs.writeFileSync(f('ref_'+ext+'.json'),JSON.stringify(parse(f('ref_war3map.'+ext),ext),null,2));
console.log('BASELINE',hash(maps[0]),'functions',Object.keys(functions).length);
for(const n of ['JPX_GetSpawnRate','JPX_ScaleSpawn','JPX_NightmareMiniWave','JPX_TickActions','Trig_VelociraptorSpawner_Actions'])fs.writeFileSync(f(n+'.j'),functions[n]);
for(const ext of ['w3u','w3t']){const rows=JSON.parse(fs.readFileSync(f('current_'+ext+'.json')));console.log(ext,rows.filter(r=>r.mods.some(m=>m.type===3&&/封|海豹|海狮|鲨|腕龙|暴虐|基因|捕捉网|捕获网|龙巢/.test(m.value))).map(r=>({id:r.id,base:r.base,mods:r.mods.filter(m=>['unam','umdl','umvt','uabi','iabi','icla','iuse','ifil'].includes(m.key))})));}
const rr=JSON.parse(fs.readFileSync(f('ref_w3u.json')));console.log('REF',rr.filter(r=>r.mods.some(m=>m.type===3&&/蛇颈/.test(m.value))).map(r=>({id:r.id,base:r.base,mods:r.mods.filter(m=>['unam','umdl','umvt','uabi'].includes(m.key))})));
