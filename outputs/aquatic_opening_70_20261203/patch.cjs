const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');
const here=name=>path.join(__dirname,name);
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const w=path.join(root,'工具/w3x2lni/w2l.exe');
const baseline='5a7460758c2f60e1c859f29a312890e0d3f363520528afa283e7389ad49bef0f';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
const once=(s,from,to)=>{assert.equal(s.split(from).length,2,from.slice(0,100));return s.replace(from,to)};
for(const map of maps)assert.equal(hash(map),baseline,map);
const temps=['before.j','war3map.j','candidate.w3x','readback.j','blizzard.j','put.log'];
try{
  run(w,['mpqget',maps[0],'war3map.j',here('before.j')],path.dirname(w));
  let j=fs.readFileSync(here('before.j'),'utf8');
  j=once(j,'integer tkz_open_large_stego_count=0\n','integer tkz_open_brachio_count=0\n');
  const start=j.indexOf('// One shared opening population at 120 seconds.');
  const end=j.indexOf('function InitTrig_tkz_open_stego takes',start);
  assert(start>0&&end>start);
  const previous=j.slice(start,end);
  const next=`// One shared opening population at 120 seconds. Land: 32 small
// Stegosaurus and 8 small Brachiosaurus. Water: 5 small Mosasaurus
// and 25 small Megalodon. Choose species by remaining quotas.
function tkz_open_stego_tick takes nothing returns nothing
    local timer t=GetExpiredTimer()
    local integer tries=0
    local integer uid=0
    local real x=0.0
    local real y=0.0
    local boolean water=false
    local unit u=null
    local location loc=null
    if tkz_open_stego_count<70 then
        loop
            exitwhen tries>=64 or tkz_open_stego_tries>=8192 or u!=null
            set tries=tries+1
            set tkz_open_stego_tries=tkz_open_stego_tries+1
            set loc=tkz_ConnectedLoc()
            if loc!=null then
                set x=GetLocationX(loc)
                set y=GetLocationY(loc)
                call RemoveLocation(loc)
                set loc=null
                set water=not IsTerrainPathable(x,y,PATHING_TYPE_FLOATABILITY)
                if JPX_HormSpotOk(x,y) and ((water and tkz_open_water_count<30) or (not water and tkz_open_stego_count-tkz_open_water_count<40)) then
                    if water then
                        if GetRandomInt(0,29-tkz_open_water_count)<5-tkz_open_mosa_count then
                            set uid='o8C1'
                        else
                            set uid='jcs0'
                        endif
                    else
                        if GetRandomInt(0,39-(tkz_open_stego_count-tkz_open_water_count))<8-tkz_open_brachio_count then
                            set uid='o04A'
                        else
                            set uid='o006'
                        endif
                    endif
                    set u=tkz_SpawnAt(Player(9),uid,x,y,GetRandomReal(0.0,360.0),true,true,0)
                    if u!=null then
                        set tkz_open_stego_count=tkz_open_stego_count+1
                        if water then
                            set tkz_open_water_count=tkz_open_water_count+1
                            if uid=='o8C1' then
                                set tkz_open_mosa_count=tkz_open_mosa_count+1
                            endif
                        elseif uid=='o04A' then
                            set tkz_open_brachio_count=tkz_open_brachio_count+1
                        endif
                    endif
                endif
            else
                set tries=64
                set tkz_open_stego_tries=tkz_open_stego_tries+63
            endif
        endloop
    endif
    if tkz_open_stego_count>=70 or tkz_open_stego_tries>=8192 then
        call DestroyTimer(t)
    else
        call TimerStart(t,0.03,false,function tkz_open_stego_tick)
    endif
    set u=null
    set t=null
endfunction
`;
  j=once(j,previous,next);
  assert(!j.includes('tkz_open_large_stego_count'));
  assert(!next.includes("'o01J'"));
  fs.writeFileSync(here('war3map.j'),j);
  fs.copyFileSync(maps[0],here('candidate.w3x'));
  run(w,['putfile',here('candidate.w3x'),'war3map.j',here('war3map.j'),here('put.log')],path.dirname(w));
  run(w,['mpqget',here('candidate.w3x'),'war3map.j',here('readback.j')],path.dirname(w));
  assert.equal(hash(here('readback.j')),hash(here('war3map.j')));
  run(w,['mpqget',maps[0],'scripts\\blizzard.j',here('blizzard.j')],path.dirname(w));
  const pjass='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler/pjass/pjass-classic.exe';
  const syntax=run(pjass,[path.join(root,'工具/w3x2lni/data/enUS-1.27.1/mpq/Scripts/Common.j'),here('blizzard.j'),here('war3map.j')]);
  assert(syntax.includes('Parse successful:')&&!syntax.includes('Parse failed:'),syntax);
  const lua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
  const diff=run(lua,[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),maps[0],here('candidate.w3x')]);
  for(const line of diff.split(/\r?\n/)){
    if(line.startsWith('ADDED\t')||line.startsWith('REMOVED\t'))throw Error(line);
    if(line.startsWith('DIFF\t'))assert(['(attributes)','(listfile)','war3map.j'].includes(line.split('\t')[1]),line);
  }
  const report={passed:true,before:baseline,after:hash(here('candidate.w3x')),script:hash(here('war3map.j')),opening:{total:70,land:{smallStego:32,smallBrachiosaurus:8},water:{smallMosasaurus:5,smallMegalodon:25}},syntax:'pjass-classic passed',archiveDiff:diff.trim(),inGameTested:false};
  if(process.argv.includes('--deploy'))for(const map of maps){assert.equal(hash(map),baseline);fs.copyFileSync(here('candidate.w3x'),map);assert.equal(hash(map),report.after)}
  fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({deployed:process.argv.includes('--deploy'),after:report.after,diff:report.archiveDiff},null,2));
}finally{for(const name of temps)if(fs.existsSync(here(name)))fs.rmSync(here(name))}
