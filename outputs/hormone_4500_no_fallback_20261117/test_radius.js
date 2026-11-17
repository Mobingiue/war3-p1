const fs=require('fs'),vm=require('vm'),assert=require('assert');
const s=fs.readFileSync(__dirname+'/patched.j','utf8');
const body=s.match(/^function JPX_SpawnWaveAt takes[^\n]*\n([\s\S]*?)^endfunction/m)[1];
const expr=s=>s.replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!');
let js='function spawn(p,t,top,cnt){\n';
for(let line of body.split(/\r?\n/)){
 const l=line.replace(/\/\/.*$/,'').trim();if(!l)continue;
 if(l.startsWith('local '))js+='let '+expr(l.replace(/^local \w+ /,''))+';\n';
 else if(l.startsWith('set '))js+=expr(l.slice(4))+';\n';
 else if(l.startsWith('call '))js+=expr(l.slice(5))+';\n';
 else if(l.startsWith('elseif'))js+='}else if('+expr(l.slice(6).replace(/then$/,''))+'){\n';
 else if(l.startsWith('if'))js+='if('+expr(l.slice(2).replace(/then$/,''))+'){\n';
 else if(l==='else')js+='}else{\n';
 else if(l==='endif'||l==='endloop')js+='}\n';
 else if(l==='loop')js+='while(true){if(++steps>2000)throw Error("unbounded loop");\n';
 else if(l.startsWith('exitwhen '))js+='if('+expr(l.slice(9))+')break;\n';
 else if(l.startsWith('return'))js+=l+';\n';
 else throw Error('unsupported '+l);
}js+='}';
const cases=[
 {name:'near hidden ground',visible:()=>false,land:()=>true,far:false},
 {name:'near revealed, distant hidden',visible:(x,y)=>Math.hypot(x,y)<2500,land:()=>true,far:true},
 {name:'only legal terrain beyond 6000: must cancel',visible:()=>false,land:(x,y)=>Math.hypot(x,y)>6000,empty:true},
 {name:'corner base, only inward search valid',x:7000,y:8000,visible:(x,y)=>Math.hypot(x-7000,y-8000)<2500,land:()=>true,far:true},
 {name:'only hidden spots beyond 4500: must cancel',visible:(x,y)=>Math.hypot(x,y)<=4500,land:()=>true,empty:true},
 {name:'fully revealed map',visible:()=>true,land:()=>true,empty:true},
 {name:'no legal terrain',visible:()=>false,land:()=>false,empty:true},
 {name:'dead target uses player base',dead:true,visible:(x,y)=>Math.hypot(x,y)<2500,land:()=>true,far:true}
];
const results=[];
for(const c of cases){
 let seed=917,created=[],messages=[],orders=0;const target={x:c.x||0,y:c.y||0,alive:!c.dead};
 const ctx={steps:0,Player:i=>i,GetPlayableMapRect:()=>({}),GetRectMinX:()=>-7296,GetRectMaxX:()=>7424,GetRectMinY:()=>-10240,GetRectMaxY:()=>8448,
 IsUnitAliveBJ:u=>u?.alive,GetUnitX:u=>u.x,GetUnitY:u=>u.y,GetLocationX:l=>l.x,GetLocationY:l=>l.y,JPX_PlayerBase:{x:0,y:0},
 SquareRoot:Math.sqrt,RMaxBJ:Math.max,Cos:Math.cos,Sin:Math.sin,bj_DEGTORAD:Math.PI/180,
 GetRandomReal:(a,b)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+seed/4294967296*(b-a);},
 IsVisibleToPlayer:c.visible,JPX_HormSpotOk:c.land,JPX_HormPool:()=> 'o000',
 DisplayTimedTextToPlayer:(...args)=>messages.push(args.at(-1)),
 CreateUnit:(p,id,x,y)=>{const u={p,id,x,y};created.push(u);return u;},UnitApplyTimedLife:(u,b,t)=>{assert.equal(t,300)},
 IssueTargetOrder:()=>orders++,IssuePointOrder:()=>orders++};
 vm.createContext(ctx);vm.runInContext(js,ctx);ctx.spawn(0,target,false,20);
 assert.equal(created.length,c.empty?0:20,c.name);assert.equal(messages.length,c.empty?1:0,c.name);
 assert.equal(orders,created.length);
 for(const u of created){assert(Math.hypot(u.x-(c.dead?0:target.x),u.y-(c.dead?0:target.y))<=4500+1e-8);assert(!c.visible(u.x,u.y));assert(c.land(u.x,u.y));assert(u.x>-7296&&u.x<7424&&u.y>-10240&&u.y<8448);if(c.far)assert(Math.hypot(u.x-(c.dead?0:target.x),u.y-(c.dead?0:target.y))>=2500-1e-8);}
 results.push({case:c.name,spawned:created.length,loopIterations:ctx.steps,minDistance:created.length?Math.min(...created.map(u=>Math.hypot(u.x-target.x,u.y-target.y))):null});
}
fs.writeFileSync(__dirname+'/tests.json',JSON.stringify(results,null,2));console.log('PASS: 8 scenarios from emitted JASS, including full visibility, no terrain, map corner, out-of-range terrain, exact 4500 limit, and dead target. Host simulation only.');
