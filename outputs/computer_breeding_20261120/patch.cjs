const fs=require('fs'),path=require('path'),assert=require('assert');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const write=(n,v)=>fs.writeFileSync(path.join(__dirname,n),v);
let j=read('current.j');
const u=obj.load(path.join(__dirname,'current.w3u'),0).model;
const q=obj.load(path.join(__dirname,'current.w3q'),8).model;
const find=(m,id)=>[...m.original,...m.custom].find(o=>o.newId===id||o.oldId===id);
function set(o,id,value,level=0,type=typeof value==='string'?3:0){o.mods=o.mods.filter(m=>m.id!==id||m.level!==level);o.mods.push({id,type,level,levelRaw:null,value:type===3?Buffer.from(value,'utf8').toString('latin1'):value});}
for(const id of ['hBmt','hBtr','RBbr']){assert(!j.includes(id));for(const m of [u,q,obj.load(path.join(__dirname,'current.w3a'),8).model])assert(!find(m,id));}
const icon='ReplaceableTextures\\CommandButtons\\BTNGreaterRejuvScroll.blp';
const tech={oldId:'Ropg',newId:'RBbr',mods:[]};
for(const [id,v]of Object.entries({gnam:'生物研究：生物养殖',gtp1:'生物研究：生物养殖',gub1:'允许计算机设备执行畜生养殖和丛林繁育，为恐龙生产肉食与树木。',gar1:icon,greq:'R012',grqc:'1',ghk1:'B'}))set(tech,id,v,1);
for(const [id,v]of Object.entries({gglb:10,glmb:10,gtib:30,gtim:0,glvl:1,ginh:0,gbpx:2,gbpy:2,gglm:0,glmm:0}))set(tech,id,v);
for(let k=1;k<=4;k++)set(tech,'gef'+k,'');
q.custom.push(tech);
for(const id of ['h012','h006']){const o=find(u,id);set(o,'ures',o.mods.find(m=>m.id==='ures').value+',RBbr');}
for(const [id,name,desc,x]of [['hBmt','畜生养殖','每20秒生成1只小动物，1秒后死亡，供恐龙吃肉。完成后自动继续生产；可取消训练队列停止。',1],['hBtr','丛林繁育','每20秒生成1棵可供恐龙食用的树，25秒后移除。完成后自动继续生产；可取消训练队列停止。',2]]){
 const base=find(u,'h03R'),o={oldId:base.oldId,newId:id,mods:base.mods.map(m=>({...m}))};
 for(const [f,v]of Object.entries({unam:name,utip:'执行 '+name,utub:desc,ureq:'RBbr',urqa:'1',uico:icon,uabi:'Aloc',umdl:'.mdl',uhot:id==='hBmt'?'B':'N'}))set(o,f,v);
 for(const [f,v]of Object.entries({ubld:20,ugol:0,ulum:0,ufoo:0,uhom:0,udea:0,uaen:0,ubpx:x,ubpy:1}))set(o,f,v);
 u.custom.push(o);
}
const computer=find(u,'h00S');set(computer,'utra',computer.mods.find(m=>m.id==='utra').value+',hBmt,hBtr');
const funcs=`function tkz_breeding_tree_expire takes nothing returns nothing
local timer t=GetExpiredTimer()
call RemoveDestructable(LoadDestructableHandle(tkz_breeding_hash,GetHandleId(t),0))
call FlushChildHashtable(tkz_breeding_hash,GetHandleId(t))
call DestroyTimer(t)
set t=null
endfunction
function tkz_breeding_finish takes nothing returns nothing
local unit product=GetTrainedUnit()
local unit computer=GetTriggerUnit()
local integer id=GetUnitTypeId(product)
local integer roll=0
local integer animal='npng'
local real x=GetUnitX(product)
local real y=GetUnitY(product)
local location rally=null
local unit food=null
local destructable tree=null
local timer t=null
if (id=='hBmt' or id=='hBtr') and GetUnitTypeId(computer)=='h00S' then
if id=='hBmt' then
set rally=GetUnitRallyPoint(computer)
if rally!=null then
if (GetLocationX(rally)-GetUnitX(computer))*(GetLocationX(rally)-GetUnitX(computer))+(GetLocationY(rally)-GetUnitY(computer))*(GetLocationY(rally)-GetUnitY(computer))<=1000000.0 then
set x=GetLocationX(rally)
set y=GetLocationY(rally)
endif
call RemoveLocation(rally)
endif
set roll=GetRandomInt(1,6)
if roll==2 then
set animal='nech'
elseif roll==3 then
set animal='nskk'
elseif roll==4 then
set animal='n00Y'
elseif roll==6 then
set animal='ncrb'
endif
set food=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),animal,x,y,GetRandomReal(0.0,360.0))
call UnitApplyTimedLife(food,'BTLF',1.0)
else
if GetRandomInt(1,2)==1 then
set tree=CreateDestructable('WTst',x,y,GetRandomReal(0.0,360.0),1.0,1)
else
set tree=CreateDestructable('ZTtw',x,y,GetRandomReal(0.0,360.0),1.0,1)
endif
set t=CreateTimer()
call SaveDestructableHandle(tkz_breeding_hash,GetHandleId(t),0,tree)
call TimerStart(t,25.0,false,function tkz_breeding_tree_expire)
endif
call RemoveUnit(product)
if GetWidgetLife(computer)>0.405 and GetPlayerTechCount(GetOwningPlayer(computer),'RBbr',true)>0 then
call IssueImmediateOrderById(computer,id)
endif
endif
set product=null
set computer=null
set rally=null
set food=null
set tree=null
set t=null
endfunction
function tkz_breeding_init takes nothing returns nothing
local trigger t=CreateTrigger()
call TriggerRegisterAnyUnitEventBJ(t,EVENT_PLAYER_UNIT_TRAIN_FINISH)
call TriggerAddAction(t,function tkz_breeding_finish)
set tkz_breeding_hash=InitHashtable()
set t=null
endfunction
`;
j=j.replace(/^endglobals/m,'hashtable tkz_breeding_hash=null\nendglobals');
const anchor='function InitTrig_AutoComputerEnsurer takes nothing returns nothing';assert(j.includes(anchor));j=j.replace(anchor,funcs+anchor+'\ncall tkz_breeding_init()');
write('patched.j',j);write('patched.w3u',obj.serialize(u));write('patched.w3q',obj.serialize(q));
for(const [ext,lv]of [['w3u',0],['w3q',8]])assert(obj.load(path.join(__dirname,'patched.'+ext),lv).exact);
write('manifest.json',JSON.stringify({files:['j','w3u','w3q'].map(ext=>({entry:'war3map.'+ext,source:'patched.'+ext}))},null,2));
console.log('Patched: hBmt, hBtr, RBbr; existing food units and abilities unchanged.');
