const fs=require('fs'),p=require('path'),cp=require('child_process'),assert=require('assert/strict')
const roles=require('./characters.json')
const root=p.resolve(__dirname,'../..')
const dir=p.join(__dirname,'fx_input'), out=p.join(__dirname,'特效素材','JPFX')
fs.mkdirSync(dir,{recursive:true})
fs.mkdirSync(out,{recursive:true})
const w2l=p.join(root,'工具/w3x2lni/w2l.exe')
const files=[]
for(const [idx,n,skill,,,,,,,,,paths] of roles){
 const game=idx===156?'永盛之宴2':'幻想风华录'
 const ref=p.join(root,'其他地图参考',game)
 const mpq=p.join(ref,fs.readdirSync(ref).find(x=>x.endsWith('.w3x')))
 function extract(path){
    const f=p.join(dir,game+path.replaceAll('\\','_'))
    if(!fs.existsSync(f))cp.execFileSync(w2l,['mpqget',mpq,path,f],{cwd:p.dirname(w2l)})
    return fs.readFileSync(f)
 }
 for(const path of paths) {
  const buf=extract(path)
  const model=p.win32.basename(path)
  const assets=[],seq=[]
  assert.equal(buf.subarray(0,4).toString(),'MDLX')
  let pos=4
  while(pos<buf.length){
   const type=buf.toString('ascii',pos,pos+4),size=buf.readUInt32LE(pos+4)
   pos+=8
   if(type==='SEQS')for(let i=pos;i<pos+size;i+=132)seq.push(buf.toString('ascii',i,buf.indexOf(0,i))+' '+(buf.readUInt32LE(i+84)-buf.readUInt32LE(i+80))+'ms')
   if(type==='TEXS'){
     assert.equal(size%268,0)
     for(let i=pos;i<pos+size;i+=268){
      const name=buf.toString('utf8',i+4,buf.indexOf(0,i+4))
      if(!name)continue
      const tex=extract(name)
      assert.match(tex.toString('ascii',0,4),/^BLP[12]$/)
      const dest=p.win32.basename(name).toLowerCase()
      assert(dest.endsWith('.blp'))
      const fp=p.join(out,dest)
      if(fs.existsSync(fp))assert(fs.readFileSync(fp).equals(tex),name)
      fs.writeFileSync(fp,tex)
      const newPath='JPFX\\'+dest
      assert(Buffer.byteLength(newPath)<260)
      buf.fill(0,i+4,i+264)
      buf.write(newPath,i+4)
      assets.push(dest)
     }
   }
   pos+=size
  }
  assert.equal(pos,buf.length)
  assert(seq.length>0)
  fs.writeFileSync(p.join(out,model),buf)
  files.push({idx,n,game,path,model,assets,seq})
  console.log(n,model,seq.join(','),assets.length)
 }
}
fs.writeFileSync(p.join(__dirname,'特效素材','资源清单.json'),JSON.stringify(files,null,2))
