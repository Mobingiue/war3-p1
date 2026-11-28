const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const output=path.join(root,'侏罗纪公园-始祖复苏-存档测试版.w3x');
const before='8fce5e2e09522f5831f847c2cce581e7de819068c614fb86d950085e44555505';
for(const p of maps)assert.equal(hash(p),before);
assert(!fs.existsSync(output),'Refusing to overwrite an existing test map');
const w=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
for(const e of ['war3map.j','scripts\\blizzard.j'])run(w,['mpqget',maps[0],e,f('current_'+e.replaceAll('\\','_'))],path.dirname(w));
const original=fs.readFileSync(f('current_war3map.j'),'utf8');let s=original;
const edits=[];
function once(b,a,c){assert.equal(b.split(a).length,2,a);return b.replace(a,c);}
function edit(n,fn){const a=s.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))?.[0];assert(a,n);const b=fn(a);assert.notEqual(a,b);s=once(s,a,b);edits.push({name:n,before:a,after:b});}
edit('tkz_ClearArchiveAward',b=>once(b,`if tkz_gamemode[9] then
call DisplayTimedTextToPlayer(p,0,0,10.0,"本局为测试模式，不计入通关局数。")
return
endif
`,''));
edit('tkz_ClearArchiveShow',b=>once(b,'测试模式不计入通关局数。','存档测试版：测试模式也累计通关次数，输入 -mo win 可直接胜利。'));
edit('MoZ_Action',b=>once(b,`if(tkz_gamemode[9]==false)then
return
endif`,`if(tkz_gamemode[9]==false)then
return
endif
if(StringCase(MoZ_c,false)=="-mo win")then
call tkz_ClearArchiveTestWin()
return
endif`));
edit('MoZ_Show',b=>once(b,'call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF8800新增 :',`call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF8800存档测试版：-mo win 直接结算幸存者胜利，通关次数 +1。|r")
call DisplayTimedTextToPlayer(MoZ_p,0,0,60.,"|cFFFF8800新增 :`));
edit('Trig_Quest1_Actions',b=>{
 b=once(b,'失败、未登机或测试模式不计数。','此存档测试版允许测试模式累计；测试模式输入 -mo win 可直接结算幸存者胜利。');
 return b;
});
let reverse=s;for(const e of [...edits].reverse())reverse=once(reverse,e.after,e.before);assert.equal(reverse,original);
const helper=fs.readFileSync(f('test_win.j'),'utf8').replace(/\r\n/g,'\n');
s=once(s,'function tkz_ClearArchiveChat takes',helper+'\nfunction tkz_ClearArchiveChat takes');
fs.writeFileSync(f('changes.json'),JSON.stringify(edits,null,2));fs.writeFileSync(f('war3map.j'),s);
const behavior=run(process.execPath,[f('verify.cjs')]);
const gate=j=>{const result=run(lua,[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),j,f('current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(result),result);return result;};
gate(f('war3map.j'));
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);
run(w,['putfile',candidate,'war3map.j',f('war3map.j'),f('put.log')],path.dirname(w));
run(w,['mpqget',candidate,'war3map.j',f('readback.j')],path.dirname(w));
assert.equal(hash(f('readback.j')),hash(f('war3map.j')));const jass=gate(f('readback.j'));
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);
assert(/added=0 removed=0/.test(diff));
for(const l of diff.split(/\r?\n/))if(l.startsWith('DIFF\t'))assert(['war3map.j','(attributes)','(listfile)'].includes(l.split('\t')[1]),l);
const b=fs.readFileSync(candidate);assert.equal(b.toString('ascii',0,4),'HM3W');assert.equal(b.toString('ascii',512,516),'MPQ\x1a');
fs.copyFileSync(candidate,output,fs.constants.COPYFILE_EXCL);
assert.equal(hash(output),hash(candidate));for(const p of maps)assert.equal(hash(p),before);
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,before,after:hash(output),output,officialMapsUnchanged:true,jass,archiveDiff:diff,behavior,inGameTested:false,platformTested:false},null,2));
console.log(behavior,jass,diff,output);
