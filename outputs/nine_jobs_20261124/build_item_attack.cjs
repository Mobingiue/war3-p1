const fs=require('fs');
const path=require('path');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const root=path.resolve(__dirname,'../..');
function slk(file,key){
  const rows=new Map();let x=0,y=0;
  for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
    if(!line.startsWith('C;'))continue;
    const xm=line.match(/(?:^|;)X(\d+)/),ym=line.match(/(?:^|;)Y(\d+)/),km=line.match(/(?:^|;)K(.+)$/);
    if(xm)x=Number(xm[1]);if(ym)y=Number(ym[1]);if(!km)continue;
    let v=km[1];if(v.startsWith('"')&&v.endsWith('"'))v=v.slice(1,-1);
    if(!rows.has(y))rows.set(y,new Map());rows.get(y).set(x,v);
  }
  const header=rows.get(1),col=new Map([...header].map(([i,v])=>[v,i]));
  const result=new Map();
  for(const [row,cells] of rows)if(row>1){const id=cells.get(col.get(key));if(id)result.set(id,Object.fromEntries([...col].map(([name,i])=>[name,cells.get(i)])));}
  return result;
}
const data=path.join(root,'工具/w3x2lni/data/enUS-1.27.1/mpq/Units');
const standardAbilities=slk(path.join(data,'abilitydata.slk'),'alias');
const standardItems=slk(path.join(data,'itemdata.slk'),'itemID');
const abilities=obj.load(path.join(__dirname,'current.w3a'),8).model;
const items=obj.load(path.join(__dirname,'current.w3t'),0).model;
const customAbility=new Map([...abilities.original,...abilities.custom].map(x=>[x.newId==='\0\0\0\0'?x.oldId:x.newId,x]));
function attackFromAbility(id){
  const custom=customAbility.get(id);
  const field=custom?.mods.find(m=>m.id==='Iatt'&&m.level===1);
  if(field)return Number(field.value)||0;
  const base=standardAbilities.get(custom?.oldId||id);
  return base?.code==='AIat' ? Number(base.DataA1)||0 : 0;
}
const map=new Map();
for(const [id,it] of standardItems)map.set(id,(it.abilList||'').split(',').reduce((n,a)=>n+attackFromAbility(a),0));
for(const it of [...items.original,...items.custom]){
  const id=it.newId==='\0\0\0\0'?it.oldId:it.newId;
  const override=it.mods.find(m=>m.id==='iabi');
  const list=override?override.value:standardItems.get(it.oldId)?.abilList||'';
  map.set(id,list.split(',').reduce((n,a)=>n+attackFromAbility(a),0));
}
map.set('I4J0',60);
const rows=[...map].filter(([id,n])=>id.length===4&&Number.isInteger(n)&&n>0).sort((a,b)=>a[0].localeCompare(b[0]));
const jass='function JPX_NineItemAttack takes integer id returns integer\n'+rows.map(([id,n])=>`if(id=='${id}')then\nreturn ${n}\nendif`).join('\n')+'\nreturn 0\nendfunction\n';
fs.writeFileSync(path.join(__dirname,'item_attack.j'),jass);
fs.writeFileSync(path.join(__dirname,'item_attack_values.json'),JSON.stringify(Object.fromEntries(rows),null,2));
console.log(JSON.stringify({mapped:rows.length,examples:Object.fromEntries(['I04O','I04N','I4J0'].map(id=>[id,map.get(id)]))}));
