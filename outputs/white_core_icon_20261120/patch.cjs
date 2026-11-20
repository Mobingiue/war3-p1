const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const obj=require(path.join(root,'D98T6_侏罗纪公园T6/02_临时/patch/objtool.js'));
const map=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock'),w2l=path.join(root,'工具/w3x2lni/w2l.exe');
const hash=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run=(tool,args)=>cp.execFileSync(tool,args,{cwd:path.dirname(w2l),encoding:'utf8'});
const supplied='C:/Users/Mobingiue/Desktop/q 白核心 Tex(Tex)_爱给网_aigei_com.tga';
const input=fs.readFileSync(supplied);assert.equal(input[1],0);assert.equal(input[2],10);assert.equal(input[16],24);assert.equal(input.readUInt16LE(12),64);assert.equal(input.readUInt16LE(14),64);
fs.writeFileSync(local('supplied.tga'),input);
let cursor=18+input[0],pixels=[];
while(pixels.length<4096){const packet=input[cursor++],count=(packet&127)+1;if(packet&128){const color=[...input.subarray(cursor,cursor+3)];cursor+=3;for(let k=0;k<count;k++)pixels.push(color);}else for(let k=0;k<count;k++){pixels.push([...input.subarray(cursor,cursor+3)]);cursor+=3;}}
assert.equal(pixels.length,4096);assert(cursor<=input.length);
// Preserve source orientation and every RGB pixel when decompressing the supplied TGA.
const normal=Buffer.alloc(18+4096*4);normal[2]=2;normal.writeUInt16LE(64,12);normal.writeUInt16LE(64,14);normal[16]=32;normal[17]=(input[17]&48)|8;
pixels.forEach((rgb,i)=>{normal.set(rgb,18+i*4);normal[18+i*4+3]=255;});
const disabled=Buffer.from(normal);for(let i=18;i<disabled.length;i+=4)for(let c=0;c<3;c++)disabled[i+c]=Math.floor(disabled[i+c]*0.35);
fs.writeFileSync(local('BTNWhiteCore.tga'),normal);fs.writeFileSync(local('DISBTNWhiteCore.tga'),disabled);
// BMP preview, normalized bottom-up for System.Drawing.
const bmp=Buffer.alloc(54+64*64*4);bmp.write('BM');bmp.writeUInt32LE(bmp.length,2);bmp.writeUInt32LE(54,10);bmp.writeUInt32LE(40,14);bmp.writeInt32LE(64,18);bmp.writeInt32LE(64,22);bmp.writeUInt16LE(1,26);bmp.writeUInt16LE(32,28);
for(let y=0;y<64;y++)for(let x=0;x<64;x++){const sy=input[17]&32?63-y:y,sx=input[17]&16?63-x:x;normal.copy(bmp,54+(y*64+x)*4,18+(sy*64+sx)*4,22+(sy*64+sx)*4);}
fs.writeFileSync(local('preview.bmp'),bmp);
const icon='ReplaceableTextures\\CommandButtons\\BTNWhiteCore.tga';
const files=[['war3map.w3t','patched.w3t'],[icon,'BTNWhiteCore.tga'],['ReplaceableTextures\\CommandButtonsDisabled\\DISBTNWhiteCore.tga','DISBTNWhiteCore.tga']];
fs.mkdirSync(lock);
try{
 const before=hash(map);assert.equal(before,'64f3937340d3c4606b435677d0ae78e6');assert.equal(hash(release),before);
 run(w2l,['mpqget',map,'war3map.w3t',local('current.w3t')]);
 const loaded=obj.load(local('current.w3t'),0);assert(loaded.exact);
 const core=loaded.model.custom.find(x=>x.newId==='I0ZK');assert(core);
 const field=core.mods.find(x=>x.id==='iico');assert.equal(field.value,'war3mapImported\\BTNzhikong.blp');field.value=icon;
 fs.writeFileSync(local('patched.w3t'),obj.serialize(loaded.model));assert(obj.load(local('patched.w3t'),0).exact);
 fs.copyFileSync(map,local('candidate.w3x'));
 for(const [entry,src]of files){run(w2l,['putfile',local('candidate.w3x'),entry,local(src),local(src+'.log')]);run(w2l,['mpqget',local('candidate.w3x'),entry,local(src+'.readback')]);assert.equal(hash(local(src)),hash(local(src+'.readback')));}
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);console.log(diff);
 assert(/RESULT .* added=2 removed=0/.test(diff));
 for(const line of diff.split(/\r?\n/)){const m=line.match(/^(DIFF|ADDED)\s+(\S+)/);if(m)assert((m[1]==='ADDED'?files.slice(1).map(x=>x[0]):['war3map.w3t','(attributes)','(listfile)']).includes(m[2]),line);}
 assert.equal(hash(map),before);assert.equal(hash(release),before);fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(hash(map),hash(release));
 const report={before,after:hash(map),item:'I0ZK',icon,sourceMD5:hash(supplied),sourcePixelsPreserved:true,archiveDiff:diff,inGameTested:false};fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(report);
}finally{fs.rmdirSync(lock);}
