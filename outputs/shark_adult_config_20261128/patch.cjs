const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),prev=path.join(root,'outputs/shark_ground_mesh_20261128');
const previous=JSON.parse(fs.readFileSync(path.join(prev,'baseline.json'))),expected=JSON.parse(fs.readFileSync(path.join(prev,'package_validation.json'))).after;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024}),w=path.join(root,'工具/w3x2lni/w2l.exe');
for(const m of previous.maps)assert.equal(hash(m),expected);fs.writeFileSync(f('baseline.json'),JSON.stringify({maps:previous.maps,sha256:expected},null,2));
for(const e of ['war3map.w3u','war3map.j'])run(w,['mpqget',previous.maps[0],e,f('before_'+e)],path.dirname(w));
function parse(b){let p=4;const rows=[],int=()=>{const n=b.readInt32LE(p);p+=4;return n;},four=()=>{const s=b.toString('latin1',p,p+4);p+=4;return s;};for(let table=0;table<2;table++){const n=int();for(let i=0;i<n;i++){const base=four(),custom=four(),count=int(),mods=[];for(let j=0;j<count;j++){const key=four(),type=int();let value;if(type===3){const e=b.indexOf(0,p);assert(e>=p);value=b.toString('utf8',p,e);p=e+1;}else if(type===0)value=int();else{value=b.readFloatLE(p);p+=4;}mods.push({key,type,value,tail:four()});}rows.push({table,base,custom,id:table?custom:base,mods});}}assert.equal(p,b.length);return rows;}
const before=fs.readFileSync(f('before_war3map.w3u')),rows=parse(before),original=structuredClone(rows),val=(r,k)=>r.mods.find(m=>m.key===k)?.value;
const get=id=>{const r=rows.find(r=>r.id===id);assert(r,id);return r;},set=(r,key,value,type=3)=>{let m=r.mods.find(m=>m.key===key);if(!m){m={key,tail:'\0\0\0\0'};r.mods.push(m);}Object.assign(m,{type,value});};
const adult=get('jcs3'),medium=get('jcs2'),berserk=get('w00X'),combat=val(berserk,'uabi').split(',').filter(a=>!['A008','A1E1'].includes(a));
const adultArt=['umdl','usca','ussc','uico','umvh','umvf','uclr','uclg','uclb','uani','uaap','uble','ushu','ushw','ushh','ushx','ushy','ushb'];
const changes=[];
for(let i=0;i<7;i++){
 const r=get('aqS'+i),source=i<3?medium:adult,old=structuredClone(r);r.base=source.base;r.mods=structuredClone(source.mods);
 // Copy real model/selection scale records from the existing adult, including the correct binary type.
 for(const key of adultArt){r.mods=r.mods.filter(m=>m.key!==key);const m=adult.mods.find(m=>m.key===key);if(m)r.mods.push(structuredClone(m));}
 set(r,'unam',i<3?'巢穴中型巨齿鲨':'巢穴成年巨齿鲨');set(r,'utip',val(r,'unam'));
 set(r,'utub',(i<3?'中型':'成年')+'巨齿鲨属性，使用狂暴巨齿鲨的战斗技能。浅海鲨鱼巢穴守卫。');
 set(r,'uabi',combat.join(','));
 changes.push({id:r.id,source:source.id,before:old,after:structuredClone(r)});
}
const nest=get('aqN0'),oldNest=structuredClone(nest);set(nest,'umdl','Aquatic\\SharkNest.mdl');set(nest,'usca',val(nest,'usca'),1);changes.push({id:nest.id,before:oldNest,after:structuredClone(nest)});
// Check modelScale/selection scale types against Warcraft's own object metadata.
const metadata=fs.readFileSync(path.join(root,'工具/w3x2lni/data/enUS-1.27.1/mpq/Units/UnitMetaData.slk'),'utf8'),md={};let x=0,y=0;
for(const line of metadata.split(/\r?\n/)){if(!line.startsWith('C;'))continue;const xx=line.match(/;X(\d+)/),yy=line.match(/;Y(\d+)/),v=line.match(/;K(.*)/);if(xx)x=+xx[1];if(yy)y=+yy[1];if(v)(md[y]??={})[x]=v[1].replace(/^"|"$/g,'');}
const types=new Map(Object.values(md).map(r=>[r[1],r[8]]));assert.equal(types.get('usca'),'real');assert.equal(types.get('ussc'),'real');
for(const c of changes)for(const m of c.after.mods.filter(m=>['usca','ussc'].includes(m.key)))assert.equal(m.type,1,c.id+' '+m.key);
for(let i=0;i<7;i++){const r=get('aqS'+i),source=i<3?medium:adult;
 for(const key of ['uhpm','udef','ua1b','ua1d','ua1s','ua1c','ua1r','umvs','ucol','upgr','ugol','ulum'])assert.deepEqual(r.mods.find(m=>m.key===key),source.mods.find(m=>m.key===key),'stats '+r.id+' '+key);
 for(const key of adultArt)assert.deepEqual(r.mods.find(m=>m.key===key),adult.mods.find(m=>m.key===key),'adult art '+r.id+' '+key);
 assert.equal(val(r,'uabi'),combat.join(','));}
for(const r of rows)if(!changes.some(c=>c.id===r.id))assert.deepEqual(r,original.find(o=>o.id===r.id));
const ib=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;},out=[before.subarray(0,4)];for(let table=0;table<2;table++){const rs=rows.filter(r=>r.table===table);out.push(ib(rs.length));for(const r of rs){out.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),ib(r.mods.length));for(const m of r.mods){out.push(Buffer.from(m.key,'latin1'),ib(m.type));if(m.type===3)out.push(Buffer.from(m.value+'\0'));else if(m.type===0)out.push(ib(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);out.push(b);}out.push(Buffer.from(m.tail,'latin1'));}}}
fs.writeFileSync(f('war3map.w3u'),Buffer.concat(out));assert.deepEqual(parse(fs.readFileSync(f('war3map.w3u'))),rows);
let s=fs.readFileSync(f('before_war3map.j'),'utf8');function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
for(let i=0;i<7;i++){const id='aqS'+i,margin=(Number(val(get(id),'ucol'))+16).toFixed(1),re=new RegExp("call SaveReal\\(tkz_SpawnMeta,'"+id+"',1,[0-9.]+\\)",'g'),matches=s.match(re);assert.equal(matches.length,1);once(matches[0],`call SaveReal(tkz_SpawnMeta,'${id}',1,${margin})`);}
const oldRex=s.match(/^function tkz_aqRexType takes[^]*?^endfunction/m)[0];let newRex=oldRex;for(let i=0;i<7;i++)newRex=newRex.replace(new RegExp("elseif id=='aqS"+i+"' then\\nreturn '[^']+'"),`elseif id=='aqS${i}' then\nreturn '${i<3?'o00F':'o00L'}'`);once(oldRex,newRex);
fs.writeFileSync(f('war3map.j'),s);
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass));
// Read every newly selected model from the effective map, not from an assumed source path.
const modelChecks=[];for(const [i,entry]of [...new Set(changes.map(c=>val(c.after,'umdl').replace(/\.mdl$/i,'.mdx')))].entries()){run(w,['mpqget',previous.maps[0],entry,f('model_'+i+'.mdx')],path.dirname(w));assert.equal(fs.readFileSync(f('model_'+i+'.mdx')).toString('ascii',0,4),'MDLX');modelChecks.push({entry,sha256:hash(f('model_'+i+'.mdx'))});}
const candidate=f('candidate.w3x');fs.copyFileSync(previous.maps[0],candidate);for(const entry of ['war3map.w3u','war3map.j']){run(w,['putfile',candidate,entry,f(entry),f(entry+'.log')],path.dirname(w));run(w,['mpqget',candidate,entry,f('readback_'+entry)],path.dirname(w));assert.equal(hash(f(entry)),hash(f('readback_'+entry)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),previous.maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.j|war3map.w3u)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('changes.json'),JSON.stringify({changes,combatSource:berserk.id,combatAbilities:combat,modelChecks,metadataTypes:{usca:types.get('usca'),ussc:types.get('ussc')},oldRex,newRex},null,2));
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,mediumForms:3,adultForms:4,allSevenUseExactAdultArt:true,nestRealScaleTypeCorrected:true,statsExactlyMatchExistingSharks:true,combatExactlyMatchesBerserkShark:true,collisionMetadataUpdated:true,inGameTested:false},null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: exact adult art, source shark stats, metadata numeric types, collision margins and archive readback verified.\n');fs.copyFileSync(path.join(prev,'deploy.ps1'),f('deploy.ps1'));
console.log(changes.map(c=>({id:c.id,source:c.source,model:val(c.after,'umdl'),hp:val(c.after,'uhpm'),armor:val(c.after,'udef'),scale:c.after.mods.find(m=>m.key==='usca')})));console.log(jass,diff);
