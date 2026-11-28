const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{save}=require('../island_expansion_20261126/png.cjs');
const f=n=>path.join(__dirname,n),W=1024,N=W*W,wp=fs.readFileSync(f('current_war3map.wpm'));
assert.equal(wp.readUInt32LE(8),W);assert.equal(wp.readUInt32LE(12),W);
assert(fs.readFileSync(path.resolve(__dirname,'../coastal_cliff_guard_20261127/war3map.wpm')).equals(wp),'Static obstacle masks no longer match terrain');
const float=fs.readFileSync(path.resolve(__dirname,'../movement_atlas_20261127/float_mask.bin')),walk=fs.readFileSync(path.resolve(__dirname,'../movement_atlas_20261127/walk_mask.bin'));
const labels=new Int32Array(N),queue=new Int32Array(N);let label=0,main=0,largest=0;
for(let start=0;start<N;start++){if(!walk[start]||labels[start])continue;label++;let head=0,tail=1;queue[0]=start;labels[start]=label;while(head<tail){const k=queue[head++],x=k%W,y=Math.floor(k/W);for(const n of [x>0?k-1:-1,x<W-1?k+1:-1,y>0?k-W:-1,y<W-1?k+W:-1])if(n>=0&&walk[n]&&!labels[n]){labels[n]=label;queue[tail++]=n;}}if(tail>largest){largest=tail;main=label;}}
const mask=new Uint8Array(N);for(let k=0;k<N;k++)mask[k]=+(float[k]&&walk[k]&&!(wp[16+k]&66));
// Square erosion: radius 208 for nest footprint plus safe water exits.
const dist=new Uint16Array(N);dist.fill(2000);for(let y=0;y<W;y++)for(let x=0;x<W;x++){const k=y*W+x;if(!mask[k]||!x||!y||x===W-1||y===W-1)dist[k]=0;else dist[k]=Math.min(dist[k],dist[k-1]+1,dist[k-W]+1,dist[k-W-1]+1,dist[k-W+1]+1);}
for(let y=W-2;y>=1;y--)for(let x=W-2;x>=1;x--){const k=y*W+x;dist[k]=Math.min(dist[k],dist[k+1]+1,dist[k+W]+1,dist[k+W+1]+1,dist[k+W-1]+1);}
const point=(x,y)=>({x:x*32-22512,y:y*32-18928,gx:x,gy:y,clearance:dist[y*W+x]*32-16});
const candidates=[];for(let y=8;y<W-8;y+=8)for(let x=8;x<W-8;x+=8)if(dist[y*W+x]>=4&&labels[y*W+x]===main)candidates.push(point(x,y));
function spread(pool,n,avoid=[]){assert(pool.length>=n);const chosen=[];for(let i=0;i<n;i++){let best=null,score=-1;for(const p of pool){if(chosen.includes(p))continue;const all=[...avoid,...chosen];const d=all.length?Math.min(...all.map(q=>Math.hypot(p.x-q.x,p.y-q.y))):p.clearance;if(d>score){score=d;best=p;}}chosen.push(best);}return chosen;}
const nests=spread(candidates.filter(p=>p.clearance>=304&&p.x<-8192),3);
const animals=spread(candidates.filter(p=>p.x<-8192&&nests.every(n=>Math.hypot(p.x-n.x,p.y-n.y)>640)),40,nests);
const speciesPool=candidates.filter(p=>p.clearance>=176&&nests.every(n=>Math.hypot(p.x-n.x,p.y-n.y)>768)&&animals.every(n=>Math.hypot(p.x-n.x,p.y-n.y)>256));
const species=[...spread(speciesPool.filter(p=>p.x<-8192),6),...spread(speciesPool.filter(p=>p.x>=-8192),6)];
const lines=[];for(const [label,points]of [['Animal',animals],['Nest',nests],['Life',species]])for(const [i,p]of points.entries())lines.push(`set tkz_aq${label}X[${i}]=${p.x}.0`,`set tkz_aq${label}Y[${i}]=${p.y}.0`);
fs.writeFileSync(f('points.j'),lines.join('\n')+'\n');fs.writeFileSync(f('points.json'),JSON.stringify({origin:[-22528,-18944],animals,nests,species},null,2));
const rgb=Buffer.alloc(N*3);const dot=(x,y,c,r=0)=>{for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=W)continue;const k=((W-1-yy)*W+xx)*3;for(let j=0;j<3;j++)rgb[k+j]=c[j];}};
for(let y=0;y<W;y++)for(let x=0;x<W;x++){const k=y*W+x;dot(x,y,mask[k]?[35,145,173]:walk[k]?[75,96,76]:[28,37,51]);}
for(const p of animals)dot(p.gx,p.gy,[255,221,80],2);for(const p of nests)dot(p.gx,p.gy,[255,65,85],5);for(const p of species)dot(p.gx,p.gy,[180,110,255],3);
save(f('spawn_points.png'),W,W,rgb);console.log({animals:animals.length,nests,species:species.length,minAnimalSpacing:Math.min(...animals.flatMap((p,i)=>animals.slice(i+1).map(q=>Math.hypot(p.x-q.x,p.y-q.y))))});
