const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),f=n=>path.join(__dirname,n);
const s=fs.readFileSync(f('war3map.j'),'utf8'),template=fs.readFileSync(path.join(__dirname,'../aquatic_expansion_20261128/verify.cjs'),'utf8');
const translate=eval('('+template.slice(template.indexOf('function translate('),template.indexOf('\nconst names='))+')');
const names=['tkz_base_gate_match','tkz_base_gate_bind','tkz_base_order_one','Trig_AttackDoor_Actions','Trig_AttackDoorOFF_Actions'];
const code=names.map(n=>translate(s.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'))[0])).join('\n');
function context(){const c={objects:[],created:[],removed:[],orders:[],tkz_base_gate_keep:null,tkz_base_gate_broken:false,tkz_base_attackers:null,gg_trg_AttackDoor:{},gg_rct_Base:{x:-6500,y:1800},RAbsBJ:Math.abs,
 Rect:(x0,y0,x1,y1)=>({x0,y0,x1,y1}),RemoveRect:()=>{},GetEnumDestructable:()=>c.dest,GetDestructableTypeId:d=>d.id,GetDestructableX:d=>d.x,GetDestructableY:d=>d.y,GetDestructableLife:d=>d.life,
 CreateDestructable:(id,x,y,a,scale,v)=>{let d={id,x,y,a,scale,v,life:1500};c.objects.push(d);c.created.push(d);return d;},RemoveDestructable:d=>{c.removed.push(d);c.objects=c.objects.filter(q=>q!==d);},
 EnumDestructablesInRect:(r,filter,fn)=>{for(const d of [...c.objects])if(d.x>=r.x0&&d.x<=r.x1&&d.y>=r.y0&&d.y<=r.y1){c.dest=d;fn();}},
 CreateGroup:()=>new Set(),GroupAddUnit:(g,u)=>g.add(u),ForGroup:(g,fn)=>{for(const u of g){c.enumUnit=u;fn();}},GetEnumUnit:()=>c.enumUnit,GetTriggerUnit:()=>c.unit,IsUnitAliveBJ:u=>u.alive,GetOwningPlayer:u=>u.owner,GetPlayerId:p=>p,
 IssueTargetDestructableOrder:(u,o,d)=>c.orders.push({u,o,d}),IssuePointOrder:(u,o,x,y)=>c.orders.push({u,o,x,y}),GetRectCenterX:r=>r.x,GetRectCenterY:r=>r.y,SetDestructableAnimation:(d,a)=>d.animation=a,ShowDestructable:(d,b)=>d.visible=b,
 DisableTrigger:()=>{throw Error('Entrance listener must remain active');}};vm.createContext(c);vm.runInContext(code,c);return c;}
let cases=0;for(const id of ['ZTd7','ZTd8'])for(const count of [0,1,2,3])for(const dead of [false,true])for(const preferred of [false,true]){
 const c=context(),x=id==='ZTd7'?-6784:-7296,y=id==='ZTd7'?2176:1600;
 for(let i=0;i<count;i++)c.objects.push({id,x,y,life:dead?0:1500});
 const keep=preferred&&count?c.objects[count-1]:null;
 const unrelated=[{id:'WTst',x,y,life:100},{id,x:x+10,y,life:1500},{id,x:x+100,y,life:1500}];c.objects.push(...unrelated);
 const result=c.tkz_base_gate_bind(keep,id,x,y,90);
 assert.equal(c.objects.filter(d=>d.id===id&&d.x===x&&d.y===y).length,1);if(keep)assert.equal(result,keep);
 assert.equal(c.created.length,count?0:1);assert.equal(result.life,count&&dead?0:1500);assert(unrelated.every(d=>c.objects.includes(d)));
 assert.equal(c.tkz_base_gate_bind(result,id,x,y,90),result);assert.equal(c.created.length,count?0:1);cases++;
}
for(const owner of [7,8,9,10]){
 const c=context(),gate={id:'ZTd7',x:-6784,y:2176,life:1500};c.objects=[gate];c.gg_dest_ZTd7_0363=gate;c.unit={owner,alive:true};
 c.Trig_AttackDoor_Actions();assert.equal(c.orders.at(-1).d,gate);assert(c.tkz_base_attackers.has(c.unit));
 c.objects.push({...gate});gate.life=0;c.Trig_AttackDoorOFF_Actions();assert.equal(c.objects.length,1);assert.equal(c.orders.at(-1).x,-6500);assert.equal(gate.visible,false);assert.equal(c.created.length,0);
 c.unit={owner,alive:true};c.Trig_AttackDoor_Actions();assert.equal(c.orders.at(-1).d,undefined);assert.equal(c.orders.at(-1).x,-6500);assert.equal(c.tkz_base_attackers.size,2);cases++;
}
assert(s.includes("set gg_dest_ZTd7_0363=tkz_base_gate_bind(null,'ZTd7'"));assert(s.includes("set gg_dest_ZTd8_0376=tkz_base_gate_bind(null,'ZTd8'"));
assert(!s.includes("=CreateDestructable('ZTd7'"));assert(!s.includes("=CreateDestructable('ZTd8'"));
assert(s.includes('if (not tkz_base_gate_broken) and GetDestructableLife(gg_dest_ZTd7_0363)>0.0 then\ncall ModifyGateBJ'));
fs.writeFileSync(f('verification.json'),JSON.stringify({passed:true,cases,duplicateCopiesRemoved:true,unrelatedObjectsPreserved:true,deadGateNotRecreated:true,lateEnemiesAttackBase:true,inGameTested:false},null,2));console.log('PASS',cases);
