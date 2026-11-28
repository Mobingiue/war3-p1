const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto'),translate=require('./translate.cjs');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),prev=path.join(root,'outputs/aquatic_height_20261128');
const baseline=JSON.parse(fs.readFileSync(path.join(prev,'baseline.json'))),expected=JSON.parse(fs.readFileSync(path.join(prev,'package_validation.json'))).after;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024}),w=path.join(root,'工具/w3x2lni/w2l.exe');
for(const m of baseline.maps)assert.equal(hash(m),expected);fs.writeFileSync(f('baseline.json'),JSON.stringify({maps:baseline.maps,sha256:expected},null,2));
for(const entry of ['war3map.w3u','war3map.j'])run(w,['mpqget',baseline.maps[0],entry,f('before_'+entry)],path.dirname(w));
const b=fs.readFileSync(f('before_war3map.w3u'));let p=4;const rows=[],int=()=>{const x=b.readInt32LE(p);p+=4;return x;},four=()=>{const x=b.toString('latin1',p,p+4);p+=4;return x;};
for(let table=0;table<2;table++){const n=int();for(let i=0;i<n;i++){const base=four(),custom=four(),count=int(),mods=[];for(let j=0;j<count;j++){const key=four(),type=int();let value;if(type===3){const end=b.indexOf(0,p);assert(end>=p);value=b.toString('utf8',p,end);p=end+1;}else if(type===0)value=int();else{value=b.readFloatLE(p);p+=4;}mods.push({key,type,value,tail:four()});}rows.push({table,base,custom,id:table?custom:base,mods});}}assert.equal(p,b.length);
const val=(r,k)=>r.mods.find(m=>m.key===k)?.value,set=(r,key,value,type=3)=>{let m=r.mods.find(m=>m.key===key);if(!m){m={key,tail:'\0\0\0\0'};r.mods.push(m);}Object.assign(m,{type,value});};
const source=rows.find(r=>r.id==='w00X'),sourceAbilities=val(source,'uabi').split(','),combat=sourceAbilities.filter(a=>!['A008','A1E1'].includes(a));
assert.deepEqual(combat,['Aion','ACsk','A06J','A03I','ASqR','A0B6','Ask0']);
const specs=[['models\\S67kk.mdx','Aquatic\\SharkGround.mdx'],['models\\boss_Shark.mdl','Aquatic\\BossSharkGround.mdx'],['models\\yellow_shark.mdl','Aquatic\\YellowSharkGround.mdx'],['Aquatic\\SharkNest.mdl','Aquatic\\SharkNestGround.mdx']];
const assetReports=[],changes=[],imports=[];
for(const [i,[oldModel,newModel]]of specs.entries()){
 const old=f('original_'+i+'.mdx'),out=f('model_'+i+'.mdx');run(w,['mpqget',baseline.maps[0],oldModel.replace(/\.mdl$/i,'.mdx'),old],path.dirname(w));const original=fs.readFileSync(old);
 let min=Infinity;for(let q=4;q<original.length;){const size=original.readUInt32LE(q+4);if(original.toString('ascii',q,q+4)==='GEOS')for(let a=q+8;a<q+8+size;){const len=original.readUInt32LE(a),n=original.readUInt32LE(a+8);for(let j=0;j<n;j++)min=Math.min(min,original.readFloatLE(a+20+j*12));a+=len;}q+=8+size;}
 const dz=Math.max(0,-min)+8,{buffer,report}=translate(original,dz);fs.writeFileSync(out,buffer);assetReports.push({oldModel,newModel,minZBefore:min,minZAfter:min+dz,...report});imports.push({entry:newModel,file:out});
 for(const r of rows.filter(r=>(val(r,'umdl')||'').toLowerCase()===oldModel.toLowerCase())){const before=structuredClone(r.mods);set(r,'umdl',newModel.replace(/\.mdx$/i,'.mdl'));set(r,'umvh',0,2);if(/^aqS[0-6]$/.test(r.id))set(r,'uabi',combat.join(','));changes.push({id:r.id,before,after:r.mods});}
}
assert.equal(changes.length,31);assert.equal(changes.filter(r=>/^aqS[0-6]$/.test(r.id)).length,7);
for(const c of changes){const allowed=new Set(['umdl','umvh',...(/^aqS[0-6]$/.test(c.id)?['uabi']:[])]);assert.deepEqual(c.before.filter(m=>!allowed.has(m.key)),c.after.filter(m=>!allowed.has(m.key)));}
const ib=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;},parts=[b.subarray(0,4)];for(let table=0;table<2;table++){const rs=rows.filter(r=>r.table===table);parts.push(ib(rs.length));for(const r of rs){parts.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),ib(r.mods.length));for(const m of r.mods){parts.push(Buffer.from(m.key,'latin1'),ib(m.type));if(m.type===3)parts.push(Buffer.from(m.value+'\0'));else if(m.type===0)parts.push(ib(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);parts.push(b);}parts.push(Buffer.from(m.tail,'latin1'));}}}fs.writeFileSync(f('war3map.w3u'),Buffer.concat(parts));
let s=fs.readFileSync(f('before_war3map.j'),'utf8');const once=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,b);};
once('function tkz_SharkIs takes',`function tkz_NestSharkIs takes integer id returns boolean
return id=='aqS0' or id=='aqS1' or id=='aqS2' or id=='aqS3' or id=='aqS4' or id=='aqS5' or id=='aqS6'
endfunction
function tkz_SharkIs takes`);
once('if not tkz_SharkIs(JPX_TID(GetUnitTypeId(u))) and not tooth then','if not tkz_SharkIs(JPX_TID(GetUnitTypeId(u))) and not tkz_NestSharkIs(GetUnitTypeId(u)) and not tooth then');
const death=s.match(/^function tkz_SharkDeath takes[^]*?^endfunction/m)[0];once(death,death.replace('    if tkz_SharkIs(id) then',`    if tkz_NestSharkIs(id) then
        call FlushChildHashtable(tkz_SharkHash,GetHandleId(u))
    endif
    if tkz_SharkIs(id) then`));
fs.writeFileSync(f('war3map.j'),s);
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
fs.writeFileSync(f('changes.json'),JSON.stringify({skillSource:'w00X',combatAbilities:combat,excludedNonCombatAbilities:['A008','A1E1'],changes},null,2));fs.writeFileSync(f('model_changes.json'),JSON.stringify(assetReports,null,2));
const candidate=f('candidate.w3x');fs.copyFileSync(baseline.maps[0],candidate);const entries=[{entry:'war3map.j',file:f('war3map.j')},{entry:'war3map.w3u',file:f('war3map.w3u')},...imports];
for(const [i,e]of entries.entries()){run(w,['putfile',candidate,e.entry,e.file,f('put_'+i+'.log')],path.dirname(w));run(w,['mpqget',candidate,e.entry,f('readback_'+i)],path.dirname(w));assert.equal(hash(e.file),hash(f('readback_'+i)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),baseline.maps[0],candidate]);const allowed=new Set(['(attributes)','(listfile)',...entries.map(e=>e.entry.toLowerCase())]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line)){assert(!/^REMOVE/.test(line));assert(allowed.has(line.split('\t')[1].toLowerCase()),line);}assert(/added=4 removed=0/.test(diff));
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,entries:entries.map(e=>({entry:e.entry,sha256:hash(e.file)})),inGameTested:false},null,2));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,units:31,nestSharks:7,translatedModels:4,onlyVerticalModelCoordinatesAndBoundsChanged:true,inGameTested:false},null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: translated model coordinates, object scope and JASS verified; archive readback identical.\n');fs.copyFileSync(path.join(prev,'deploy.ps1'),f('deploy.ps1'));
console.log(assetReports.map(({oldModel,dz,counts})=>({oldModel,dz,counts})));console.log(jass,diff);
