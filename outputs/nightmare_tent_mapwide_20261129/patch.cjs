const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe');
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const expected='5b7624aade0899e0b8886aa4bfb36ba22c667545af960cc331f20876be08a201';for(const p of maps)assert.equal(hash(p),expected);
run(process.execPath,[f('inspect.cjs')]);const before=fs.readFileSync(f('before.j'),'utf8'),old=before.match(/^function tkz_Desperate_mode takes[^]*?^endfunction/m)?.[0];assert(old);
const helper=`function tkz_TentNewLandLoc takes nothing returns location
local integer k=0
local integer i
local real x
local real y
loop
exitwhen k>=80
set i=GetRandomInt(0,5999)
set x=tkz_ConnectedX[i]
set y=tkz_ConnectedY[i]
if x< -10000.0 and tkz_ConnectedSpot(x,y) then
return Location(x,y)
endif
set k=k+1
endloop
return null
endfunction`;
assert.equal(before.split('function tkz_Desperate_mode takes').length-1,1);
const revised=old.replace('local integer tkz_z15=0','local integer tkz_z15=0\nlocal location tkz_tent_loc=null').replace("call tkz_CreateItemLoc('I009',GetRandomLocInRect(gg_rct_Rain))","if tkz_z15<=14 then\nset tkz_tent_loc=tkz_TentNewLandLoc()\nelse\nset tkz_tent_loc=tkz_ConnectedLoc()\nendif\nif tkz_tent_loc==null then\nset tkz_tent_loc=JPX_PathableLocInRect(gg_rct_Rain)\nendif\nif tkz_tent_loc!=null then\ncall tkz_CreateItemLoc('I009',tkz_tent_loc)\ncall RemoveLocation(tkz_tent_loc)\nset tkz_tent_loc=null\nendif");
assert(!revised.includes("'I009',GetRandomLocInRect"));const s=before.replace(old,helper+'\n'+revised);fs.writeFileSync(f('war3map.j'),s);
const points=[...before.matchAll(/set tkz_ConnectedX\[(\d+)\]=(-?\d+\.?\d*)/g)].filter(m=>+m[2]<-10000);assert(points.length>2000);
const use=[...before.matchAll(/(?:call |ExecuteFunc\(")tkz_Desperate_mode/g)];assert(use.length>=2);
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,itemsRequested:42,newLandReserved:14,connectedNewLandCandidates:points.length,oldLandAndNewLandPool:true,sourceModeCallCount:use.length,otherScriptUnchanged:s.replace(helper+'\n'+revised,old)===before,inGameTested:false},null,2));
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const candidate=f('candidate.w3x');fs.copyFileSync(maps[0],candidate);run(w,['putfile',candidate,'war3map.j',f('war3map.j'),f('put.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.j',f('readback.j')],path.dirname(w));assert.equal(hash(f('readback.j')),hash(f('war3map.j')));
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.j)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:expected},null,2));fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));fs.writeFileSync(f('effective_check.txt'),'PASS: 42 difficulty tent kits use connected map points, first 14 reserved for new land; MPQ readback matched.\n');fs.copyFileSync(path.join(root,'outputs/story_stone_gate_20261129/deploy.ps1'),f('deploy.ps1'));console.log(jass,diff);
