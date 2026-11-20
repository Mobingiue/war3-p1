const fs=require('fs'),path=require('path'),assert=require('assert');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8'),write=(n,s)=>fs.writeFileSync(file(n),s);
const units=obj.load(file('current.w3u'),0).model,techs=obj.load(file('current.w3q'),8).model;
let j=read('current.j');
const all=m=>[...m.original,...m.custom],find=(m,id)=>all(m).find(x=>x.newId===id||x.oldId===id);
const get=(o,id)=>o.mods.find(x=>x.id===id)?.value;
function set(o,id,value,level=0){o.mods=o.mods.filter(x=>x.id!==id||x.level!==level);o.mods.push({id,type:typeof value==='string'?3:0,level,levelRaw:null,value:typeof value==='string'?Buffer.from(value,'utf8').toString('latin1'):value});}
for(const id of ['hUAI','RUAI']){assert(!j.includes(id));for(const [ext,lv]of [['w3u',0],['w3q',8],['w3a',8],['w3t',0]])assert(!find(obj.load(file('current.'+ext),lv).model,id));}
const shopIds=[];
for(const o of all(units)){const stock=get(o,'usei');if(stock?.split(',').includes('I0ZK')){shopIds.push(o.newId);set(o,'usei',stock.split(',').filter(id=>id!=='I0ZK').join(','));}}
assert.equal(shopIds.length,6);
const template=find(units,'hBmt');
const task={oldId:template.oldId,newId:'hUAI',mods:template.mods.map(x=>({...x}))};
for(const [id,value]of Object.entries({unam:'终极AI',utip:'执行 终极AI',utub:'每30秒尝试生产1枚智控核心，放在计算机设备旁。|n每次成功产出消耗2000金、2000木；任一资源不足则跳过本轮，不扣费，下一轮继续检查。|n完成后自动继续执行，可取消训练队列停止。',ureq:'RUAI',urqa:'1',uhot:'U',ubld:30,ugol:0,ulum:0,ubpx:3,ubpy:1}))set(task,id,value);
units.custom.push(task);
const computer=find(units,'h00S');set(computer,'utra',get(computer,'utra')+',hUAI');
const base=find(techs,'RBbr');const research={oldId:base.oldId,newId:'RUAI',mods:base.mods.map(x=>({...x}))};
for(const [id,value]of Object.entries({gnam:'物理研究:终极AI',gtp1:'物理研究:终极AI',gub1:'允许计算机设备执行终极AI，每30秒尝试生产1枚智控核心。每次产出消耗2000金、2000木，资源不足则跳过本轮。',greq:'R01A',grqc:'1',ghk1:'U'}))set(research,id,value,1);
for(const [id,value]of Object.entries({gglb:40,glmb:40,gtib:45,gbpx:3,gbpy:2}))set(research,id,value);
techs.custom.push(research);
const academy=find(units,'h011');set(academy,'ures',get(academy,'ures')+',RUAI');
const functions=`function tkz_ultimate_ai_finish takes nothing returns nothing
local unit product=GetTrainedUnit()
local unit computer=GetTriggerUnit()
local player owner=GetOwningPlayer(computer)
local item core=null
if GetUnitTypeId(product)=='hUAI' and GetUnitTypeId(computer)=='h00S' then
if GetWidgetLife(computer)>0.405 and GetPlayerTechCount(owner,'RUAI',true)>0 then
if GetPlayerState(owner,PLAYER_STATE_RESOURCE_GOLD)>=2000 and GetPlayerState(owner,PLAYER_STATE_RESOURCE_LUMBER)>=2000 then
set core=CreateItem('I0ZK',GetUnitX(product),GetUnitY(product))
if core!=null then
call SetPlayerState(owner,PLAYER_STATE_RESOURCE_GOLD,GetPlayerState(owner,PLAYER_STATE_RESOURCE_GOLD)-2000)
call SetPlayerState(owner,PLAYER_STATE_RESOURCE_LUMBER,GetPlayerState(owner,PLAYER_STATE_RESOURCE_LUMBER)-2000)
endif
endif
call RemoveUnit(product)
call IssueImmediateOrderById(computer,'hUAI')
else
call RemoveUnit(product)
endif
endif
set product=null
set computer=null
set owner=null
set core=null
endfunction
function tkz_ultimate_ai_init takes nothing returns nothing
local trigger t=CreateTrigger()
call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_TRAIN_FINISH)
call TriggerAddAction(t,function tkz_ultimate_ai_finish)
set t=null
endfunction
`;
const anchor='function InitTrig_AutoComputerEnsurer takes nothing returns nothing';assert.equal(j.split(anchor).length,2);
j=j.replace(anchor,functions+anchor+'\ncall tkz_ultimate_ai_init()');
// Purchases have been migrated; preserve the core installation/use code.
const obsolete='    call TriggerAddAction(JPX_zhikongTrig,function JPX_OnZhikongBuy)';assert.equal(j.split(obsolete).length,2);j=j.replace(obsolete+'\n','');
write('patched.j',j);write('patched.w3u',obj.serialize(units));write('patched.w3q',obj.serialize(techs));
for(const [ext,lv]of [['w3u',0],['w3q',8]])assert(obj.load(file('patched.'+ext),lv).exact);
write('manifest.json',JSON.stringify({files:['j','w3u','w3q'].map(ext=>({entry:'war3map.'+ext,source:'patched.'+ext})),units:['hUAI'],research:'RUAI',removedFromShops:shopIds},null,2));
// Reuse the validated publish workflow, pinning it to this exact input map.
let deploy=fs.readFileSync(path.join(__dirname,'../computer_breeding_20261120/deploy.ps1'),'utf8');
deploy=deploy.replace('4E8B3E1FF3BBB83D553DD0ED3884728E','AF2378DE32A7FADE4E28A785A56897A7').replace(/computer_breeding/g,'ultimate_ai');
write('deploy.ps1',deploy);
fs.copyFileSync(path.join(__dirname,'../computer_breeding_20261120/compare_maps.lua'),file('compare_maps.lua'));
console.log('Added hUAI/RUAI; removed I0ZK from shops: '+shopIds.join(','));
