const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),previous=path.join(root,'outputs/aquatic_followup_20261128');
const maps=JSON.parse(fs.readFileSync(path.join(previous,'baseline.json'))).maps,expected=JSON.parse(fs.readFileSync(path.join(previous,'package_validation.json'))).after;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
for(const m of maps)assert.equal(hash(m),expected,'Live map changed');
const w=path.join(root,'工具/w3x2lni/w2l.exe');
for(const [entry,name] of [['war3map.w3u','before.w3u'],['war3map.j','before.j'],['Aquatic\\SharkNest.mdx','SharkNest.mdx']])run(w,['mpqget',maps[0],entry,f(name)],path.dirname(w));
const b=fs.readFileSync(f('before.w3u'));let p=4;const rows=[];
const int=()=>{const x=b.readInt32LE(p);p+=4;return x;},four=()=>{const x=b.toString('latin1',p,p+4);p+=4;return x;};
for(let table=0;table<2;table++){const n=int();for(let i=0;i<n;i++){const base=four(),custom=four(),count=int(),mods=[];for(let j=0;j<count;j++){const key=four(),type=int();let value;if(type===3){const end=b.indexOf(0,p);assert(end>=p);value=b.toString('utf8',p,end);p=end+1;}else if(type===0)value=int();else{value=b.readFloatLE(p);p+=4;}mods.push({key,type,value,tail:four()});}rows.push({table,base,custom,id:table?custom:base,mods});}}
assert.equal(p,b.length);const unit=rows.find(r=>r.id==='aqN0');assert(unit);const oldMods=structuredClone(unit.mods);
function set(key,value,type=3){let m=unit.mods.find(m=>m.key===key);if(!m){m={key,tail:'\0\0\0\0'};unit.mods.push(m);}Object.assign(m,{value,type});}
set('unam','鲨鱼巢穴');set('utip','鲨鱼巢穴');set('ides','鲨鱼巢穴：受到攻击或有敌人靠近时放出鲨鱼守卫。');
set('utub','鲨鱼巢穴。仅出现在浅海，受到攻击或有敌人靠近时放出鲨鱼守卫。');
set('uani','upgrade,second');
const out=[b.subarray(0,4)],ib=n=>{const a=Buffer.alloc(4);a.writeInt32LE(n);return a;};
for(let table=0;table<2;table++){const rs=rows.filter(r=>r.table===table);out.push(ib(rs.length));for(const r of rs){out.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),ib(r.mods.length));for(const m of r.mods){out.push(Buffer.from(m.key,'latin1'),ib(m.type));if(m.type===3)out.push(Buffer.from(m.value+'\0'));else if(m.type===0)out.push(ib(m.value));else{const a=Buffer.alloc(4);a.writeFloatLE(m.value);out.push(a);}out.push(Buffer.from(m.tail,'latin1'));}}}
fs.writeFileSync(f('war3map.w3u'),Buffer.concat(out));
let s=fs.readFileSync(f('before.j'),'utf8');const target='set tkz_aqNest[i]=u\nset tkz_aqNestX[i]=GetUnitX(u)';assert.equal(s.split(target).length,2);
s=s.replace(target,`set tkz_aqNest[i]=u
// The supplied model hides its main structure in ordinary Stand.
// Use the complete third-tier form immediately, and retain the tags on idle.
call AddUnitAnimationProperties(u,"upgrade second",true)
call SetUnitAnimationByIndex(u,7)
set tkz_aqNestX[i]=GetUnitX(u)`);
fs.writeFileSync(f('war3map.j'),s);
// Inspect the installed asset: ordinary Stand hides meshes 2/3/5/10/11,
// whereas Stand Upgrade Second exposes all twelve geosets.
const model=fs.readFileSync(f('SharkNest.mdx')),sequences=[],geos=[];
for(let at=4;at<model.length;){const tag=model.toString('ascii',at,at+4),size=model.readUInt32LE(at+4);
 if(tag==='SEQS')for(let q=at+8;q<at+8+size;q+=132)sequences.push({name:model.toString('ascii',q,model.indexOf(0,q)),start:model.readUInt32LE(q+80),end:model.readUInt32LE(q+84)});
 if(tag==='GEOA')for(let q=at+8;q<at+8+size;){const len=model.readUInt32LE(q),id=model.readUInt32LE(q+24),keys=[];let k=q+28;while(k<q+len){const t=model.toString('ascii',k,k+4),count=model.readUInt32LE(k+4),interp=model.readUInt32LE(k+8),dim=t==='KGAO'?1:3;let z=k+16;for(let j=0;j<count;j++){if(t==='KGAO')keys.push({time:model.readUInt32LE(z),alpha:model.readFloatLE(z+4)});z+=4+dim*4*(interp>1?3:1);}k=z;}geos.push({id,stand:keys.find(k=>k.time===61000)?.alpha,complete:keys.find(k=>k.time===101000)?.alpha});q+=len;}
 at+=size+8;
}
assert.equal(sequences[7].name,'Stand Upgrade Second');assert.equal(geos.length,12);assert(geos.every(g=>g.complete===1));assert.equal(geos.filter(g=>g.stand===0).length,5);
const lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),jass=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);
for(const entry of ['war3map.j','war3map.w3u']){run(w,['putfile',candidate,entry,f(entry),f(entry+'.log')],path.dirname(w));run(w,['mpqget',candidate,entry,f('readback_'+entry)],path.dirname(w));assert.equal(hash(f(entry)),hash(f('readback_'+entry)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);
for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.j|war3map.w3u)\t/.test(line),line);
assert(/added=0 removed=0/.test(diff));for(const m of maps)assert.equal(hash(m),expected);
fs.writeFileSync(f('changes.json'),JSON.stringify({id:unit.id,before:oldMods,after:unit.mods,sequences,geos},null,2));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:expected},null,2));
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,completeGeosets:12,ordinaryStandHiddenGeosets:5,name:unit.mods.find(m=>m.key==='unam').value,inGameTested:false},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: full model animation exposes all 12 geosets; name and archive readback verified.\n');
fs.copyFileSync(path.join(previous,'deploy.ps1'),f('deploy.ps1'));console.log(geos);console.log(jass,diff);
