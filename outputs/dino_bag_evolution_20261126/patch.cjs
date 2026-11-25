const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert');
const root=path.resolve(__dirname,'../..'),local=n=>path.join(__dirname,n);
const map=path.join(root,'D98T6_侏罗纪公园T6','01_工作图','JPT6.w3x');
const release=path.join(root,'侏罗纪公园-始祖复苏.w3x');
const w2l=path.join(root,'工具','w3x2lni','w2l.exe');
const lua=path.join(root,'工具','w3x2lni','bin','w3x2lni-lua.exe');
const compiler='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/compiler';
const gameLua='C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});
const before=sha(map);assert.equal(before,sha(release),'map copies differ');
run(w2l,['mpqget',map,'war3map.j',local('current.j')],path.dirname(w2l));
run(w2l,['mpqget',map,'scripts\\blizzard.j',local('blizzard.j')],path.dirname(w2l));
let source=fs.readFileSync(local('current.j'),'utf8').replace(/\r?\n/g,'\n');
function once(a,b){assert.equal(source.split(a).length-1,1,`expected once: ${a}`);source=source.replace(a,b)}
const helper=`// Carry the backpack bonus across special evolution branches exactly once.
// The selected variant already contains its inventory slots; they are not native slots.
function JPX_BagSpecialEvoRecord takes unit evolved,integer baseId,integer chosenId,integer nativeTier,integer added returns nothing
    if(chosenId!=baseId)then
        if(added<2)then
            set added=added+1
        endif
    else
        set nativeTier=JPX_DinoBagTier(evolved)
        set added=0
    endif
    call JPX_BagTierSet(evolved,nativeTier,added)
endfunction

`;
once('function JPX_BagTierClear takes unit u returns nothing',helper+'function JPX_BagTierClear takes unit u returns nothing');
const mutantStart=source.indexOf('function tkz_raptor_mutant takes');
const mutantEnd=source.indexOf('\nendfunction',mutantStart)+'\nendfunction'.length;
assert(mutantStart>=0&&mutantEnd>mutantStart);
let mutant=source.slice(mutantStart,mutantEnd);
mutant=mutant.replace('local integer tkz_badd=0','local integer tkz_bnative=0\nlocal integer tkz_badd=0');
mutant=mutant.replace('set tkz_badd=JPX_BagRecAdded(tkz_u)','set tkz_bnative=JPX_BagRecNative(tkz_u)\nset tkz_badd=JPX_BagRecAdded(tkz_u)');
mutant=mutant.replace(/if\(tkz_bnid!=tkz_upid\)then\nif\(tkz_badd<2\)then\nset tkz_badd=tkz_badd\+1\nendif\nendif\n/,'');
mutant=mutant.replace('call JPX_BagTierSet(tkz_grow_last,JPX_DinoBagTier(tkz_grow_last),tkz_badd)','call JPX_BagSpecialEvoRecord(tkz_grow_last,tkz_upid,tkz_bnid,tkz_bnative,tkz_badd)');
assert(mutant.includes('call JPX_BagSpecialEvoRecord')&&!mutant.includes('call JPX_BagTierSet'));
source=source.slice(0,mutantStart)+mutant+source.slice(mutantEnd);
const meatStart=source.indexOf('function tkz_EatMeatGrow takes');
const meatEnd=source.indexOf('\nendfunction',meatStart)+'\nendfunction'.length;
assert(meatStart>=0&&meatEnd>meatStart);
let meat=source.slice(meatStart,meatEnd);
meat=meat.replace('local integer tkz_badd=0','local integer tkz_bnative=0\nlocal integer tkz_badd=0');
const branches=['o01Z','o03B','o020'];
for(const id of branches){
 const old=`set tkz_badd=JPX_BagRecAdded(tkz_u)\nset tkz_bnid=JPX_BagEvoId(tkz_u,'${id}')`;
 const next=`set tkz_bnative=JPX_BagRecNative(tkz_u)\n${old}`;
 assert.equal(meat.split(old).length-1,1,id);
 meat=meat.replace(old,next);
 const oldSet='call JPX_BagTierSet(tkz_grow_last,JPX_DinoBagTier(tkz_grow_last),tkz_badd)';
 assert(meat.includes(oldSet),id);
 meat=meat.replace(oldSet,`call JPX_BagSpecialEvoRecord(tkz_grow_last,'${id}',tkz_bnid,tkz_bnative,tkz_badd)`);
}
assert.equal((meat.match(/JPX_BagSpecialEvoRecord/g)||[]).length,3);
source=source.slice(0,meatStart)+meat+source.slice(meatEnd);
assert.equal((source.match(/JPX_BagSpecialEvoRecord\(tkz_grow_last/g)||[]).length,4);
assert.equal((source.match(/JPX_BagTierSet\(tkz_grow_last,JPX_DinoBagTier\(tkz_grow_last\),tkz_badd\)/g)||[]).length,0);
fs.writeFileSync(local('patched.j'),source);
const check=run(lua,[path.join(root,'地图解码','scripts','check_jass_jpx.lua'),local('patched.j'),local('blizzard.j')]);assert(check.includes('RESULT errors=0'),check);
const pjass=run(path.join(compiler,'pjass','pjass-classic.exe'),[path.join(compiler,'jass','24','common.j'),local('blizzard.j'),local('patched.j')]);assert(pjass.includes('Parse successful:'),pjass);
fs.copyFileSync(map,local('candidate.w3x'));
run(w2l,['putfile',local('candidate.w3x'),'war3map.j',local('patched.j'),local('put.log')],path.dirname(w2l));
run(w2l,['mpqget',local('candidate.w3x'),'war3map.j',local('readback.j')],path.dirname(w2l));assert.equal(sha(local('patched.j')),sha(local('readback.j')));
const diff=run(gameLua,[path.join(root,'outputs','computer_breeding_20261120','compare_maps.lua'),map,local('candidate.w3x')]);assert(/RESULT .* added=0 removed=0/.test(diff),diff);
for(const line of diff.split(/\r?\n/)){const entry=line.match(/^DIFF\s+(\S+)/)?.[1];if(entry)assert(['war3map.j','(attributes)'].includes(entry),line)}
const after=sha(local('candidate.w3x'));
if(process.argv.includes('--apply')){assert.equal(before,sha(map));assert.equal(before,sha(release));fs.copyFileSync(local('candidate.w3x'),map);fs.copyFileSync(local('candidate.w3x'),release);assert.equal(after,sha(map));assert.equal(after,sha(release))}
const report={before,after,applied:process.argv.includes('--apply'),specialEvolutionBranches:branches.concat('o035 mutant'),bagBonusCap:2,nativeInventoryPreserved:true,check:check.trim(),pjass:pjass.trim(),archiveDiff:diff.trim(),inGameTested:false};fs.writeFileSync(local('verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
