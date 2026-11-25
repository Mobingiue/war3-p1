const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
const copy=o=>({oldId:o.oldId,newId:o.newId,mods:o.mods.map(m=>({...m,levelRaw:m.levelRaw?Buffer.from(m.levelRaw):null}))});
const before=sha(map);assert.equal(before,sha(release),'map copies differ');
const ext=['w3u','w3t','w3q','w3a'];
for(const e of ext)run(w2l,['mpqget',map,'war3map.'+e,local('current.'+e)],path.dirname(w2l));
run(w2l,['mpqget',map,'war3map.j',local('current.j')],path.dirname(w2l));
run(w2l,['mpqget',map,'scripts\\blizzard.j',local('blizzard.j')],path.dirname(w2l));
const data=Object.fromEntries(ext.map(e=>[e,obj.load(local('current.'+e))]));
for(const e of ext)assert(data[e].exact,e);
function find(e,id){const x=data[e].model.custom.find(x=>x.newId===id);assert(x,`${e} ${id}`);return x}
function field(x,id,level=0){return x.mods.find(m=>m.id===id&&m.level===level)}
function set(x,id,value,level=0,type=typeof value==='string'?3:0){let m=field(x,id,level);if(!m){m={id,type,level,levelRaw:level===undefined?null:null,value};if(x.mods.some(q=>q.levelRaw)){
    m.levelRaw=Buffer.alloc(8);m.levelRaw.writeInt32LE(level);
  }x.mods.push(m);}m.type=type;m.value=value;return m}
function append(e,from,id){assert(!data[e].model.custom.some(x=>x.newId===id),id);const x=copy(find(e,from));x.newId=id;data[e].model.custom.push(x);return x}
function ability(from,id,name,tip,icon){const x=append('w3a',from,id);set(x,'anam',utf(name));set(x,'atp1',utf(name),1);set(x,'aub1',utf(tip),1);if(icon)set(x,'aart',icon);set(x,'aite',0);return x}
const icons={p:'ReplaceableTextures\\CommandButtons\\BTNGenePotion.tga',r:'ReplaceableTextures\\CommandButtons\\BTNGeneResearch.tga'};
const item=append('w3t','I045','IGEN');
for(const [id,value] of Object.entries({iabi:'AGE0',icid:'AGE0',iico:icons.p,unam:utf('生物进化药剂'),utip:utf('注入恐龙：下一次进化随机获得一种基因效果'),utub:utf('注入进入恐龙体内，会引起恐龙基因正向突变。每瓶仅影响下一次进化；已经获得的基因效果会继续继承。'),ides:utf('注入进入恐龙体内，会引起恐龙基因正向突变。'),ureq:'RGEN'}))set(item,id,value);
set(item,'igol',500);set(item,'ilum',0);set(item,'isto',3);set(item,'istr',0);
const use=ability('A0SI','AGE0','注入生物进化药剂','选择自己的恐龙：下一次进化随机获得一种基因效果。',icons.p);
set(use,'aite',1);set(use,'acdn',0,1,2);set(use,'amcs',0,1);set(use,'aran',800,1);set(use,'atar','friend,ground,air',1);set(use,'adur',0.01,1,2);set(use,'ahdu',0.01,1,2);set(use,'abuf','',1);set(use,'aani','');
const tech=append('w3q','R3TC','RGEN');
set(tech,'gnam',utf('生物学研究：基因计划'),1);
set(tech,'gtp1',utf('研究基因计划'),1);
set(tech,'gub1',utf('完成恐龙习性研究 4 级后，可在进阶恐龙训练中心购买生物进化药剂。'),1);
set(tech,'gar1',icons.r,1);set(tech,'greq','R00C',1);set(tech,'grqc','4',1);set(tech,'gglb',30);set(tech,'glmb',30);set(tech,'gtib',30);
for(let n=1;n<=4;n++)for(const code of ['gco','gef'])set(tech,code+n,'');
for(let n=1;n<=4;n++)for(const code of ['gba','gmo'])set(tech,code+n,0,0,2);
const hide=find('w3q','R3TC');set(hide,'gar1','',1);set(hide,'greq','',1);set(hide,'grqc','',1);
for(const id of ['h006','h012']){const x=find('w3u',id),r=field(x,'ures');assert(r&&!r.value.includes('RGEN'));r.value+=',RGEN'}
for(const id of ['h00G','h048']){const x=find('w3u',id),r=field(x,'usei');assert(r&&!r.value.includes('IGEN'));r.value+=',IGEN'}
const gym=find('w3u','h02C'),research=field(gym,'ures');assert(research.value.endsWith(',R3TC'));research.value=research.value.slice(0,-6);
const skin=ability('A0DQ','AGU0','坚韧皮肤','有 35% 的机率抵免受到的伤害。','ReplaceableTextures\\CommandButtons\\BTNImprovedReinforcedHides.blp');
const claw=ability('A0DI','AGC0','撕裂爪','近身攻击撕裂敌人，每秒造成 40 点伤害并降低 30% 移动速度，持续 2 秒。','ReplaceableTextures\\CommandButtons\\BTNCleavingAttack.blp');
const howl=ability('A07P','AGW0','复仇之嗥','增加自身及附近友军 50 点攻击力与 5 点护甲，持续 20 秒。','ReplaceableTextures\\CommandButtons\\BTNHowlOfTerror.blp');
for(const [x,px,py] of [[skin,2,1],[claw,3,1],[howl,2,0]]){set(x,'abpx',px);set(x,'abpy',py)}
const speed=ability('A039','AGM0','极速加成','移动速度提高 80。');set(speed,'Imvb',80,1);set(speed,'areq','');
const blood=ability('A0FP','AGL0','嗜血加成','攻击吸取相当于伤害 6% 的生命值。');set(blood,'Ivam',0.06,1,2);
const hp=ability('JPXH','AGH0','巨物加成','最大生命值提高 10000。');set(hp,'Ilif',10000,1);
const regen=ability('A09B','AGR0','恢复加成','每秒恢复 50 点生命。');set(regen,'Ihpr',50,1);
const immune={oldId:'ACmi',newId:'AGT0',mods:[]};data.w3a.model.custom.push(immune);set(immune,'anam',utf('魔法免疫'));set(immune,'atp1',utf('魔法免疫'),1);set(immune,'aub1',utf('免疫魔法效果。'),1);set(immune,'aite',0);set(immune,'aart','ReplaceableTextures\\PassiveButtons\\PASBTNMagicImmunity.blp');
set(immune,'abpx',3);set(immune,'abpy',0);
const armor=ability('JPXD','AGA0','坚守加成','护甲提高 50。');set(armor,'Idef',50,1);
const haste=ability('JPXC','AGS0','狂暴加成','攻击速度提高 100%。');set(haste,'Isx1',1.0,1,2);
const markers=[
 ['AGV5','极速','移动速度提高 80。','ReplaceableTextures\\CommandButtons\\BTNBootsOfSpeed.blp',0,2],
 ['AGV6','嗜血','攻击吸取相当于伤害 6% 的生命值。','ReplaceableTextures\\CommandButtons\\BTNVampiricAura.blp',1,2],
 ['AGV7','巨物','最大生命值提高 10000。','ReplaceableTextures\\CommandButtons\\BTNAvatar.blp',2,2],
 ['AGV8','恢复','每秒恢复 50 点生命。','ReplaceableTextures\\CommandButtons\\BTNRejuvenation.blp',3,2],
 ['AGVA','坚守','护甲提高 50。','ReplaceableTextures\\CommandButtons\\BTNDefend.blp',0,1],
 ['AGVB','狂暴','攻击速度提高 100%。','ReplaceableTextures\\CommandButtons\\BTNBloodLust.blp',1,1]
];
for(const [id,name,tip,icon,x,y] of markers){const a=ability('A0DQ',id,name,tip,icon);set(a,'Ssk1',0,1);set(a,'Ssk2',0,1);set(a,'Ssk3',0,1);set(a,'abpx',x);set(a,'abpy',y)}
for(const e of ext){fs.writeFileSync(local('patched.'+e),obj.serialize(data[e].model));assert(obj.load(local('patched.'+e)).exact,e)}
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
function once(a,b){assert.equal(source.split(a).length-1,1,`expected once: ${a}`);source=source.replace(a,b)}
once('hashtable JPX_TierHash=InitHashtable()','hashtable JPX_TierHash=InitHashtable()\nhashtable JPX_GeneHash=null');
once('function JPX_BagEvoId takes unit u,integer nid returns integer',fs.readFileSync(local('gene_logic.j'),'utf8').trim()+'\n\nfunction JPX_BagEvoId takes unit u,integer nid returns integer');
once('call JPX_BagTierSet(extra,JPX_BagRecNative(evolved),JPX_BagRecAdded(evolved))','call JPX_BagTierSet(extra,JPX_BagRecNative(evolved),JPX_BagRecAdded(evolved))\ncall JPX_GeneCopy(evolved,extra)');
const evoStart=source.indexOf('function JPX_BagEvoId takes');const evoEnd=source.indexOf('\nendfunction',evoStart)+'\nendfunction'.length;
let evo=source.slice(evoStart,evoEnd);
evo=evo.replace('if(JPX_BagUnlocked[p]==false)then','if(JPX_BagUnlocked[p]==false)and(JPX_GeneBagExtra(u)==0)then');
evo=evo.replace('if(JPX_BagRecAdded(u)<2)then\n        set tier=tier+1\n    endif','if(JPX_BagUnlocked[p])and(JPX_BagRecAdded(u)<2)then\n        set tier=tier+1\n    endif\n    set tier=tier+JPX_GeneBagExtra(u)\n    if(tier>JPX_BagRecNative(u)+2)then\n        set tier=JPX_BagRecNative(u)+2\n    endif');
source=source.slice(0,evoStart)+evo+source.slice(evoEnd);
const specialStart=source.indexOf('function JPX_BagSpecialEvoRecord takes');const specialEnd=source.indexOf('\nendfunction',specialStart)+'\nendfunction'.length;
let special=source.slice(specialStart,specialEnd);
special=special.replace('if(added<2)then\n            set added=added+1\n        endif','set added=JPX_DinoBagTier(evolved)-nativeTier\n        if(added>2)then\n            set added=2\n        endif');
source=source.slice(0,specialStart)+special+source.slice(specialEnd);
const growStart=source.indexOf('function tkz_Grow takes');const growEnd=source.indexOf('\nendfunction',growStart)+'\nendfunction'.length;
let grow=source.slice(growStart,growEnd);
grow=grow.replace('local integer tkz_added\n','local integer tkz_added\nlocal integer tkz_gene\n');
grow=grow.replace('set tkz_added=JPX_BagRecAdded(tkz_u)','set tkz_added=JPX_BagRecAdded(tkz_u)\nset tkz_gene=JPX_GenePrepare(tkz_u,tkz_upid)');
grow=grow.replace('set tkz_tier=tkz_native+tkz_added','set tkz_added=tkz_added+tkz_gene\nif(tkz_added>2)then\nset tkz_added=2\nendif\nset tkz_tier=tkz_native+tkz_added');
grow=grow.replace('call JPX_BagRestore(tkz_grow_last)','call JPX_BagRestore(tkz_grow_last)\ncall JPX_GeneTransfer(tkz_u,tkz_grow_last)');
source=source.slice(0,growStart)+grow+source.slice(growEnd);
const mutantStart=source.indexOf('function tkz_raptor_mutant takes');const mutantEnd=source.indexOf('\nendfunction',mutantStart)+'\nendfunction'.length;
let mutant=source.slice(mutantStart,mutantEnd);
mutant=mutant.replace('set tkz_bnid=JPX_BagEvoId(tkz_u,tkz_upid)','call JPX_GenePrepare(tkz_u,tkz_upid)\nset tkz_bnid=JPX_BagEvoId(tkz_u,tkz_upid)');
mutant=mutant.replace('call JPX_BagSpecialEvoRecord(tkz_grow_last,tkz_upid,tkz_bnid,tkz_bnative,tkz_badd)','call JPX_BagSpecialEvoRecord(tkz_grow_last,tkz_upid,tkz_bnid,tkz_bnative,tkz_badd)\ncall JPX_GeneTransfer(tkz_u,tkz_grow_last)');
source=source.slice(0,mutantStart)+mutant+source.slice(mutantEnd);
const meatStart=source.indexOf('function tkz_EatMeatGrow takes');const meatEnd=source.indexOf('\nendfunction',meatStart)+'\nendfunction'.length;
let meat=source.slice(meatStart,meatEnd);
for(const id of ['o01Z','o03B','o020']){
 const old=`set tkz_bnid=JPX_BagEvoId(tkz_u,'${id}')`;
 assert.equal(meat.split(old).length-1,1,id);
 meat=meat.replace(old,`call JPX_GenePrepare(tkz_u,'${id}')\n`+old);
 const rec=`call JPX_BagSpecialEvoRecord(tkz_grow_last,'${id}',tkz_bnid,tkz_bnative,tkz_badd)`;
 assert.equal(meat.split(rec).length-1,1,id);
 meat=meat.replace(rec,rec+'\ncall JPX_GeneTransfer(tkz_u,tkz_grow_last)');
}
source=source.slice(0,meatStart)+meat+source.slice(meatEnd);
once('call tkz_video_transfer(GetOrderTargetUnit(),GetLastReplacedUnitBJ())','call tkz_video_transfer(GetOrderTargetUnit(),GetLastReplacedUnitBJ())\ncall JPX_GeneTransfer(GetOrderTargetUnit(),GetLastReplacedUnitBJ())');
once("    set tkz_i=1\n    loop\n        exitwhen tkz_i>20\n        call tkz_CreateItemLoc('I001'","    set tkz_i=1\n    loop\n        exitwhen tkz_i>3\n        call tkz_CreateItemLoc('IGEN',GetRandomLocInRect(GetPlayableMapRect()))\n        set tkz_i=tkz_i+1\n    endloop\n    set tkz_i=1\n    loop\n        exitwhen tkz_i>20\n        call tkz_CreateItemLoc('I001'");
once('//饥荒吃树：护甲叠加\nif((sid==',"if(sid=='AGE0')then\ncall JPX_GeneUse(u,tg)\nendif\n//饥荒吃树：护甲叠加\nif((sid==");
assert.equal((source.match(/call JPX_GeneTransfer\(tkz_u,tkz_grow_last\)/g)||[]).length,5);
fs.writeFileSync(local('patched.j'),source);
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(map,local('candidate.w3x'));
const files=ext.map(e=>['war3map.'+e,'patched.'+e]).concat([['war3map.j','patched.j']]);
for(const name of ['GenePotion','GeneResearch'])for(const prefix of ['BTN','DISBTN'])files.push([`ReplaceableTextures\\${prefix==='BTN'?'CommandButtons':'CommandButtonsDisabled'}\\${prefix}${name}.tga`,`${prefix}${name}.tga`]);
for(const [entry,file] of files){run(w2l,['putfile',local('candidate.w3x'),entry,local(file),local(file+'.log')],path.dirname(w2l));run(w2l,['mpqget',local('candidate.w3x'),entry,local(file+'.readback')],path.dirname(w2l));assert.equal(sha(local(file)),sha(local(file+'.readback')),entry)}
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,local('candidate.w3x')]);assert(/RESULT .* added=4 removed=0/.test(diff),diff);
const after=sha(local('candidate.w3x'));
if(process.argv.includes('--apply')){assert.equal(before,sha(map));assert.equal(before,sha(release));fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(after,sha(map));assert.equal(after,sha(release))}
const report={before,after,applied:process.argv.includes('--apply'),item:'IGEN',tech:'RGEN',planeDropCount:3,genes:11,bagGeneNoIcon:true,skillGenesNamedAsSkills:true,taijiTechHiddenFromGym:true,check:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
