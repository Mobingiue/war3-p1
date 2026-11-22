function tkz_duozi_hp_bonus takes integer kind,integer count,integer level returns integer
    local integer per=84
    local integer percent=100
    if kind==0 then
        set per=9000
    elseif kind==1 then
        set per=900
    elseif kind==2 then
        set per=450
    elseif kind==3 then
        set per=225
    elseif kind==4 then
        set per=150
    endif
    if count<1 then
        set count=1
    elseif count>30 then
        set count=30
    endif
    if level>20 then
        set level=20
    endif
    if level>0 then
        set percent=102+8*level
    endif
    return R2I(I2R(per*count*percent)/100.0+0.5)
endfunction
