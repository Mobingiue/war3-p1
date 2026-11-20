const fs=require('fs'),path=require('path'),assert=require('assert');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8'),write=(n,s)=>fs.writeFileSync(file(n),s);
let j=read('current.j');assert(!j.includes('tkz_ground_corpse_safe'));
const globals=`integer tkz_ground_cleanup_corpses=0
boolean tkz_ground_cleanup_enabled=true
boolean tkz_ground_cleanup_warn_next=true
timer tkz_ground_cleanup_timer=null
group tkz_ground_recent=null
hashtable tkz_ground_recent_hash=null
timer tkz_ground_recent_timer=null
boolean tkz_ground_recent_active=false
`;
j=j.replace(/^endglobals/m,globals+'endglobals');
const anchor='function tkz_ground_cleanup_item takes nothing returns nothing';assert.equal(j.split(anchor).length,2);j=j.replace(anchor,read('corpses.j')+'\n'+anchor);
function edit(name,fn){const m=j.match(new RegExp('^function '+name+' takes[\\s\\S]*?^endfunction','m'));assert(m,name);j=j.replace(m[0],fn(m[0]));}
edit('tkz_ground_cleanup_run',()=>`function tkz_ground_cleanup_run takes player requester returns nothing
local rect bounds=GetWorldBounds()
local group corpses=CreateGroup()
local unit u=null
set tkz_ground_cleanup_count=0
set tkz_ground_cleanup_corpses=0
call GroupEnumUnitsInRect(corpses,bounds,null)
loop
set u=FirstOfGroup(corpses)
exitwhen u==null
call GroupRemoveUnit(corpses,u)
if tkz_ground_corpse_safe(u) then
call RemoveUnit(u)
set tkz_ground_cleanup_corpses=tkz_ground_cleanup_corpses+1
endif
endloop
call DestroyGroup(corpses)
call EnumItemsInRect(bounds,null,function tkz_ground_cleanup_item)
call RemoveRect(bounds)
if requester==null then
call DisplayTimedTextToForce(GetPlayersAll(),8.0,"|cffffcc00[自动清理]|r 已清理掉落物品 "+I2S(tkz_ground_cleanup_count)+" 件、尸体 "+I2S(tkz_ground_cleanup_corpses)+" 具。")
else
call DisplayTimedTextToPlayer(requester,0,0,8.0,"|cffffcc00[清理]|r 已清理掉落物品 "+I2S(tkz_ground_cleanup_count)+" 件、尸体 "+I2S(tkz_ground_cleanup_corpses)+" 具。")
endif
set bounds=null
set corpses=null
set u=null
endfunction`);
edit('tkz_ground_cleanup_periodic',()=>`function tkz_ground_cleanup_periodic takes nothing returns nothing
if not tkz_ground_cleanup_enabled then
return
endif
if tkz_ground_cleanup_warn_next then
call DisplayTimedTextToForce(GetPlayersAll(),30.0,"自动清理即将开始，将会在30s后清理所有物品和尸体。")
set tkz_ground_cleanup_warn_next=false
call TimerStart(tkz_ground_cleanup_timer,30.0,false,function tkz_ground_cleanup_periodic)
else
call tkz_ground_cleanup_run(null)
set tkz_ground_cleanup_warn_next=true
call TimerStart(tkz_ground_cleanup_timer,270.0,false,function tkz_ground_cleanup_periodic)
endif
endfunction`);
edit('tkz_ground_cleanup_first',()=>`function tkz_ground_cleanup_first takes nothing returns nothing
call tkz_ground_cleanup_periodic()
endfunction`);
edit('tkz_ground_cleanup_init',()=>`function tkz_ground_cleanup_init takes nothing returns nothing
local trigger deaths=CreateTrigger()
set tkz_ground_recent=CreateGroup()
set tkz_ground_recent_hash=InitHashtable()
set tkz_ground_recent_timer=CreateTimer()
call TriggerRegisterAnyUnitEventBJ(deaths,EVENT_PLAYER_UNIT_DEATH)
call TriggerAddAction(deaths,function tkz_ground_recent_death)
set tkz_ground_cleanup_timer=CreateTimer()
call TimerStart(tkz_ground_cleanup_timer,1770.0,false,function tkz_ground_cleanup_first)
set deaths=null
endfunction`);
edit('MoZ_Action',s=>{const anchor='if(StringCase(MoZ_c,false)=="-qc1")then';assert(s.includes(anchor));return s.replace(anchor,'if(StringCase(MoZ_c,false)=="-bzqc")then\ncall tkz_ground_cleanup_disable(GetTriggerPlayer())\nreturn\nendif\n'+anchor);});
edit('Tka_z09Z',s=>{const anchor='call TriggerRegisterPlayerChatEvent(Tka_t,Player(Tka_Z75),"-qc1",true)';assert(s.includes(anchor));return s.replace(anchor,anchor+'\ncall TriggerRegisterPlayerChatEvent(Tka_t,Player(Tka_Z75),"-bzqc",true)');});
write('patched.j',j);write('manifest.json',JSON.stringify({files:[{entry:'war3map.j',source:'patched.j'}]},null,2));
let deploy=fs.readFileSync(path.join(__dirname,'../ground_item_cleanup_20261120/deploy.ps1'),'utf8');
deploy=deploy.replace('3641452DE9ABE3F68460D6C9DC0DC4C4','0B70836C70978BD48CD1AC0635A2FB3D').replace(/ground_item_cleanup/g,'safe_corpse_cleanup');write('deploy.ps1',deploy);
fs.copyFileSync(path.join(__dirname,'../computer_breeding_20261120/compare_maps.lua'),file('compare_maps.lua'));
console.log('Safe corpse filter, 30-second warning, and red-only automatic cleanup disable added.');
