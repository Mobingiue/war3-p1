const assert=require('assert/strict'),{scan,split}=require('./strings.cjs');
module.exports=function(s){
 const changes=scan(s).filter(x=>x.bytes>900);assert.equal(changes.length,3);
 for(const x of changes.reverse()){
  const functionHeader=s.slice(0,x.start).match(/^function (\w+) takes.*$/gm).at(-1);
  assert(functionHeader.startsWith('function Trig_Quest1_Actions '));
  const replacement='('+split(x.body).map(t=>'"'+t+'"').join('+')+')';
  s=s.slice(0,x.start)+replacement+s.slice(x.end);
 }
 return s;
};
