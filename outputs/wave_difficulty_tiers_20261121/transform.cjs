const assert=require('assert/strict');
const ancient=require('./ancient_roster.json'),acquisition=require('./acquisition_roster.json');
module.exports=function(s){
 function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 once('integer array tkz_wave5_common\r\n','integer array tkz_wave5_common\r\ninteger array tkz_wave5_safe_common\ninteger tkz_wave5_safe_count=0\n');
 const helpers=`function tkz_wave5_is_ancient takes integer raw returns boolean
local integer id=JPX_TID(raw)
return ${ancient.map(x=>`id=='${x.id}'`).join(' or ')}
endfunction
function tkz_wave5_tier_allowed takes integer raw returns boolean
if udg_DifLevel>=8 then
return true
endif
if tkz_wave5_is_primordial(raw) then
return false
endif
return udg_DifLevel>=7 or not tkz_wave5_is_ancient(raw)
endfunction
function tkz_wave5_tier_type takes integer raw returns integer
if tkz_wave5_tier_allowed(raw) then
return raw
endif
if udg_DifLevel>=7 then
return tkz_wave5_common[GetRandomInt(0,tkz_wave5_common_count-1)]
endif
if tkz_wave5_safe_count>0 then
return tkz_wave5_safe_common[GetRandomInt(0,tkz_wave5_safe_count-1)]
endif
return 'o00N'
endfunction
`;
 once('function tkz_wave5_fire takes',helpers+'function tkz_wave5_fire takes');
 once('if tkz_allowed then\nset tkz_l=tkz_wave5_pick()', '// Apply difficulty limits after every rarity/primordial replacement path.\nif tkz_allowed then\nset tkz_t=tkz_wave5_tier_type(tkz_t)\nset tkz_l=tkz_wave5_pick()');
 once('function InitTrig_tkz_wave5min takes nothing returns nothing\n','function InitTrig_tkz_wave5min takes nothing returns nothing\nlocal integer tkz_i=0\n');
 once('set tkz_wave5_common_count=104\n',`set tkz_wave5_common_count=104
set tkz_wave5_safe_count=0
loop
exitwhen tkz_i>=tkz_wave5_common_count
if not tkz_wave5_is_ancient(tkz_wave5_common[tkz_i]) and not tkz_wave5_is_primordial(tkz_wave5_common[tkz_i]) then
set tkz_wave5_safe_common[tkz_wave5_safe_count]=tkz_wave5_common[tkz_i]
set tkz_wave5_safe_count=tkz_wave5_safe_count+1
endif
set tkz_i=tkz_i+1
endloop
`);
 // Preserve survivor upgrades and explicit developer acquire-range commands.
 s=s.replace(/^function (\w+) takes[\s\S]*?^endfunction/gm,(f,n)=>{
  if(['tkz_long_fist_acquire','Tka_z75Z','Tka_Z79Z'].includes(n))return f;
  return f.replace(/\bSetUnitAcquireRange(?:BJ)?\(/g,'JPX_SetDinoAcquireRange(');
 });
 const acquire=`function JPX_ShortAcquireType takes integer raw returns boolean
local integer id=JPX_TID(raw)
return ${acquisition.map(x=>`id=='${x.id}'`).join(' or ')}
endfunction
function JPX_SetDinoAcquireRange takes unit u,real radius returns nothing
if u==null then
return
endif
if radius>300.0 and JPX_ShortAcquireType(GetUnitTypeId(u)) then
set radius=300.0
endif
call SetUnitAcquireRange(u,radius)
endfunction
`;
 const at=s.indexOf('endfunction',s.indexOf('function JPX_TID '))+11;
 s=s.slice(0,at)+'\n'+acquire+s.slice(at);
 return s;
};
