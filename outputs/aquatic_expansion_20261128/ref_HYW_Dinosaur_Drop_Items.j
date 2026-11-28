function HYW_Dinosaur_Drop_Items takes unit whichUnit returns nothing
	local integer unitID=GetUnitTypeId(whichUnit)
	//迅猛黄油手掉落
	if unitID=='o010' or unitID=='o01R' or unitID=='o00Q' or unitID=='o02S' then
		if GetRandomInt(1,50)==25 then
			if GetRandomInt(1,10)==1 then
				call CreateItem('I03H',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,69)==1 then
				call CreateItem('I048',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,69)==1 then
				call CreateItem('I040',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,99)==1 then
				call CreateItem('I05I',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
		endif
	endif

	//翼手龙黄油手掉落
	if unitID=='o00G' or unitID=='o00W' or unitID=='o02Q' or unitID=='o03F' then
		if GetRandomInt(1,50)==25 then
			if GetRandomInt(1,15)==1 then
				call CreateItem('I05F',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,69)==1 then
				call CreateItem('I05G',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,99)==1 then
				call CreateItem('I05L',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
		endif
	endif

	//鳍龙掉落物
	if unitID=='ow1T' or unitID=='ow29' then
		if GetRandomInt(1,30)==1 then
			if GetRandomInt(1,15)==1 then
				call CreateItem('Iw5D',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,59)==1 then
				call CreateItem('Iw5E',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,99)==1 then
				call CreateItem('Iw5K',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
		endif
	endif

	//甲齿龟黄油手掉落
	if unitID=='wa02' or unitID=='wa21' or unitID=='wa04' or unitID=='w00E' or unitID=='wa22' then
		if GetRandomInt(1,50)==1 then
			if GetRandomInt(1,15)==1 then
				call CreateItem('Iw5C',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,59)==1 then
				call CreateItem('Iw5B',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,99)==1 then
				call CreateItem('Iw5J',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
		endif
	endif

	//巨齿鲨黄油手掉落
	if unitID=='jcs2' or unitID=='w02I' or unitID=='jcs3' or unitID=='w01G' or unitID=='jcs5' or unitID=='w00X' or unitID=='w02R' then
		if GetRandomInt(1,50)==1 then
			if GetRandomInt(1,15)==1 then
				call CreateItem('Iw3G',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,69)==1 then
				call CreateItem('Iw3Z',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,99)==1 then
				call CreateItem('Iw5H',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
		endif
	endif

	//棘龙黄油手掉落
	if unitID=='o03Y' or unitID=='o03Z' or unitID=='o040' or unitID=='o000' or unitID=='o00J' or unitID=='o02L' or unitID=='o03A' then
		if GetRandomInt(1,25)==1 then
			if GetRandomInt(1,30)==1 then
			call CreateItem('I08H',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,69)==1 then
			call CreateItem('I08G',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
			if GetRandomInt(1,100)==1 then
			call CreateItem('Ijly',GetUnitX(whichUnit),GetUnitY(whichUnit))
			endif
		endif
	endif

	//特殊恐龙掉落
	if unitID=='kbo0' and GetRandomInt(1,1000)==500 then //爆焰龙
		call CreateItem('Ijy0',GetUnitX(whichUnit),GetUnitY(whichUnit))
	endif

	if unitID=='oygl' and GetRandomInt(1,1000)==500 then //耀光龙
		call CreateItem('Iygl',GetUnitX(whichUnit),GetUnitY(whichUnit))
	endif

	if unitID=='nFH1' and GetRandomInt(1,1000)==500 then //泰坦鸟
		call CreateItem('IF6L',GetUnitX(whichUnit),GetUnitY(whichUnit))
	endif

	if unitID=='nF0G' and GetRandomInt(1,1000)==500 then //蓝龙皇
		call CreateItem('IF5L',GetUnitX(whichUnit),GetUnitY(whichUnit))
	endif

	//水晶慑令掉落
	if unitID=='ohy0' and GetRandomInt(1,1000)==500 then
		call CreateItem('Isjs',GetUnitX(whichUnit),GetUnitY(whichUnit))
	endif

	//禁钻之华掉落
	if unitID=='ohy0' and GetRandomInt(1,1000)==500 then
		call CreateItem('Ijzz',GetUnitX(whichUnit),GetUnitY(whichUnit))
	endif

	//龙族密钥掉落
	if unitID=='ocm0' and GetRandomInt(1,3000)==1500 then
		call CreateItem('Ilzm',GetUnitX(whichUnit),GetUnitY(whichUnit))
	endif

	//噬夜邪典掉落
	if unitID=='osy0' and GetRandomInt(1,1000)==500 then
		call CreateItem('Isy0',GetUnitX(whichUnit),GetUnitY(whichUnit))
	endif

	//狂暴棘龙牙齿、皮层掉落
	if unitID=='o03A' or unitID=='oF3A' then
		if GetRandomInt(1,1000)==500 then
			call CreateItem('rat6',GetUnitX(whichUnit),GetUnitY(whichUnit))
		endif
		if GetRandomInt(1,1000)==500 then
			call CreateItem('I06B',GetUnitX(whichUnit),GetUnitY(whichUnit))
		endif
	endif
endfunction