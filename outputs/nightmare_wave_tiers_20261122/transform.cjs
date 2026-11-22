const assert=require('assert/strict');
module.exports=function(s){
 const oldAllowed=`function tkz_wave5_tier_allowed takes integer raw returns boolean
if udg_DifLevel>=8 then
return true
endif
if tkz_wave5_is_primordial(raw) then
return false
endif
return udg_DifLevel>=7 or not tkz_wave5_is_ancient(raw)
endfunction`;
 const newAllowed=`function tkz_wave5_tier_allowed takes integer raw returns boolean
// Nightmare and Wusheng both use difficulty 8; only Wusheng retains higher tiers.
if JPX_Wusheng then
return true
endif
return not tkz_wave5_is_primordial(raw) and not tkz_wave5_is_ancient(raw)
endfunction`;
 assert.equal(s.split(oldAllowed).length,2);s=s.replace(oldAllowed,newAllowed);
 const oldType=s.match(/^function tkz_wave5_tier_type takes[\s\S]*?^endfunction/m)?.[0];assert(oldType);
 const unsafe=`if udg_DifLevel>=7 then
return tkz_wave5_common[GetRandomInt(0,tkz_wave5_common_count-1)]
endif
`;
 assert.equal(oldType.split(unsafe).length,2);s=s.replace(oldType,oldType.replace(unsafe,''));
 for(const [old,next]of [
  ['地狱野龙潮不生成始祖，地狱以下野龙潮不生成远古和始祖。','噩梦及以下的五分钟龙潮和蛋附加龙潮均不生成远古、始祖；无生保留原规则。'],
  ['地狱难度的野龙潮不生成始祖；地狱以下不生成远古和始祖。该限制针对野龙潮，不是对剧情、龙巢或蛋Boss的统一禁刷。','噩梦及以下：每五分钟龙潮和蛋触发的附加龙潮均不生成远古、始祖，以普通龙补位。无生保留原规则；剧情、龙巢及蛋Boss不受此限制。']
 ]){assert.equal(s.split(old).length,2);s=s.replace(old,next);}
 return s;
};
