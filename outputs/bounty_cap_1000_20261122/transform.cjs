const assert=require('assert/strict');
module.exports=function(s){
 const fn=n=>{const m=s.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'));assert(m,n);return m[0];};
 const helper='function tkz_bounty_gold_capped takes integer gold returns integer\nreturn IMaxBJ(0,IMinBJ(1000,gold))\nendfunction\n\n';assert(!s.includes('function tkz_bounty_gold_capped '));
 const anchor=fn('tkz_hunt_reward_of_item');let out=s.replace(anchor,helper+anchor);
 const extra=fn('tkz_extra_bounty_action'),pattern='set tkz_eb_gold=tkz_eb_r/100';assert.equal(extra.split(pattern).length,3);
 out=out.replace(extra,extra.split(pattern).join('set tkz_eb_gold=tkz_bounty_gold_capped(tkz_eb_r/100)'));
 const legacy=fn('Trig_S58I_Actions');let revised=legacy.replace('local integer tkz_bonus=0','local integer tkz_bonus=0\nlocal integer tkz_gold=0');
 revised=revised.replace('if(Trig_S58I_Func003Func002C())then','if(Trig_S58I_Func003Func002C())then\nset tkz_gold=tkz_bounty_gold_capped(udg_QM[udg_b])');
 revised=revised.replace('()),udg_QM[udg_b],','()),tkz_gold,').replace('AdjustPlayerStateBJ(udg_QM[udg_b],','AdjustPlayerStateBJ(tkz_gold,');assert(!revised.includes('()),udg_QM[udg_b],'));out=out.replace(legacy,revised);
 const display=fn('tkz_bounty_tag_refresh');out=out.replace(display,display.replace('set tkz_gold=tkz_gold+(tkz_r/100)','set tkz_gold=tkz_gold+tkz_bounty_gold_capped(tkz_r/100)'));
 return out;
};
