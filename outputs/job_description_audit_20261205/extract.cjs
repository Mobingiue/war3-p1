const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../..');
const src=fs.readFileSync(path.join(root,'outputs/plesiosaur_longneck_zombie_20261205/patched.j'),'utf8');
const getFn=name=>{const p=src.indexOf('function '+name+' takes ');if(p<0)throw Error(name);const e=src.indexOf('endfunction',p);return {text:src.slice(p,e),line:src.slice(0,p).split('\n').length}};
const special=getFn('tkz_Special_Survivors'),preview=getFn('JPX_job_preview'),roll=getFn('JPX_roll_job');
const rx=/^if\(JPX_job_choice\[tkz_z15\]==(\d+)\)then/gm,marks=[...special.text.matchAll(rx)];
const blocks=new Map();for(let i=0;i<marks.length;i++)blocks.set(+marks[i][1],special.text.slice(marks[i].index,marks[i+1]?.index??special.text.length));
const pm=[...preview.text.matchAll(/^if\(choice==(\d+)\)then\s*return "([\s\S]*?)"\s*endif/gm)];
const pmap=new Map(pm.map(x=>[+x[1],x[2]]));
const clean=s=>s.replace(/\|c[0-9a-fA-F]{8}|\|r/g,'').replace(/\\n/g,' ').replace(/\s+/g,' ').trim();
const jobs=[];
for(let id=1;id<=155;id++){
 const body=blocks.get(id)||'';
 const desc=[...body.matchAll(/call tkz_save_your_job\(tkz_z15,"((?:\\.|[^"\\])*)"\)/g)].map(x=>clean(x[1]));
 const pv=clean(pmap.get(id)||'');
 const calls=[...body.matchAll(/^call ([^\r\n]+)/gm)].map(x=>x[1]).filter(x=>!x.startsWith('tkz_save_your_job')&&!x.startsWith('tkz_your_job'));
 const set=[...body.matchAll(/^set ([^\r\n]+)/gm)].map(x=>x[1]);
 const rand=new RegExp('return '+id+'\\s*\\n').test(roll.text);
 jobs.push({id,random:rand,preview:pv,descriptions:desc,body:body.trim(),calls,set,line:special.line+special.text.slice(0,special.text.indexOf(body)).split('\n').length-1,issues:[]});
}
fs.mkdirSync(__dirname,{recursive:true});fs.writeFileSync(path.join(__dirname,'jobs.json'),JSON.stringify(jobs,null,2));
console.log('count',jobs.length,'random',jobs.filter(x=>x.random).length,'missing description',jobs.filter(x=>!x.descriptions.length).map(x=>x.id),'missing preview',jobs.filter(x=>!x.preview).map(x=>x.id),'missing body',jobs.filter(x=>!x.body).map(x=>x.id));
for(const j of jobs)console.log([j.id,j.random?'R':'-',j.descriptions.length,j.calls.length,j.preview.slice(0,58)].join('\t'));
