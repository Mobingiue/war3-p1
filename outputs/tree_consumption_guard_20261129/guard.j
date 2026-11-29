// Keep the reference map's CHANNEL -> EFFECT -> FINISH flow.
// Store a fresh target and spell for each cast; a tree is spent only once.
function tkz_tree_guard_clear takes unit u returns nothing
local integer h=GetHandleId(u)
call RemoveSavedHandle(tkz_tree_guard,1,h)
call RemoveSavedInteger(tkz_tree_guard,2,h)
call RemoveSavedInteger(tkz_tree_guard,3,h)
endfunction

function tkz_tree_guard_unit takes unit u returns boolean
if u==null or GetUnitTypeId(u)==0 or GetWidgetLife(u)<=0.405 then
return false
endif
return GetPlayerId(GetOwningPlayer(u))>=0 and GetPlayerId(GetOwningPlayer(u))<=6 and not tkz_video_is(u)
endfunction

function tkz_tree_guard_begin takes unit u,destructable d,integer ability returns boolean
local integer h=GetHandleId(u)
call tkz_tree_guard_clear(u)
if not tkz_tree_guard_unit(u) or d==null then
return false
endif
// The native tree ability already filters target types. Check actual life here,
// before the engine consumes the tree; a stump must never arm a new cast.
if GetDestructableTypeId(d)==0 or GetDestructableLife(d)<=0.405 or LoadBoolean(tkz_tree_guard,4,GetHandleId(d)) then
return false
endif
call SaveDestructableHandle(tkz_tree_guard,1,h,d)
call SaveInteger(tkz_tree_guard,2,h,1)
call SaveInteger(tkz_tree_guard,3,h,ability)
return true
endfunction

function tkz_tree_guard_effect takes unit u,destructable d,integer ability returns boolean
local integer h=GetHandleId(u)
if not tkz_tree_guard_unit(u) or d==null then
call tkz_tree_guard_clear(u)
return false
endif
if LoadInteger(tkz_tree_guard,2,h)!=1 or LoadInteger(tkz_tree_guard,3,h)!=ability or LoadDestructableHandle(tkz_tree_guard,1,h)!=d or LoadBoolean(tkz_tree_guard,4,GetHandleId(d)) then
call tkz_tree_guard_clear(u)
return false
endif
// Do not require a live tree at EFFECT/FINISH: native Eat Tree can already
// have killed it. Its verified CHANNEL record is the authorization.
call SaveBoolean(tkz_tree_guard,4,GetHandleId(d),true)
call SaveInteger(tkz_tree_guard,2,h,2)
return true
endfunction

function tkz_tree_guard_finish takes unit u,integer ability returns boolean
local integer h=GetHandleId(u)
local destructable d=LoadDestructableHandle(tkz_tree_guard,1,h)
local boolean valid=tkz_tree_guard_unit(u) and d!=null and LoadInteger(tkz_tree_guard,2,h)==2 and LoadInteger(tkz_tree_guard,3,h)==ability and LoadBoolean(tkz_tree_guard,4,GetHandleId(d))
// Revoke permission before healing, evolution, item events or unit replacement.
call tkz_tree_guard_clear(u)
set d=null
return valid
endfunction

function tkz_tree_guard_claim_live takes destructable d returns boolean
if d==null then
return false
endif
if GetDestructableTypeId(d)==0 or GetDestructableLife(d)<=0.405 or LoadBoolean(tkz_tree_guard,4,GetHandleId(d)) then
return false
endif
call SaveBoolean(tkz_tree_guard,4,GetHandleId(d),true)
return true
endfunction

function tkz_tree_guard_endcast takes nothing returns nothing
call tkz_tree_guard_clear(GetTriggerUnit())
endfunction
