function tkz_aqRandomSpace takes real x,real y,boolean nest returns boolean
local integer i=0
local real dx
local real dy
local real gap=768.0
local unit u=null
if nest then
set gap=4000.0
endif
loop
exitwhen i>=3
set u=tkz_aqNest[i]
if u!=null and IsUnitAliveBJ(u) then
set dx=GetUnitX(u)-x
set dy=GetUnitY(u)-y
if dx*dx+dy*dy<gap*gap then
set u=null
return false
endif
endif
set i=i+1
endloop
set i=0
loop
exitwhen i>=12
set u=tkz_aqLife[i]
if u!=null and IsUnitAliveBJ(u) then
set dx=GetUnitX(u)-x
set dy=GetUnitY(u)-y
if dx*dx+dy*dy<589824.0 then
set u=null
return false
endif
endif
set i=i+1
endloop
set u=null
return true
endfunction

function tkz_aqRandomSpawn takes integer uid,boolean nest returns unit
local integer attempt=0
local integer point
local real x
local real y
local unit u=null
if JPX_MosaN<=0 then
return null
endif
loop
exitwhen attempt>=24 or u!=null
set point=GetRandomInt(0,JPX_MosaN-1)
set x=JPX_MosaX(point)
set y=JPX_MosaY(point)
if tkz_aqRandomSpace(x,y,nest) then
// Reuse the all-map shallow-water point pool. Every placement still checks
// connected terrain, shallow water, obstacles and its full collision footprint.
set u=tkz_SpawnAt(Player(9),uid,x,y,GetRandomReal(0.0,360.0),true,true,0)
endif
set attempt=attempt+1
endloop
return u
endfunction

function tkz_aqSpawnNest takes integer index returns unit
return tkz_aqRandomSpawn('aqN0',true)
endfunction
