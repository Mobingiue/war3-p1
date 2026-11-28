const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),prev=path.join(root,'outputs/aquatic_expansion_20261128'),w=path.join(root,'工具/w3x2lni/w2l.exe');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const baseline=JSON.parse(fs.readFileSync(f('baseline.json')));for(const m of baseline.maps)assert.equal(hash(m),baseline.sha256);
const candidate=f('candidate.w3x');
run(w,['mpqget',baseline.maps[0],'war3map.j',f('before.j')],path.dirname(w));
run(w,['mpqget',baseline.maps[0],'DinosaurNest.mdx',f('DinosaurNest.mdx')],path.dirname(w));
function span(file){const b=fs.readFileSync(file),pts=[];for(let p=4;p<b.length;){const size=b.readUInt32LE(p+4);if(b.toString('ascii',p,p+4)==='GEOS'){for(let q=p+8;q<p+8+size;){const gs=b.readUInt32LE(q);assert.equal(b.toString('ascii',q+4,q+8),'VRTX');const n=b.readUInt32LE(q+8);for(let i=0;i<n;i++)pts.push([b.readFloatLE(q+12+i*12),b.readFloatLE(q+16+i*12)]);q+=gs;}}p+=size+8;}assert(pts.length);return Math.max(...[0,1].map(k=>Math.max(...pts.map(p=>p[k]))-Math.min(...pts.map(p=>p[k]))));}
const model=path.join(root,'模型和特效/娜迦族建筑物-大珊瑚礁/大珊瑚礁/seagianttownhall.mdx');fs.copyFileSync(model,f('SharkNest.mdx'));
const rows=JSON.parse(fs.readFileSync(path.join(prev,'patched_w3u.json'))),nest=rows.find(r=>r.id==='aqN0'),raptor=rows.find(r=>r.id==='o00H'),value=(r,k)=>r.mods.find(m=>m.key===k)?.value;
for(const c of JSON.parse(fs.readFileSync(f('scale_changes.json'))))rows.find(r=>r.id===c.id).mods.find(m=>m.key==='usca').value=c.after;
const refSpan=span(f('DinosaurNest.mdx'))*value(raptor,'usca'),nestSpan=span(model),scale=refSpan/nestSpan;
function set(key,value,type){let m=nest.mods.find(m=>m.key===key);if(!m){m={key,level:0,data:0,tail:'\0\0\0\0'};nest.mods.push(m);}Object.assign(m,{value,type});}
set('umdl','Aquatic\\SharkNest.mdl',3);set('usca',scale,2);
// Creation is controlled by explicit shallow-water checks, not the inherited land altar placement requirements.
set('upap','',3);set('upar','',3);
const out=[fs.readFileSync(f('war3map.w3u')).subarray(0,4)],int=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;};
for(let table=0;table<2;table++){const rs=rows.filter(r=>r.table===table);out.push(int(rs.length));for(const r of rs){out.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),int(r.mods.length));for(const m of r.mods){out.push(Buffer.from(m.key,'latin1'),int(m.type));if(m.type===3)out.push(Buffer.from(m.value+'\0'));else if(m.type===0)out.push(int(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);out.push(b);}out.push(Buffer.from(m.tail,'latin1'));}}}
fs.writeFileSync(f('war3map.w3u'),Buffer.concat(out));
let s=fs.readFileSync(f('before.j'),'utf8');function once(a,b){assert.equal(s.split(a).length,2,a.slice(0,100));s=s.replace(a,b);}
const oldWorker=s.match(/^function tkz_SpawnWorker takes[^]*?^endfunction/m)[0];
const extra=`if uid=='aqN0' then
// A land-base building may be relocated by CreateUnit on water. Place it on
// the already validated shallow footprint, then validate without its own blocker.
call SetUnitPathing(u,false)
call SetUnitX(u,x)
call SetUnitY(u,y)
if not tkz_SpawnSpotOk(uid,GetUnitX(u),GetUnitY(u),main,shallow) or not tkz_SpawnRoom(uid,GetUnitX(u),GetUnitY(u),u) then
call RemoveUnit(u)
set u=null
else
call SetUnitPathing(u,true)
endif
elseif building then`;
const newWorker=oldWorker.replace('if building then',extra);assert.notEqual(oldWorker,newWorker);once(oldWorker,newWorker);
once('function tkz_aqTick takes',fs.readFileSync(f('nest.j'),'utf8')+'\nfunction tkz_aqTick takes');
once("set u=tkz_SpawnAt(Player(9),'aqN0',tkz_aqNestX[i],tkz_aqNestY[i],270.0,true,true,0)",'set u=tkz_aqSpawnNest(i)');
// The scout and later release ring must follow the accepted fallback position.
once('set tkz_aqNest[i]=u','set tkz_aqNest[i]=u\nset tkz_aqNestX[i]=GetUnitX(u)\nset tkz_aqNestY[i]=GetUnitY(u)');
fs.writeFileSync(f('war3map.j'),s);
const lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const jass=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(prev,'current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const entries=[['war3map.j',f('war3map.j')],['war3map.w3u',f('war3map.w3u')],['Aquatic\\SharkNest.mdx',f('SharkNest.mdx')]];
for(const [i,[entry,file]] of entries.entries()){run(w,['putfile',candidate,entry,file,f('nest_put_'+i+'.log')],path.dirname(w));run(w,['mpqget',candidate,entry,f('nest_read_'+i)],path.dirname(w));assert.equal(hash(file),hash(f('nest_read_'+i)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),baseline.maps[0],candidate]);
for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^(?:DIFF\t(?:\(attributes\)|\(listfile\)|war3map.w3u|war3map.j)\t|ADDED\tAquatic\\SharkNest.mdx$)/.test(line),line);
assert(/added=1 removed=0/.test(diff));
fs.writeFileSync(f('nest_changes.json'),JSON.stringify({raptorVisualSpan:refSpan,nestUnscaledSpan:nestSpan,nestScale:scale,oldWorker,newWorker,model:'娜迦族建筑物-大珊瑚礁/大珊瑚礁/seagianttownhall.mdx',rootCauseConfirmedInEngine:false},null,2));
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:baseline.sha256,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,longNeckForms:20,nestShallowPreAndPostCheck:true,nestPlacementRetries:9,inGameTested:false},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: model scale and shallow nest placement script checked; archive readback verified.\n');
console.log({refSpan,nestSpan,scale});console.log(jass,diff);
