const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const {save}=require('./png.cjs'),d=__dirname;
const srcE=fs.readFileSync(d+'/war3map.w3e'),srcP=fs.readFileSync(d+'/war3map.wpm'),srcS=fs.readFileSync(d+'/war3map.shd'),srcI=fs.readFileSync(d+'/war3map.w3i'),srcM=fs.readFileSync(d+'/war3map.mmp');
const oldW=srcE.readInt32LE(61)-1,oldH=srcE.readInt32LE(65)-1,W=256,H=256,X=128,Y=48,VW=W+1,VH=H+1,PW=W*4,PH=H*4;
assert.equal(oldW,128);assert.equal(oldH,160);assert.equal(srcP.length,16+oldW*4*oldH*4);assert.equal(srcS.length,oldW*4*oldH*4);
const outE=Buffer.alloc(77+VW*VH*7),outP=Buffer.alloc(16+PW*PH),outS=Buffer.alloc(PW*PH),outI=Buffer.from(srcI),outM=Buffer.from(srcM);
srcE.copy(outE,0,0,77);outE.writeInt32LE(VW,61);outE.writeInt32LE(VH,65);outE.writeFloatLE(srcE.readFloatLE(69)-X*128,69);outE.writeFloatLE(srcE.readFloatLE(73)-Y*128,73);
srcP.copy(outP,0,0,16);outP.writeInt32LE(PW,8);outP.writeInt32LE(PH,12);
function hash(x,y,s=0){let n=Math.imul(x+23717,374761393)+Math.imul(y+1259,668265263)+Math.imul(s+7,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295}
function noise(x,y,scale,seed){let u=x/scale,v=y/scale,ix=Math.floor(u),iy=Math.floor(v);u-=ix;v-=iy;u=u*u*(3-2*u);v=v*v*(3-2*v);let a=hash(ix,iy,seed),b=hash(ix+1,iy,seed),c=hash(ix,iy+1,seed),e=hash(ix+1,iy+1,seed);return(a*(1-u)+b*u)*(1-v)+(c*(1-u)+e*u)*v}
const coast=[[128,8],[108,9],[89,22],[78,42],[58,65],[37,92],[22,115],[18,139],[27,164],[39,186],[59,207],[82,229],[110,246],[137,251],[162,246],[181,236],[197,220],[215,207],[233,184],[248,163],[252,139],[244,116],[237,91],[224,72],[205,55],[192,38],[172,20],[149,10]];
function coastDist(x,y){let inside=false,min=1e9;for(let j=0,k=coast.length-1;j<coast.length;k=j++){
 const [ax,ay]=coast[k],[bx,by]=coast[j];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));min=Math.min(min,Math.hypot(x-(ax+t*dx),y-(ay+t*dy)));
}return(inside?1:-1)*min}
function gauss(x,y,cx,cy,rx,ry){let a=(x-cx)/rx,b=(y-cy)/ry;return Math.exp(-2*(a*a+b*b))}
function oldAt(x,y){return x>=X&&x<=X+oldW&&y>=Y&&y<=Y+oldH}
function edgeSource(x,y){let a=Math.max(0,Math.min(oldW,x-X)),b=Math.max(0,Math.min(oldH,y-Y));return 77+(b*(oldW+1)+a)*7}
const templates=Array(6).fill(null),waterTemplate=Buffer.from([243,31,5,96,5,64,18]);
for(let y=8;y<oldH-8;y++)for(let x=8;x<oldW-8;x++){
 const p=77+(y*(oldW+1)+x)*7,t=srcE[p+5]>>4,q=srcP[16+(y*4+2)*oldW*4+x*4+2];
 if(t<6&&q===64&&!templates[t]&&srcE.readUInt16LE(p)>=8192)templates[t]=Buffer.from(srcE.subarray(p,p+7));
}
assert(templates.every(Boolean));
const mask=new Uint8Array(W*H),tileType=new Uint8Array(W*H),height=new Float32Array(W*H);
for(let y=0;y<VH;y++)for(let x=0;x<VW;x++){
 const target=77+(y*VW+x)*7;
 if(oldAt(x,y)){srcE.copy(outE,target,edgeSource(x,y),edgeSource(x,y)+7);continue}
 const wav=(noise(x,y,24,1)-.5)*7+(noise(x,y,9,2)-.5)*3,shore=coastDist(x,y)+wav;
 const mountain=gauss(x,y,80,183,43,32)*1.1+gauss(x,y,128,231,40,24)*1.3+gauss(x,y,86,98,29,28)*.75+gauss(x,y,137,37,37,29)*1.1+gauss(x,y,193,212,34,31)*.9;
 const ridge=gauss(x,y,118,183,24,65)*.4;
 const riverA=Math.abs(x-(133+12*Math.sin(y/21))),riverB=Math.abs(x-(65+0.5*(y-115)+7*Math.sin(y/15)));
 const river=(y>179&&y<241&&riverA<1.4)||(y>98&&y<169&&riverB<1.2);
 const lake=gauss(x,y,77,148,12,8)>.69;
 const wet=shore<-1||river||lake;
 let type=0,ground=8192;
 if(wet){type=0;ground=8150-Math.round(hash(x,y,7)*35);waterTemplate.copy(outE,target);outE.writeUInt16LE(ground,target)}
 else{
  const n=noise(x,y,11,3),fine=noise(x,y,3,4),m=(mountain+ridge)*(.66+noise(x,y,14,11)*.7)+(n-.5)*.33;
  const r=hash(x,y,5);
  type=r<.34?0:r<.50?1:r<.68?2:r<.745?3:r<.925?4:5;
  if(shore<4&&hash(x,y,12)<.6)type=1;
  if(m>.65&&hash(x,y,13)<Math.min(.8,(m-.5)*.8))type=3;
  if(m>1.15&&hash(x,y,14)<Math.min(.7,(m-.9)*.7))type=5;
  ground=Math.round(8196+Math.max(0,m)*620+(n-.5)*34+Math.min(0,shore)*8);
  const sample=Buffer.from(templates[type]);sample[5]=(type<<4)|(Math.floor(hash(x,y,9)*16)&15);sample.copy(outE,target);outE.writeUInt16LE(Math.max(7680,Math.min(11713,ground)),target);
 }
 const distance=Math.hypot(x-Math.max(X,Math.min(X+oldW,x)),y-Math.max(Y,Math.min(Y+oldH,y)));
 if(distance<5&&shore>0){const p=edgeSource(x,y),blend=1-distance/5,edgeH=srcE.readUInt16LE(p);outE.writeUInt16LE(Math.round(ground*(1-blend)+edgeH*blend),target);if(distance<2&&hash(x,y,10)<blend)outE[target+5]=srcE[p+5]}
 if(x<W&&y<H){const z=y*W+x;mask[z]=wet?0:1;tileType[z]=type;height[z]=ground}
}
// Preserve every original terrain vertex, including its old coastline and its height.
for(let y=0;y<=oldH;y++)for(let x=0;x<=oldW;x++){const a=srcE.subarray(77+(y*(oldW+1)+x)*7,77+(y*(oldW+1)+x)*7+7),b=outE.subarray(77+((y+Y)*VW+x+X)*7,77+((y+Y)*VW+x+X)*7+7);assert(a.equals(b))}
for(let y=0;y<PH;y++)for(let x=0;x<PW;x++){
 const ox=x-X*4,oy=y-Y*4,q=y*PW+x;
 if(ox>=0&&ox<oldW*4&&oy>=0&&oy<oldH*4){outP[16+q]=srcP[16+oy*oldW*4+ox];outS[q]=srcS[oy*oldW*4+ox];continue}
 const tx=Math.min(W-1,Math.floor(x/4)),ty=Math.min(H-1,Math.floor(y/4)),land=mask[ty*W+tx];
 outP[16+q]=land?64:202;outS[q]=0;
 if(x<8||y<8||x>=PW-8||y>=PH-8)outP[16+q]=206;
}
// Two shallow crossings connect the expanded island to the original playable area.
const crossings=[22,110];let pathEdits=0;
for(const cy of crossings)for(let oy=(cy-2)*4;oy<(cy+3)*4;oy++)for(let ox=0;ox<13*4;ox++){
 const q=16+(oy+Y*4)*PW+ox+X*4;
 if(outP[q]!==64){outP[q]=64;pathEdits++}
}
for(let y=0;y<oldH*4;y++)for(let x=0;x<oldW*4;x++){
 const a=16+y*oldW*4+x,b=16+(y+Y*4)*PW+x+X*4;
 if(!crossings.some(c=>y>=(c-2)*4&&y<(c+3)*4&&x<13*4))assert.equal(srcP[a],outP[b]);
 assert.equal(srcS[a-16],outS[b-16]);
}
// Camera area and playable dimensions retain the original inset margins.
for(let n=0;n<8;n++){
 let p=70+n*4,v=outI.readFloatLE(p),shift=0;
 if(n===0||n===4)shift=-X*128;
 if(n===1||n===7)shift=-Y*128;
 if(n===3||n===5)shift=(H-oldH-Y)*128;
 outI.writeFloatLE(v+shift,p);
}
outI.writeInt32LE(srcI.readInt32LE(118)+(W-oldW),118);
outI.writeInt32LE(srcI.readInt32LE(122)+(H-oldH),122);
assert.equal(srcM.readInt32LE(4),12);
for(let j=0;j<12;j++){let p=8+j*16;outM.writeInt32LE(Math.round(X+srcM.readInt32LE(p+4)*oldW/W),p+4);outM.writeInt32LE(Math.round(Y+srcM.readInt32LE(p+8)*oldH/H),p+8)}
// Use the existing six ground tiles to derive an updated map image.
const rgb=Buffer.alloc(W*H*3),palette=[[54,94,48],[167,167,135],[135,168,109],[73,79,66],[92,130,70],[189,202,188]];
for(let py=0;py<H;py++)for(let x=0;x<W;x++){
 const y=H-1-py,p=77+(y*VW+x)*7,idx=outE[p+5]>>4,z=outE.readUInt16LE(p),w=outE.readUInt16LE(p+2),isWater=(w&0x4000)&&z<(w&0x3fff),t=idx<6?idx:0;
 let c=isWater?[37,94,120]:palette[t],light=isWater?0:Math.max(-25,Math.min(40,(z-8192)/6));let q=(py*W+x)*3;
 for(let k=0;k<3;k++)rgb[q+k]=Math.max(0,Math.min(255,c[k]+light));
}
save(d+'/island_preview.png',W,H,rgb);
const tga=Buffer.alloc(18+W*H*3);tga[2]=2;tga.writeUInt16LE(W,12);tga.writeUInt16LE(H,14);tga[16]=24;tga[17]=0x20;
for(let k=0;k<W*H;k++){tga[18+k*3]=rgb[k*3+2];tga[18+k*3+1]=rgb[k*3+1];tga[18+k*3+2]=rgb[k*3]}
// Paletted BLP1 is supported by the map format and avoids stale minimap art.
const blp=Buffer.alloc(156+1024+W*H);blp.write('BLP1');blp.writeUInt32LE(1,4);blp.writeUInt32LE(0,8);blp.writeUInt32LE(W,12);blp.writeUInt32LE(H,16);blp.writeUInt32LE(3,20);blp.writeUInt32LE(0,24);blp.writeUInt32LE(1180,28);blp.writeUInt32LE(W*H,92);
for(let i=0;i<256;i++){let r=((i>>5)&7)*255/7,g=((i>>2)&7)*255/7,b=(i&3)*255/3,p=156+i*4;blp[p]=b;blp[p+1]=g;blp[p+2]=r;blp[p+3]=255}
for(let k=0;k<W*H;k++){let r=rgb[k*3],g=rgb[k*3+1],b=rgb[k*3+2];blp[1180+k]=((Math.round(r*7/255)&7)<<5)|((Math.round(g*7/255)&7)<<2)|(Math.round(b*3/255)&3)}
for(const [n,b] of [['war3map.w3e',outE],['war3map.wpm',outP],['war3map.shd',outS],['war3map.w3i',outI],['war3map.mmp',outM],['war3mapMap.blp',blp],['war3mapPreview.tga',tga]])fs.writeFileSync(d+'/new_'+n,b);
const report={dimensions:{before:[oldW,oldH],after:[W,H],oldOffset:[X,Y]},origin:{before:[srcE.readFloatLE(69),srcE.readFloatLE(73)],after:[outE.readFloatLE(69),outE.readFloatLE(73)]},playable:{before:[srcI.readInt32LE(118),srcI.readInt32LE(122)],after:[outI.readInt32LE(118),outI.readInt32LE(122)]},originalTerrainVerticesPreserved:(oldW+1)*(oldH+1),originalPathPixelsPreserved:oldW*oldH*16-pathEdits,crossings,pathEdits,files:{}};
for(const n of ['w3e','wpm','shd','w3i','mmp']){let ext=n==='w3e'||n==='wpm'||n==='w3i'||n==='mmp'||n==='shd'?n:n;const b=fs.readFileSync(d+'/new_war3map.'+ext);report.files['war3map.'+ext]={bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}}
fs.writeFileSync(d+'/verification.json',JSON.stringify(report,null,2));console.log(report);
