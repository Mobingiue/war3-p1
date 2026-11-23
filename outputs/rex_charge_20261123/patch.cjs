const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert/strict');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..');
const here=n=>path.join(__dirname,n);
const workDir=fs.readdirSync(root).find(n=>n.startsWith('D98T6_')&&fs.existsSync(path.join(root,n,'01_工作图','JPT6.w3x')));
const releaseMap='侏罗纪公园-始祖复苏.w3x';
const maps=[path.join(root,workDir,'01_工作图/JPT6.w3x'),path.join(root,releaseMap)];
const w2l=path.join(root,'工具/w3x2lni/w2l.exe');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
const set=(mods,id,type,value,level=type===3?0:1)=>{
 let m=mods.find(x=>x.id===id&&x.level===level);
 if(m){m.type=type;m.value=value;return;}
 mods.push({id,type,level,levelRaw:null,value});
};
function replaceOnce(s,old,next){assert.equal(s.split(old).length-1,1,'anchor count '+old.slice(0,60));return s.replace(old,next);}
const before=md5(maps[0]);
assert.equal(before,'c695213b8cbd83d3efdf74a59629a0b7');
assert.equal(md5(maps[1]),before);
const a=obj.load(here('current.w3a'),8),u=obj.load(here('current.w3u'),0);
assert(a.exact&&u.exact);
assert(!a.model.custom.some(x=>x.newId==='A3RC'));
assert(!u.model.custom.some(x=>x.newId==='oRCH'));
const base=a.model.custom.find(x=>x.newId==='A0BR');
assert(base&&base.oldId==='ANcl');
const skill={oldId:'ANcl',newId:'A3RC',mods:base.mods.map(m=>({...m,levelRaw:m.levelRaw&&Buffer.from(m.levelRaw)}))};
set(skill.mods,'anam',3,utf('暴龙冲锋'),0);
set(skill.mods,'atp1',3,utf('暴龙冲锋'),1);
set(skill.mods,'aub1',3,'',1);
set(skill.mods,'ahky',3,'',0);
set(skill.mods,'aart',3,'ReplaceableTextures\\CommandButtons\\BTNStampede.blp',0);
set(skill.mods,'acdn',2,30,1);
set(skill.mods,'amcs',0,0,1);
set(skill.mods,'aran',2,1400,1);
set(skill.mods,'atar',3,'air,ground,enemies,vulnerable',1);
set(skill.mods,'Ncl2',0,1,1);
set(skill.mods,'Ncl3',0,1,1);
set(skill.mods,'Ncl6',3,'thunderbolt',1);
a.model.custom.push(skill);
for(const id of ['oJZ1','oJZa']){
 const unit=u.model.custom.find(x=>x.newId===id),abilities=unit?.mods.find(m=>m.id==='uabi');
 assert(abilities&&!abilities.value.includes('A3RC'));
 abilities.value+=',A3RC';
}
const marker={oldId:'hfoo',newId:'oRCH',mods:[]};
for(const [id,value] of [['unam',utf('暴龙冲锋预警')],['umdl','war3mapImported\\RexChargeWarning.mdx'],['uabi','Aloc,Avul'],['uico',''],['umvt','fly'],['ua1t','none'],['ua2t','none'],['utip',''],['utub','']])set(marker.mods,id,3,value,0);
for(const [id,value] of [['ucol',0],['ushh',0],['ushr',0],['ushx',0],['ushy',0],['uhpm',1],['ufoo',0],['umvs',0],['uaen',0],['usca',1]])set(marker.mods,id,id==='ucol'?2:['ushh','usca'].includes(id)?1:0,value,0);
u.model.custom.push(marker);
for(const [ext,model] of [['w3a',a],['w3u',u]]){
 const bytes=obj.serialize(model.model);
 assert(obj.serialize(obj.parse(bytes,model.levelBytes)).equals(bytes));
 fs.writeFileSync(here('patched.'+ext),bytes);
}
let j=fs.readFileSync(here('current.j'),'utf8');
j=replaceOnce(j,'\nglobals\n','\nglobals\nhashtable JPX_RexChargeHash=InitHashtable()\ntrigger JPX_RexChargeTrig=null\nreal array JPX_RexChargeReady\n');
j=replaceOnce(j,'function JPX_BossAI takes integer slot, real now returns nothing',fs.readFileSync(here('charge.j'),'utf8').replace(/^\uFEFF/,'')+'\nfunction JPX_BossAI takes integer slot, real now returns nothing');
const bossHead='function JPX_BossAI takes integer slot, real now returns nothing';
const bossStart=j.indexOf(bossHead),bossEnd=j.indexOf('endfunction',bossStart);
assert(bossStart>=0&&bossEnd>bossStart);
let boss=j.slice(bossStart,bossEnd);
boss=replaceOnce(boss,'    local integer id\n','    local integer id\n    local boolean rexCasted=false\n');
const aiOld=`    if t==1 then
        if JPX_BossT1[slot]>=30.0 then
            if JPX_CastActive(slot) then
                set JPX_BossT1[slot]=0.0
            endif
        endif
    elseif t==2 then`;
const aiNew=`    if t==1 then
        if JPX_BossT1[slot]>=30.0 then
            set rexCasted=JPX_CastActive(slot)
            if rexCasted then
                set JPX_BossT1[slot]=0.0
            endif
        endif
        if not rexCasted and now>=JPX_RexChargeReady[slot] then
            set u=JPX_NearestPlayerUnit(b,1400.0)
            if u!=null and IssueTargetOrder(b,"thunderbolt",u) then
                set JPX_RexChargeReady[slot]=now+30.0
            endif
        endif
    elseif t==2 then`;
j=j.slice(0,bossStart)+replaceOnce(boss,aiOld,aiNew)+j.slice(bossEnd);
j=replaceOnce(j,'    set JPX_BossT3[slot]=0.0\n    set JPX_BossPhase[slot]=false','    set JPX_BossT3[slot]=0.0\n    set JPX_RexChargeReady[slot]=0.0\n    set JPX_BossPhase[slot]=false');
j=replaceOnce(j,'    call TriggerAddAction(JPX_stompTrig,function JPX_OnStomp)','    call TriggerAddAction(JPX_stompTrig,function JPX_OnStomp)\n    set JPX_RexChargeTrig=CreateTrigger()\n    call TriggerRegisterAnyUnitEventBJ(JPX_RexChargeTrig,EVENT_PLAYER_UNIT_SPELL_EFFECT)\n    call TriggerAddAction(JPX_RexChargeTrig,function JPX_RexChargeCast)');
fs.writeFileSync(here('patched.j'),j);
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
run(w2l,['mpqget',maps[0],'scripts\\blizzard.j',here('blizzard.j')]);
const syntax=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('patched.j'),here('blizzard.j')]);
assert(syntax.includes('RESULT errors=0'),syntax);
const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',here('blizzard.j'),here('patched.j')]);
fs.copyFileSync(maps[0],here('candidate.w3x'));
for(const ext of ['j','w3a','w3u']){
 run(w2l,['putfile',here('candidate.w3x'),'war3map.'+ext,here('patched.'+ext),here(ext+'.put.log')]);
 run(w2l,['mpqget',here('candidate.w3x'),'war3map.'+ext,here('readback.'+ext)]);
 assert.equal(md5(here('readback.'+ext)),md5(here('patched.'+ext)));
}
const assets=[['war3mapImported\\RexChargeWarning.mdx',path.join(root,'模型和特效/红方/A (849).mdx')]];
for(let i=1;i<=7;i++){
 const name=`UI_yujingquan0${i}.blp`;
 assets.push([`_resource\\model_blp\\${name}`,path.join(root,'模型和特效/红方/_resource/model_blp',name)]);
}
for(const [archive,src] of assets){
 assert(fs.existsSync(src));
 run(w2l,['putfile',here('candidate.w3x'),archive,src,here('asset-'+path.basename(src)+'.put.log')]);
 const dest=here('asset-'+path.basename(src)+'.readback');
 run(w2l,['mpqget',here('candidate.w3x'),archive,dest]);
 assert.equal(md5(dest),md5(src));
}
const after=md5(here('candidate.w3x'));
const apply=process.argv.includes('--apply');
for(const p of maps)assert.equal(md5(p),before);
if(apply)for(const p of maps){fs.copyFileSync(here('candidate.w3x'),p);assert.equal(md5(p),after);}
const report={before,after,installed:apply,units:['oJZ1','oJZa'],ability:'A3RC',cooldown:30,warningSeconds:3,damage:10000,assets:assets.map(x=>x[0]),syntax,pjass,inGameTested:false};
fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
