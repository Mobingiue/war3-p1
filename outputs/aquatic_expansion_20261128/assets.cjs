const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),w=path.join(root,'工具/w3x2lni/w2l.exe');
const map=JSON.parse(fs.readFileSync(f('baseline.json'))).maps[0],ref=path.join(root,'其他地图参考/巨兽/BF4510176B056D7AE1B628BDAE6A200D.w3x');
const get=(mpq,entry,out)=>cp.execFileSync(w,['mpqget',mpq,entry,out],{cwd:path.dirname(w)});
fs.mkdirSync(f('assets'),{recursive:true});
const imports=[];
function pull(mpq,entry){const out=f('assets/'+entry.replaceAll('\\','__'));get(mpq,entry,out);assert(fs.existsSync(out),entry);imports.push({entry,file:out});return fs.readFileSync(out);}
function chunks(b){assert.equal(b.toString('ascii',0,4),'MDLX');const a=[];let p=4;while(p<b.length){const tag=b.toString('ascii',p,p+4),size=b.readUInt32LE(p+4);assert(p+8+size<=b.length);a.push({tag,start:p+8,size});p+=8+size;}assert.equal(p,b.length);return a;}
function textures(b){const t=chunks(b).find(c=>c.tag==='TEXS');if(!t)return [];const a=[];assert.equal(t.size%268,0);for(let p=t.start;p<t.start+t.size;p+=268){const end=b.indexOf(0,p+4);const name=b.toString('utf8',p+4,Math.min(end,p+264));if(name)a.push(name);}return a;}
for(const name of ['models\\green_SJL.mdx','models\\grey_SJL.mdx']){const b=pull(ref,name);for(const t of textures(b))pull(ref,t);console.log(name,chunks(b),textures(b));}
for(const name of ['icons\\d_sjl.blp','icons\\d_sjl2.blp'])pull(ref,name);
const b=pull(map,'BaWangLong.mdx');const list=fs.readFileSync(f('current_(listfile)'),'utf8').toLowerCase().split(/\r?\n/);
console.log('INDOMINUS',chunks(b),textures(b).map(t=>({path:t,listed:list.includes(t.toLowerCase())})));
for(const t of textures(b)){try{pull(map,t);}catch(e){console.log('MISSING',t);}}
const longModel=fs.readFileSync(path.join(root,'模型和特效/食草长颈龙-恐龙/Diplodocus.mdx'));console.log('DIPLODOCUS',chunks(longModel),textures(longModel));
fs.writeFileSync(f('asset_index.json'),JSON.stringify(imports,null,2));
module.exports={chunks,textures};
