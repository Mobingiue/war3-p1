const assert=require('assert/strict');
module.exports=function(s){
 const old=s.match(/^function JPX_DOnItemUse takes[\s\S]*?^endfunction/m)?.[0];assert(old);
 let next=old.replace('local item ni\n','local item ni\nlocal item diaryKey=null\n');assert.notEqual(next,old);
 const anchor="        set ni=CreateItem('I03N',GetUnitX(u),GetUnitY(u))\n        if ni!=null then";
 assert.equal(next.split(anchor).length,2);
 next=next.replace(anchor,`        set ni=CreateItem('I03N',GetUnitX(u),GetUnitY(u))
        if ni!=null and jpx_iid=='I04Z' then
            set diaryKey=CreateItem('I06L',GetUnitX(u),GetUnitY(u))
            if diaryKey==null then
                call RemoveItem(ni)
                set ni=null
            endif
        endif
        if ni!=null then`);
 const end=`            endif
        endif
        set ni=null
    elseif(jpx_iid=='I045')then`;
 assert.equal(next.split(end).length,2);
 next=next.replace(end,`            endif
            if diaryKey!=null then
                if not UnitAddItem(u,diaryKey) then
                    call SetItemPosition(diaryKey,GetUnitX(u),GetUnitY(u))
                    call DisplayTimedTextToPlayer(GetOwningPlayer(u),0,0,8.0,"背包已满，小钥匙已放在脚边。")
                endif
                call DisplayTimedTextToPlayer(GetOwningPlayer(u),0,0,8.0,"你在日记中还发现了一把小钥匙。")
            endif
        endif
        set ni=null
        set diaryKey=null
    elseif(jpx_iid=='I045')then`);
 assert.equal(s.split(old).length,2);return s.replace(old,next);
};
