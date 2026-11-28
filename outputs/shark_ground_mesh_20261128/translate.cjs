const assert=require('assert/strict');
// Change the model coordinate origin as a whole. Translating vertices and
// pivots together preserves the animated transforms and every joint seam.
module.exports=function translate(input,dz){
 const b=Buffer.from(input),writes=[],counts={vertices:0,pivots:0,bounds:0,cameras:0,collisionVertices:0};
 function add(offset,value,kind){const before=b.readFloatLE(offset);assert(Number.isFinite(before));b.writeFloatLE(before+value,offset);writes.push({offset,before,after:b.readFloatLE(offset),kind});}
 function extent(p){add(p,Math.abs(dz),'radius');add(p+12,dz,'boundsZ');add(p+24,dz,'boundsZ');counts.bounds++;}
 assert.equal(b.toString('ascii',0,4),'MDLX');
 for(let p=4;p<b.length;){const tag=b.toString('ascii',p,p+4),size=b.readUInt32LE(p+4),start=p+8,end=start+size;assert(end<=b.length);
 if(tag==='MODL'){assert.equal(size,372);extent(start+340);}
 if(tag==='SEQS'){assert.equal(size%132,0);for(let q=start;q<end;q+=132)extent(q+104);}
 if(tag==='GEOS')for(let q=start;q<end;){const len=b.readUInt32LE(q);let k=q+4;
  for(const [t,stride] of [['VRTX',12],['NRMS',12],['PTYP',4],['PCNT',4],['PVTX',2],['GNDX',1],['MTGC',4],['MATS',4]]){assert.equal(b.toString('ascii',k,k+4),t);const n=b.readUInt32LE(k+4);if(t==='VRTX')for(let i=0;i<n;i++){add(k+16+i*12,dz,'vertexZ');counts.vertices++;}k+=8+n*stride;}
  k+=12;extent(k);k+=28;const n=b.readUInt32LE(k);k+=4;for(let i=0;i<n;i++)extent(k+i*28);assert(k+n*28<=q+len);q+=len;
 }
 if(tag==='PIVT'){assert.equal(size%12,0);for(let q=start;q<end;q+=12){add(q+8,dz,'pivotZ');counts.pivots++;}}
 if(tag==='CAMS')for(let q=start;q<end;){const n=b.readUInt32LE(q);assert(n>=120);add(q+92,dz,'cameraZ');add(q+116,dz,'cameraTargetZ');counts.cameras++;q+=n;}
 if(tag==='CLID')for(let q=start;q<end;){const nodeSize=b.readUInt32LE(q),type=b.readUInt32LE(q+nodeSize);assert([0,2].includes(type),'unhandled collision shape');const n=type===0?2:1;for(let i=0;i<n;i++){add(q+nodeSize+12+i*12,dz,'collisionZ');counts.collisionVertices++;}q+=nodeSize+4+12*n+(type===2?4:0);}
 p=end;
 }
 const offsets=new Set();for(const w of writes)for(let i=0;i<4;i++){assert(!offsets.has(w.offset+i),'overlap');offsets.add(w.offset+i);}
 for(let i=0;i<b.length;i++)if(b[i]!==input[i])assert(offsets.has(i));
 for(const w of writes)assert(Math.abs((w.after-w.before)-(w.kind==='radius'?Math.abs(dz):dz))<0.001);
 return {buffer:b,report:{dz,counts,writes,unchangedLength:b.length===input.length}};
};
