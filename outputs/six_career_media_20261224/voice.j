function JP6_InitMedia takes nothing returns nothing
    local integer playerIndex=0
    local integer voiceIndex
    // VOICE_PATHS
    loop
        exitwhen playerIndex>=7
        set voiceIndex=0
        loop
            exitwhen voiceIndex>=7
            set JP6_Voice[playerIndex*7+voiceIndex]=CreateSound(JP6_VoicePath[voiceIndex],false,false,false,10,150,"DefaultEAXON")
            call SetSoundDuration(JP6_Voice[playerIndex*7+voiceIndex],JP6_VoiceDuration[voiceIndex])
            set voiceIndex=voiceIndex+1
        endloop
        set playerIndex=playerIndex+1
    endloop
endfunction

function JP6_PlayVoice takes unit caster,integer voiceIndex returns nothing
    local player owner=GetOwningPlayer(caster)
    local sound clip=JP6_Voice[GetPlayerId(owner)*7+voiceIndex]
    local real dx=GetCameraTargetPositionX()-GetUnitX(caster)
    local real dy=GetCameraTargetPositionY()-GetUnitY(caster)
    local real distanceSquared=dx*dx+dy*dy
    local integer volume=0
    if GetLocalPlayer()==owner then
        set volume=112
    elseif distanceSquared<1000000.0 then
        set volume=86
    elseif distanceSquared<3240000.0 then
        set volume=R2I(86.0*(1800.0-SquareRoot(distanceSquared))/800.0)
    endif
    // Camera distance changes audio volume only.
    call StopSound(clip,false,false)
    call SetSoundVolume(clip,volume)
    call StartSound(clip)
    set clip=null
    set owner=null
endfunction
