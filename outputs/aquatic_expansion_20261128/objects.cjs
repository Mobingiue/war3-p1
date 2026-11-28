const fs=require('fs'),path=require('path'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const tables={};for(const ext of ['w3u','w3a','w3t','w3h'])tables[ext]=JSON.parse(fs.readFileSync(f('current_'+ext+'.json')));
const ref=JSON.parse(fs.readFileSync(f('ref_w3u.json'))),changes=[],added=[];
const get=(ext,id)=>{const r=tables[ext].find(x=>x.id===id);assert(r,id);return r;},v=(r,k)=>r.mods.find(m=>m.key===k)?.value;
const mod=(key,value,type=typeof value==='string'?3:0,level=0,data=0)=>({key,value,type,level,data,tail:'\0\0\0\0'});
function apply(row,mods){for(const m of mods){row.mods=row.mods.filter(x=>!(x.key===m.key&&x.level===m.level&&x.data===m.data));row.mods.push(m);}return row;}
function clone(ext,source,id,mods){assert(!tables[ext].some(r=>r.id===id),'occupied '+id);const r=structuredClone(get(ext,source));assert(!tables[ext].some(x=>x.table===1&&x.id===r.base),'custom-on-custom '+id);r.id=id;r.custom=id;r.table=1;apply(r,mods);tables[ext].push(r);added.push({ext,id,source});return r;}
const sharkModel=v(get('w3u','jcs0'),'umdl'),sharkIcon=v(get('w3u','jcs0'),'uico');
const raptors=['o004','o00N','o00O','o00P','o00Q','o041','o042'],nestSharks=[];
for(let i=0;i<raptors.length;i++){
 const id='aqS'+i,r=get('w3u',raptors[i]);nestSharks.push({id,source:raptors[i]});
 clone('w3u',raptors[i],id,[mod('unam',['巢穴鲨鱼','巢穴鲨鱼猎手','巢穴鲨鱼战士','巢穴鲨鱼精锐','巢穴鲨鱼杀手','巢穴鲨鱼领主','巢穴鲨鱼统领'][i]),mod('utip','鲨鱼巢穴守卫'),mod('utub','鲨鱼巢穴专属守卫，战斗属性对应同难度的迅猛龙巢穴守卫。'),mod('umdl',sharkModel),mod('uico',sharkIcon),mod('umvt','float'),mod('umvh',0,2),mod('usca',0.6+i*0.12,2),mod('ussc',1.5+i*0.2,2),mod('uabi',v(r,'uabi').split(',').filter(a=>!['A008','A1E1','Awan','A09C'].includes(a)).join(','))]);
}
clone('w3u','o00H','aqN0',[mod('unam','鲨鱼巢穴'),mod('utip','鲨鱼巢穴'),mod('utub','浅海中的珊瑚巢穴，受到攻击或有敌人靠近时放出鲨鱼守卫。'),mod('umdl','buildings\\naga\\CoralBed\\CoralBed.mdl'),mod('uico','ReplaceableTextures\\CommandButtons\\BTNCoralBed.blp'),mod('upat','PathTextures\\4x4Default.tga'),mod('umvt','float'),mod('uabi','Aegr'),mod('upgr','R02I'),mod('ushb','ShadowCoralBed'),mod('usca',1,2)]);
const brachs=['o04A','o04B','o04C','o04E','oJY4'],longs=[];
for(let i=0;i<brachs.length;i++){
 const id='aqL'+i,name=['小长颈龙','幼长颈龙','中型长颈龙','成年长颈龙','远古长颈龙'][i];longs.push({id,source:brachs[i]});
 clone('w3u',brachs[i],id,[mod('unam',name),mod('utip',name),mod('utub','水生草食恐龙，属性与同阶段腕龙一致；可喂熟肉或吃树成长。'),mod('umdl','Aquatic\\Diplodocus.mdl'),mod('umvt','float'),mod('umvh',0,2)]);
}
// Normal plesiosaur lineage from the reference. Resolve its custom-on-custom
// object inheritance to this map's standard-root brachiosaur definitions.
const plesio=['ow4A','ow4B','ow4C','ow4E','ow5E'];
for(const id of plesio){const rr=ref.find(r=>r.id===id);assert(rr);const mods=structuredClone(rr.mods).filter(m=>!['upgr','uabi'].includes(m.key));
 const abilities=v(rr,'uabi').split(',').map(a=>a==='Ahys'?'aqHY':a);mods.push(mod('uabi',abilities.join(',')),mod('upgr','R00B'),mod('utub','巨兽纪元蛇颈龙。两栖，可进食尸体、肉类或树木成长。'),mod('umvh',0,2));
 clone('w3u',rr.base,id,mods);
}
// Exact reference tooltip and behavior implemented in the attack handler.
clone('w3a','S00W','aqHY',[mod('anam','黄油手'),mod('atp1','黄油手',3,1),mod('aub1','这个单位浑身滑溜溜的，被攻击有几率触发黄油手，随机掉落攻击者装备栏1-2件物品。若家养蛇颈龙被敌对恐龙攻击，则有1%可能掉落敌对生物的物品，如牙齿等。',3,1),mod('aart','ReplaceableTextures\\CommandButtons\\BTNCheese.blp'),mod('Oae1',0,2,1,1),mod('Oae2',0,2,1,2),mod('atar','self,vulnerable,invulnerable',3,1),mod('atat','')]);
clone('w3a','A0DR','AwDR',[mod('anam','蛇颈龙孵化'),mod('atp1','孵化蛇颈龙',3,1),mod('aub1','孵化一只小蛇颈龙。',3,1),mod('Nsy2','ow4A',3,1,2)]);
clone('w3t','I08B','Iw8B',[mod('unam','蛇颈龙蛋'),mod('ides','蛇颈龙蛋'),mod('utip','蛇颈龙蛋'),mod('utub','孵化小蛇颈龙。'),mod('iabi','AwDR')]);
// The reference's domestic-plesiosaur drop table includes this tooth for the
// already-present spinosaur. Preserve that reachable branch, too.
const refAbilities=JSON.parse(fs.readFileSync(f('ref_w3a.json'))),refItems=JSON.parse(fs.readFileSync(f('ref_w3t.json')));
const toothAbility=refAbilities.find(r=>r.id==='Ajly'),toothItem=refItems.find(r=>r.id==='Ijly');
clone('w3a',toothAbility.base,'Ajly',structuredClone(toothAbility.mods));
clone('w3t',toothItem.base,'Ijly',structuredClone(toothItem.mods));
// Give every new tameable lineage the same inventory-tier variants as existing dinosaurs.
const bag=[],inv=new Set(['Aion','A00N','A0SN','A0SO','A0SP','A0SQ','A0SR','A0SS','A0SB','A0SC','A0SD','A0SJ','A0SK','A0SL']);
for(const [i,id]of [...longs.map(r=>r.id),...plesio].entries()){
 const variants=[];for(let tier=2;tier<=4;tier++){const vid='aq'+String(i*3+tier-2).padStart(2,'0'),r=get('w3u',id),a=v(r,'uabi').split(',').filter(x=>!inv.has(x));a.push(['A0SN','A0SO','A0SP'][tier-2]);clone('w3u',id,vid,[mod('uabi',a.join(','))]);variants.push(vid);}bag.push({id,index:171+i,variants});
}
// Charges are merged by the shared pickup handler. Shop stock (isto) is NOT a stack cap.
for(const id of ['I001','I01S','I2N0','I2N1','IGEN']){const r=get('w3t',id);apply(r,[mod('icla','Charged'),mod('utub',v(r,'utub')+' 拾取同类物品可自动叠加剩余数量。')]);changes.push({ext:'w3t',id});}
function write(ext){const out=[fs.readFileSync(f('current_war3map.'+ext)).subarray(0,4)],i=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;};for(let table=0;table<2;table++){const rows=tables[ext].filter(r=>r.table===table);out.push(i(rows.length));for(const r of rows){out.push(Buffer.from(r.base,'latin1'),Buffer.from(r.custom,'latin1'),i(r.mods.length));for(const m of r.mods){out.push(Buffer.from(m.key,'latin1'),i(m.type));if(ext==='w3a')out.push(i(m.level),i(m.data));if(m.type===3)out.push(Buffer.from(m.value+'\0'));else if(m.type===0)out.push(i(m.value));else{const b=Buffer.alloc(4);b.writeFloatLE(m.value);out.push(b);}out.push(Buffer.from(m.tail,'latin1'));}}}fs.writeFileSync(f('war3map.'+ext),Buffer.concat(out));fs.writeFileSync(f('patched_'+ext+'.json'),JSON.stringify(tables[ext],null,2));}
for(const ext of ['w3u','w3a','w3t'])write(ext);
fs.writeFileSync(f('object_changes.json'),JSON.stringify({added,changes,nestSharks,longs,plesio,bag},null,2));console.log({newUnits:added.filter(x=>x.ext==='w3u').length,newAbilities:added.filter(x=>x.ext==='w3a').length});
