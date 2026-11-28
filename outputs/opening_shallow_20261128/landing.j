function tkz_OpeningShallowWorker takes nothing returns nothing
local unit u=tkz_OpeningShallowUnit
local integer packed
local real x
local real y
local real oldx
local real oldy
local integer uid=GetUnitTypeId(u)
local group g=null
local unit q=null
local boolean safe=true
local integer count=0
if u==null or uid==0 or JPX_MosaN<=0 then
return
endif
set packed=JPX_MosaP[GetRandomInt(0,JPX_MosaN-1)]
set x=(packed/1024)*32.0-22512.0
set y=(packed-packed/1024*1024)*32.0-18928.0
if not tkz_SpawnSpotOk(uid,x,y,true,true) or not tkz_SpawnRoom(uid,x,y,u) then
return
endif
set g=CreateGroup()
call GroupEnumUnitsInRange(g,x,y,1200.0,null)
loop
set q=FirstOfGroup(g)
exitwhen q==null or not safe
call GroupRemoveUnit(g,q)
set count=count+1
if count>128 then
set safe=false
elseif q!=u and IsUnitAliveBJ(q) and GetUnitAbilityLevel(q,'Aloc')==0 and IsUnitEnemy(q,tkz_OpeningShallowPlayer) then
set safe=false
endif
endloop
call DestroyGroup(g)
set g=null
set q=null
if safe then
set oldx=GetUnitX(u)
set oldy=GetUnitY(u)
call SetUnitPosition(u,x,y)
// Check the engine's final position as well: relocation must not move the
// survivor onto dry land, into deep water, or onto a disconnected fragment.
if tkz_SpawnSpotOk(uid,GetUnitX(u),GetUnitY(u),true,true) and tkz_SpawnRoom(uid,GetUnitX(u),GetUnitY(u),u) and (GetUnitX(u)-x)*(GetUnitX(u)-x)+(GetUnitY(u)-y)*(GetUnitY(u)-y)<=1024.0 then
set tkz_OpeningShallowPlaced=true
else
call SetUnitPosition(u,oldx,oldy)
endif
endif
set u=null
endfunction

function tkz_TryOpeningShallow takes unit u,player p returns boolean
local integer attempt=0
if u==null or JPX_MosaN<=0 then
return false
endif
if GetRandomInt(1,3)!=1 then
return false
endif
set tkz_OpeningShallowUnit=u
set tkz_OpeningShallowPlayer=p
set tkz_OpeningShallowPlaced=false
loop
exitwhen attempt>=24 or tkz_OpeningShallowPlaced
// Keep collision-footprint work outside the opening-story thread's budget.
call ExecuteFunc("tkz_OpeningShallowWorker")
set attempt=attempt+1
endloop
set tkz_OpeningShallowUnit=null
set tkz_OpeningShallowPlayer=null
return tkz_OpeningShallowPlaced
endfunction
