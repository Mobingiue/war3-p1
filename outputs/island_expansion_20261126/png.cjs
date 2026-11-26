const fs=require('fs'),zlib=require('zlib');
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?(0xedb88320^(n>>>1)):(n>>>1);return n>>>0});
function crc(b){let c=0xffffffff;for(const x of b)c=table[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function chunk(id,b){const n=Buffer.alloc(4),c=Buffer.from(id);n.writeUInt32BE(b.length);const h=Buffer.alloc(4);h.writeUInt32BE(crc(Buffer.concat([c,b])));return Buffer.concat([n,c,b,h])}
function save(file,w,h,pixels){const hdr=Buffer.alloc(13);hdr.writeUInt32BE(w);hdr.writeUInt32BE(h,4);hdr[8]=8;hdr[9]=2;const raw=Buffer.alloc(h*(1+w*3));for(let y=0;y<h;y++){raw[y*(1+w*3)]=0;pixels.copy(raw,y*(1+w*3)+1,y*w*3,(y+1)*w*3)}fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))}
module.exports={save};
