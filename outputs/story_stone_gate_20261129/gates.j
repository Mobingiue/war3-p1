function tkz_base_gate_match takes nothing returns nothing
local destructable d=GetEnumDestructable()
if GetDestructableTypeId(d)==tkz_base_gate_type and RAbsBJ(GetDestructableX(d)-tkz_base_gate_x)<=1.0 and RAbsBJ(GetDestructableY(d)-tkz_base_gate_y)<=1.0 then
if tkz_base_gate_keep==null then
set tkz_base_gate_keep=d
elseif d!=tkz_base_gate_keep then
// Remove only an overlapping copy, without firing another gate death story.
call RemoveDestructable(d)
endif
endif
set d=null
endfunction
function tkz_base_gate_bind takes destructable preferred,integer id,real x,real y,real facing returns destructable
local rect r=Rect(x-32.0,y-32.0,x+32.0,y+32.0)
local destructable result
set tkz_base_gate_keep=preferred
set tkz_base_gate_type=id
set tkz_base_gate_x=x
set tkz_base_gate_y=y
call EnumDestructablesInRect(r,null,function tkz_base_gate_match)
if tkz_base_gate_keep==null then
set tkz_base_gate_keep=CreateDestructable(id,x,y,facing,0.900,0)
endif
set result=tkz_base_gate_keep
set tkz_base_gate_keep=null
call RemoveRect(r)
set r=null
return result
endfunction
