function tkz_aqSpawnNest takes integer index returns unit
local integer attempt=0
local real angle
local real x=tkz_aqNestX[index]
local real y=tkz_aqNestY[index]
local unit u=null
loop
exitwhen attempt>=9 or u!=null
if attempt>0 then
set angle=I2R(attempt-1)*0.785398163
set x=tkz_aqNestX[index]+128.0*Cos(angle)
set y=tkz_aqNestY[index]+128.0*Sin(angle)
endif
// Every attempt checks shallow water, connected ground and the full footprint.
set u=tkz_SpawnAt(Player(9),'aqN0',x,y,270.0,true,true,0)
set attempt=attempt+1
endloop
return u
endfunction
