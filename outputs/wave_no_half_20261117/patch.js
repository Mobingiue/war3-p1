const fs=require('fs'),assert=require('assert'),path=require('path');
const d=__dirname,src=fs.readFileSync(path.join(d,'current.j'),'utf8');let s=src;
function edit(name,from,to){
 const re=new RegExp('^function '+name+' takes[\\s\\S]*?^endfunction','m');
 const m=s.match(re);assert(m,'missing '+name);assert.equal(m[0].split(from).length,2);
 s=s.replace(m[0],m[0].replace(from,to));
}
edit('tkz_wave5_fire','set tkz_c=JPX_P30Half(JPX_ScaleSpawn(tkz_n,27),28)','set tkz_c=JPX_ScaleSpawn(tkz_n,27)');
edit('Trig_tkz_wave5min_Actions','if(JPX_DragonCount()>250)then','if(JPX_DragonCount()>200)then');
edit('Trig_tkz_wave5min_Actions','//场上存活龙超过250只则取消本次5分钟刷龙潮','//场上存活龙超过200只则取消本次5分钟刷龙潮');
const reverse=s.replace('set tkz_c=JPX_ScaleSpawn(tkz_n,27)','set tkz_c=JPX_P30Half(JPX_ScaleSpawn(tkz_n,27),28)').replace('if(JPX_DragonCount()>200)then','if(JPX_DragonCount()>250)then').replace('//场上存活龙超过200只则取消本次5分钟刷龙潮','//场上存活龙超过250只则取消本次5分钟刷龙潮');
assert.equal(reverse,src,'Unrelated source changed');
fs.writeFileSync(path.join(d,'patched.j'),s);
console.log('PASS: exactly two behavior changes plus matching cap comment; all other source byte-preserved.');
