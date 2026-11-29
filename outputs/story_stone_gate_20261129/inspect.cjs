const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe'),map=path.join(root,'侏罗纪公园-始祖复苏.w3x');
for(const e of ['war3map.j','war3map.doo','war3map.w3b','war3map.w3d','war3map.wpm','war3map.w3e'])cp.execFileSync(w,['mpqget',map,e,f('before_'+e)],{cwd:path.dirname(w)});
const {doo}=require('../terrain13_sync_20261127/audit.cjs'),d=doo(fs.readFileSync(f('before_war3map.doo')));
const rows=d.a.filter(d=>/ZTd[678]/.test(d.id)||Math.hypot(d.x+6784,d.y-2176)<450).map(r=>({id:r.id,eid:r.eid,x:r.x,y:r.y,z:r.raw.readFloatLE(16),angle:r.raw.readFloatLE(20),flags:r.raw[36],life:r.raw[37]}));
fs.writeFileSync(f('gate_placements.json'),JSON.stringify(rows,null,2));console.log(rows);
const s=fs.readFileSync(f('before_war3map.j'),'utf8');for(const m of s.matchAll(/^function (\w+) takes[^]*?^endfunction/gm))if(m[1]==='CreateAllDestructables')console.log(m[0].slice(0,2200));
