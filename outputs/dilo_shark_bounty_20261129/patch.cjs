const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe');
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const expected=hash(maps[0]);assert(['829b267eea319a0dcb71afb57cc599e441b3ae64984d3f78d3f9e8de651f6105','1455f347b26ac971ea3e1519c7c232b5400a0650dfde18918b737824d6bea659'].includes(expected));assert.equal(hash(maps[1]),expected);
run(process.execPath,[f('inspect.cjs')]);
let s=fs.readFileSync(f('before.j'),'utf8');const initial=s,edits=[];
function replace(a,b,count=1){assert.equal(s.split(a).length-1,count,a);s=s.split(a).join(b);edits.push({before:a,after:b,count});}
const body=n=>s.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))?.[0];
// Accept either the committed map or our uncommitted draft; discard draft refill behavior.
if(body('JPX_HormPoolRaw')){for(const n of ['tkz_spawn_is_dilo','JPX_HormPool','tkz_wave5_balance_dilo'])replace(body(n),'');replace('function JPX_HormPoolRaw ','function JPX_HormPool ');replace('set tkz_t=tkz_wave5_balance_dilo(tkz_t)\n','');}
const normalized=s;
const ids=['u045','u02G','oJXB','oJXA','oJX9','oJX8','oJX7','oJX6','oJX5','oJX4','oJX3','oJX2','o045','o03P','o03O','o03I','o02G','o02E','o02D','o02C','o01S','o01M','o01K','o013','o002','k02G'];
const helper=`function tkz_spawn_dilo_roll takes integer raw returns integer
local integer id=JPX_TID(raw)
if ${ids.map(id=>`id=='${id}'`).join(' or ')} then
if GetRandomInt(0,1)==1 then
return 0
endif
endif
return raw
endfunction`;
const pool=body('JPX_HormPool');replace(pool,helper+'\n'+pool.replace('function JPX_HormPool ','function JPX_HormPoolRaw ')+'\nfunction JPX_HormPool takes boolean top returns integer\nreturn tkz_spawn_dilo_roll(JPX_HormPoolRaw(top))\nendfunction');
const wave=body('tkz_wave5_fire');replace(wave,wave.replace('set tkz_t=tkz_wave5_tier_type(tkz_t)\nset tkz_l=tkz_wave5_pick()','set tkz_t=tkz_wave5_tier_type(tkz_t)\nset tkz_t=tkz_spawn_dilo_roll(tkz_t)\nif tkz_t!=0 then\nset tkz_l=tkz_wave5_pick()').replace('set tkz_i=tkz_i+1','endif\nset tkz_i=tkz_i+1'));
replace("elseif uid=='o02R' then\nreturn 'jcs6'","elseif uid=='o02R' then\nreturn 'jcs5'");
const reverse=body('tkz_aqRexType');replace(reverse,reverse.replace("elseif id=='jcs5' then\nreturn 'o025'","elseif id=='jcs5' then\nreturn 'o02R'").replace("elseif id=='w02I' then\nreturn 'o02I'","elseif id=='w02I' then\nreturn 'o02R'").replace("elseif id=='jcs6' then\nreturn 'o02R'","elseif id=='jcs6' then\nreturn 'oJX1'").replace("elseif id=='w02R' then\nreturn 'o02R'","elseif id=='w02R' then\nreturn 'oJX1'"));
const huntType=`function tkz_hunt_unit_type takes integer raw returns integer
local integer id=JPX_TID(raw)
if id=='wF0X' then
return 'w00X'
endif
return id
endfunction`;
replace('function JPX_HuntIdxOfUnit takes integer tid returns integer',huntType+'\nfunction JPX_HuntIdxOfUnit takes integer tid returns integer');
for(const n of ['JPX_HuntIdxOfItem','JPX_HuntIdxOfUnit','JPX_HuntInit']){const b=body(n);replace(b,b.replace('idx>=49','idx>=50'));}
replace('JPX_HuntPerm[pid*49+idx]','JPX_HuntPerm[pid*50+idx]',2);replace('JPX_HuntPerm[(tkz_eb_pid-1)*49+tkz_eb_idx]','JPX_HuntPerm[(tkz_eb_pid-1)*50+tkz_eb_idx]');
replace("set JPX_HuntItem[48]='I09L'","set JPX_HuntItem[48]='I09L'\nset JPX_HuntItem[49]='IqSB'");
replace("elseif(tkz_i=='I07B')then\nreturn 'o00X'","elseif(tkz_i=='I07B')then\nreturn 'o00X'\nelseif(tkz_i=='IqSB')then\nreturn 'w00X'");
replace("elseif(tkz_i=='I07B')then\nreturn 10020","elseif(tkz_i=='I07B')then\nreturn 10020\nelseif(tkz_i=='IqSB')then\nreturn 10020");
replace("set udg_Q_Item[77]='I09L'","set udg_Q_Item[77]='I09L'\nset udg_Q_Item[78]='IqSB'\nset udg_Q_Item[79]='IqSB'");replace('udg_Q_Item[GetRandomInt(41,77)]','udg_Q_Item[GetRandomInt(41,79)]',2);
replace("set udg_Hunt_Unit[udg_a]='o00X'\nset udg_QM[udg_a]=100\nset udg_QPP[udg_a]=20\nendif","set udg_Hunt_Unit[udg_a]='o00X'\nset udg_QM[udg_a]=100\nset udg_QPP[udg_a]=20\nendif\nif(GetItemTypeId(GetManipulatedItem())=='IqSB')then\nset udg_Hunt_Unit[udg_a]='w00X'\nset udg_QM[udg_a]=100\nset udg_QPP[udg_a]=20\nendif",3);
replace('set tkz_eb_tid=JPX_TID(GetUnitTypeId(tkz_eb_t))','set tkz_eb_tid=tkz_hunt_unit_type(GetUnitTypeId(tkz_eb_t))');
replace('JPX_TID(GetUnitTypeId(GetTriggerUnit()))==udg_Hunt_Unit','tkz_hunt_unit_type(GetUnitTypeId(GetTriggerUnit()))==udg_Hunt_Unit',16);
fs.writeFileSync(f('war3map.j'),s);fs.writeFileSync(f('changes.json'),JSON.stringify(edits,null,2));
const rows=JSON.parse(fs.readFileSync(f('before_w3t.json'))),u=JSON.parse(fs.readFileSync(f('before_w3u.json')));assert(!rows.some(r=>r.id==='IqSB'));
const newItem=structuredClone(rows.find(r=>r.id==='I07B'));assert(newItem);newItem.id=newItem.custom='IqSB';
const strings={};for(const m of fs.readFileSync(f('before.wts'),'utf8').matchAll(/STRING (\d+)[^{]*\{\r?\n([^]*?)\r?\n\}/g))strings[+m[1]]=m[2];
for(const m of newItem.mods){if(typeof m.value==='string')m.value=m.value.replace(/TRIGSTR_(\d+)/g,(_,n)=>strings[+n]??_).replaceAll('狂暴成年雷克斯暴龙','狂暴成年巨齿鲨');if(m.key==='iico')m.value=u.find(r=>r.id==='w00X').mods.find(m=>m.key==='uico').value;if(m.key==='utub')m.value+='|n对应现有巨型狂暴巨齿鲨，含其同阶段变体。';}
rows.push(newItem);
const i=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;},chunks=[fs.readFileSync(f('before.w3t')).subarray(0,4)];
for(let table=0;table<2;table++){const subset=rows.filter(r=>r.table===table);chunks.push(i(subset.length));for(const r of subset){chunks.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),i(r.mods.length));for(const m of r.mods){chunks.push(Buffer.from(m.key),i(m.type));if(m.type===3)chunks.push(Buffer.from(m.value+'\0'));else if(m.type===0)chunks.push(i(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);chunks.push(b);}chunks.push(Buffer.from(m.tail,'latin1'));}}}
fs.writeFileSync(f('war3map.w3t'),Buffer.concat(chunks));fs.writeFileSync(f('new_item.json'),JSON.stringify(newItem,null,2));
run(process.execPath,[f('verify.cjs')]);
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);for(const ext of ['j','w3t']){run(w,['putfile',candidate,'war3map.'+ext,f('war3map.'+ext),f('put_'+ext+'.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.'+ext,f('readback.'+ext)],path.dirname(w));assert.equal(hash(f('readback.'+ext)),hash(f('war3map.'+ext)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.j|war3map.w3t)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:expected},null,2));fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: no-refill dilo probability, shark tier mappings, new bounty routes and item verified; MPQ readback matched.\n');fs.copyFileSync(path.join(root,'outputs/story_stone_gate_20261129/deploy.ps1'),f('deploy.ps1'));console.log(jass,diff);
