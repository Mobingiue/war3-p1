const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),here=n=>path.join(__dirname,n);
const source=path.join(root,'侏罗纪公园-始祖复苏12地形修复.w3x');
const maps=['D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x','侏罗纪公园-始祖复苏.w3x'].map(p=>path.join(root,p));
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const run=(exe,args)=>cp.execFileSync(exe,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const entries=['war3map.w3e','war3map.wpm','war3map.doo','war3mapMap.blp'];

fs.mkdirSync(lock);
try{
 const before=md5(maps[0]);assert.equal(before,'8acfb0448da3ffdd5b785716e4043f90');assert.equal(md5(maps[1]),before);
 const sourceMd5=md5(source);assert.equal(sourceMd5,'e0dbefdfee5065212bde6e332fb2f27f');
 for(const entry of entries){run(w2l,['mpqget',maps[0],entry,here('current-'+entry)]);run(w2l,['mpqget',source,entry,here('source-'+entry)]);}
 const oldTerrain=fs.readFileSync(here('current-war3map.w3e')),newTerrain=fs.readFileSync(here('source-war3map.w3e'));
 assert.equal(oldTerrain.length,newTerrain.length);assert(oldTerrain.subarray(0,77).equals(newTerrain.subarray(0,77)));
 assert.equal(oldTerrain.readInt32LE(61),129);assert.equal(oldTerrain.readInt32LE(65),161);
 let terrainBytes=0,vertices=0,newRampVertices=0;
 for(let y=0;y<161;y++)for(let x=0;x<129;x++){
  const q=77+7*(y*129+x),old=oldTerrain.subarray(q,q+7),now=newTerrain.subarray(q,q+7);
  if(!old.equals(now)){
   vertices++;assert(x>=22&&x<=28&&y>=127&&y<=135,`unexpected terrain change ${x},${y}`);
   for(let i=0;i<7;i++)if(old[i]!==now[i])terrainBytes++;
  }
  if(!(old[4]&16)&&(now[4]&16))newRampVertices++;
 }
 assert.equal(vertices,39);assert.equal(terrainBytes,58);assert.equal(newRampVertices,30);
 fs.writeFileSync(here('patched-war3map.w3e'),newTerrain);

 const oldPath=fs.readFileSync(here('current-war3map.wpm')),newPath=fs.readFileSync(here('source-war3map.wpm'));
 assert.equal(oldPath.length,newPath.length);assert(oldPath.subarray(0,16).equals(newPath.subarray(0,16)));
 assert.equal(oldPath.readInt32LE(8),512);assert.equal(oldPath.readInt32LE(12),640);
 const patchedPath=Buffer.from(oldPath);let localCells=0,otherCells=0,unwalkableCleared=0;
 for(let y=0;y<640;y++)for(let x=0;x<512;x++){
  const q=16+y*512+x,old=oldPath[q],next=newPath[q];if(old===next)continue;
  if(x>=88&&x<=103&&y>=508&&y<=539){
   assert(next===0x40||next===0x48,`unexpected slope pathing ${x},${y}: ${next}`);
   assert.equal(next&2,0,`unwalkable slope ${x},${y}`);
   if((old&2)!==0)unwalkableCleared++;
   patchedPath[q]=next;localCells++;
  }else otherCells++;
 }
 assert.equal(localCells,232);assert.equal(unwalkableCleared,112);assert.equal(otherCells,717);
 for(let y=0;y<640;y++)for(let x=0;x<512;x++){
  const q=16+y*512+x;if(x>=88&&x<=103&&y>=508&&y<=539)assert.equal(patchedPath[q],newPath[q]);else assert.equal(patchedPath[q],oldPath[q]);
 }
 fs.writeFileSync(here('patched-war3map.wpm'),patchedPath);

 const oldDoo=fs.readFileSync(here('current-war3map.doo')),newDoo=fs.readFileSync(here('source-war3map.doo'));
 assert(oldDoo.subarray(0,12).equals(newDoo.subarray(0,12)));
 assert.equal(oldDoo.readInt32LE(12),4835);assert.equal(newDoo.readInt32LE(12),4795);
 assert(oldDoo.subarray(252750).equals(newDoo.subarray(250750)),'special doodads changed');
 fs.writeFileSync(here('patched-war3map.doo'),newDoo);
 const minimap=fs.readFileSync(here('source-war3mapMap.blp'));fs.writeFileSync(here('patched-war3mapMap.blp'),minimap);

 fs.copyFileSync(maps[0],here('candidate.w3x'));
 for(const entry of entries){
  run(w2l,['putfile',here('candidate.w3x'),entry,here('patched-'+entry),here('put-'+entry+'.log')]);
  run(w2l,['mpqget',here('candidate.w3x'),entry,here('readback-'+entry)]);
  assert(fs.readFileSync(here('readback-'+entry)).equals(fs.readFileSync(here('patched-'+entry))),`readback ${entry}`);
 }
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),maps[0],here('candidate.w3x')]);
 assert(/RESULT entries=304 .* added=0 removed=0/.test(diff));
 assert.deepEqual([...diff.matchAll(/^DIFF\s+(\S+)/gm)].map(m=>m[1]).sort(),['(attributes)',...entries].sort());
 const after=md5(here('candidate.w3x')),apply=process.argv.includes('--apply');
 if(apply)for(const p of maps){assert.equal(md5(p),before);fs.copyFileSync(here('candidate.w3x'),p);assert.equal(md5(p),after);}
 const report={before,after,sourceMd5,installed:apply,terrainVerticesChanged:vertices,terrainBytesChanged:terrainBytes,newRampVertices,localPathCellsCopied:localCells,unwalkableCellsMadeWalkable:unwalkableCleared,unrelatedPathDifferencesPreserved:otherCells,doodadsBefore:4835,doodadsAfter:4795,minimapCopied:true,specialDoodadsUnchanged:true,readback:true,diff,inGameTested:false};
 fs.writeFileSync(here('verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
