const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert');
const root=path.resolve(__dirname,'../..');
const dir=__dirname;
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const checker=path.join(root,'地图解码','scripts','check_jass_jpx.lua');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const candidate=path.join(dir,'candidate.w3x');
const local=n=>path.join(dir,n);
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);
assert.equal(before,sha(release));
const check=run(lua,[checker,local('patched.j'),local('blizzard.j')],root);
assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')],root);
assert(pjass.includes('Parse successful:'),pjass);
const training=run(process.execPath,[local('verify_training.cjs')],root);
assert(training.includes('TRAINING_OK'),training);
fs.copyFileSync(map,candidate);
const entries=[
 ['war3map.j','patched.j'],['war3map.w3a','patched.w3a'],['war3map.w3t','patched.w3t'],
 ['ReplaceableTextures\\CommandButtons\\BTNSaitamaTraining.tga','BTNSaitamaTraining.tga'],
 ['ReplaceableTextures\\CommandButtonsDisabled\\DISBTNSaitamaTraining.tga','DISBTNSaitamaTraining.tga'],
 ['ReplaceableTextures\\CommandButtons\\BTNBrand.tga','BTNBrand.tga'],
 ['ReplaceableTextures\\CommandButtonsDisabled\\DISBTNBrand.tga','DISBTNBrand.tga'],
 ['ReplaceableTextures\\CommandButtons\\BTNGiantSlayer.tga','BTNGiantSlayer.tga'],
 ['ReplaceableTextures\\CommandButtonsDisabled\\DISBTNGiantSlayer.tga','DISBTNGiantSlayer.tga']
];
for(const [entry,name] of entries){
  run(w2l,['putfile',candidate,entry,local(name),local('put_'+name+'.log')],path.dirname(w2l));
  run(w2l,['mpqget',candidate,entry,local('readback_'+name)],path.dirname(w2l));
  assert.equal(sha(local(name)),sha(local('readback_'+name)),entry);
}
const compareLua=path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua');
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const diff=run(gameLua,[compareLua,map,candidate],root);
assert(/RESULT .* removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){
  const entry=line.match(/^DIFF\s+(\S+)/)?.[1];
  if(entry)assert(['war3map.j','war3map.w3a','war3map.w3t','(attributes)','(listfile)'].includes(entry),line);
}
const after=sha(candidate);
const installed=process.argv.includes('--apply');
if(installed){
  assert.equal(before,sha(map));
  assert.equal(before,sha(release));
  fs.copyFileSync(candidate,map);
  fs.copyFileSync(candidate,release);
  assert.equal(after,sha(map));
  assert.equal(after,sha(release));
}
const report={inputSha256:before,outputSha256:after,installed,jobCount:9,syntax:check.trim(),pjass:pjass.trim(),training:training.trim(),archiveDiff:diff.trim(),readbackEntries:entries.map(x=>x[0]),inGameTested:false};
fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
