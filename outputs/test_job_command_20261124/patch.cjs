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
 assert(source.includes(oldText),`missing ${oldText.slice(0,75)}`);
 assert.equal(source.split(oldText).length,2,`duplicate ${oldText.slice(0,60)}`);
 source=source.replace(oldText,newText);
};
const preview=source.slice(source.indexOf('function JPX_job_preview takes'),source.indexOf('function JPX_NineItemAttack takes'));
const career=source.slice(source.indexOf('function tkz_Special_Survivors takes'),source.indexOf('function JPX_job_finish takes'));
const previews=new Set([...preview.matchAll(/if\(choice==(\d+)\)then/g)].map(x=>Number(x[1])));
const careers=new Set([...career.matchAll(/if\(JPX_job_choice\[tkz_z15\]==(\d+)\)then/g)].map(x=>Number(x[1])));
for(let n=1;n<=153;n++)assert(previews.has(n)&&careers.has(n),`missing profession ${n}`);
const command=`function JPX_job_test_command takes player p,string raw returns nothing
local integer id=GetPlayerId(p)
local integer choice=S2I(raw)
if(not JPX_job_roll_open or id<0 or id>=7 or JPX_job_done[id] or JPX_job_choice[id]==0)then
call DisplayTimedTextToPlayer(p,0,0,6.,"|cffff0000请在职业随机的 5 秒窗口内输入 -mo z职业编号。|r")
return
endif
if(choice<1 or choice>153 or I2S(choice)!=raw)then
call DisplayTimedTextToPlayer(p,0,0,6.,"|cffff0000职业编号无效，请输入 -mo z1 至 -mo z153。|r")
return
endif
set JPX_job_choice[id]=choice
call DisplayTimedTextToPlayer(p,0,0,Tka_Z1,"|cffffcc00测试模式指定职业 " + I2S(choice) + "：|r" + JPX_job_preview(choice))
endfunction
`;
replaceOnce('function JPX_job_open takes integer id returns nothing',command+'function JPX_job_open takes integer id returns nothing');
const modeGate=`if(tkz_gamemode[9]==false)then
return
endif
`;
assert(source.includes(modeGate));
replaceOnce(modeGate,modeGate+`if(StringCase(SubStringBJ(MoZ_c,1,5),false)=="-mo z")then
call JPX_job_test_command(GetTriggerPlayer(),SubStringBJ(MoZ_c,6,StringLength(MoZ_c)))
return
endif
`);
const menu=`call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF8800新增 : -mo c<数量> 连续进食 / -mo min 全部最小形态 / 熟肉可进化|r")`;
replaceOnce(menu,menu+'\ncall DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF8800-mo z职业编号  职业随机的 5 秒内指定自己的职业，例如 -mo z149|r")');
const page23=`call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF0033-mo mboss|r  一次性召唤所有不明蛋BOSS并归属玩家1，仅测试模式可用")`;
replaceOnce(page23,page23+'\ncall DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF0033-mo z职业编号|r  职业随机的 5 秒内指定自己的职业，如 -mo z149")');
assert(source.includes('if(not JPX_job_roll_open or id<0 or id>=7 or JPX_job_done[id] or JPX_job_choice[id]==0)then'));
assert(source.includes('if(choice<1 or choice>153 or I2S(choice)!=raw)then'));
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
const report={before,after,applied:process.argv.includes('--apply'),command:'-mo z<职业编号>',example:'-mo z149',testModeOnly:true,selectionWindowSeconds:5,professionRange:[1,153],previewCount:previews.size,careerCount:careers.size,syntax:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
