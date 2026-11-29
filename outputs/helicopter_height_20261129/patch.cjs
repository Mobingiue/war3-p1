const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe');
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const expected='6cb7687979bd1d51bd4b6d5d18e73b6046b88b0b641b3913a2f474cfaadadcc0';for(const p of maps)assert.equal(hash(p),expected);
run(process.execPath,[f('inspect.cjs')]);let s=fs.readFileSync(f('before.j'),'utf8');const edits=[];
function replace(a,b,count=1){assert.equal(s.split(a).length-1,count,a);s=s.split(a).join(b);edits.push({before:a,after:b,count});}
replace('hashtable JPX_StunHash=InitHashtable()','hashtable JPX_TakeoffHash=InitHashtable()\nhashtable JPX_StunHash=InitHashtable()');
replace('function tkz_player_helicopter_start takes',fs.readFileSync(f('takeoff.j'),'utf8').trim()+'\nfunction tkz_player_helicopter_start takes');
replace('call SetUnitFlyHeight(plane,500.0,0.0)\ncall SetUnitTimeScale(plane,1.0)\ncall SetUnitAnimation(plane,"stand")','call JPX_StartTakeoff(plane)');
replace('call SetUnitFlyHeight(tkz_unit,500.0,0.0)\ncall SetUnitTimeScale(tkz_unit,1.0)\ncall SetUnitAnimation(tkz_unit,"stand")','call JPX_StartTakeoff(tkz_unit)');
const story=s.match(/^function Trig_S38_Actions takes[^]*?^endfunction/m)[0];
const start=story.indexOf('set tkz_real=0.00'),end=story.indexOf('call ShowUnitHide(GetTriggerUnit())',start);
assert(start>=0&&end>start);
replace(story,story.slice(0,start)+story.slice(end));
fs.writeFileSync(f('war3map.j'),s);
const rows=JSON.parse(fs.readFileSync(f('before_w3u.json'))),row=rows.find(r=>r.id==='h1PF'),height=row.mods.find(m=>m.key==='umvh');assert.equal(height.value,500);assert.equal(height.type,2);
const i=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;},chunks=[fs.readFileSync(f('before.w3u')).subarray(0,4)];
for(let table=0;table<2;table++){const subset=rows.filter(r=>r.table===table);chunks.push(i(subset.length));for(const r of subset){chunks.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),i(r.mods.length));for(const m of r.mods){chunks.push(Buffer.from(m.key),i(m.type));if(m.type===3)chunks.push(Buffer.from(m.value+'\0'));else if(m.type===0)chunks.push(i(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);chunks.push(b);}chunks.push(Buffer.from(m.tail,'latin1'));}}}
fs.writeFileSync(f('war3map.w3u'),Buffer.concat(chunks));fs.writeFileSync(f('changes.json'),JSON.stringify({script:edits,objects:[]},null,2));
run(process.execPath,[f('verify.cjs')]);
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);for(const ext of ['j','w3u']){run(w,['putfile',candidate,'war3map.'+ext,f('war3map.'+ext),f('put_'+ext+'.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.'+ext,f('readback.'+ext)],path.dirname(w));assert.equal(hash(f('readback.'+ext)),hash(f('war3map.'+ext)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.j|war3map.w3u)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:expected},null,2));fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: explicit flight height and animations verified; MPQ readback matched.\n');fs.copyFileSync(path.join(root,'outputs/story_stone_gate_20261129/deploy.ps1'),f('deploy.ps1'));console.log(jass,diff);
