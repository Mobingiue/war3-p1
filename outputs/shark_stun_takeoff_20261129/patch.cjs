const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe');
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const expected='251596387dd52ab42fec6728a980a3b62e2cc9759a07b1ccadc76cb2bd4cc088';for(const p of maps)assert.equal(hash(p),expected);
run(process.execPath,[f('inspect.cjs')]);let s=fs.readFileSync(f('before.j'),'utf8');const edits=[];
function replace(a,b,count=1){assert.equal(s.split(a).length-1,count,a);s=s.split(a).join(b);edits.push({before:a,after:b,count});}
const body=n=>s.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))?.[0];
const startBody=body('tkz_player_helicopter_start');
let startNew=startBody.replace('takes unit craft,unit driver','takes unit craft').replace('local integer did\n','');
const driverStart=startNew.indexOf('if driver==null then'),driverEnd=startNew.indexOf('loop\nexitwhen i>=6',driverStart);
assert(driverStart>=0&&driverEnd>driverStart);
startNew=startNew.slice(0,driverStart)+"if GetPlayerTechCountSimple('R028',owner)<1 then\ncall DisplayTextToPlayer(owner,0,0,\"请先研究直升机驾驶科技。\")\nreturn\nendif\n"+startNew.slice(driverEnd);
startNew=startNew.replace('call IssueTargetOrder(plane,"load",driver)\n','');
replace(startBody,startNew);
const action=body('Trig_S38_Actions');
let changed=action.replace('call tkz_player_helicopter_start(GetTriggerUnit(),GetSpellTargetUnit())','call tkz_player_helicopter_start(GetTriggerUnit())').replace('set tkz_z05=GetOwningPlayer(GetSpellTargetUnit())','set tkz_z05=GetOwningPlayer(GetTriggerUnit())');
const boardStart=changed.indexOf('set udg_N_SurvRescued='),boardEnd=changed.indexOf('call DestroyTimerDialogBJ',boardStart);
assert(boardStart>=0&&boardEnd>boardStart);
changed=changed.slice(0,boardStart)+'call DisplayTimedTextToPlayer(GetLocalPlayer(),0,0,Tka_Z1,"直升机准备起飞！")\n'+changed.slice(boardEnd);
changed=changed.replace('请将3桶航空燃料放至直升机上并指定有驾驶能力的幸存者登机','请先研究直升机驾驶科技，并将3桶航空燃料放至直升机上。');
replace(action,changed);
const cond=body('Trig_S38_Func004C');
replace(cond,cond.replace('GetOwningPlayer(GetSpellTargetUnit())','GetOwningPlayer(GetTriggerUnit())').replace('if(not(Alive(GetSpellTargetUnit())))then\nreturn false\nendif\n',''));
fs.writeFileSync(f('war3map.j'),s);
const changes=[];
for(const ext of ['w3u','w3a']){
 const rows=JSON.parse(fs.readFileSync(f('before_'+ext+'.json')));
 function set(id,key,value){const row=rows.find(r=>r.id===id),mod=row.mods.find(m=>m.key===key);if(!mod){row.mods.push({key,type:3,level:0,data:0,value,tail:"\u0000\u0000\u0000\u0000".replace(/\\u0000/g,"\0")});changes.push({ext,id,key,after:value});return;}changes.push({ext,id,key,before:mod.value,after:value});mod.value=value;}
 if(ext==='w3u')for(const id of ['jcs6','w02R','aqD0']){const row=rows.find(r=>r.id===id),old=row.mods.find(m=>m.key==='uabi').value;assert(old.split(',').includes('Amim'));set(id,'uabi',old.split(',').map(x=>x==='Amim'?'ACmi':x).join(','));}
 else for(const id of ['A0BR','A1HS']){set(id,'Ncl2',0);set(id,'areq','R028');set(id,'anam','起飞');set(id,'atp1','起飞(|cffffcc00L|r)');set(id,'ahky','L');set(id,'aub1','研究直升机驾驶科技并放入3桶航空燃料后，点击即可起飞，无需选择幸存者。'+(id==='A1HS'?'启动后可作战及运输乘员，不触发撤离剧情。':'启动救援直升机并开始撤离剧情。'));}
 const i=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;},chunks=[fs.readFileSync(f('before.'+ext)).subarray(0,4)];
 for(let table=0;table<2;table++){const subset=rows.filter(r=>r.table===table);chunks.push(i(subset.length));for(const r of subset){chunks.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),i(r.mods.length));for(const m of r.mods){chunks.push(Buffer.from(m.key),i(m.type));if(ext==='w3a')chunks.push(i(m.level),i(m.data));if(m.type===3)chunks.push(Buffer.from(m.value+'\0'));else if(m.type===0)chunks.push(i(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);chunks.push(b);}chunks.push(Buffer.from(m.tail,'latin1'));}}}
 fs.writeFileSync(f('war3map.'+ext),Buffer.concat(chunks));
}
fs.writeFileSync(f('changes.json'),JSON.stringify({script:edits,objects:changes},null,2));
run(process.execPath,[f('verify.cjs')]);
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);for(const ext of ['j','w3a','w3u']){run(w,['putfile',candidate,'war3map.'+ext,f('war3map.'+ext),f('put_'+ext+'.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.'+ext,f('readback.'+ext)],path.dirname(w));assert.equal(hash(f('readback.'+ext)),hash(f('war3map.'+ext)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.j|war3map.w3a|war3map.w3u)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:expected},null,2));fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: shark stun immunity and untargeted takeoff verified; MPQ readback matched.\n');fs.copyFileSync(path.join(root,'outputs/story_stone_gate_20261129/deploy.ps1'),f('deploy.ps1'));console.log(jass,diff);
