const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before);
run(w2l,['mpqget',work,'war3map.j',here('timeonly_before.j')]);
let j=fs.readFileSync(here('timeonly_before.j'),'utf8');
const replaceOnce=(from,to)=>{assert.equal(j.split(from).length,2,`missing or duplicate: ${from.slice(0,80)}`);j=j.replace(from,to)};
replaceOnce('real JPX_DarkMoonUntil=0.0\n','');
replaceOnce(`function JPX_DarkEffectiveHour takes nothing returns real
if(TimerGetElapsed(krm_gametimer)<JPX_DarkMoonUntil)then
return 0.0
endif
return GetTimeOfDay()
endfunction
`,'');
replaceOnce('local real hour=JPX_DarkEffectiveHour()','local real hour=GetTimeOfDay()');
replaceOnce('if(JPX_DarkEffectiveHour()>=18.0 or JPX_DarkEffectiveHour()<6.0)then','if(GetTimeOfDay()>=18.0 or GetTimeOfDay()<6.0)then');
replaceOnce("if(tkz_Z75=='I02L')then\nset JPX_DarkMoonUntil=TimerGetElapsed(krm_gametimer)+35.0\ncall ForForce(tkz_Nocturnal_creatures_force,function tkz_Nocturnal_creatures_ability_action)\nendif\n",'');
replaceOnce("if(GetSpellAbilityId()=='A04D')then\nset JPX_DarkMoonUntil=TimerGetElapsed(krm_gametimer)+35.0\ncall ForForce(tkz_Nocturnal_creatures_force,function tkz_Nocturnal_creatures_ability_action)\nendif\n",'');
replaceOnce('call TriggerRegisterGameStateEventTimeOfDay(tkz_trigger_night,EQUAL,18.)','call TriggerRegisterGameStateEventTimeOfDay(tkz_trigger_night,EQUAL,18.)\ncall TriggerRegisterGameStateEventTimeOfDay(tkz_trigger_night,EQUAL,0.)');
assert(!j.includes('JPX_DarkMoonUntil')&&!j.includes('JPX_DarkEffectiveHour'));
assert(j.includes('local integer step=level'));
fs.writeFileSync(here('timeonly_patched.j'),j);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('timeonly_patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('timeonly_patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=here('timeonly_candidate.w3x');fs.copyFileSync(work,candidate);
run(w2l,['putfile',candidate,'war3map.j',here('timeonly_patched.j'),here('put.log')]);
run(w2l,['mpqget',candidate,'war3map.j',here('timeonly_readback.j')]);assert.equal(sha(here('timeonly_readback.j')),sha(here('timeonly_patched.j')));fs.unlinkSync(here('timeonly_readback.j'));
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff));for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,timeSource:'GetTimeOfDay / GAME_STATE_TIME_OF_DAY',itemUseDependency:false,spellUseDependency:false,timeZeroEvent:true,periodicRefreshSeconds:1,hourlyStepsKept:true,abilityObjectsKept:true,jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(here('timeonly_verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({after,applied,timeSource:report.timeSource,jass:report.jass,pjass:report.pjass,archiveDiff:report.archiveDiff},null,2));
