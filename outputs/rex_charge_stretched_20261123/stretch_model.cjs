const fs=require('fs');
const path=require('path');
const assert=require('assert/strict');
const source=path.resolve(__dirname,'../../模型和特效/红方/A (849).mdx');
const output=path.join(__dirname,'RexChargeWarningStretched.mdx');
const buf=Buffer.from(fs.readFileSync(source));
assert.equal(buf.toString('ascii',0,4),'MDLX');
const xScale=1400/116.24429321289062;
const yScale=230/104.8479995727539;
const vector=off=>{
 buf.writeFloatLE(buf.readFloatLE(off)*xScale,off);
 buf.writeFloatLE(buf.readFloatLE(off+4)*yScale,off+4);
};
const extent=off=>{
 vector(off+4);vector(off+16);
 let r=0;
 for(const x of [buf.readFloatLE(off+4),buf.readFloatLE(off+16)])
  for(const y of [buf.readFloatLE(off+8),buf.readFloatLE(off+20)])
   for(const z of [buf.readFloatLE(off+12),buf.readFloatLE(off+24)])r=Math.max(r,Math.hypot(x,y,z));
 buf.writeFloatLE(r,off);
};
let geosets=0,vertices=0,extents=0,pivots=0;
for(let p=4;p+8<=buf.length;){
 const tag=buf.toString('ascii',p,p+4),len=buf.readUInt32LE(p+4),end=p+8+len;
 assert(end<=buf.length,tag);
 if(tag==='MODL'){extent(p+8+340);extents++;}
 if(tag==='SEQS'){
  assert.equal(len%132,0);
  for(let q=p+8;q<end;q+=132){extent(q+104);extents++;}
 }
 if(tag==='PIVT'){
  assert.equal(len%12,0);
  for(let q=p+8;q<end;q+=12){vector(q);pivots++;}
 }
 if(tag==='GEOS'){
  for(let g=p+8;g<end;){
   const size=buf.readUInt32LE(g),ge=g+size;
   assert(size>32&&ge<=end);
   let q=g+4;
   for(const [expected,bytes] of [['VRTX',12],['NRMS',12],['PTYP',4],['PCNT',4],['PVTX',2],['GNDX',1],['MTGC',4],['MATS',4]]){
    assert.equal(buf.toString('ascii',q,q+4),expected,`geoset ${geosets} at ${q}`);
    const n=buf.readUInt32LE(q+4);
    if(expected==='VRTX')for(let v=q+8;v<q+8+n*12;v+=12){vector(v);vertices++;}
    q+=8+n*bytes;
   }
   q+=12;extent(q);extents++;q+=28;
   const count=buf.readUInt32LE(q);q+=4;
   assert(count<100);
   for(let i=0;i<count;i++){extent(q);extents++;q+=28;}
   assert.equal(buf.toString('ascii',q,q+4),'UVAS');
   geosets++;g=ge;
  }
 }
 p=end;
}
assert.equal(geosets,7);
assert(vertices>100&&extents>20);
fs.writeFileSync(output,buf);
console.log(JSON.stringify({source,output,bytes:buf.length,xScale,yScale,geosets,vertices,extents,pivots}));
