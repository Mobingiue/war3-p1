const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert/strict'),obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x'),w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(hash(map),hash(release));
const models={};
for(const ext of ['w3u','w3t','w3q','w3a']){const dst=path.join(__dirname,'deployed.'+ext);cp.execFileSync(w2l,['mpqget',map,'war3map.'+ext,dst],{cwd:path.dirname(w2l)});const loaded=obj.load(dst);assert(loaded.exact);models[ext]=loaded.model}
const get=(ext,id)=>{const x=models[ext].custom.find(x=>x.newId===id);assert(x,id);return x};
const value=(x,k,level=0)=>x.mods.find(m=>m.id===k&&m.level===level)?.value;
const item=get('w3t','IGEN'),tech=get('w3q','RGEN');
assert.equal(value(item,'igol'),500);assert.equal(value(item,'iabi'),'AGE0');assert.equal(value(item,'ureq'),'RGEN');
assert.equal(value(tech,'gglb'),30);assert.equal(value(tech,'greq',1),'R00B');assert.equal(value(tech,'grqc',1),'4');
for(const id of ['h006','h012'])assert(value(get('w3u',id),'ures').includes('RGEN'));
for(const id of ['h00G','h048'])assert(value(get('w3u',id),'usei').includes('IGEN'));
assert(!value(get('w3u','h02C'),'ures').includes('R3TC'));
assert.equal(value(get('w3q','R3TC'),'gar1',1),'');assert.equal(value(get('w3q','R3TC'),'greq',1),'');assert.equal(value(get('w3q','R3TC'),'grqc',1),'');
for(const [id,field,expected] of [['AGM0','Imvb',80],['AGL0','Ivam',0.06],['AGH0','Ilif',10000],['AGR0','Ihpr',50],['AGA0','Idef',50],['AGS0','Isx1',1]]){
 assert(Math.abs(value(get('w3a',id),field,1)-expected)<0.0001,id);
}
for(const id of ['AGE0','AGU0','AGC0','AGW0','AGT0','AGV5','AGV6','AGV7','AGV8','AGVA','AGVB'])get('w3a',id);
const script=fs.readFileSync(path.join(__dirname,'patched.j'),'utf8');
assert.equal((script.match(/call tkz_CreateItemLoc\('IGEN',GetRandomLocInRect\(GetPlayableMapRect\(\)\)\)/g)||[]).length,1);
assert(script.includes('exitwhen tkz_i>3\n        call tkz_CreateItemLoc(\'IGEN\''));
assert.equal((script.match(/call JPX_GeneTransfer\(tkz_u,tkz_grow_last\)/g)||[]).length,5);
assert(script.includes("if(sid=='AGE0')then\ncall JPX_GeneUse(u,tg)"));
assert(script.includes('call JPX_GeneCopy(evolved,extra)'));
const result={mapSha256:hash(map),itemPrice:500,researchGold:30,researchPrerequisite:'R00B level 4',planePotionCount:3,evolutionTransfers:5,taijiHidden:true,objectChecks:'passed'};
console.log(JSON.stringify(result,null,2));
