const assert=require('assert/strict'),content=require('./content.json');
module.exports=function(s){
 const seen=new Set(),lit='"(?:\\\\[\\s\\S]|[^"\\\\])*"';
 const re=new RegExp('(call CreateQuestBJ\\([^,]+,)('+lit+'),('+lit+'),('+lit+')\\)','g');
 const quote=t=>'"'+t.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\r/g,'').replace(/\n/g,'\\n')+'"';
 s=s.replace(re,(all,prefix,title,desc,icon)=>{
  const key=title.slice(1,-1),entry=content[key];if(!entry)return all;
  assert(!seen.has(key));seen.add(key);return prefix+quote(entry.title)+','+quote(entry.description)+','+icon+')';
 });
 assert.deepEqual([...seen].sort(),Object.keys(content).sort());return s;
};
