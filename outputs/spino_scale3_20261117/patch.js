const fs=require('fs'),path=require('path'),assert=require('assert');
const tool=require('../../D98T6_侏罗纪公园T6/02_临时/patch/objtool.js');
const input=path.join(__dirname,'war3map.w3u');
const parsed=tool.load(input,0);assert(parsed.exact,'Object roundtrip not byte-exact');
const before=structuredClone(parsed.model);
for(const id of ['oJZ2','oJZb']){
 const unit=parsed.model.custom.find(u=>u.newId===id);assert(unit);
 const fields=unit.mods.filter(m=>m.id==='usca');assert.equal(fields.length,1);assert.equal(fields[0].value,5.5);
 fields[0].value=3.0;console.log(id+': model scale 5.5 -> 3.0');
}
const out=tool.serialize(parsed.model);assert.equal(out.length,parsed.buf.length);
const checked=tool.parse(out,0);
for(const id of ['oJZ2','oJZb']){
 const u=checked.custom.find(u=>u.newId===id);assert.equal(u.mods.find(m=>m.id==='usca').value,3);
 u.mods.find(m=>m.id==='usca').value=5.5;
}
assert.deepStrictEqual(checked,before,'Other object fields changed');
fs.writeFileSync(path.join(__dirname,'patched.w3u'),out);
const diff=[];for(let i=0;i<out.length;i++)if(out[i]!==parsed.buf[i])diff.push(i);
console.log('PASS: only the two model scale fields changed; byte offsets '+diff.join(','));
