const fs=require('fs'), path=require('path'), cp=require('child_process'), crypto=require('crypto'), assert=require('assert');
const root=path.resolve(__dirname,'../..'), out=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const obj=require(path.join(root,'D98T6_侏罗纪公园T6','02_临时','patch','objtool.js'));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);assert.equal(before,sha(release),'map copies differ');
run(w2l,['mpqget',map,'war3map.j',out('current.j')],path.dirname(w2l));
run(w2l,['mpqget',map,'scripts\\blizzard.j',out('blizzard.j')],path.dirname(w2l));
run(w2l,['mpqget',map,'war3map.w3t',out('current.w3t')],path.dirname(w2l));
let j=fs.readFileSync(out('current.j'),'utf8').replace(/\r?\n/g,'\n');
function once(a,b){assert.equal(j.split(a).length-1,1,`expected once: ${a.slice(0,90)}`);j=j.replace(a,b)}

// 1. The research plane, which runs once in every difficulty, drops the knives.
once("if(IsUnitAliveBJ(tkz_000[tkz_z15]))then\ncall UnitAddItemByIdSwapped('I04N',tkz_000[tkz_z15])\nendif\ncall tkz_CreateNUnitsAtLoc(1,'o004'", "call tkz_CreateNUnitsAtLoc(1,'o004'");
once("    set tkz_i=1\n    loop\n        exitwhen tkz_i>20\n        call tkz_CreateItemLoc('I001',GetRandomLocInRect(GetPlayableMapRect()))", "    set tkz_i=1\n    loop\n        exitwhen tkz_i>15\n        call tkz_CreateItemLoc('I04N',GetRandomLocInRect(GetPlayableMapRect()))\n        set tkz_i=tkz_i+1\n    endloop\n    set tkz_i=1\n    loop\n        exitwhen tkz_i>20\n        call tkz_CreateItemLoc('I001',GetRandomLocInRect(GetPlayableMapRect()))");

// 2. Terminal bosses receive magic immunity, which also activates the existing
// bash suppression. Ancient bosses retain their existing spell defenses.
const immunity="function JPX_EnsureFinalStunImmune takes unit u returns nothing\nif u!=null and GetUnitAbilityLevel(u,'ACmi')==0 then\ncall UnitAddAbility(u,'ACmi')\ncall UnitMakeAbilityPermanent(u,true,'ACmi')\nendif\nendfunction\n";
once('function JPX_SpawnBoss takes integer slot, integer t, boolean term, location loc returns nothing',immunity+'function JPX_SpawnBoss takes integer slot, integer t, boolean term, location loc returns nothing');
once('    local string nm=JPX_BossName(t)\n    // 始祖三台', '    local string nm=JPX_BossName(t)\n    if term then\n        call JPX_EnsureFinalStunImmune(b)\n    endif\n    // 始祖三台');

// 4. "始祖·吞噬" is A1A8. Exclude every egg boss type from its AI target
// selection and reject player-directed casts at spell channel/cast time.
const bossIds="function JPX_IsEggBossId takes integer raw returns boolean\nreturn raw=='oJZ0' or raw=='oJZ1' or raw=='oJZ2' or raw=='oJZ3' or raw=='oJZ4' or raw=='oJZ5' or raw=='oJZ6' or raw=='oJZ7' or raw=='oJZ8' or raw=='oJZ9' or raw=='oJZa' or raw=='oJZb' or raw=='oJZc' or raw=='oJZd' or raw=='oJZe' or raw=='oJZf' or raw=='oJZg' or raw=='oJZh'\nendfunction\n";
once('function JPX_Devour takes integer slot returns boolean',bossIds+'function JPX_Devour takes integer slot returns boolean');
once('if IsUnitAliveBJ(u) and (not IsUnitType(u,UNIT_TYPE_MAGIC_IMMUNE)) and (not IsUnitHidden(u)) and (not IsUnitLoaded(u))', 'if IsUnitAliveBJ(u) and (not JPX_IsEggBossId(GetUnitTypeId(u))) and (not IsUnitType(u,UNIT_TYPE_MAGIC_IMMUNE)) and (not IsUnitHidden(u)) and (not IsUnitLoaded(u))');
once("if GetSpellAbilityId()=='A1A8' and target!=null and IsUnitType(target,UNIT_TYPE_MAGIC_IMMUNE) then", "if GetSpellAbilityId()=='A1A8' and target!=null and (IsUnitType(target,UNIT_TYPE_MAGIC_IMMUNE) or JPX_IsEggBossId(GetUnitTypeId(target))) then");
once('无法吞噬魔法免疫单位。','无法吞噬始祖或终局BOSS及魔法免疫单位。');

// 3. Aircraft accept cores; installed stacks survive ground-aircraft conversion.
once("    if(idx<45)or(idx>64)then\n        call DisplayTimedTextToPlayer(p,0.0,0.0,6.0,\"|cffffcc00[智控核心]|r 只有顶级防御塔可以安装，物品未消耗。\")", "    if ((idx<45)or(idx>64)) and GetUnitTypeId(t)!='h045' and GetUnitTypeId(t)!='h1PF' then\n        call DisplayTimedTextToPlayer(p,0.0,0.0,6.0,\"|cffffcc00[智控核心]|r 只有顶级防御塔或飞机可以安装，物品未消耗。\")");
const copyCore="function JPX_CopyZhikong takes unit src,unit dst returns nothing\nlocal integer i=0\nlocal integer aid\nlocal integer lv\nloop\nexitwhen i>=20\nset aid=JPX_ZkAbility(i)\nset lv=GetUnitAbilityLevel(src,aid)\nif lv>0 then\ncall UnitAddAbility(dst,aid)\ncall UnitMakeAbilityPermanent(dst,true,aid)\ncall SetUnitAbilityLevel(dst,aid,lv)\nendif\nset aid=JPX_ZkAsAbility(i)\nset lv=GetUnitAbilityLevel(src,aid)\nif lv>0 then\ncall UnitAddAbility(dst,aid)\ncall UnitMakeAbilityPermanent(dst,true,aid)\ncall SetUnitAbilityLevel(dst,aid,lv)\nendif\nset i=i+1\nendloop\nendfunction\n";
once('call SetUnitState(plane,UNIT_STATE_LIFE,GetUnitState(plane,UNIT_STATE_MAX_LIFE)*ratio)\nset i=0', 'call SetUnitState(plane,UNIT_STATE_LIFE,GetUnitState(plane,UNIT_STATE_MAX_LIFE)*ratio)\ncall JPX_CopyZhikong(craft,plane)\nset i=0');

// 5. Hide hormone spawns from the entire team, including their jittered positions.
const hidden="function JPX_HormHiddenFromTeam takes real x,real y returns boolean\nlocal integer i=0\nloop\nexitwhen i>6\nif GetPlayerSlotState(Player(i))==PLAYER_SLOT_STATE_PLAYING and IsVisibleToPlayer(x,y,Player(i)) then\nreturn false\nendif\nset i=i+1\nendloop\nreturn true\nendfunction\n";
once('function JPX_SpawnWaveAt takes integer p, unit t, boolean top, integer cnt returns nothing',hidden+'function JPX_SpawnWaveAt takes integer p, unit t, boolean top, integer cnt returns nothing');
once('if(IsVisibleToPlayer(x,y,pl)==false)then\n                if(JPX_HormSpotOk(x,y))then','if(JPX_HormHiddenFromTeam(x,y))then\n                if(JPX_HormSpotOk(x,y))then');
once('and(IsVisibleToPlayer(dx,dy,pl)==false)then', 'and(JPX_HormHiddenFromTeam(dx,dy))then');
once('4500码内未找到合法的视野外落点，该波龙潮取消','4500码内未找到全队视野外的合法落点，该波龙潮取消');
once('    local integer cnt=10\n    if JPX_HormUses[p]<=3 then\n        set cnt=20', '    local integer cnt=7+ModuloInteger(JPX_HormWaves[p],2)\n    if JPX_HormUses[p]<=3 then\n        set cnt=15');

// 7. Nightmare receives three extra opening devourers; Wusheng keeps five.
once('local integer i=0\nlocal location loc=null\nif not JPX_Wusheng then\nreturn\nendif\n// Five additional story devourers, each with its own random land location.', 'local integer i=0\nlocal integer count=0\nlocal location loc=null\nif JPX_Wusheng then\nset count=5\nelseif udg_DifLevel==8 then\nset count=3\nelse\nreturn\nendif\n// Extra story devourers, each with its own random land location.');
once('exitwhen i>=5\nset loc=JPX_PathableLocInRect(gg_rct_Rain)', 'exitwhen i>=count\nset loc=JPX_PathableLocInRect(gg_rct_Rain)');

// 6. A mini wave pulls one seventh of eligible wild dragons per active player.
// A unit is rolled only once, so fewer than seven players leave the remaining share idle.
const mini="function JPX_NightmareMiniWave takes nothing returns nothing\nlocal unit array targets\nlocal integer active=0\nlocal integer i=0\nlocal integer slot\nlocal integer pulled=0\nlocal group g=CreateGroup()\nlocal rect bounds=GetWorldBounds()\nlocal unit u\nif udg_DifLevel<8 or JPX_GameEnded then\ncall DestroyGroup(g)\ncall RemoveRect(bounds)\nreturn\nendif\nloop\nexitwhen i>6\nif GetPlayerSlotState(Player(i))==PLAYER_SLOT_STATE_PLAYING and udg_IsAlive[i+1]==0 and tkz_000[i]!=null and IsUnitAliveBJ(tkz_000[i]) then\nset targets[active]=tkz_000[i]\nset active=active+1\nendif\nset i=i+1\nendloop\nif active>0 then\ncall GroupEnumUnitsInRect(g,bounds,null)\nloop\nset u=FirstOfGroup(g)\nexitwhen u==null\ncall GroupRemoveUnit(g,u)\nif tkz_horn_eligible(u) and JPX_BossSlotOf(u)==0 then\nset slot=GetRandomInt(0,6)\nif slot<active then\ncall IssuePointOrder(u,\"attack\",GetUnitX(targets[slot]),GetUnitY(targets[slot]))\nset pulled=pulled+1\nendif\nendif\nendloop\ncall DisplayTimedTextToForce(GetPlayersAll(),8.0,\"|cffff6600【小股龙潮】|r 野龙分头袭向幸存者！（调动 \"+I2S(pulled)+\" 只）\")\nendif\ncall DestroyGroup(g)\ncall RemoveRect(bounds)\nset u=null\nset g=null\nset bounds=null\nendfunction\n";
once('function Trig_tkz_wave5min_Actions takes nothing returns nothing',mini+'function Trig_tkz_wave5min_Actions takes nothing returns nothing');
once('set tkz_wave5_n=tkz_wave5_n+1\nif(JPX_DragonCount()>=200)then', 'set tkz_wave5_n=tkz_wave5_n+1\nif tkz_wave5_n>=3 then\ncall JPX_NightmareMiniWave()\nendif\nif(JPX_DragonCount()>=200)then');

// 8. Merge gift-box rewards into loot remains. The attack-bonus audit found
// only these items above +40: Rex tooth +60, perfect Rex tooth +120,
// perfect raptor claw +72. Their draw weight is half the other rewards.
const gift=[...j.matchAll(/set udg_RandomItem\[(\d+)\]='([^']+)'/g)].filter(m=>+m[1]>=51&&+m[1]<=153).map(m=>m[2]);
assert.equal(gift.length,103);
const existing=[...j.matchAll(/set tkz_loot_items\[(\d+)\]='([^']+)'/g)].map(m=>m[2]);
assert.equal(existing.length,72);
const missing=[...new Set(gift)].filter(id=>!existing.includes(id));
assert.equal(missing.length,52);
const additions=missing.map((id,i)=>`set tkz_loot_items[${existing.length+i}]='${id}'`).join('\n');
once('integer tkz_loot_count=72',`integer tkz_loot_count=${existing.length+missing.length}`);
once("set tkz_loot_items[71]='fgun'\nendfunction", "set tkz_loot_items[71]='fgun'\n"+additions+'\nendfunction');
const weight="function JPX_RewardWeight takes integer id returns integer\nif id=='I03G' or id=='I03Z' or id=='I040' then\nreturn 1\nendif\nreturn 2\nendfunction\n";
once('function tkz_LootScatter takes real tkz_x,real tkz_y returns nothing',weight+'function tkz_LootScatter takes real tkz_x,real tkz_y returns nothing');
once('local integer tkz_pick\nlocal integer tkz_extra=0', 'local integer tkz_pick\nlocal integer tkz_total\nlocal integer tkz_roll\nlocal integer tkz_weight\nlocal integer tkz_extra=0');
once('set tkz_pick=GetRandomInt(0,tkz_n-1)\ncall CreateItem(tkz_bag[tkz_pick]', 'set tkz_total=0\nset tkz_i=0\nloop\nexitwhen tkz_i>=tkz_n\nset tkz_total=tkz_total+JPX_RewardWeight(tkz_bag[tkz_i])\nset tkz_i=tkz_i+1\nendloop\nset tkz_roll=GetRandomInt(1,tkz_total)\nset tkz_pick=0\nloop\nset tkz_weight=JPX_RewardWeight(tkz_bag[tkz_pick])\nexitwhen tkz_roll<=tkz_weight\nset tkz_roll=tkz_roll-tkz_weight\nset tkz_pick=tkz_pick+1\nendloop\ncall CreateItem(tkz_bag[tkz_pick]');
const giftPick="function JPX_GiftReward takes nothing returns integer\nlocal integer i=51\nlocal integer total=0\nlocal integer roll\nlocal integer weight\nloop\nexitwhen i>153\nset total=total+JPX_RewardWeight(udg_RandomItem[i])\nset i=i+1\nendloop\nset roll=GetRandomInt(1,total)\nset i=51\nloop\nset weight=JPX_RewardWeight(udg_RandomItem[i])\nif roll<=weight then\nreturn udg_RandomItem[i]\nendif\nset roll=roll-weight\nset i=i+1\nendloop\nreturn udg_RandomItem[153]\nendfunction\n";
once('function Trig_S29_Actions takes nothing returns nothing',giftPick+'function Trig_S29_Actions takes nothing returns nothing');
once('call tkz_CreateItemLoc(udg_RandomItem[GetRandomInt(51,153)],GetUnitLoc(GetTriggerUnit()))','call tkz_CreateItemLoc(JPX_GiftReward(),GetUnitLoc(GetTriggerUnit()))');

// The JASS checker resolves functions in source order. Move the independent
// ability-ID helpers ahead of aircraft conversion, then place the copy helper.
const coreStart=j.indexOf('function JPX_ZkAbility takes integer seg returns integer');
const coreEnd=j.indexOf('function JPX_ApplyZhikong takes unit u returns integer',coreStart);
assert(coreStart>=0 && coreEnd>coreStart);
const coreIds=j.slice(coreStart,coreEnd);
j=j.slice(0,coreStart)+j.slice(coreEnd);
once('function tkz_player_helicopter_start takes unit craft,unit driver returns nothing',coreIds+copyCore+'function tkz_player_helicopter_start takes unit craft,unit driver returns nothing');

const itemData=obj.load(out('current.w3t'),0);
assert(itemData.exact);
const coreItem=itemData.model.custom.find(x=>x.newId==='I0ZK');
assert(coreItem);
const decoded=v=>Buffer.from(v,'latin1').toString('utf8');
const encoded=v=>Buffer.from(v,'utf8').toString('latin1');
for(const [field,oldText,newText] of [
  ['utub','放入我方顶级防御塔的物品栏后，由该塔点用：攻击力永久 +100，可无限叠加。|n|cffffcc00仅限我方顶级防御塔，成功才消耗|r','放入我方顶级防御塔或飞机的物品栏后，由该单位点用：攻击力永久 +100，可无限叠加。|n|cffffcc00仅限我方顶级防御塔或飞机，成功才消耗|r'],
  ['ides','为顶级防御塔永久增加 100 点攻击力，可无限叠加。','为顶级防御塔或飞机永久增加 100 点攻击力，可无限叠加。']
]){
  const mod=coreItem.mods.find(x=>x.id===field);
  assert.equal(decoded(mod.value),oldText,field);
  mod.value=encoded(newText);
}
fs.writeFileSync(out('patched.w3t'),obj.serialize(itemData.model));
assert(obj.load(out('patched.w3t'),0).exact);

fs.writeFileSync(out('patched.j'),j);
assert.equal((j.match(/call UnitAddItemByIdSwapped\('I04N',tkz_000\[tkz_z15\]\)/g)||[]).length,0);
assert(j.includes('call JPX_CopyZhikong(craft,plane)'));
assert(j.includes('call JPX_EnsureFinalStunImmune(b)'));
assert(j.includes('not JPX_IsEggBossId(GetUnitTypeId(u))'));
assert(j.includes('integer tkz_loot_count=124'));
assert(j.includes('call tkz_CreateItemLoc(JPX_GiftReward(),GetUnitLoc(GetTriggerUnit()))'));
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),out('patched.j'),out('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),out('blizzard.j'),out('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(map,out('candidate.w3x'));
run(w2l,['putfile',out('candidate.w3x'),'war3map.j',out('patched.j'),out('put.log')],path.dirname(w2l));
run(w2l,['putfile',out('candidate.w3x'),'war3map.w3t',out('patched.w3t'),out('put_w3t.log')],path.dirname(w2l));
run(w2l,['mpqget',out('candidate.w3x'),'war3map.j',out('readback.j')],path.dirname(w2l));assert.equal(sha(out('patched.j')),sha(out('readback.j')));
run(w2l,['mpqget',out('candidate.w3x'),'war3map.w3t',out('readback.w3t')],path.dirname(w2l));assert.equal(sha(out('patched.w3t')),sha(out('readback.w3t')));
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,out('candidate.w3x')]);assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){const x=line.match(/^DIFF\s+(\S+)/)?.[1];if(x)assert(['war3map.j','war3map.w3t','(attributes)'].includes(x),line)}
const after=sha(out('candidate.w3x'));
if(process.argv.includes('--apply')){assert.equal(before,sha(map));assert.equal(before,sha(release));fs.copyFileSync(out('candidate.w3x'),map);fs.copyFileSync(out('candidate.w3x'),release);assert.equal(after,sha(map));assert.equal(after,sha(release))}
const report={before,after,applied:process.argv.includes('--apply'),changes:['research plane drops 15 daggers globally; no opening dagger grant','all terminal bosses receive ACmi for stun immunity','A1A8 primordial devour excludes all 18 egg boss types in AI selection and spell guard','ground/flying aircraft accept cores and retain stacks on conversion','hormone spawns outside all teammate vision with 25% fewer units over 12 waves','nightmare/wusheng mini wave every five minutes from minute 15','nightmare starts with 3 extra devourers; wusheng with 5','gift rewards merged into loot remains; attack bonuses over 40 have half draw weight in both pools'],giftRewards:gift.length,oldLootRewards:existing.length,newLootRewards:existing.length+missing.length,giftOnlyAdded:missing.length,halfWeightItems:['I03G','I03Z','I040'],check:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(out('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
