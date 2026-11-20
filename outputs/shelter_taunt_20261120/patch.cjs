const fs=require('fs'),path=require('path'),assert=require('assert');
const obj=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const file=n=>path.join(__dirname,n),read=n=>fs.readFileSync(file(n),'utf8'),write=(n,s)=>fs.writeFileSync(file(n),s);
let j=read('current.j');assert(!j.includes('tkz_shelter_taunt_'));
j=j.replace(/^endglobals/m,'hashtable tkz_shelter_taunt_hash=null\nendglobals');
const anchor='function InitTrig_AutoComputerEnsurer takes nothing returns nothing';assert.equal(j.split(anchor).length,2);
j=j.replace(anchor,read('taunt.j')+'\n'+anchor+'\ncall tkz_shelter_taunt_init()');
write('patched.j',j);
const loaded=obj.load(file('current.w3u'),0);assert(loaded.exact);
for(const id of ['o02O','o0RF']){
 const unit=loaded.model.custom.find(x=>x.newId===id);assert(unit);
 const tooltip=unit.mods.find(x=>x.id==='utub');assert(tooltip);
 tooltip.value+=Buffer.from('|n自动嘲讽：有人驻扎时，每5秒吸引周围450范围内最多10个敌方单位攻击此建筑。自动触发，无技能按钮，不能手动使用。','utf8').toString('latin1');
}
write('patched.w3u',obj.serialize(loaded.model));assert(obj.load(file('patched.w3u'),0).exact);
write('manifest.json',JSON.stringify({files:['j','w3u'].map(ext=>({entry:'war3map.'+ext,source:'patched.'+ext})),units:['o02O','o0RF']},null,2));
let deploy=fs.readFileSync(path.join(__dirname,'../computer_breeding_20261120/deploy.ps1'),'utf8');
deploy=deploy.replace('4E8B3E1FF3BBB83D553DD0ED3884728E','D8039FAC996B064A1EB80698956F9DE0').replace(/computer_breeding/g,'shelter_taunt');
deploy=deploy.replace("@('j','w3u','w3q')","@('j','w3u')").replace("'war3map.w3u','war3map.w3q'","'war3map.w3u'");
write('deploy.ps1',deploy);fs.copyFileSync(path.join(__dirname,'../computer_breeding_20261120/compare_maps.lua'),file('compare_maps.lua'));
console.log('Added hidden cargo-gated taunt; only two building tooltips changed.');
