const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const obj=require('../aizen_yuri_jobs_20261202/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before);
run(w2l,['mpqget',work,'war3map.j',here('current.j')]);
run(w2l,['mpqget',work,'war3map.w3u',here('current.w3u')]);
run(w2l,['mpqget',work,'scripts\\blizzard.j',here('blizzard.j')]);
const parsed=obj.load(here('current.w3u'),0);assert(parsed.exact);
const ids=['aqL4','aq12','aq13','aq14'];
for(const id of ids){const unit=parsed.model.custom.find(x=>x.newId===id);assert(unit,id);const hp=unit.mods.find(x=>x.id==='uhpm');assert.equal(hp?.value,65000,id);hp.value=55000}
fs.writeFileSync(here('patched.w3u'),obj.serialize(parsed.model));assert(obj.load(here('patched.w3u'),0).exact);
let j=fs.readFileSync(here('current.j'),'utf8');
const old="set JPX_job_done[id]=true\ncall tkz_Special_Survivors(id)\nif GetPlayerSlotState(Player(id))==PLAYER_SLOT_STATE_PLAYING and GetPlayerController(Player(id))==MAP_CONTROL_USER and tkz_000[id]!=null then\ncall UnitAddItemByIdSwapped('I04N',tkz_000[id])\nendif";
const next="set JPX_job_done[id]=true\nif GetPlayerSlotState(Player(id))==PLAYER_SLOT_STATE_PLAYING and GetPlayerController(Player(id))==MAP_CONTROL_USER and tkz_000[id]!=null then\ncall UnitAddItemByIdSwapped('I04N',tkz_000[id])\nendif\ncall tkz_Special_Survivors(id)";
assert.equal(j.split(old).length,2);j=j.replace(old,next);fs.writeFileSync(here('patched.j'),j);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('patched.j'),here('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const syntax=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),here('blizzard.j'),here('patched.j')]);assert(syntax.includes('Parse successful:'),syntax);
const candidate=here('candidate.w3x');fs.copyFileSync(work,candidate);
for(const [entry,file] of [['war3map.j','patched.j'],['war3map.w3u','patched.w3u']]){run(w2l,['putfile',candidate,entry,here(file),here('put.log')]);const back=here('readback_'+file);run(w2l,['mpqget',candidate,entry,back]);assert.equal(sha(back),sha(here(file)),entry);fs.unlinkSync(back)}
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/removed=0/.test(diff),diff);for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','war3map.w3u','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');
if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,longneck:ids.map(id=>({id,oldHp:65000,newHp:55000})),dagger:'I04N before career initialization, including zombie 90-second wait',jass:check.trim(),pjass:syntax.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
