const fs=require('fs');
const path=require('path');
const assert=require('assert');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const dir=__dirname;
const abilities=obj.load(path.join(dir,'current.w3a'),8);
const items=obj.load(path.join(dir,'current.w3t'),0);
assert(abilities.exact && items.exact);
const used=new Set([...abilities.model.original,...abilities.model.custom].map(x=>x.newId));
const itemUsed=new Set([...items.model.original,...items.model.custom].map(x=>x.newId));
const utf=s=>Buffer.from(s,'utf8').toString('latin1');
const mod=(id,type,value,level=0)=>{
  const out={id,type,value:type===3?utf(value):value,level};
  let data=0;
  if(/^Ncl[1-6]$/.test(id))data=Number(id[3]);
  else if(['Iatt','Ilif','Idef','Isx1','Htb1','Eev1'].includes(id))data=1;
  if(level>0&&data>0){
    out.levelRaw=Buffer.alloc(8);
    out.levelRaw.writeInt32LE(level,0);
    out.levelRaw.writeInt32LE(data,4);
  }
  return out;
};
const add=(id,parent,mods)=>{assert.equal(id.length,4);assert(!used.has(id),id);used.add(id);abilities.model.custom.push({oldId:parent,newId:id,mods});};
const addItem=(id,parent,mods)=>{assert.equal(id.length,4);assert(!itemUsed.has(id),id);itemUsed.add(id);items.model.custom.push({oldId:parent,newId:id,mods});};
const data=(id,parent,field,type,values,name)=>{
  const mods=[mod('aite',0,1),mod('alev',0,values.length),mod('anam',3,name),mod('arac',3,'')];
  values.forEach((v,i)=>mods.push(mod(field,type,v,i+1)));
  add(id,parent,mods);
};
const cmd='ReplaceableTextures\\CommandButtons\\';
const active=(id,name,desc,icon,order,cool,mana,range,target,x,y)=>{
  const m=[mod('aart',3,icon),mod('abpx',0,x),mod('abpy',0,y),mod('acdn',2,cool,1),mod('amcs',0,mana,1),mod('Ncl1',0,0,1),mod('Ncl2',0,target,1),mod('Ncl3',0,1,1),mod('Ncl4',0,0,1),mod('Ncl5',0,0,1),mod('Ncl6',3,order,1),mod('alev',0,1),mod('anam',3,name),mod('atp1',3,name,1),mod('aub1',3,desc,1),mod('areq',3,'')];
  if(range>0)m.push(mod('aran',2,range,1));
  add(id,'ANcl',m);
};
add('A4J0','AEev',[mod('alev',0,1),mod('anam',3,'琦玉训练法'),mod('aart',3,cmd+'BTNSaitamaTraining.tga'),mod('abpx',0,0),mod('abpy',0,2),mod('aher',0,0),mod('Eev1',2,0,1),mod('atp1',3,'琦玉训练法',1),mod('aub1',3,'每天 100 个俯卧撑、100 个仰卧起坐、100 个深蹲和 10 公里跑步，并坚持三年，这就是我变强的秘密。|n攻击、受伤、开关跑步技能、跑步会累计对应训练。',1),mod('areq',3,'')]);
active('A4J1','烙印','失去一点生命，消耗一张牌，获得一点力量。|n使用后扣除50点生命，消耗物品栏第一格物品，并将该物品增加的攻击力永久加到自身（累计上限3000）。',cmd+'BTNBrand.tga','charm',120,0,0,0,1,2);
active('A4J2','钩爪','能射出钩爪拉近敌人，或是让自己快速移动。|n目标点30范围内若有生命低于300的敌人，将其拉到身边；否则移动到目标点。|n施法距离800，魔法消耗3，冷却10秒。',cmd+'BTNWebOn.blp','clusterrockets',10,3,800,2,2,2);
active('A4J3','袭击桩柱','能伴随爆炸打出铁柱，使出强力一击。|n在目标点200范围内造成500点伤害并眩晕2秒。|n施法距离200，魔法消耗30，冷却80秒。',cmd+'BTNImpale.blp','volcano',80,30,200,2,3,2);
active('A4J4','利刃华尔兹','开启后无敌20秒，移动速度提升至上限。|n冷却40秒。',cmd+'BTNWhirlwind.blp','avatar',40,0,0,0,1,2);
add('A4J5','ACfb',[mod('alev',0,1),mod('anam',3,'袭击桩柱眩晕'),mod('Htb1',2,0,1),mod('adur',2,2,1),mod('ahdu',2,2,1),mod('aran',2,800,1),mod('amcs',0,0,1),mod('acdn',2,0,1),mod('areq',3,'')]);
const training={push:[],sit:[],squat:[],run:[]};
for(let i=0;i<7;i++){
  for(const [key,prefix,parent,field,type,factor] of [['push','A4P','AIat','Iatt',0,3],['sit','A4Q','AIl1','Ilif',0,25],['squat','A4R','AId1','Idef',0,1],['run','A4S','AIsx','Isx1',2,0.05]]){
    const id=prefix+i;training[key].push(id);
    data(id,parent,field,type,[factor*(2**i)],'琦玉训练'+key+'位'+i);
  }
}
const brand=[];
for(let i=0;i<12;i++){const id='A4K'+i.toString(16).toUpperCase();brand.push(id);data(id,'AIat','Iatt',0,[2**i],'烙印攻击位'+i);}
const basic={attack:[],life:[],armor:[]};
for(let i=0;i<16;i++){
  for(const [key,prefix,parent,field,factor] of [['attack','A4L','AIat','Iatt',10],['life','A4M','AIl1','Ilif',25],['armor','A4N','AId1','Idef',1]]){
    const id=prefix+i.toString(16).toUpperCase();basic[key].push(id);data(id,parent,field,0,[factor*(2**i)],'基本功'+key+'位'+i);
  }
}
data('A4JA','AIat','Iatt',0,[60],'巨人杀手攻击');
addItem('I4J0','ratc',[mod('iabi',3,'A4JA'),mod('iico',3,cmd+'BTNGiantSlayer.tga'),mod('unam',3,'巨人杀手'),mod('utip',3,'巨人杀手'),mod('utub',3,'攻击力 +60。装备者对恐龙造成的所有伤害随目标最大生命值增加；最多按20000生命计算，伤害增幅最高100%。'),mod('ides',3,'专为狩猎巨型恐龙打造的兵刃。'),mod('icla',3,'Artifact'),mod('igol',0,0),mod('ilum',0,0),mod('idrp',0,1),mod('isel',0,1),mod('iper',0,1)]);
fs.writeFileSync(path.join(dir,'patched.w3a'),obj.serialize(abilities.model));
fs.writeFileSync(path.join(dir,'patched.w3t'),obj.serialize(items.model));
assert(obj.load(path.join(dir,'patched.w3a'),8).exact);
assert(obj.load(path.join(dir,'patched.w3t'),0).exact);
const manifest={active:['A4J0','A4J1','A4J2','A4J3','A4J4'],stun:'A4J5',training,brand,basic,giantItem:'I4J0',giantAttack:'A4JA'};
fs.writeFileSync(path.join(dir,'object_manifest.json'),JSON.stringify(manifest,null,2));
console.log(JSON.stringify({abilitiesAdded:abilities.model.custom.length-913,itemsAdded:items.model.custom.length-369,manifest}));
