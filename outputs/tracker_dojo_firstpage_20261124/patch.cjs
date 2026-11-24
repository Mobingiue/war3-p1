const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert');
const root=path.resolve(__dirname,'../..');
const dir=__dirname;
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const local=n=>path.join(dir,n);
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);
assert.equal(before,sha(release),'working and release maps differ');
run(w2l,['mpqget',map,'war3map.j',local('current.j')],path.dirname(w2l));
run(w2l,['mpqget',map,'scripts\\blizzard.j',local('blizzard.j')],path.dirname(w2l));
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
const replaceOnce=(oldText,newText)=>{
 assert(source.includes(oldText),`missing ${oldText.slice(0,80)}`);
 assert.equal(source.split(oldText).length,2,`duplicate ${oldText.slice(0,50)}`);
 source=source.replace(oldText,newText);
};
const oldIntro='|cffffcc00你是一位追踪者，持续追寻黑夜王的下落。族人遭到杀害后，你凭敏锐的第六感和剑术走过无数生死关头，决心在这座危机四伏的公园里继续追猎。';
const originalIntro='|cffffcc00持续追踪黑夜王下落的青年。\\n具备优异的第六感，借此走过无数生死关头的剑士。\\n一族遭杀害；为了平复族人的不甘，动身追杀黑夜。';
assert.equal(source.split(oldIntro).length,3,'preview and career intro must match');
source=source.replaceAll(oldIntro,originalIntro);
const helper=`function JPX_GrantDojoFirstPage takes player p returns nothing
call SetPlayerTechResearchedSwap('R01B',1,p)
call SetPlayerTechResearchedSwap('R01C',1,p)
call SetPlayerTechResearchedSwap('R01D',1,p)
call SetPlayerTechResearchedSwap('R01E',1,p)
call SetPlayerTechResearchedSwap('R01F',1,p)
call SetPlayerTechResearchedSwap('R01G',1,p)
call SetPlayerTechResearchedSwap('R01H',1,p)
endfunction
`;
replaceOnce('function tkz_Special_Survivors takes integer tkz_z15 returns nothing',helper+'function tkz_Special_Survivors takes integer tkz_z15 returns nothing');
const branch=(id,next)=>{
 const a=source.indexOf(`if(JPX_job_choice[tkz_z15]==${id})then`);
 const b=source.indexOf(`if(JPX_job_choice[tkz_z15]==${next})then`,a);
 assert(a>=0&&b>a,`career ${id}`);
 return {a,b,text:source.slice(a,b)};
};
let tracker=branch(149,150);
assert(tracker.text.includes('call JPX_NineApply(tkz_z15)'));
source=source.slice(0,tracker.a)+tracker.text.replace('call JPX_NineApply(tkz_z15)',`call JPX_NineApply(tkz_z15)
call JPX_GrantDojoFirstPage(Player(tkz_z15))
call SetPlayerTechResearchedSwap('R01Y',1,Player(tkz_z15))`)+source.slice(tracker.b);
let spider=branch(98,99);
assert(spider.text.includes("call UnitAddAbilityBJ('A07S',tkz_000[tkz_z15])"));
source=source.slice(0,spider.a)+spider.text.replace("call UnitAddAbilityBJ('A07S',tkz_000[tkz_z15])",`call UnitAddAbilityBJ('A07S',tkz_000[tkz_z15])
call JPX_GrantDojoFirstPage(Player(tkz_z15))`)+source.slice(spider.b);
let jedi=branch(112,113);
assert(jedi.text.includes("call SetPlayerTechResearchedSwap('R01C',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R01D',1,Player(tkz_z15))"));
source=source.slice(0,jedi.a)+jedi.text.replace("call SetPlayerTechResearchedSwap('R01C',1,Player(tkz_z15))\ncall SetPlayerTechResearchedSwap('R01D',1,Player(tkz_z15))",'call JPX_GrantDojoFirstPage(Player(tkz_z15))')+source.slice(jedi.b);
assert.equal((source.match(/call JPX_GrantDojoFirstPage\(Player\(tkz_z15\)\)/g)||[]).length,3);
assert(source.includes(`return "${originalIntro}"`) && source.includes(`call tkz_save_your_job(tkz_z15,"${originalIntro}")`));
fs.writeFileSync(local('patched.j'),source);
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')],root);
assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')],root);
assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(map,local('candidate.w3x'));
run(w2l,['putfile',local('candidate.w3x'),'war3map.j',local('patched.j'),local('put.log')],path.dirname(w2l));
run(w2l,['mpqget',local('candidate.w3x'),'war3map.j',local('readback.j')],path.dirname(w2l));
assert.equal(sha(local('patched.j')),sha(local('readback.j')));
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,local('candidate.w3x')],root);
assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){
 const entry=line.match(/^DIFF\s+(\S+)/)?.[1];
 if(entry)assert(['war3map.j','(attributes)'].includes(entry),line);
}
const after=sha(local('candidate.w3x'));
if(process.argv.includes('--apply')){
 assert.equal(before,sha(map));
 assert.equal(before,sha(release));
 fs.copyFileSync(local('candidate.w3x'),map);
 fs.copyFileSync(local('candidate.w3x'),release);
 assert.equal(after,sha(map));
 assert.equal(after,sha(release));
}
const report={before,after,applied:process.argv.includes('--apply'),careers:{tracker:149,spiderMan:98,jedi:112},firstPage:['R01B','R01C','R01D','R01E','R01F','R01G','R01H'],trackerLightness:'R01Y',originalTrackerIntro:originalIntro,syntax:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
