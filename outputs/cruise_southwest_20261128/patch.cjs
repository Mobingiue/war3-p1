const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),prev=path.join(root,'outputs/shark_defender_20261128'),base=JSON.parse(fs.readFileSync(path.join(prev,'baseline.json'))),expected=JSON.parse(fs.readFileSync(path.join(prev,'package_validation.json'))).after;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024}),w=path.join(root,'工具/w3x2lni/w2l.exe');
for(const m of base.maps)assert.equal(hash(m),expected);run('node',[f('locate.cjs')]);
let s=fs.readFileSync(f('before_war3map.j'),'utf8'),original=s;const edits=[];
const once=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,b);edits.push({before:a,after:b});};
const fn=n=>{const m=s.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'));assert(m,n);return m[0];},edit=(n,transform)=>{const a=fn(n),b=transform(a);assert.notEqual(a,b,n);once(a,b);};
const walk=fs.readFileSync(path.join(root,'outputs/movement_atlas_20261127/walk_mask.bin')),water=fs.readFileSync(path.join(root,'outputs/movement_atlas_20261127/float_mask.bin')),main=fs.readFileSync(f('main_mask.bin')),W=1024;
const ix=(x,y)=>Math.floor((y+18944)/32)*W+Math.floor((x+22528)/32);
function ok(x,y,r,wet=false){for(let dy=-r;dy<=r;dy+=32)for(let dx=-r;dx<=r;dx+=32){const k=ix(x+dx,y+dy);if(!walk[k]||!main[k]||(wet&&!water[k]))return false;}return true;}
const ship={x:-19984,y:-15120},exit={x:-21392,y:-15120};assert(ok(ship.x,ship.y,416,true));
for(let x=exit.x-80;x<=ship.x+192;x+=16)for(let y=ship.y-192;y<=ship.y+192;y+=16)assert(water[ix(x,y)],'cruise route water');
assert(!walk[ix(exit.x,exit.y)],'exit must be deep water');
once('rect gg_rct_Ship_Area=null','rect gg_rct_Ship_Area=null\nrect tkz_StoryShipExit=null\nunit tkz_StoryCore=null');
once("set gg_unit_ojgn_0096=CreateUnit(p,'ojgn',3309.7,-9223.6,25.000)",`set gg_unit_ojgn_0096=CreateUnit(p,'ojgn',${ship.x}.0,${ship.y}.0,180.000)`);
once('set gg_rct_Ship_Area=Rect(2912.0,-9536.0,3808.0,-8576.0)',`set gg_rct_Ship_Area=Rect(${ship.x-384}.0,${ship.y-384}.0,${ship.x+384}.0,${ship.y+384}.0)\nset tkz_StoryShipExit=Rect(${exit.x-80}.0,${exit.y-80}.0,${exit.x+80}.0,${exit.y+80}.0)`);
edit('Trig_unship_end_Actions',a=>a.replace('gg_rct_Exit_WaterWay2','tkz_StoryShipExit'));
edit('InitTrig_unship_end_finish',a=>a.replace('gg_rct_Exit_WaterWay2','tkz_StoryShipExit'));
// Remove mountain quest from dispatch. Disable its pre-quest item and region entry hooks too.
edit('JPX_WushengLaunchStory',a=>a.replace("if GetItemTypeId(gg_item_I02E_0041)!=0 then\nset choices[count]=1\nset count=count+1\nendif\n",'').replace("if CountLivingPlayerUnitsOfTypeId('o00H',Player(9))>0 then","if CountLivingPlayerUnitsOfTypeId('o00H',Player(9))+CountLivingPlayerUnitsOfTypeId('aqN0',Player(9))>0 then"));
for(const n of ['hill_2','hillenter','hillcheck'])edit('InitTrig_'+n,a=>a.replace(`set gg_trg_${n}=CreateTrigger()`,`set gg_trg_${n}=CreateTrigger()\ncall DisableTrigger(gg_trg_${n})`));
// Choose nearby terrain-verified fallback locations for quest rectangles. Dynamic checks still run first.
const rects=Object.fromEntries([...s.matchAll(/^set (gg_rct_\w+)=Rect\(([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)\)/gm)].map(m=>[m[1],m.slice(2).map(Number)]));
const fallbackNames=['Rain','EnderArea','TankItemArea','Cave','Trap','BeachTrap2','Exit_WaterWay','tankK'];const fallbacks={};
for(const name of fallbackNames){const r=rects['gg_rct_'+name];assert(r,name);let best=null;for(let y=r[1]+32;y<r[3];y+=32)for(let x=r[0]+32;x<r[2];x+=32){if(!ok(x,y,64))continue;const score=(x-(r[0]+r[2])/2)**2+(y-(r[1]+r[3])/2)**2;if(!best||score<best.score)best={x,y,score};}if(!best){for(let rad=32;rad<=4096&&!best;rad+=32)for(let k=0;k<32;k++){const a=k*Math.PI/16,x=(r[0]+r[2])/2+rad*Math.cos(a),y=(r[1]+r[3])/2+rad*Math.sin(a);if(ok(x,y,64)){best={x:Math.round(x),y:Math.round(y),outside:true};break;}}}assert(best,name);fallbacks[name]=best;}
const fallbackCode=Object.entries(fallbacks).map(([n,p])=>`if r==gg_rct_${n}${n==='TankItemArea'?' or r==gg_rct_ShipItemArea':''} then\nreturn Location(${p.x}.0,${p.y}.0)\nendif`).join('\n')+`\nreturn Location(${fallbacks.Rain.x}.0,${fallbacks.Rain.y}.0)`;
const runtime=fs.readFileSync(f('runtime.j'),'utf8'),helpers=runtime.slice(0,runtime.indexOf('function Trig_airdragoncheck')).replace('// STATIC_FALLBACKS',fallbackCode);once(fn('tkz_SpawnSpotOk'),fn('tkz_SpawnSpotOk')+'\n'+helpers);
edit('eY',a=>a.replace('GetRandomLocInRect(gg_rct_Rain)','tkz_StoryGroundLoc(gg_rct_Rain)'));
edit('tkz_ground_cleanup_item',a=>a.replace('and not IsItemOwned(it) then','and not IsItemOwned(it) and not tkz_StoryKeepItem(it) then'));
// Mission carrier / materials need reachable positions rather than a random raw terrain cell.
for(const n of ['Trig_tankstart_Actions','Trig_airflyspace_Actions','Trig_airmoviespace_Actions','Trig_ISLANDHOMESTART_Actions'])edit(n,a=>{a=a.replace(/GetRandomLocInRect\((gg_rct_Rain|gg_rct_ShipItemArea|gg_rct_Fly_Area)\)/g,'tkz_StoryGroundLoc($1)').replaceAll('GetRandomLocInRect(GetPlayableMapRect())','tkz_StoryGroundLoc(gg_rct_Rain)');if(n==='Trig_tankstart_Actions')a=a.replace('call tkz_SetItemPositionLoc(gg_item_I02B_0030,tkz_StoryGroundLoc(gg_rct_Rain))','call tkz_StoryKeyGround(tkz_StoryGroundLoc(gg_rct_Rain))');return a;});
for(const n of ['4','5','6','7','11'])edit('Trig_tankcave'+n+'_Actions',a=>a.replace(/call tkz_SetItemPositionLoc\(gg_item_I02B_0030,(?:GetRectCenter|GetRandomLocInRect)\((gg_rct_\w+)\)\)/g,'call tkz_StoryKeyGround(tkz_StoryGroundLoc($1))'));
// Filming an extinct nest is impossible. Keep all other existing footage categories and quotas.
edit('Trig_airmoviespace_Actions',a=>a.replace('set i0[19]=GetRandomInt(1,3)',"if CountLivingPlayerUnitsOfTypeId('o00H',Player(9))<=0 then\nset b0[5]=true\nendif\nset i0[19]=GetRandomInt(1,3)"));
// The old casting unit could be suppressed or moved away by wild-spawn visibility/cap rules.
// Create the same existing core directly at a verified reachable mission point, once.
edit('Trig_Enderevent_Actions',a=>{const start=a.indexOf('set udg_Ender_P=GetRectCenter(gg_rct_EnderArea)'),end=a.indexOf('call TriggerSleepAction(2.00)',start);assert(start>0&&end>start);return a.slice(0,start)+`set udg_Ender_P=tkz_StoryGroundLoc(gg_rct_EnderArea)\nset tkz_StoryCore=CreateUnit(Player(7),'n00V',GetLocationX(udg_Ender_P),GetLocationY(udg_Ender_P),270.0)\ncall PingMinimapLocForForceEx(GetPlayersAll(),udg_Ender_P,180.00,bj_MINIMAPPINGSTYLE_ATTACK,50.00,50.00,50.00)\ncall RemoveLocation(udg_Ender_P)\nset udg_Ender_P=null\n`+a.slice(end);});
edit('Trig_EndereventEnd_Conditions',()=>"function Trig_EndereventEnd_Conditions takes nothing returns boolean\nreturn JPX_WushengStoryStarted and JPX_WushengStory==2 and GetTriggerUnit()==tkz_StoryCore\nendfunction");
edit('Trig_EndereventStart_Actions',a=>a.replaceAll('GetUnitLoc(GetEnumUnit())','GetUnitLoc(GetLastCreatedUnit())'));
// Count the actual living, player-owned hatchlings, including those already hatched and totals above the target.
edit('Trig_airdragoncheck',()=>runtime.slice(runtime.indexOf('function Trig_airdragoncheck')).trim());
edit('InitTrig_airdragon',a=>a.replace('call TriggerRegisterEnterRegion(Rikka0[10],reg,null)','call TriggerRegisterEnterRegion(Rikka0[10],reg,null)\ncall TriggerRegisterTimerEventPeriodic(Rikka0[10],2.00)'));
// Correct the bridge's own maximum life and allow enough time for the original 1200-unit crossing.
edit('Trig_bridgerepair_Actions',a=>a.replace('call DestructableRestoreLife(gg_dest_YT18_3880,GetDestructableMaxLife(GetLastCreatedDestructable()),true)','call DisableTrigger(gg_trg_bridgerepair)\ncall DestructableRestoreLife(gg_dest_YT18_3880,GetDestructableMaxLife(gg_dest_YT18_3880),true)').replace('桥梁将在4秒后崩塌','桥梁将在30秒后崩塌').replace('call krm_wait(1.00)','call krm_wait(27.00)'));
// Clearing all nests now includes the added shark nests, with the same single completion path.
edit('Trig_ISLANDHOMEAUTO_Func001C',()=>"function Trig_ISLANDHOMEAUTO_Func001C takes nothing returns boolean\nlocal integer id=JPX_TID(GetUnitTypeId(GetTriggerUnit()))\nreturn (id=='o00H' or id=='aqN0') and CountLivingPlayerUnitsOfTypeId('o00H',Player(9))+CountLivingPlayerUnitsOfTypeId('aqN0',Player(9))<=0\nendfunction");
// Verify the full ship approach and exit are valid without changing terrain or the other boats' exit.
assert(s.includes('set gg_rct_Exit_WaterWay2=Rect(7104.0,-10752.0,7264.0,-10592.0)'));
assert(!fn('JPX_WushengLaunchStory').includes('choices[count]=1\n'));
fs.writeFileSync(f('war3map.j'),s);fs.writeFileSync(f('changes.json'),JSON.stringify({ship,exit,fallbacks,edits},null,2));
let reverse=s;for(const e of [...edits].reverse()){assert(reverse.includes(e.after));reverse=reverse.replace(e.after,e.before);}assert.equal(reverse,original);
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const candidate=f('candidate.w3x');fs.copyFileSync(base.maps[0],candidate);run(w,['putfile',candidate,'war3map.j',f('war3map.j'),f('put.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.j',f('readback.j')],path.dirname(w));assert.equal(hash(f('war3map.j')),hash(f('readback.j')));
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),base.maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.j)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps:base.maps,sha256:expected},null,2));fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));fs.copyFileSync(path.join(prev,'deploy.ps1'),f('deploy.ps1'));console.log(jass,diff);console.log({ship,exit,fallbacks,functionsChanged:edits.length});
