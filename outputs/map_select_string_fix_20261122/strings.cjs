const assert=require('assert/strict');
// Lex JASS comments, rawcodes and strings separately: comments can contain quotes.
function scan(s){
 const out=[];let line=1;
 for(let i=0;i<s.length;){
  if(s[i]==='\n'){line++;i++;continue;}
  if(s.slice(i,i+2)==='//'){const k=s.indexOf('\n',i);i=k<0?s.length:k;continue;}
  if(s[i]==="'"){const k=s.indexOf("'",i+1);assert(k>=0,'Unclosed rawcode');i=k+1;continue;}
  if(s[i]!=='"'){i++;continue;}
  const start=i++,at=line;let closed=false;
  while(i<s.length){
   if(s[i]==='\\'){assert(i+1<s.length);i+=2;continue;}
   if(s[i]==='\n')line++;
   if(s[i++]==='"'){closed=true;break;}
  }
  assert(closed,'Unclosed string');const body=s.slice(start+1,i-1);
  out.push({start,end:i,line:at,body,bytes:Buffer.byteLength(body,'utf8')});
 }
 return out;
}
function split(body,max=600){
 const atoms=[];for(let i=0;i<body.length;){if(body[i]==='\\'){atoms.push(body.slice(i,i+2));i+=2;}else{const c=String.fromCodePoint(body.codePointAt(i));atoms.push(c);i+=c.length;}}
 const parts=[];let part='',size=0;
 for(const atom of atoms){const n=Buffer.byteLength(atom);assert(n<=max);if(size+n>max){parts.push(part);part='';size=0;}part+=atom;size+=n;}
 if(part||!parts.length)parts.push(part);
 assert.equal(parts.join(''),body);return parts;
}
module.exports={scan,split};
