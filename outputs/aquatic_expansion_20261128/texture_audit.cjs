const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),{save}=require('../island_expansion_20261126/png.cjs'),f=n=>path.join(__dirname,n);
const ctx={module:{exports:{}},Buffer,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../loot_tables_20261126/node_modules/jpeg-js/lib/decoder.js'),'utf8')+'\nmodule.exports=JpegImage;',ctx);
const J=ctx.module.exports,b=fs.readFileSync(f('assets/TrexskinGreen_Alpha.blp')),header=b.readUInt32LE(156),off=b.readUInt32LE(28),len=b.readUInt32LE(92);
J.resetMaxMemoryUsage(128*1024*1024);const dec=new J();dec.opts={tolerantDecoding:true,maxResolutionInMP:10,colorTransform:false};dec.parse(Buffer.concat([b.subarray(160,160+header),b.subarray(off,off+len)]));
const W=dec.width,H=dec.height,alpha=Buffer.alloc(W*H),rgb=Buffer.alloc(W*H*3),gray=Buffer.alloc(W*H*3),hist=new Array(256).fill(0);
assert.equal(dec.components.length,4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const vals=dec.components.map(c=>c.lines[Math.floor(y*c.scaleY)][Math.floor(x*c.scaleX)]),k=y*W+x;alpha[k]=vals[3];hist[vals[3]]++;for(let j=0;j<3;j++){rgb[k*3+j]=vals[2-j];gray[k*3+j]=vals[3];}}
save(f('indominus_texture.png'),W,H,rgb);save(f('indominus_alpha.png'),W,H,gray);fs.writeFileSync(f('indominus_alpha.bin'),alpha);
console.log({width:W,height:H,alphaValues:hist.map((n,a)=>({a,n})).filter(r=>r.n>0),channels:dec.components.map(c=>({x:c.scaleX,y:c.scaleY}))});
