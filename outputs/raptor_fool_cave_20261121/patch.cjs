const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6/01_工作图/JPT6.w3x'),release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具/w3x2lni/w2l.exe'),lock=path.join(root,'D98T6_侏罗纪公园T6/02_临时/.map_lock');
const obj=require(path.join(root,'D98T6_侏罗纪公园T6/02_临时/patch/objtool.js'));
const md5=p=>crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
const run=(p,a)=>cp.execFileSync(p,a,{cwd:path.dirname(w2l),encoding:'utf8'});
const apply=process.argv.includes('--apply');
fs.mkdirSync(lock);
try {
 const before=md5(map);assert.equal(before,'97077b12ebca9ef56e16a099a192b3ab');assert.equal(md5(release),before);
 for(const [entry,file]of [['war3map.j','current.j'],['war3map.w3u','current.w3u'],['scripts\\blizzard.j','blizzard.j']])run(w2l,['mpqget',map,entry,local(file)]);
 const original=fs.readFileSync(local('current.j'),'utf8');assert(!original.includes("'oC35'"));
 const anchor="call tkz_CreateNUnitsAtLoc(1,'o035',Player(7),JPX_PathableLocAt(GetRectCenter(gg_rct_tankK)),bj_UNIT_FACING)";
 assert.equal(original.split(anchor).length,2);
 const marker='function Trig_DialogDetect1_Actions takes nothing returns nothing';assert.equal(original.split(marker).length,2);
 const helper=[
 'function tkz_spawn_opening_cave_fool takes nothing returns nothing',
 '// Broken-bridge island cave: 256 units south of gg_dest_ZTd6_3873. Bypass wild spawn validation.',
 "local unit u=CreateUnit(Player(7),'oC35',-6400.00,-9216.00,bj_UNIT_FACING)",
 'call SetUnitPathing(u,false)',
 'call SetUnitFlyHeight(u,0.00,0.00)',
 'set u=null',
 'endfunction',''].join('\n');
 let patched=original.replace(marker,helper+marker).replace(anchor,'call tkz_spawn_opening_cave_fool()');
 const tid='function JPX_TID takes integer id returns integer\n    local integer b';assert(patched.includes(tid));
 patched=patched.replace(tid,tid+"\n    if id=='oC35' then\n        return 'o035'\n    endif");
 fs.writeFileSync(local('opening_cave_fool.j'),helper);
 fs.writeFileSync(local('patched.j'),patched);
 const u=obj.load(local('current.w3u'),0);assert(u.exact);
 const src=u.model.custom.find(x=>x.newId==='o035');assert(src);
 assert(![...u.model.original,...u.model.custom].some(x=>x.newId==='oC35'||x.oldId==='oC35'));
 const clone={oldId:src.oldId,newId:'oC35',mods:src.mods.map(m=>({...m}))};
 for(const [id,type,value]of [['umvt',3,'fly'],['umvh',2,0],['umvf',2,0]]){let m=clone.mods.find(m=>m.id===id);if(m){m.type=type;m.value=value;}else clone.mods.push({id,type,level:0,levelRaw:null,value});}
 u.model.custom.push(clone);fs.writeFileSync(local('patched.w3u'),obj.serialize(u.model));
 const checked=obj.load(local('patched.w3u'),0);assert(checked.exact);
 const baseline=obj.load(local('current.w3u'),0).model;
 assert.deepEqual(checked.model.original,baseline.original);assert.deepEqual(checked.model.custom.slice(0,-1),baseline.custom);
 for(const m of src.mods)if(!['umvt','umvh','umvf'].includes(m.id))assert.deepEqual(clone.mods.find(x=>x.id===m.id),m);
 const funcs=s=>new Map([...s.matchAll(/^function (\w+) takes[\s\S]*?^endfunction/gm)].map(m=>[m[1],m[0]]));
 const af=funcs(patched),bf=funcs(original);for(const [n,t]of bf)if(!['JPX_TID','Trig_DialogDetect1_Actions'].includes(n))assert.equal(af.get(n),t,n);
 const syntax=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);console.log(syntax);assert(syntax.includes('RESULT errors=0'));
 const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
 const pjass=run(compiler+'/pjass/pjass-classic.exe',[compiler+'/jass/24/common.j',local('blizzard.j'),local('patched.j')]);console.log(pjass);
 fs.copyFileSync(map,local('candidate.w3x'));
 for(const [entry,file]of [['war3map.j','patched.j'],['war3map.w3u','patched.w3u']]){run(w2l,['putfile',local('candidate.w3x'),entry,local(file),local(file+'.put.log')]);run(w2l,['mpqget',local('candidate.w3x'),entry,local('readback.'+file)]);assert.equal(md5(local(file)),md5(local('readback.'+file)));}
 const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/computer_breeding_20261120/compare_maps.lua'),map,local('candidate.w3x')]);console.log(diff);assert(/RESULT .* added=0 removed=0/.test(diff));
 const entries=[];for(const l of diff.split(/\r?\n/)){const m=l.match(/^DIFF\s+(\S+)/);if(m){entries.push(m[1]);assert(['war3map.j','war3map.w3u','(attributes)'].includes(m[1]),l);}}
 assert(entries.includes('war3map.j')&&entries.includes('war3map.w3u'));
 assert.equal(md5(map),before);assert.equal(md5(release),before);
 const report={before,after:md5(local('candidate.w3x')),installed:apply,unit:'oC35',baseUnit:'o035',spawn:{region:'gg_rct_AAA',landmark:'gg_dest_ZTd6_3873',x:-6400,y:-9216,mode:'nightmare',ignoresWildSpawnCap:true,ignoresSpawnRegionAndPathingValidation:true},movement:{type:'fly',height:0,pathing:false,targetClassificationPreserved:true},originalUnitsUnchanged:true,existingFunctionsChanged:['JPX_TID','Trig_DialogDetect1_Actions'],syntax,pjass,archiveDiff:diff,inGameTested:false};
 if(apply){fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(md5(map),report.after);assert.equal(md5(release),report.after);}
 fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{fs.rmdirSync(lock);}
