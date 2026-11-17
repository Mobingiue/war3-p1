const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const root=path.resolve(__dirname,'../..'),out=__dirname;
const cutoff=Date.now()-5*86400000;
const rel=p=>path.relative(root,p).split(path.sep).join('/');
const tracked=new Set(cp.execFileSync('git',['-c','core.quotepath=false','ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean));
const files=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
 if(e.isSymbolicLink()||e.name==='.git'||e.name==='node_modules')continue;
 const p=path.join(dir,e.name);
 if(e.isDirectory())walk(p);else if(e.isFile()){const s=fs.statSync(p);files.push({path:rel(p),bytes:s.size,mtimeMs:s.mtimeMs,birthtimeMs:s.birthtimeMs});}
}}
walk(root);
const tempPrefix='D98T6_侏罗纪公园T6/02_临时/';
const protectedName=/(?:^|[\/_\-.])(?:ref\d*|reference|samples?|donor|orig(?:inal)?\w*|base\w*|backup\w*|common|blizzard)(?:$|[\/_\-.])|八灾|参考|原图|巨兽|苍月|qcloud|port_assets|lni_t6|lni_latest/i;
const dataExt=/\.(?:j|w3u|w3t|w3a|w3b|w3d|w3h|w3q|w3i|w3e|w3r|w3c|w3s|wpm|wts|wtg|wct|doo|shd|mmp|imp|bmp|png)$/i;
function safeCandidate(f){return f.path.startsWith(tempPrefix)&&Math.max(f.mtimeMs,f.birthtimeMs)<cutoff&&!tracked.has(f.path)&&!protectedName.test(f.path.slice(tempPrefix.length));}
const candidate=f=>safeCandidate(f)&&dataExt.test(f.path)&&(!f.path.endsWith('.j')||f.bytes>200000);
const sizes=new Set(files.filter(candidate).map(f=>f.bytes));
const groups=new Map();
for(const f of files){
 if(!dataExt.test(f.path)||!sizes.has(f.bytes))continue;
 f.sha256=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f.path))).digest('hex');
 const key=f.bytes+':'+f.sha256;
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f);
}
const deletion=[];
for(const group of groups.values()){
 if(group.length<2)continue;
 group.sort((a,b)=>Number(candidate(a))-Number(candidate(b))||b.mtimeMs-a.mtimeMs||a.path.localeCompare(b.path));
 const keep=group[0];
 for(const f of group.slice(1))if(candidate(f))deletion.push({...f,reason:'old_exact_duplicate',retainedCopy:keep.path});
}
for(const f of files)if(safeCandidate(f)&&/\.log$/i.test(f.path))deletion.push({...f,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f.path))).digest('hex'),reason:'old_log'});
const deleting=new Set(deletion.map(f=>f.path));
for(const f of deletion)if(f.retainedCopy&&deleting.has(f.retainedCopy))throw Error('Keeper also selected');
const protectedFiles=files.filter(f=>/\.(w3x|w3m|rar|zip|7z)$/i.test(f.path)||tracked.has(f.path)||protectedName.test(f.path));
for(const f of protectedFiles){if(deleting.has(f.path))throw Error('Protected file selected: '+f.path);}
const checks=files.filter(f=>/\.(w3x|w3m)$/i.test(f.path)||/^(D99A3_|地图解码\/|巨兽\/|苍月之下\/|卡式南方巨兽\/)/.test(f.path));
for(const f of checks)f.sha256=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f.path))).digest('hex');
const plan={root,cutoff:new Date(cutoff).toISOString(),rule:'Both creation and last modification older than 5 days; exact duplicate generated data or .log only; all maps, code, documents, tracked files and reference paths retained.',files:deletion,protectedChecks:checks};
fs.writeFileSync(path.join(out,'plan.json'),JSON.stringify(plan,null,2));
const byDir={};for(const f of deletion){const k=f.path.slice(tempPrefix.length).split('/')[0];byDir[k]??={count:0,bytes:0};byDir[k].count++;byDir[k].bytes+=f.bytes;}
const summary={cutoff:plan.cutoff,deleteCount:deletion.length,deleteBytes:deletion.reduce((a,f)=>a+f.bytes,0),mapAndReferenceChecks:checks.length,topDirectories:Object.entries(byDir).sort((a,b)=>b[1].bytes-a[1].bytes).slice(0,15),examples:deletion.filter(f=>f.bytes>2000000).slice(0,8).map(f=>({remove:f.path,retain:f.retainedCopy}))};
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
