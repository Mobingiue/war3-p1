const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n);
const report=JSON.parse(fs.readFileSync(f('verification.json'),'utf8'));
assert(report.passed);
const maps=[path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),path.join(root,'侏罗纪公园-始祖复苏.w3x')];
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const candidate=fs.readFileSync(f('candidate.w3x'));
assert.equal(hash(candidate),report.after);
const old=maps.map(p=>fs.readFileSync(p));
old.forEach(b=>assert.equal(hash(b),report.before));
const written=[];
try {
  for(const [index,p] of maps.entries()){
    assert.equal(hash(fs.readFileSync(p)),report.before);
    written.push(index);
    fs.writeFileSync(p,candidate);
    assert.equal(hash(fs.readFileSync(p)),report.after);
  }
} catch(error) {
  for(const index of written)fs.writeFileSync(maps[index],old[index]);
  throw error;
}
fs.writeFileSync(f('deployment.json'),JSON.stringify({maps,before:report.before,after:report.after,workspaceOnly:true},null,2)+'\n');
console.log('Deployed both workspace maps: '+report.after);
