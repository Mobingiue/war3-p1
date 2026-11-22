const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const ids=Array.from({length:20},(_,i)=>'A3H'+i.toString(36).toUpperCase());
module.exports=function(s){
 const fn=n=>{const m=s.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'));assert(m,n);return m[0];};
 assert(!s.includes('tkz_duozi_hp_'));
 const helper=fs.readFileSync(path.join(__dirname,'health.j'),'utf8').trim().replace(/\r\n/g,'\n');
 const oldTick=fn('tkz_ub_duozi_tick'),oldInit=fn('tkz_ub_init');
 const start=oldTick.indexOf('        set m=n'),end=oldTick.indexOf("        call SetUnitAbilityLevel(u,'A0Z4',n)");assert(start>=0&&end>start);
 const block=`        set g=tkz_duozi_grp(u)
        // Remove the legacy fixed-life bits before applying the research-scaled total.
        set b=0
        loop
            exitwhen b>4
            if GetUnitAbilityLevel(u,tkz_duozi_ab[g*5+b])>0 then
                call UnitRemoveAbility(u,tkz_duozi_ab[g*5+b])
            endif
            set b=b+1
        endloop
        set m=tkz_duozi_hp_bonus(g,n,GetPlayerTechCountSimple('R00B',GetOwningPlayer(u)))
        set b=0
        loop
            exitwhen b>19
            if ModuloInteger(m,2)==1 then
                if GetUnitAbilityLevel(u,tkz_duozi_hp_ab[b])==0 then
                    call UnitAddAbility(u,tkz_duozi_hp_ab[b])
                endif
            else
                if GetUnitAbilityLevel(u,tkz_duozi_hp_ab[b])>0 then
                    call UnitRemoveAbility(u,tkz_duozi_hp_ab[b])
                endif
            endif
            set m=m/2
            set b=b+1
        endloop
`;
 const tick=oldTick.slice(0,start)+block+oldTick.slice(end);
 const anchor='    set tkz_duozi_bit[0]=1';assert(oldInit.includes(anchor));
 const init=oldInit.replace(anchor,ids.map((id,i)=>`    set tkz_duozi_hp_ab[${i}]='${id}'`).join('\n')+'\n'+anchor);
 const global='integer array tkz_duozi_hp_ab\n';
 let out=s.replace(/^endglobals/m,global+'endglobals').replace(oldTick,helper+'\n\n'+tick).replace(oldInit,init);
 assert.equal(out.replace(global,'').replace(helper+'\n\n','').replace(tick,oldTick).replace(init,oldInit),s);
 return out;
};
module.exports.ids=ids;
