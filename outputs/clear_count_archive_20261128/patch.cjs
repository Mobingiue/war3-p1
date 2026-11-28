const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const before='5759536b57b1c7b3436f68bdea836c7ae60e4f4f89933e9a4d2030de63cbcc9b';
for(const p of maps)assert.equal(hash(p),before);
const w=path.join(root,'工具/w3x2lni/w2l.exe'),lua=path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
for(const e of ['war3map.j','scripts\\blizzard.j'])run(w,['mpqget',maps[0],e,f('current_'+e.replaceAll('\\','_'))],path.dirname(w));
const original=fs.readFileSync(f('current_war3map.j'),'utf8');let s=original;
const edits=[];
function once(body,a,b){assert.equal(body.split(a).length,2,'Expected one: '+a);return body.replace(a,b);}
function edit(name,fn){const re=new RegExp('^function '+name+' takes[^]*?^endfunction','m');const a=s.match(re)?.[0];assert(a,name);const b=fn(a);assert.notEqual(a,b,name);s=once(s,a,b);edits.push({name,before:a,after:b});}
edit('JPX_WushengFinalsClear',b=>once(b,'not JPX_FinalSpawned or not JPX_WushengFinalPackSpawned','not JPX_FinalSpawned or (JPX_Wusheng and not JPX_WushengFinalPackSpawned)'));
for(const n of ['JPX_WushengStoryWin','JPX_WushengLaunchStory','JPX_WushengTryStory'])edit(n,b=>{
 b=once(b,'if not JPX_Wusheng or ','if ');
 if(n==='JPX_WushengStoryWin')b=once(b,'call CustomVictoryBJ(Player(i),true,true)','call tkz_ClearArchiveVictory(Player(i))');
 if(n==='JPX_WushengTryStory')b=once(b,'set JPX_WushengStoryStarted=true\nset JPX_FinalDefeated=true',`set JPX_FinalDefeated=true
if tkz_escape_active or tkz_escape_event_started then
return
endif
set JPX_WushengStoryStarted=true
call DisplayTimedTextToForce(GetPlayersAll(),12.0,"终局之敌已全部击败，最终胜利任务即将开启。完成任务即可通关！")`);
 return b;
});
edit('JPX_EndingPlay',()=>`function JPX_EndingPlay takes nothing returns nothing
// All difficulties now use the existing playable ending quests.
call ExecuteFunc("JPX_WushengTryStory")
endfunction`);
edit('JPX_OnUnitDeath',b=>{
 const a=b.slice(b.indexOf('            if JPX_BossFinal[i] then'),b.indexOf('            call DisplayTimedTextToForce(GetPlayersAll(),8.0,"|cff00ff00'));
 assert(a.includes('call JPX_EndingPlay()'));
 return once(b,a,`            if JPX_BossFinal[i] then
                call DisplayTimedTextToForce(GetPlayersAll(),8.0,"【"+GetUnitName(d)+"】已被击败！")
                call JPX_WushengTryStory()
                if JPX_WushengFinalsClear() and (tkz_escape_active or tkz_escape_event_started) then
                    call DisplayTimedTextToForce(GetPlayersAll(),10.0,"终局之敌已全部击败，请继续完成直升机撤离！")
                endif
                set d=null
                return
            endif
`);
});
edit('JPX_TickActions',b=>once(b,'if JPX_Wusheng and not JPX_WushengStoryStarted and JPX_WushengFinalsClear() then','if not JPX_WushengStoryStarted and not tkz_escape_active and not tkz_escape_event_started and JPX_WushengFinalsClear() then'));
const entries=['hill','Enderevent','WaterFall','unshiprepar','tankstart','swisland','airdragon','airflyspace','ISLANDHOMESTART'];
entries.forEach((n,i)=>edit('Trig_'+n+'_Actions',b=>once(b,`if JPX_Wusheng then
if not JPX_WushengStoryStarted or JPX_WushengStory!=${i+1} or JPX_WushengStoryEntered then
return
endif
set JPX_WushengStoryEntered=true
endif`,`if not JPX_WushengStoryStarted or JPX_WushengStory!=${i+1} or JPX_WushengStoryEntered then
return
endif
set JPX_WushengStoryEntered=true`)));
edit('Trig_ISLANDHOMEAUTO_Actions',b=>once(b,'if JPX_Wusheng and JPX_WushengStory==9 then','if JPX_WushengStoryStarted and JPX_WushengStory==9 then'));
edit('Trig_ship_area_Actions',b=>once(b,'if JPX_Wusheng then','if not JPX_FinalDefeated or JPX_WushengStoryStarted then'));
for(const n of ['tkz_escape_begin','Trig_airfly_Actions'])edit(n,b=>once(b,'or JPX_GameEnded then','or JPX_GameEnded or JPX_WushengStoryStarted then'));
edit('Trig_WinCheck_Actions',b=>once(b,'call CustomVictoryBJ(Player(i),true,true)','call tkz_ClearArchiveVictory(Player(i))'));
edit('main',b=>once(b,'call tkz_enemy_combat_init()','call tkz_ClearArchiveInit()\ncall tkz_enemy_combat_init()'));
edit('Trig_Quest1_Actions',b=>{
 b=once(b,'普通难度的胜利\\n击败终局之敌后，若没有正在进行的飞机撤离，会进入终局结算；若已经开始飞机撤离，则仍需及时登机。飞机撤离结算时，未登机的玩家会失败。','所有难度的胜利\\n击败全部终局之敌后，随机开启一个原有胜利任务，任务成功才通关。若已经开始直升机撤离，则继续撤离流程，未登机的玩家会失败。');
 return once(b,'call FlashQuestDialogButtonBJ()',`call FlashQuestDialogButtonBJ()
call CreateQuestBJ(bj_QUESTTYPE_OPT_DISCOVERED,"通关存档","在 KK 对战平台内正常游戏，成功完成胜利任务或直升机撤离的幸存者，每局累计 1 次通关。失败、未登机或测试模式不计数。\\n\\n聊天输入 -wins 查看自己的累计通关局数。存档读取失败时保留旧记录，本局胜利不受影响。","ReplaceableTextures\\\\CommandButtons\\\\BTNBookOfTheDead.blp")`);
});
// Prove every gameplay edit is confined to the recorded functions.
let reverse=s;for(const e of [...edits].reverse())reverse=once(reverse,e.after,e.before);assert.equal(reverse,original);
const globals=`constant string tkz_ClearArchiveKey="Ijpclearcount"
integer array tkz_ClearArchiveCount
boolean array tkz_ClearArchiveLoaded
boolean array tkz_ClearArchiveSettled
boolean array tkz_ClearArchiveSaved
`;
assert(!s.includes('constant string tkz_ClearArchiveKey='));
s=s.replace(/^endglobals\b/m,globals+'endglobals');
const natives=`native DzAPI_Map_SaveServerValue takes player whichPlayer, string key, string value returns boolean
native DzAPI_Map_GetServerValue takes player whichPlayer, string key returns string
native DzAPI_Map_GetServerValueErrorCode takes player whichPlayer returns integer
`;
s=natives+s;
s=s.replace(/^function /m,fs.readFileSync(f('archive.j'),'utf8').replace(/\r\n/g,'\n')+'\nfunction ');
fs.writeFileSync(f('changes.json'),JSON.stringify(edits,null,2));
fs.writeFileSync(f('war3map.j'),s);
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
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps,sha256:before},null,2));
fs.writeFileSync(f('package_validation.json'),JSON.stringify({before,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false,platformTested:false},null,2));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,changedFunctions:edits.map(e=>e.name),onlyScriptChanged:true,behavior,inGameTested:false,platformTested:false},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: archive and all-difficulty quest behavior verified; script readback matches; only script changed.\n');
fs.copyFileSync(path.join(root,'outputs/cooked_meat_hotkey_20261128/deploy.ps1'),f('deploy.ps1'));
console.log(behavior,jass,diff);
