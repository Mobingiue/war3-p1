const fs=require('fs'),path=require('path'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const original=fs.readFileSync(f('current_war3map.j'),'utf8');let s=original;const edits=[];
function once(b,a,c){assert.equal(b.split(a).length,2,a.slice(0,140));return b.replace(a,c);}
function edit(n,fn){const a=s.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))?.[0];assert(a,n);const b=fn(a);assert.notEqual(a,b,n);s=once(s,a,b);edits.push({name:n,before:a,after:b});}
edit('JPX_GetSpawnRate',()=>`function JPX_GetSpawnRate takes nothing returns real
// Total difficulty multiplier is 120% of its former value, including the base tier.
if udg_DifLevel<=1 then
return 0.2
endif
if udg_DifLevel>=8 then
return 2.6
endif
return 1.2*Pow(3.0,I2R(udg_DifLevel-1)/7.0)-1.0
endfunction`);
edit('JPX_ScaleSpawn',b=>once(b,'if(udg_DifLevel<=1)then\nreturn base\nendif\n',''));
edit('Trig_tkz_wave5min_Actions',b=>once(b,'if tkz_wave5_n>=3 then','if tkz_wave5_n>=2 then'));
edit('JPX_NightmareMiniWave',b=>{
 b=once(b,'if udg_DifLevel<8 or JPX_GameEnded then','if udg_DifLevel<7 or JPX_GameEnded then');
 return b.replace(/^call DisplayTimedTextToForce\(.*小股龙潮.*\)\n/m,'');
});
edit('JPX_GeneUse',b=>once(b,"    if(it!=null)and(GetItemTypeId(it)=='IGEN')then\n        call RemoveItem(it)\n    endif\n",''));
edit('JPX_GeneOnOrderDeferred',b=>once(b,`    if(not success)then
        call JPX_GeneRefund(caster,used,charges)
    endif`,`    if(not success)then
        call JPX_GeneRefund(caster,used,charges)
    elseif charges>1 then
        // Restore the authoritative pre-use count minus one, regardless of engine charge consumption.
        call JPX_GeneRefund(caster,used,charges-1)
    elseif used!=null and GetItemTypeId(used)=='IGEN' then
        call RemoveItem(used)
    endif`).replace('    call FlushChildHashtable(JPX_GeneHash,key)','    call SaveBoolean(JPX_GeneHash,LoadInteger(JPX_GeneHash,key,24),24,false)\n    call FlushChildHashtable(JPX_GeneHash,key)'));
edit('JPX_GeneOnOrder',b=>once(b,'        set t=CreateTimer()',`        if LoadBoolean(JPX_GeneHash,GetHandleId(it),24) then
            set caster=null
            set target=null
            set it=null
            return
        endif
        call SaveBoolean(JPX_GeneHash,GetHandleId(it),24,true)
        set t=CreateTimer()
        call SaveInteger(JPX_GeneHash,GetHandleId(t),24,GetHandleId(it))`));
const obj=JSON.parse(fs.readFileSync(f('object_changes.json'))),rows=JSON.parse(fs.readFileSync(f('patched_w3u.json'))),v=(r,k)=>r.mods.find(m=>m.key===k)?.value;
const bags=obj.bag,total=171+bags.length;
edit('JPX_BagInit',b=>once(b,'    if(JPX_BagTID==null)then',bags.map(r=>`    set JPX_BagBase[${r.index}]='${r.id}'\n`+r.variants.map((id,i)=>`    set JPX_BagVar[${r.index*3+i}]='${id}'`).join('\n')).join('\n')+'\n    if(JPX_BagTID==null)then').replace('exitwhen i>=513','exitwhen i>='+total*3));
for(const n of ['JPX_BagIdx','JPX_BagVarId'])edit(n,b=>b.replaceAll('171',String(total)));
const grow=ids=>ids.slice(0,-1).map((id,i)=>`if tkz_z15=='${id}' then\ncall tkz_Grow(tkz_u,'${id}',${ids[0]==='ow4A'?[10,20,30,70][i]:[9,12,18,18][i]},'${ids[i+1]}')\nreturn\nendif`).join('\n');
const growth=grow(obj.longs.map(x=>x.id))+'\n'+grow(obj.plesio);
for(const n of ['tkz_EatMeatGrow','tkz_EatTreeGrow'])edit(n,b=>once(b,'if tkz_video_is(tkz_u) then\nreturn\nendif','if tkz_video_is(tkz_u) then\nreturn\nendif\n'+growth));
edit('JPX_ShortAcquireType',b=>once(b,"return id=='oZZD'","return id=='aqL0' or id=='aqL1' or id=='ow4A' or id=='ow4B' or id=='oZZD'"));
edit('tkz_catch_dinosaur',b=>once(b,"call tkz_Capture_Dinosaurs_chances('o04A',100,100,100,100,100)//brachio small",`call tkz_Capture_Dinosaurs_chances('o04A',100,100,100,100,100)//brachio small
call tkz_Capture_Dinosaurs_chances('aqL0',100,100,100,100,100)
call tkz_Capture_Dinosaurs_chances('aqL1',20,25,30,35,80)
call tkz_Capture_Dinosaurs_chances('aqL2',10,15,20,25,60)
call tkz_Capture_Dinosaurs_chances('aqL3',5,10,15,20,50)
call tkz_Capture_Dinosaurs_chances('aqL4',0,0,0,0,0)
call tkz_Capture_Dinosaurs_chances('ow4A',100,100,100,100,100)
call tkz_Capture_Dinosaurs_chances('ow4B',0,0,10,20,30)
call tkz_Capture_Dinosaurs_chances('ow4E',0,0,0,0,5)
call tkz_Capture_Dinosaurs_chances('ow5E',0,0,0,0,5)`));
// Natural/hormone callers already choose legal positions through this helper.
edit('tkz_RexWaterType',b=>{
 let extra='';for(let i=0;i<obj.longs.length;i++){const {source,id}=obj.longs[i];extra+=`${i?'elseif':'if'} uid=='${source}' then\nset roll=GetRandomInt(1,3)\nif roll==1 then\nset sid='${id}'\nelseif roll==2 then\nset sid='${obj.plesio[i]}'\nendif\n`;}
 extra+='endif\nif sid!=0 and tkz_SpawnSpotOk(sid,x,y,true,true) and not IsTerrainPathable(x,y,PATHING_TYPE_FLOATABILITY) then\nreturn sid\nendif\n';
 b=once(b,'local integer sid','local integer sid=0\nlocal integer roll');return once(b,'if not shark then',extra+'if not shark then');
});
edit('JPX_TickActions',b=>{
 b=once(b,'    set now=TimerGetElapsed(krm_gametimer)','    set now=TimerGetElapsed(krm_gametimer)\n    set tkz_aqConverted=0');
 return once(b,'                    call JPX_FreezeCycle(bu,now)\n                endif','                    call JPX_FreezeCycle(bu,now)\n                endif\n                call tkz_aqSharkUpdate(bu,now)');
});
edit('JPX_Start',b=>once(b,'    set JPX_Enabled=true','    set JPX_Enabled=true\n    call tkz_aqInit()'));
edit('MoZ_MinInit',b=>once(b,'set MoZ_min_ready=true',"set MoZ_min_ids[31]='aqL0'\nset MoZ_min_ids[32]='ow4A'\nset MoZ_min_ready=true"));
edit('MoZ_SpawnMin',b=>b.replace('exitwhen MoZ_k>30','exitwhen MoZ_k>32').replace('已生成全部 31 种最小形态|r  肉食 25 种 + 草食 6 种','已生成全部 33 种最小形态（含长颈龙、蛇颈龙）|r'));
edit('MoZ_IsMinForm',b=>once(b,'exitwhen MoZ_i>30','exitwhen MoZ_i>32'));

let reverse=s;for(const e of [...edits].reverse())reverse=once(reverse,e.after,e.before);assert.equal(reverse,original);
const globals=`hashtable tkz_aqHash=null
timer tkz_aqTimer=null
integer tkz_aqCursor=0
integer tkz_aqConverted=0
real tkz_aqNestCombatReady=0.0
unit array tkz_aqAnimal
real array tkz_aqAnimalX
real array tkz_aqAnimalY
real array tkz_aqAnimalReady
unit array tkz_aqNest
real array tkz_aqNestX
real array tkz_aqNestY
integer array tkz_aqNestReserve
real array tkz_aqNestReady
boolean array tkz_aqNestScout
unit array tkz_aqLife
real array tkz_aqLifeX
real array tkz_aqLifeY
real array tkz_aqLifeReady
`;
s=s.replace(/^endglobals\b/m,globals+'endglobals');
const mapFunc=(name,map)=>`function ${name} takes integer id returns integer\n`+Object.entries(map).map(([a,b],i)=>`${i?'elseif':'if'} id=='${a}' then\nreturn '${b}'`).join('\n')+'\nendif\nreturn 0\nendfunction\n';
const rex={jcs0:'o007',jcs1:'o001',jcs2:'o00F',jcs3:'o00L',w00X:'o00X',wF0X:'o00X',jcs4:'o024',w01G:'o01G',jcs5:'o025',w02I:'o02I',jcs6:'o02R',w02R:'o02R'};
obj.nestSharks.forEach((r,i)=>rex[r.id]=['o001','o00F','o00L','o00X','o024','o025','o02R'][i]);
let helpers=mapFunc('tkz_aqRexType',rex)+mapFunc('tkz_aqNestType',Object.fromEntries(obj.nestSharks.map(r=>[r.source,r.id])));
let drops=fs.readFileSync(f('ref_HYW_Dinosaur_Drop_Items.j'),'utf8').replace('HYW_Dinosaur_Drop_Items','tkz_aqPlesioDrops');
const items=new Set(JSON.parse(fs.readFileSync(f('patched_w3t.json'))).map(r=>r.id)),unsupported=[];
drops=drops.replace(/^\s*call CreateItem\('([^']+)'[^\n]*$/gm,(line,id)=>{if(items.has(id)||['rat6'].includes(id))return line;unsupported.push(id);return '// Reference-only item unavailable in this map: '+id;});
helpers+=fs.readFileSync(f('ref_HYW_Survivor_Drop_Items.j'),'utf8').replace('HYW_Survivor_Drop_Items','tkz_aqPlesioSlip')+'\n'+drops+'\n'+`function tkz_aqPlesioAttacked takes nothing returns nothing
local unit u=GetTriggerUnit()
local unit attacker=GetAttacker()
if GetUnitAbilityLevel(u,'aqHY')>0 and attacker!=null and IsUnitEnemy(u,GetOwningPlayer(attacker)) then
if GetPlayerId(GetOwningPlayer(u))>6 and not IsUnitIllusion(attacker) then
call tkz_aqPlesioSlip(attacker)
elseif GetPlayerId(GetOwningPlayer(u))<=6 then
call tkz_aqPlesioDrops(attacker)
endif
endif
set u=null
set attacker=null
endfunction
function tkz_aqPlesioDeath takes nothing returns nothing
local unit u=GetDyingUnit()
local integer id=JPX_TID(GetUnitTypeId(u))
if (id=='ow4C' or id=='ow4E') and not IsUnitIllusion(u) and not IsUnitType(u,UNIT_TYPE_SUMMONED) then
if GetRandomInt(1,69)==1 then
call CreateItem('Iw8B',GetUnitX(u),GetUnitY(u))
endif
endif
set u=null
endfunction\n`;
const meta=obj.added.filter(x=>x.ext==='w3u').map(({id})=>{const r=rows.find(r=>r.id===id),mode=v(r,'umvt')==='float'?1:v(r,'umvt')==='amph'?3:0;return `call SaveInteger(tkz_SpawnMeta,'${id}',0,${mode})\ncall SaveReal(tkz_SpawnMeta,'${id}',1,${(id==='aqN0'?96:Number(v(r,'ucol')||32)+16).toFixed(1)})${id==='aqN0'?`\ncall SaveBoolean(tkz_SpawnMeta,'${id}',2,true)`:''}`;}).join('\n');
const runtime=helpers+fs.readFileSync(f('runtime.j'),'utf8').replace('@POINTS@',fs.readFileSync(f('points.j'),'utf8')).replace('@META@',meta);
s=once(s,'function JPX_TickActions takes',runtime+'\nfunction JPX_TickActions takes');
fs.writeFileSync(f('war3map.j'),s);fs.writeFileSync(f('changes.json'),JSON.stringify({edits,rex,unsupportedReferenceOnlyDrops:unsupported},null,2));console.log({functionsChanged:edits.length,newUnits:obj.added.length});
