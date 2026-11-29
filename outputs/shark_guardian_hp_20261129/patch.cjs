const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto'),vm=require('vm');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),prev=path.join(root,'outputs/shark_shore_20261129');
const base=JSON.parse(fs.readFileSync(path.join(prev,'baseline.json'))),expected=JSON.parse(fs.readFileSync(path.join(prev,'package_validation.json'))).after;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024}),w=path.join(root,'工具/w3x2lni/w2l.exe');
for(const m of base.maps)assert.equal(hash(m),expected);
for(const ext of ['j','w3u'])run(w,['mpqget',base.maps[0],'war3map.'+ext,f('before.'+ext)],path.dirname(w));
const template=fs.readFileSync(path.join(root,'outputs/shark_medium_name_20261129/patch.cjs'),'utf8'),scan=eval('('+template.slice(template.indexOf('function scan('),template.indexOf('\nconst original='))+')');
const original=fs.readFileSync(f('before.w3u')),before=scan(original),patched=Buffer.from(original),edits=before.filter(m=>/^aqS[3-6]$/.test(m.id)&&m.key==='uhpm');
assert.equal(edits.length,4);for(const e of edits){assert.equal(e.type,0);assert.equal(e.value,4000);patched.writeInt32LE(6000,e.start);}
const after=scan(patched);for(let i=0;i<before.length;i++)assert.deepEqual(after[i],{...before[i],value:edits.includes(before[i])?6000:before[i].value});
assert.equal(after.filter(m=>/^aqS[3-6]$/.test(m.id)&&m.key==='udef'&&m.value===4).length,4);
fs.writeFileSync(f('war3map.w3u'),patched);
let script=fs.readFileSync(f('before.j'),'utf8');const earlier=JSON.parse(fs.readFileSync(path.join(prev,'script_changes.json')));
assert.equal(script.split(earlier.after).length,2);script=script.replace(earlier.after,earlier.before);
assert.equal(script,fs.readFileSync(path.join(root,'outputs/aquatic_growth_capture_20261129/war3map.j'),'utf8'));
fs.writeFileSync(f('war3map.j'),script);
const translator=fs.readFileSync(path.join(root,'outputs/aquatic_expansion_20261128/verify.cjs'),'utf8'),translate=eval('('+translator.slice(translator.indexOf('function translate('),translator.indexOf('\nconst names='))+')');
const body=n=>script.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))[0];
const c={Player:x=>x,I2R:Number,GetAttackedUnitBJ:()=>c.u,GetOwningPlayer:()=>10,IsPlayerEnemy:()=>true,GetUnitState:(u,k)=>u[k],GetUnitUserData:()=>0,UNIT_STATE_MAX_LIFE:'max',UNIT_STATE_LIFE:'hp',SetPlayerHandicapBJ:(p,h)=>c.handicap=h};
vm.createContext(c);vm.runInContext(translate(body('JPX_ApplyDinoHandicap'))+'\n'+translate(body('Trig_kuangbaoConditions')),c);
const scenarios=[];for(let selected=1;selected<=9;selected++){c.udg_DifLevel=Math.min(selected,8);c.JPX_Wusheng=selected===9;c.JPX_ApplyDinoHandicap();const max=6000*c.handicap/100;
 c.u={max,hp:max*c.udg_DifLevel/50};const eligible=c.Trig_kuangbaoConditions();assert.equal(eligible,selected>=8);
 c.u.hp+=0.01;assert.equal(c.Trig_kuangbaoConditions(),false);
 scenarios.push({selected,difficulty:c.udg_DifLevel,handicapPercent:c.handicap,baseHP:6000,maxHP:max,requiresMoreThan:(16-c.udg_DifLevel)*1000,lowHPPercent:c.udg_DifLevel*2,eligibleAtLowHP:eligible});}
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,scenarios,originalScriptRestoredExactly:true,guardianArmor:4,onlyGuardianHPChanged:true,inGameTested:false},null,2));
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const candidate=f('candidate.w3x');fs.copyFileSync(base.maps[0],candidate);for(const ext of ['w3u','j']){run(w,['putfile',candidate,'war3map.'+ext,f('war3map.'+ext),f('put_'+ext+'.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.'+ext,f('readback.'+ext)],path.dirname(w));assert.equal(hash(f('readback.'+ext)),hash(f('war3map.'+ext)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),base.maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.w3u|war3map.j)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps:base.maps,sha256:expected},null,2));fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));
fs.writeFileSync(f('changes.json'),JSON.stringify({guardianHP:edits.map(e=>({id:e.id,before:4000,after:6000})),guardianArmor:4,rageRule:'Restored original global condition exactly'},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: guardian HP 6000 and armor 4; original JASS restored byte-for-byte; all nine difficulty calculations passed; archive readback matched.\n');
fs.copyFileSync(path.join(prev,'deploy.ps1'),f('deploy.ps1'));console.log(JSON.stringify(scenarios),jass,diff);
