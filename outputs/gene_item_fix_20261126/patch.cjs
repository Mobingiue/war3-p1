const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const work=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
const before=hash(work);assert.equal(before,'d00d83ec5b295d0fd1b1e59afffdc7b1bdc1cc1e3b35f778c1599505f5d421aa');assert.equal(hash(release),before);
const exts=['w3t','w3q','w3a','w3h'];const models={};
for(const e of exts){run(w2l,['mpqget',work,'war3map.'+e,local('current.'+e)],path.dirname(w2l));const loaded=obj.load(local('current.'+e));assert(loaded.exact);models[e]=loaded.model}
run(w2l,['mpqget',work,'war3map.j',local('current.j')],path.dirname(w2l));
run(w2l,['mpqget',work,'scripts\\blizzard.j',local('blizzard.j')],path.dirname(w2l));
function get(e,id){const x=models[e].custom.find(x=>x.newId===id);assert(x,id);return x}
function field(x,id,level=0){return x.mods.find(m=>m.id===id&&m.level===level)}
function set(x,id,value,level=0,type=typeof value==='string'?3:0){let m=field(x,id,level);if(!m){m={id,type,level,levelRaw:null,value};if(x.mods.some(q=>q.levelRaw)){m.levelRaw=Buffer.alloc(8);m.levelRaw.writeInt32LE(level)}x.mods.push(m)}m.type=type;m.value=value;return m}
function clone(e,from,to){const src=get(e,from);assert(!models[e].custom.some(x=>x.newId===to));const x={oldId:src.oldId,newId:to,mods:src.mods.map(m=>({...m,levelRaw:m.levelRaw?Buffer.from(m.levelRaw):null}))};models[e].custom.push(x);return x}
const item=get('w3t','IGEN');assert.equal(field(item,'igol').value,500);
set(item,'unam',utf('基因药剂'));
set(item,'utip',utf('基因药剂'));
set(item,'utub',utf('注入进入恐龙体内，会引起恐龙基因正向突变。'));
set(item,'ides',utf('注入进入恐龙体内，会引起恐龙基因正向突变。'));
set(item,'iuse',1);
const cast=get('w3a','AGE0');set(cast,'anam',utf('基因药剂'));set(cast,'atp1',utf('基因药剂'),1);set(cast,'aub1',utf('注入进入恐龙体内，会引起恐龙基因正向突变。'),1);
const research=get('w3q','RGEN');assert.equal(field(research,'greq',1).value,'R00B');set(research,'gub1',utf('完成恐龙饮食 Lv4 后，可在进阶恐龙训练中心购买基因药剂。'),1);
assert(!models.w3a.custom.some(x=>x.newId==='AGEB'));
const mark={oldId:'Ainf',newId:'AGEB',mods:[]};models.w3a.custom.push(mark);
set(mark,'anam',utf('待进化基因药剂'));
set(mark,'atp1',utf('待进化基因药剂'),1);
set(mark,'aub1',utf('已注入基因药剂，下一次进化会产生一次基因突变。'),1);
set(mark,'aite',0);set(mark,'abuf','BGEN',1);set(mark,'adur',999999,1,2);set(mark,'ahdu',999999,1,2);set(mark,'acdn',0,1,2);set(mark,'amcs',0,1);set(mark,'areq','');
set(mark,'Inf1',0,1,2);set(mark,'Inf2',0,1);set(mark,'atar','self,friend,ground,air',1);set(mark,'aran',800,1);set(mark,'abpx',3);set(mark,'abpy',0);
set(mark,'aart','ReplaceableTextures\\CommandButtons\\BTNGenePotion.tga');
const buff=clone('w3h','B00Y','BGEN');
set(buff,'fnam',utf('基因药剂待进化'));
set(buff,'ftip',utf('基因药剂待进化'));
set(buff,'fube',utf('这只恐龙已注入基因药剂，下一次进化将发生基因突变。'));
set(buff,'fart','ReplaceableTextures\\CommandButtons\\BTNGenePotion.tga');
set(buff,'ftat','Abilities\\Spells\\Orc\\TrollBerserk\\TrollBeserkerTarget.mdl');
set(buff,'fta0','origin');set(buff,'ftac',1);
// Item bonus abilities retain their item-ability flag when added to a unit.
// Their separate passive markers provide the visible command-card icons.
for(const id of ['AGM0','AGL0','AGH0','AGR0','AGA0','AGS0'])set(get('w3a',id),'aite',1);
for(const e of exts){fs.writeFileSync(local('patched.'+e),obj.serialize(models[e]));assert(obj.load(local('patched.'+e)).exact,e)}
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
function once(a,b){assert.equal(source.split(a).length-1,1,`expected once: ${a}`);source=source.replace(a,b)}
once('if(not LoadBoolean(JPX_GeneHash,id,0))then\n        return 0\n    endif','if(not LoadBoolean(JPX_GeneHash,id,0))and(GetUnitAbilityLevel(u,\'BGEN\')==0)then\n        return 0\n    endif');
once('    call SaveBoolean(JPX_GeneHash,id,0,true)\n    if(it!=null)then',`    if(GetUnitAbilityLevel(u,'AGEB')==0)then
        if(not UnitAddAbility(u,'AGEB'))then
            call DisplayTimedTextToPlayer(GetOwningPlayer(caster),0,0,6.0,"注入失败，请重新使用基因药剂。")
            set it=null
            return
        endif
    endif
    if(not IssueTargetOrder(u,"innerfire",u))then
        call UnitRemoveAbility(u,'AGEB')
        call DisplayTimedTextToPlayer(GetOwningPlayer(caster),0,0,6.0,"注入失败，请重新使用基因药剂。")
        set it=null
        return
    endif
    call SaveBoolean(JPX_GeneHash,id,0,true)
    if(it!=null)then`);
once('生物进化药剂只能注入自己可进化的恐龙。','基因药剂只能注入自己可进化的恐龙。');
once('已注入生物进化药剂：下一次进化将发生一次基因突变。','已注入基因药剂：下一次进化将发生一次基因突变。');
once('function JPX_BagEvoId takes unit u,integer nid returns integer',fs.readFileSync(local('order_buff.j'),'utf8').trim()+'\n\nfunction JPX_BagEvoId takes unit u,integer nid returns integer');
once('    local trigger tkz_flare_t\n    if JPX_Enabled then','    local trigger tkz_flare_t\n    local trigger geneOrder\n    if JPX_Enabled then');
once('    call TriggerAddAction(tkz_jpx_trg_itemuse,function JPX_DOnItemUse)','    call TriggerAddAction(tkz_jpx_trg_itemuse,function JPX_DOnItemUse)\n    set geneOrder=CreateTrigger()\n    call TriggerRegisterAnyUnitEventBJ(geneOrder,EVENT_PLAYER_UNIT_ISSUED_TARGET_ORDER)\n    call TriggerAddAction(geneOrder,function JPX_GeneOnOrder)\n    set geneOrder=null');
once("call tkz_CreateItemLoc('IGEN',GetRandomLocInRect(GetPlayableMapRect()))","call tkz_CreateItemLoc('IGEN',JPX_PathableLocInRect(GetPlayableMapRect()))");
fs.writeFileSync(local('patched.j'),source);
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(work,local('candidate.w3x'));
const files=exts.map(e=>['war3map.'+e,'patched.'+e]).concat([['war3map.j','patched.j'],['ReplaceableTextures\\CommandButtons\\BTNGenePotion.tga','../gene_evolution_20261126/BTNGenePotion.tga'],['ReplaceableTextures\\CommandButtonsDisabled\\DISBTNGenePotion.tga','../gene_evolution_20261126/DISBTNGenePotion.tga']]);
for(const [entry,rel] of files){const src=local(rel),dst=local(path.basename(rel)+'.readback');run(w2l,['putfile',local('candidate.w3x'),entry,src,local(path.basename(rel)+'.log')],path.dirname(w2l));run(w2l,['mpqget',local('candidate.w3x'),entry,dst],path.dirname(w2l));assert.equal(hash(src),hash(dst),entry)}
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),work,local('candidate.w3x')]);assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){const entry=line.match(/^DIFF\s+(\S+)/)?.[1];if(entry)assert(['war3map.j','war3map.w3t','war3map.w3q','war3map.w3a','war3map.w3h','ReplaceableTextures\\CommandButtons\\BTNGenePotion.tga','ReplaceableTextures\\CommandButtonsDisabled\\DISBTNGenePotion.tga','(attributes)'].includes(entry),line)}
const after=hash(local('candidate.w3x'));
if(process.argv.includes('--apply')){assert.equal(hash(work),before);assert.equal(hash(release),before);fs.copyFileSync(local('candidate.w3x'),work);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(hash(work),after);assert.equal(hash(release),after)}
const report={before,after,applied:process.argv.includes('--apply'),wholeItemConsumedOnTargetOrder:true,pendingBuff:'BGEN',buffAbility:'AGEB',planeDropCount:3,planeDropOnWalkableTerrain:true,itemName:'基因药剂',itemDescription:'注入进入恐龙体内，会引起恐龙基因正向突变。',whiteBorderIcon:true,check:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
