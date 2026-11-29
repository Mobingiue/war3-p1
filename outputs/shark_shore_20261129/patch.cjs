const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),prev=path.join(root,'outputs/aquatic_growth_capture_20261129');
const base=JSON.parse(fs.readFileSync(path.join(prev,'baseline.json'))),expected=JSON.parse(fs.readFileSync(path.join(prev,'package_validation.json'))).after;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const w=path.join(root,'工具/w3x2lni/w2l.exe');
for(const m of base.maps)assert.equal(hash(m),expected);
for(const ext of ['j','w3u'])run(w,['mpqget',base.maps[0],'war3map.'+ext,f('before.'+ext)],path.dirname(w));
const template=fs.readFileSync(path.join(root,'outputs/shark_medium_name_20261129/patch.cjs'),'utf8');
const scan=eval('('+template.slice(template.indexOf('function scan('),template.indexOf('\nconst original='))+')');
const original=fs.readFileSync(f('before.w3u')),before=scan(original),patched=Buffer.from(original);
const edits=before.filter(m=>/^aqS[3-6]$/.test(m.id)&&m.key==='udef');
assert.equal(edits.length,4);
for(const e of edits){assert.equal(e.type,0);assert.equal(e.value,8);patched.writeInt32LE(4,e.start);}
const after=scan(patched);
for(let i=0;i<before.length;i++)assert.deepEqual(after[i],{...before[i],value:edits.includes(before[i])?4:before[i].value});
fs.writeFileSync(f('war3map.w3u'),patched);
fs.writeFileSync(f('armor_changes.json'),JSON.stringify(edits.map(e=>({id:e.id,field:e.key,before:e.value,after:4})),null,2));
let script=fs.readFileSync(f('before.j'),'utf8');
const old=script.match(/^function Trig_kuangbaoConditions takes[^]*?^endfunction/m)[0];
const replacement=`function Trig_kuangbaoConditions takes nothing returns boolean
    local unit u=GetAttackedUnitBJ()
    local integer id=GetUnitTypeId(u)
    local boolean eligible=GetUnitState(u,UNIT_STATE_MAX_LIFE) > ((16.00-I2R(udg_DifLevel))*1000.00)
    // Only nest guardians use the nightmare/no-survivors shore rule.
    // Both modes use difficulty 8. The guardian's base life is 4000.
    if id=='aqS3' or id=='aqS4' or id=='aqS5' or id=='aqS6' then
        set eligible=udg_DifLevel==8 and GetUnitState(u,UNIT_STATE_MAX_LIFE)>=4000.00
    endif
    set eligible=IsPlayerEnemy(GetOwningPlayer(u),Player(0)) and eligible and GetUnitState(u,UNIT_STATE_LIFE)<=GetUnitState(u,UNIT_STATE_MAX_LIFE)*I2R(udg_DifLevel)/50.00 and GetUnitUserData(u)!=999
    set u=null
    return eligible
endfunction`;
assert.equal(script.split(old).length,2);script=script.replace(old,replacement);assert.equal(script.replace(replacement,old),fs.readFileSync(f('before.j'),'utf8'));
fs.writeFileSync(f('war3map.j'),script);
fs.writeFileSync(f('script_changes.json'),JSON.stringify({before:old,after:replacement},null,2));
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);
assert(/RESULT errors=0 warnings=2/.test(jass),jass);
run(process.execPath,[f('verify.cjs')]);
const candidate=f('candidate.w3x');fs.copyFileSync(base.maps[0],candidate);
for(const ext of ['w3u','j']){run(w,['putfile',candidate,'war3map.'+ext,f('war3map.'+ext),f('put_'+ext+'.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.'+ext,f('readback.'+ext)],path.dirname(w));assert.equal(hash(f('readback.'+ext)),hash(f('war3map.'+ext)));}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),base.maps[0],candidate]);
for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.w3u|war3map.j)\t/.test(line),line);
assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps:base.maps,sha256:expected},null,2));
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: four guardian armor fields 8 -> 4; only rage condition changed; scenario tests and JASS passed; archive readback matched.\n');
fs.copyFileSync(path.join(prev,'deploy.ps1'),f('deploy.ps1'));
console.log(jass,diff);
