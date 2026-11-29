const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const template=fs.readFileSync(path.join(__dirname,'../aquatic_expansion_20261128/verify.cjs'),'utf8');
const translate=eval('('+template.slice(template.indexOf('function translate('),template.indexOf('\nconst names='))+')');
const block=s=>s.match(/^function Trig_kuangbaoConditions takes[^]*?^endfunction/m)[0];
const old=translate(block(fs.readFileSync(f('before.j'),'utf8'))),fresh=translate(block(fs.readFileSync(f('war3map.j'),'utf8')));
const c={GetAttackedUnitBJ:()=>c.u,GetUnitTypeId:u=>u.id,GetOwningPlayer:u=>u.owner,Player:x=>x,IsPlayerEnemy:p=>p>=7&&p<=10,GetUnitState:(u,k)=>u[k],GetUnitUserData:u=>u.flag,I2R:Number,UNIT_STATE_MAX_LIFE:'max',UNIT_STATE_LIFE:'hp'};
vm.createContext(c);vm.runInContext(old.replace('Trig_kuangbaoConditions','before'),c);vm.runInContext(fresh,c);
let cases=0;
for(const id of ['aqS0','aqS1','aqS2','aqS3','aqS4','aqS5','aqS6','jcs3','jcs6','o00L','o02R'])for(let difficulty=1;difficulty<=8;difficulty++)for(const noSurvivors of [false,true])for(const max of [3999,4000,5400,8000,8001,9000,200000])for(const ratio of [0.10,0.14,0.159,0.16,0.161,0.5])for(const owner of [0,7,9,10])for(const flag of [0,999]){
  c.udg_DifLevel=difficulty;c.JPX_Wusheng=noSurvivors;c.u={id,max,hp:max*ratio,owner,flag};
  const guard=/^aqS[3-6]$/.test(id);
  const expected=guard?owner>=7&&difficulty===8&&max>=4000&&c.u.hp<=max*difficulty/50&&flag!==999:c.before();
  assert.equal(c.Trig_kuangbaoConditions(),expected,JSON.stringify(c.u)+':'+difficulty);cases++;
}
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,cases,lowerDifficultiesBlockedEvenAtHighHP:true,nightmareAndWushengCovered:true,healthBoundaryCovered:true,nonGuardiansMatchOriginal:true,inGameTested:false},null,2));
console.log('PASS',cases);
