const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../..');
module.exports=function(model){
 const versions=['zhCN-1.24.4','enUS-1.27.1'];
 const defs=versions.map(version=>{
  const result={};let section;
  for(const line of fs.readFileSync(path.join(root,'工具/w3x2lni/data',version,'prebuilt/Custom/unit.ini'),'utf8').split(/\r?\n/)){
   const head=line.match(/^\[(.{4})\]$/);if(head){section=result[head[1]]={};continue;}
   const m=line.match(/^(bountyplus|bountydice|bountysides)=(-?\d+)/);if(section&&m)section[m[1]]=+m[2];
  }return result;
 });
 const fields={ubba:'bountyplus',ubdi:'bountydice',ubsi:'bountysides'};
 return [...model.original,...model.custom].map(u=>{
  const results=defs.map(d=>Object.fromEntries(Object.entries(fields).map(([field,key])=>{
   const m=u.mods.find(m=>m.id===field);if(m)return [field,m.value];
   if(!d[u.oldId])throw Error('Missing native unit defaults: '+u.oldId);
   return [field,d[u.oldId][key]||0];
  })));
  const maxima=results.map(v=>v.ubba+Math.max(0,v.ubdi)*Math.max(0,v.ubsi));
  return {id:u.newId==='\0\0\0\0'?u.oldId:u.newId,name:Buffer.from(u.mods.find(m=>m.id==='unam')?.value||'','latin1').toString('utf8'),...results[0],maxima,max:Math.max(...maxima)};
 });
};
