const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict'),obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),work=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x'),w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');assert.equal(hash(work),hash(release));
const models={};for(const e of ['w3t','w3q','w3a','w3h']){const dst=path.join(__dirname,'deployed.'+e);cp.execFileSync(w2l,['mpqget',work,'war3map.'+e,dst],{cwd:path.dirname(w2l)});const loaded=obj.load(dst);assert(loaded.exact);models[e]=loaded.model}
const find=(e,id)=>{const x=models[e].custom.find(x=>x.newId===id);assert(x,id);return x};
const val=(x,k,lv=0)=>x.mods.find(m=>m.id===k&&m.level===lv)?.value;
const str=x=>Buffer.from(x,'latin1').toString('utf8');
const item=find('w3t','IGEN'),cast=find('w3a','AGE0'),mark=find('w3a','AGEB'),buff=find('w3h','BGEN');
assert.equal(str(val(item,'unam')),'基因药剂');assert.equal(str(val(item,'ides')),'注入进入恐龙体内，会引起恐龙基因正向突变。');
assert.equal(str(val(item,'utub')),'注入进入恐龙体内，会引起恐龙基因正向突变。');assert.equal(val(item,'iuse'),1);
assert.equal(str(val(cast,'aub1',1)),'注入进入恐龙体内，会引起恐龙基因正向突变。');
assert.equal(val(mark,'abuf',1),'BGEN');assert.equal(val(mark,'adur',1),999999);assert.equal(str(val(buff,'ftip')),'基因药剂待进化');
for(const id of ['AGM0','AGL0','AGH0','AGR0','AGA0','AGS0'])assert.equal(val(find('w3a',id),'aite'),1,id);
assert.equal(val(find('w3a','AGH0'),'Ilif',1),10000);
const research=find('w3q','RGEN');assert.equal(val(research,'greq',1),'R00B');assert.equal(val(research,'grqc',1),'4');
const script=fs.readFileSync(path.join(__dirname,'patched.j'),'utf8');
for(const line of ['GetIssuedOrderId()-852008','call JPX_GeneUse(caster,target)',"UnitAddAbility(u,'AGEB')",'IssueTargetOrder(u,"innerfire",u)','call RemoveItem(it)',"GetUnitAbilityLevel(u,'BGEN')==0","call tkz_CreateItemLoc('IGEN',JPX_PathableLocInRect(GetPlayableMapRect()))"])assert(script.includes(line),line);
assert(script.includes('exitwhen tkz_i>3\n        call tkz_CreateItemLoc(\'IGEN\''));
const icon=fs.readFileSync(path.join(root,'outputs/gene_evolution_20261126/BTNGenePotion.tga'));assert.equal(icon.length,16402);for(const [x,y] of [[0,0],[63,0],[0,63],[63,63]]){const p=18+(y*64+x)*4;assert.equal(icon[p],245);assert.equal(icon[p+1],245);assert.equal(icon[p+2],245)}
console.log(JSON.stringify({mapSha256:hash(work),itemName:'基因药剂',itemConsumedWhole:true,pendingBuff:'BGEN',planeDropCount:3,planeTerrain:'walkable',researchPrerequisite:'R00B level 4',checks:'passed'},null,2));
