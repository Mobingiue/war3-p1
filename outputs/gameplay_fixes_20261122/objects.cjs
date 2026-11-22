const fs=require('fs'),path=require('path'),assert=require('assert/strict'),obj=require('./objtool.cjs');
const enc=s=>Buffer.from(s,'utf8').toString('latin1');
module.exports=function(){
 const sets={};for(const [ext,lb]of [['w3u',0],['w3q',8],['w3a',8],['w3t',0]]){const r=obj.load(path.join(__dirname,'current.'+ext),lb);assert(r.exact);sets[ext]=r;}
 const changes=[];
 const find=(ext,id)=>{const x=[...sets[ext].model.original,...sets[ext].model.custom].find(x=>x.newId===id||(/^\x00+$/.test(x.newId)&&x.oldId===id));assert(x,id);return x;};
 function set(ext,id,field,value,level=0,type=typeof value==='string'?3:0){const x=find(ext,id);let m=x.mods.find(m=>m.id===field&&m.level===level);const before=m?{...m}:null;if(m)m.value=typeof value==='string'?enc(value):value;else{m={id:field,type,level,levelRaw:sets[ext].levelBytes?Buffer.alloc(8):null,value:typeof value==='string'?enc(value):value};if(m.levelRaw)m.levelRaw.writeInt32LE(level);x.mods.push(m);}changes.push({ext,id,field,level,before,after:{...m}});}
 const revive=find('w3u','h041');for(const field of ['ugol','ulum']){assert.equal(revive.mods.find(m=>m.id===field).value,300);set('w3u','h041',field,100);}
 set('w3u','h041','utub','复活一位阵亡的幸存者队友，需要100黄金和100木材。|n|n|cffffcc00攻击地面部队与树木。|r');
 // Only hrtt lists this upgrade; other mech models use scripted speed tables.
 const recipients=[...sets.w3u.model.original,...sets.w3u.model.custom].filter(x=>x.mods.some(m=>m.id==='upgr'&&m.value.split(',').includes('R00L'))).map(x=>/^\x00+$/.test(x.newId)?x.oldId:x.newId);assert.deepEqual(recipients,['hrtt']);
 const speed=find('w3q','R00L');for(const id of ['gba1','gmo1'])assert(Math.abs(speed.mods.find(m=>m.id===id).value-0.1)<1e-6);
 set('w3q','R00L','gef1','rmvx');set('w3q','R00L','gba1',22.5,0,2);set('w3q','R00L','gmo1',22.5,0,2);
 for(let level=1;level<=3;level++)set('w3q','R00L','gub1','引擎效率每级提供固定移速加成。雷霆鸟累计增加'+(22.5*level)+'点移动速度，与乘员进入时的速度计算一致。',level);
 const ticket=find('w3t','I0AA');assert.equal(ticket.mods.find(m=>m.id==='icla').value,'Artifact');
 set('w3t','I0AA','ipow',1);set('w3t','I0AA','icla','PowerUp');
 set('w3t','I0AA','utub','兑换后随机获得一件物资。|n|cffffcc00价格：100积分|r|n背包已满仍可兑换，装不下的奖励放在脚边。');
 const devour=find('w3a','A1A8').mods.find(m=>m.id==='aub1');set('w3a','A1A8','aub1',Buffer.from(devour.value,'latin1').toString('utf8')+'|n无法吞噬魔法免疫单位。',1);
 // Native permanent attack tome: no artificial 100-meal cap and no occupied inventory slot.
 assert(!sets.w3a.model.custom.some(x=>x.newId==='A1CM'));assert(!sets.w3t.model.custom.some(x=>x.newId==='I1CM'));
 const mod=(id,type,value,level=0,data=0,extended=true)=>{const raw=extended?Buffer.alloc(8):null;if(raw){raw.writeInt32LE(level);raw.writeInt32LE(data,4);}return {id,type,level,levelRaw:raw,value:type===3?enc(value):value};};
 sets.w3a.model.custom.push({oldId:'AIaa',newId:'A1CM',mods:[mod('anam',3,'食人族吃肉攻击成长'),mod('aite',0,1),mod('aher',0,0),mod('alev',0,1),mod('Iaa1',0,1,1,1),mod('acat',3,''),mod('acap',3,''),mod('areq',3,'')]});
 sets.w3t.model.custom.push({oldId:'manh',newId:'I1CM',mods:[mod('unam',3,'食人族吃肉成长',0,0,false),mod('iabi',3,'A1CM',0,0,false),mod('ipow',0,1,0,0,false),mod('icla',3,'PowerUp',0,0,false),mod('iuse',0,1,0,0,false),mod('iper',0,1,0,0,false),mod('igol',0,0,0,0,false),mod('ifil',3,'',0,0,false),mod('ipaw',0,0,0,0,false)]});
 const restored={};for(const [ext,r]of Object.entries(sets)){const bytes=obj.serialize(r.model);assert(obj.serialize(obj.parse(bytes,r.levelBytes)).equals(bytes));fs.writeFileSync(path.join(__dirname,'patched.'+ext),bytes);restored[ext]=obj.parse(bytes,r.levelBytes);}
 restored.w3a.custom=restored.w3a.custom.filter(x=>x.newId!=='A1CM');restored.w3t.custom=restored.w3t.custom.filter(x=>x.newId!=='I1CM');
 for(const c of changes){const x=[...restored[c.ext].original,...restored[c.ext].custom].find(x=>x.newId===c.id||(/^\x00+$/.test(x.newId)&&x.oldId===c.id));const i=x.mods.findIndex(m=>m.id===c.field&&m.level===c.level);if(c.before)x.mods[i]=c.before;else x.mods.splice(i,1);}
 for(const [ext,r]of Object.entries(sets))assert(obj.serialize(restored[ext]).equals(r.buf),ext+' unexpected changes');
 return {passed:true,changes,addedAbilities:['A1CM'],addedItems:['I1CM'],speedUpgradeRecipients:recipients,allOtherObjectBytesPreserved:true};
};
