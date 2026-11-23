const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert/strict');
const obj=require('../gameplay_fixes_20261122/objtool.cjs');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const workDir=fs.readdirSync(root).find(n=>n.startsWith('D98T6_')&&fs.existsSync(path.join(root,n,'01_工作图','JPT6.w3x')));
const maps=[path.join(root,workDir,'01_工作图','JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const w2l=path.join(root,'工具/w3x2lni/w2l.exe');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
function once(s,a,b){assert.equal(s.split(a).length-1,1,a);return s.replace(a,b);}
const before=md5(maps[0]);
assert.equal(before,'d629775938ffa0fd4f8300f372681b72');
assert.equal(md5(maps[1]),before);
for(const ext of ['j','w3a'])run(w2l,['mpqget',maps[0],'war3map.'+ext,here('current.'+ext)]);
run(w2l,['mpqget',maps[0],'scripts\\blizzard.j',here('blizzard.j')]);
const ability=obj.load(here('current.w3a'),8);
assert(ability.exact);
const charge=ability.model.custom.find(x=>x.newId==='A3RC');
assert(charge);
const cooldown=charge.mods.find(m=>m.id==='acdn'&&m.level===1);
assert(cooldown&&cooldown.value===30);
cooldown.value=10;
const aBytes=obj.serialize(ability.model);
assert(obj.serialize(obj.parse(aBytes,8)).equals(aBytes));
fs.writeFileSync(here('patched.w3a'),aBytes);
let source=fs.readFileSync(path.join(root,'outputs/rex_charge_stretched_20261123/charge_v2.j'),'utf8');
source=once(source,'UnitDamageTarget(caster,u,10000.0','UnitDamageTarget(caster,u,5000.0');
source=once(source,'local rect bounds\n    if caster==null','local rect bounds=GetPlayableMapRect()\n    if caster==null');
source=once(source,`        set bounds=GetWorldBounds()
        if nx<GetRectMinX(bounds)+16.0 or nx>GetRectMaxX(bounds)-16.0 or ny<GetRectMinY(bounds)+16.0 or ny>GetRectMaxY(bounds)-16.0 then
            call RemoveRect(bounds)
            call JPX_RexChargeStop(tm)
        else
            call RemoveRect(bounds)`,`        if nx<GetRectMinX(bounds)+256.0 or nx>GetRectMaxX(bounds)-256.0 or ny<GetRectMinY(bounds)+256.0 or ny>GetRectMaxY(bounds)-256.0 then
            call JPX_RexChargeStop(tm)
        else`);
fs.writeFileSync(here('charge_v3.j'),source.trimEnd()+'\n');
let j=fs.readFileSync(here('current.j'),'utf8');
const start=j.indexOf('function JPX_RexChargeStop takes timer tm returns nothing');
const end=j.indexOf('function JPX_BossAI takes integer slot, real now returns nothing',start);
assert(start>0&&end>start);
j=j.slice(0,start)+source.trimEnd()+'\n\n'+j.slice(end);
j=once(j,'set JPX_RexChargeReady[slot]=now+30.0','set JPX_RexChargeReady[slot]=now+10.0');
fs.writeFileSync(here('patched.j'),j);
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const syntax=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),here('patched.j'),here('blizzard.j')]);
assert(syntax.includes('RESULT errors=0'),syntax);
const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',here('blizzard.j'),here('patched.j')]);
fs.copyFileSync(maps[0],here('candidate.w3x'));
for(const ext of ['j','w3a']){
 run(w2l,['putfile',here('candidate.w3x'),'war3map.'+ext,here('patched.'+ext),here(ext+'.put.log')]);
 run(w2l,['mpqget',here('candidate.w3x'),'war3map.'+ext,here('readback.'+ext)]);
 assert.equal(md5(here('readback.'+ext)),md5(here('patched.'+ext)));
}
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],here('candidate.w3x')]);
assert(/RESULT entries=312 .* added=0 removed=0/.test(diff),diff);
assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)','war3map.j','war3map.w3a']);
const after=md5(here('candidate.w3x'));
const apply=process.argv.includes('--apply');
for(const p of maps)assert.equal(md5(p),before);
if(apply)for(const p of maps){fs.copyFileSync(here('candidate.w3x'),p);assert.equal(md5(p),after);}
const report={before,after,installed:apply,units:['oJZ1','oJZa'],ability:'A3RC',cooldown:10,damage:5000,seekRange:700,chargeDistance:1400,warningWidth:460,playableBoundsMargin:256,targetDeathContinues:true,rotationNative:'SetUnitFacingTimed',syntax,pjass,diff,inGameTested:false};
fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
