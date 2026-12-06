const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),file=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const before=sha(work);assert.equal(sha(release),before,'two maps differ');
run(w2l,['mpqget',work,'war3map.j',file('current.j')]);
run(w2l,['mpqget',work,'scripts\\blizzard.j',file('blizzard.j')]);
let script=fs.readFileSync(file('current.j'),'utf8');
const old="if(JPX_job_choice[tkz_z15]==136)then\ncall tkz_save_your_job(tkz_z15,\"|cffffcc00你陷入了昏迷，不快点急救将会有生命危险。\")\ncall SetUnitLifePercentBJ(tkz_000[tkz_z15],100.00)";
const next=old.replace('100.00','30.00');assert.equal(script.split(old).length,2,'career 136 block changed');
script=script.replace(old,next);fs.writeFileSync(file('patched.j'),script);
const check=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),file('patched.j'),file('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass/pjass-classic.exe'),[path.join(compiler,'jass/24/common.j'),file('blizzard.j'),file('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
const candidate=file('candidate.w3x');fs.copyFileSync(work,candidate);run(w2l,['putfile',candidate,'war3map.j',file('patched.j'),file('put.log')]);
run(w2l,['mpqget',candidate,'war3map.j',file('readback.j')]);assert.equal(sha(file('readback.j')),sha(file('patched.j')));
const diff=run(gameLua,[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),work,candidate]);assert(/added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED|REMOVED)\s+(\S+)/);if(m)assert(m[1]==='DIFF'&&['war3map.j','(attributes)'].includes(m[2]),line)}
const after=sha(candidate),applied=process.argv.includes('--apply');
if(applied){assert.equal(sha(work),before);assert.equal(sha(release),before);fs.copyFileSync(candidate,work);fs.copyFileSync(candidate,release);assert.equal(sha(work),after);assert.equal(sha(release),after)}
const report={before,after,applied,career:136,lifePercentBefore:100,lifePercentAfter:30,goldBonus:300,randomItemKept:true,jass:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(file('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
