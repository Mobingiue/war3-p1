function tkz_spawn_opening_cave_fool takes nothing returns nothing
// Broken-bridge island cave: 256 units south of gg_dest_ZTd6_3873. Bypass wild spawn validation.
local unit u=CreateUnit(Player(7),'oC35',-6400.00,-9216.00,bj_UNIT_FACING)
call SetUnitPathing(u,false)
call SetUnitFlyHeight(u,0.00,0.00)
set u=null
endfunction
