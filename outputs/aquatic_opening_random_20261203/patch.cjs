const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n);
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const w=path.join(root,'工具/w3x2lni/w2l.exe');
const baseline='8b319859e010ff896e951fe235c96abeb959c3fe4bbc7098310fd5639707e752';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a.slice(0,80));return s.replace(a,b)};
for(const m of maps)assert.equal(hash(m),baseline,m);
const temps=['before.j','war3map.j','candidate.w3x','readback.j','blizzard.j','put.log'];
try{
run(w,['mpqget',maps[0],'war3map.j',f('before.j')],path.dirname(w));
let j=fs.readFileSync(f('before.j'),'utf8');
j=once(j,'boolean tkz_AquaOpeningDone=false\n','');
j=once(j,'integer tkz_open_stego_count=0\n','integer tkz_open_stego_count=0\ninteger tkz_open_water_count=0\ninteger tkz_open_mosa_count=0\ninteger tkz_open_large_stego_count=0\n');
const fixed=`    if not tkz_AquaOpeningDone and JPX_MosaN>0 then\n        set tkz_AquaOpeningDone=true\n        set JPX_MosaSelN=0\n        call JPX_RiverMosaSpawnOne('o8C1',171)\n        call JPX_RiverMosaSpawnOne('o8C1',30)\n        call JPX_RiverMosaSpawnOne('o8C1',118)\n        call JPX_RiverMosaSpawnOne('o8C1',124)\n        call JPX_RiverMosaSpawnOne('o8C1',200)\n    endif\n`;
j=once(j,fixed,'');
const start=j.indexOf('// One extra opening population at 120 seconds: 30 Stegosaurus + 5 Large Stegosaurus.');
const end=j.indexOf('function InitTrig_tkz_open_stego takes',start);
assert(start>0&&end>start);
const old=j.slice(start,end);
const next=`// One shared opening population at 120 seconds. Land: 25 small and 5 large\n// Stegosaurus. Water: 5 small Mosasaurus and 5 small Megalodon.\n// Randomly draw species within each terrain quota and validate every placement.\nfunction tkz_open_stego_tick takes nothing returns nothing\n    local timer t=GetExpiredTimer()\n    local integer tries=0\n    local integer uid=0\n    local real x=0.0\n    local real y=0.0\n    local boolean water=false\n    local unit u=null\n    local location loc=null\n    if tkz_open_stego_count<40 then\n        loop\n            exitwhen tries>=64 or tkz_open_stego_tries>=4096 or u!=null\n            set tries=tries+1\n            set tkz_open_stego_tries=tkz_open_stego_tries+1\n            set loc=tkz_ConnectedLoc()\n            if loc!=null then\n                set x=GetLocationX(loc)\n                set y=GetLocationY(loc)\n                call RemoveLocation(loc)\n                set loc=null\n                set water=not IsTerrainPathable(x,y,PATHING_TYPE_FLOATABILITY)\n                if JPX_HormSpotOk(x,y) and ((water and tkz_open_water_count<10) or (not water and tkz_open_stego_count-tkz_open_water_count<30)) then\n                    if water then\n                        if GetRandomInt(0,9-tkz_open_water_count)<5-tkz_open_mosa_count then\n                            set uid='o8C1'\n                        else\n                            set uid='jcs0'\n                        endif\n                    else\n                        if GetRandomInt(0,29-(tkz_open_stego_count-tkz_open_water_count))<5-tkz_open_large_stego_count then\n                            set uid='o01J'\n                        else\n                            set uid='o006'\n                        endif\n                    endif\n                    set u=tkz_SpawnAt(Player(9),uid,x,y,GetRandomReal(0.0,360.0),true,true,0)\n                    if u!=null then\n                        set tkz_open_stego_count=tkz_open_stego_count+1\n                        if water then\n                            set tkz_open_water_count=tkz_open_water_count+1\n                            if uid=='o8C1' then\n                                set tkz_open_mosa_count=tkz_open_mosa_count+1\n                            endif\n                        elseif uid=='o01J' then\n                            set tkz_open_large_stego_count=tkz_open_large_stego_count+1\n                        endif\n                    endif\n                endif\n            else\n                set tries=64\n                set tkz_open_stego_tries=tkz_open_stego_tries+63\n            endif\n        endloop\n    endif\n    if tkz_open_stego_count>=40 or tkz_open_stego_tries>=4096 then\n        call DestroyTimer(t)\n    else\n        call TimerStart(t,0.03,false,function tkz_open_stego_tick)\n    endif\n    set u=null\n    set t=null\nendfunction\n`;
j=once(j,old,next);
assert(!j.includes('tkz_AquaOpeningDone')&&!j.includes("JPX_RiverMosaSpawnOne('o8C1',171)"));
fs.writeFileSync(f('war3map.j'),j);
fs.copyFileSync(maps[0],f('candidate.w3x'));
run(w,['putfile',f('candidate.w3x'),'war3map.j',f('war3map.j'),f('put.log')],path.dirname(w));
run(w,['mpqget',f('candidate.w3x'),'war3map.j',f('readback.j')],path.dirname(w));
assert.equal(hash(f('readback.j')),hash(f('war3map.j')));
run(w,['mpqget',maps[0],'scripts\\blizzard.j',f('blizzard.j')],path.dirname(w));
const pjass='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
const syntax=run(pjass,[path.join(root,'工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j'),f('blizzard.j'),f('war3map.j')]);
assert(syntax.includes('Parse successful:')&&!syntax.includes('Parse failed:'),syntax);
const lua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const diff=run(lua,[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],f('candidate.w3x')]);
for(const line of diff.split(/\r?\n/)){if(line.startsWith('ADDED\t')||line.startsWith('REMOVED\t'))throw Error(line);if(line.startsWith('DIFF\t'))assert(['(attributes)','(listfile)','war3map.j'].includes(line.split('\t')[1]),line)}
const report={passed:true,before:baseline,after:hash(f('candidate.w3x')),script:hash(f('war3map.j')),opening:{total:40,land:{smallStego:25,largeStego:5},water:{smallMosa:5,smallShark:5}},syntax:'pjass-classic passed',archiveDiff:diff.trim(),inGameTested:false};
if(process.argv.includes('--deploy'))for(const m of maps){assert.equal(hash(m),baseline);fs.copyFileSync(f('candidate.w3x'),m);assert.equal(hash(m),report.after)}
fs.writeFileSync(f('verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({deployed:process.argv.includes('--deploy'),after:report.after,diff:report.archiveDiff},null,2));
}finally{for(const n of temps)if(fs.existsSync(f(n)))fs.rmSync(f(n))}
