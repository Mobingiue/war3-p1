const assert=require('assert/strict');
module.exports=function transform(original){
 const match=original.match(/^function tkz_Special_Survivors takes[^]*?^endfunction/m);assert(match,'profession grant function');
 const blocks=[...match[0].matchAll(/^if\(GetRandomInt\(1,\d+\)==\d+\)then[^]*?^return\s*\nendif/gm)];assert.equal(blocks.length,144);
 const get=label=>{const found=blocks.filter(b=>b[0].includes(label));assert.equal(found.length,1,label);return found[0][0];};
 const pilot=get('你是一位飞行员'),nuclear=get('你是一位核子学专家');
 const oldItem="call UnitAddItemByIdSwapped('I008',tkz_000[tkz_z15])",newItem="call UnitAddItemByIdSwapped('I03P',tkz_000[tkz_z15])";
 assert.equal(pilot.split(oldItem).length-1,3);assert(!pilot.includes("'I03P'"));
 assert(pilot.includes("call SetPlayerTechResearchedSwap('R028',1,Player(tkz_z15))"));assert(pilot.includes("'h045'"));assert(pilot.includes('call SetUnitLifePercentBJ(tkz_unit,100.)'));
 const revisedPilot=pilot.split(oldItem).join(newItem);
 const tech="call SetPlayerTechResearchedSwap('R01A',1,Player(tkz_z15))";
 const added="call SetPlayerTechResearchedSwap('R00N',1,Player(tkz_z15))";
 assert.equal(nuclear.split(tech).length-1,1);assert(!nuclear.includes("'R00N'"));
 const eol=original.includes('\r\n')?'\r\n':'\n';
 const revisedNuclear=nuclear.replace(tech,tech+eol+added);
 const patched=original.replace(pilot,revisedPilot).replace(nuclear,revisedNuclear);
 assert.equal(patched.replace(revisedPilot,pilot).replace(revisedNuclear,nuclear),original,'changes confined to two profession blocks');
 return patched;
};
