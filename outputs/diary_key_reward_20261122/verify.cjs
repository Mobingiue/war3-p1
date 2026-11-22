const assert=require('assert/strict'),vm=require('vm');
const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
const translate=f=>'function JPX_DOnItemUse(){\n'+f.split(/\r?\n/).slice(1,-1).join('\n')
 .replace(/\blocal (integer|real|unit|item) (\w+)([^\n]*)/g,(_,t,n,v)=>'let '+n+(v||'=null'))
 .replace(/\bset /g,'').replace(/\bcall /g,'').replace(/\bnot\b/g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||')
 .replace(/^\s*if\s*(.*?)\s*then\s*$/gm,'if ($1) {').replace(/^\s*elseif\s*(.*?)\s*then\s*$/gm,'} else if ($1) {')
 .replace(/^\s*else\s*$/gm,'} else {').replace(/^\s*endif\s*$/gm,'}')+'\n}';
module.exports=function(before,after){
 const a=funcs(before),b=funcs(after);assert.equal(a.size,b.size);
 assert.deepEqual([...a.keys()].filter(k=>a.get(k)!==b.get(k)),['JPX_DOnItemUse']);
 assert.equal(before.replace(a.get('JPX_DOnItemUse'),''),after.replace(b.get('JPX_DOnItemUse'),''));
 const code=translate(b.get('JPX_DOnItemUse')),ids=['I04V','I04W','I04X','I04Y','I04Z','I053','I054','I055','I056'];
 const results=[];
 function run(id,free,fail){
  const original=id?{id,removed:false}:null,unit={x:12,y:34};let slots=free,items=[],removed=[],added=[],ground=[];
  const c={GetManipulatedItem:()=>original,GetTriggerUnit:()=>unit,GetItemTypeId:i=>i?.removed?0:i?.id||0,GetUnitX:u=>u.x,GetUnitY:u=>u.y,GetOwningPlayer:()=>0,
   CreateItem:(id,x,y)=>{if(id===fail)return null;const i={id,x,y,removed:false};items.push(i);return i;},
   RemoveItem:i=>{assert(!i.removed);i.removed=true;removed.push(i);if(i===original)slots++;},
   UnitAddItem:(u,i)=>{assert(!i.removed);if(slots===0)return false;slots--;added.push(i);return true;},
   SetItemPosition:(i,x,y)=>{assert.equal(x,12);assert.equal(y,34);ground.push(i);},DisplayTimedTextToPlayer:()=>{}};
  vm.createContext(c);vm.runInContext(code,c);vm.runInContext('JPX_DOnItemUse()',c,{timeout:1000});
  const success=id&&ids.includes(id)&&!fail;
  if(success){
   assert(original.removed);assert.deepEqual(items.map(i=>i.id),id==='I04Z'?['I03N','I06L']:['I03N']);
   assert.equal(added.length+ground.length,items.length);assert.equal(ground.length,id==='I04Z'&&free===0?1:0);
   if(ground.length)assert.equal(ground[0].id,'I06L');
   const count=items.length;vm.runInContext('JPX_DOnItemUse()',c,{timeout:1000});assert.equal(items.length,count,'Removed diary must not award again');
  }else{assert(!original?.removed);assert.equal(items.filter(i=>!i.removed).length,0);assert.equal(added.length+ground.length,0);}
  results.push({id,freeSlotsBeforeUse:free,failedItem:fail,passed:true});
 }
 for(const id of ids){for(const free of [0,1,2])run(id,free,null);run(id,0,'I03N');}
 for(const free of [0,1,2])run('I04Z',free,'I06L');
 run(null,0,null);run('I000',0,null);
 return {passed:true,scenarios:results.length,details:results,onlyChangedFunction:'JPX_DOnItemUse',inGameTested:false};
};
