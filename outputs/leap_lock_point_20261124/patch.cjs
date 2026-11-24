const fs=require('fs');
const path=require('path');
const cp=require('child_process');
const crypto=require('crypto');
const assert=require('assert');
const root=path.resolve(__dirname,'../..');
const dir=__dirname;
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const local=n=>path.join(dir,n);
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);
assert.equal(before,sha(release),'working and release maps differ');
run(w2l,['mpqget',map,'war3map.j',local('current.j')],path.dirname(w2l));
run(w2l,['mpqget',map,'scripts\\blizzard.j',local('blizzard.j')],path.dirname(w2l));
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
const section=(start,end)=>{
 const a=source.indexOf(start),b=source.indexOf(end,a);
 assert(a>=0&&b>a,`section ${start}`);
 return {a,b,text:source.slice(a,b)};
};
const replaceOnce=(text,oldValue,newValue)=>{
 assert(text.includes(oldValue),`missing ${oldValue.slice(0,70)}`);
 assert.equal(text.split(oldValue).length,2,'duplicate anchor');
 return text.replace(oldValue,newValue);
};
let tick=section('function JPX_LeapTick takes nothing returns nothing','function JPX_LeapDamaged takes nothing returns nothing');
let t=tick.text;
t=replaceOnce(t,'    local unit target=LoadUnitHandle(JPX_NewHash,id,2)\n','');
t=replaceOnce(t,'    local rect r=GetPlayableMapRect()\n','');
t=replaceOnce(t,'        set target=null\n','');
t=replaceOnce(t,`    if target!=null and GetUnitTypeId(target)!=0 then
        set x=GetUnitX(target)
        set y=GetUnitY(target)
        call SaveReal(JPX_NewHash,id,5,x)
        call SaveReal(JPX_NewHash,id,6,y)
    else
        set x=LoadReal(JPX_NewHash,id,5)
        set y=LoadReal(JPX_NewHash,id,6)
    endif
    if x<GetRectMinX(r)+256.0 then
        set x=GetRectMinX(r)+256.0
    elseif x>GetRectMaxX(r)-256.0 then
        set x=GetRectMaxX(r)-256.0
    endif
    if y<GetRectMinY(r)+256.0 then
        set y=GetRectMinY(r)+256.0
    elseif y>GetRectMaxY(r)-256.0 then
        set y=GetRectMaxY(r)-256.0
    endif
    if tick<=10 then
        call SetUnitX(marker,x)
        call SetUnitY(marker,y)
    endif
`,`    set x=LoadReal(JPX_NewHash,id,5)
    set y=LoadReal(JPX_NewHash,id,6)
`);
t=replaceOnce(t,'    set target=null\n','');
assert(!t.includes('GetUnitX(target)')&&!t.includes('GetUnitY(target)'));
source=source.slice(0,tick.a)+t+source.slice(tick.b);
let damaged=section('function JPX_LeapDamaged takes nothing returns nothing','function JPX_NewSkillTick takes real now returns nothing');
let d=damaged.text;
d=replaceOnce(d,'    local integer tid\n','    local integer tid\n    local real x\n    local real y\n    local rect r=GetPlayableMapRect()\n');
d=replaceOnce(d,`    call SaveBoolean(JPX_NewHash,4,id,true)
    set marker=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),'o3LP',GetUnitX(source),GetUnitY(source),0.0)
`,`    call SaveBoolean(JPX_NewHash,4,id,true)
    set x=GetUnitX(source)
    set y=GetUnitY(source)
    if x<GetRectMinX(r)+256.0 then
        set x=GetRectMinX(r)+256.0
    elseif x>GetRectMaxX(r)-256.0 then
        set x=GetRectMaxX(r)-256.0
    endif
    if y<GetRectMinY(r)+256.0 then
        set y=GetRectMinY(r)+256.0
    elseif y>GetRectMaxY(r)-256.0 then
        set y=GetRectMaxY(r)-256.0
    endif
    set marker=CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE),'o3LP',x,y,0.0)
`);
d=replaceOnce(d,'    call SaveUnitHandle(JPX_NewHash,tid,2,source)\n','');
d=replaceOnce(d,'    call SaveReal(JPX_NewHash,tid,5,GetUnitX(source))\n    call SaveReal(JPX_NewHash,tid,6,GetUnitY(source))\n','    call SaveReal(JPX_NewHash,tid,5,x)\n    call SaveReal(JPX_NewHash,tid,6,y)\n');
d=replaceOnce(d,'    set tm=null\nendfunction\n','    set tm=null\n    set r=null\nendfunction\n');
assert(d.includes("'o3LP',x,y")&&d.includes('SaveReal(JPX_NewHash,tid,5,x)'));
source=source.slice(0,damaged.a)+d+source.slice(damaged.b);
fs.writeFileSync(local('patched.j'),source);
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')],root);
assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')],root);
assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(map,local('candidate.w3x'));
run(w2l,['putfile',local('candidate.w3x'),'war3map.j',local('patched.j'),local('put.log')],path.dirname(w2l));
run(w2l,['mpqget',local('candidate.w3x'),'war3map.j',local('readback.j')],path.dirname(w2l));
assert.equal(sha(local('patched.j')),sha(local('readback.j')));
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,local('candidate.w3x')],root);
assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){
 const entry=line.match(/^DIFF\s+(\S+)/)?.[1];
 if(entry)assert(['war3map.j','(attributes)'].includes(entry),line);
}
const after=sha(local('candidate.w3x'));
if(process.argv.includes('--apply')){
 assert.equal(before,sha(map));
 assert.equal(before,sha(release));
 fs.copyFileSync(local('candidate.w3x'),map);
 fs.copyFileSync(local('candidate.w3x'),release);
 assert.equal(after,sha(map));
 assert.equal(after,sha(release));
}
const report={before,after,applied:process.argv.includes('--apply'),units:['oJZ5','oJZe'],targeting:'snapshot at leap marker creation',markerAndLandingUseSavedPoint:true,syntax:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};
fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
