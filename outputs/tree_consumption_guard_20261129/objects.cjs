const assert=require('assert/strict');
// Warcraft object strings are kept as bytes; edited fields use ASCII WTS refs.
function parse(buf,levelBytes){
  let pos=0;
  const int=()=>{const v=buf.readInt32LE(pos);pos+=4;return v;};
  const id=()=>{const v=buf.toString('latin1',pos,pos+4);pos+=4;return v;};
  const model={version:int(),original:[],custom:[],levelBytes};
  for(const key of ['original','custom']){
    const count=int();
    for(let i=0;i<count;i++){
      const oldId=id(),newId=id(),n=int(),mods=[];
      for(let j=0;j<n;j++){
        const field=id(),type=int();
        const levelRaw=buf.subarray(pos,pos+levelBytes);
        const level=levelBytes?buf.readInt32LE(pos):0;
        pos+=levelBytes;
        let value;
        if(type===3){const end=buf.indexOf(0,pos);assert(end>=pos);value=buf.toString('latin1',pos,end);pos=end+1;}
        else if(type===0)value=int();
        else {assert(type===1||type===2);value=buf.readFloatLE(pos);pos+=4;}
        mods.push({id:field,type,level,levelRaw,value,end:int()});
      }
      model[key].push({oldId,newId,mods});
    }
  }
  assert.equal(pos,buf.length);return model;
}
function serialize(model){
  const int=v=>{const b=Buffer.alloc(4);b.writeInt32LE(v);return b;};
  const parts=[int(model.version)];
  for(const key of ['original','custom']){
    parts.push(int(model[key].length));
    for(const row of model[key]){
      parts.push(Buffer.from(row.oldId,'latin1'),Buffer.from(row.newId,'latin1'),int(row.mods.length));
      for(const m of row.mods){
        parts.push(Buffer.from(m.id,'latin1'),int(m.type),m.levelRaw);
        if(m.type===3)parts.push(Buffer.from(m.value+'\0','latin1'));
        else if(m.type===0)parts.push(int(m.value));
        else {const b=Buffer.alloc(4);b.writeFloatLE(m.value);parts.push(b);}
        parts.push(int(m.end));
      }
    }
  }
  return Buffer.concat(parts);
}
module.exports={parse,serialize};
