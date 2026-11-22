const fs=require('fs'),path=require('path'),assert=require('assert/strict');
module.exports=function(original){
 const fn=n=>{const m=original.match(new RegExp('^function '+n+' takes[^]*?^endfunction','m'));assert(m,n);return m[0];};
 for(const id of ['h1PF','A1HS','A1HL','A1HU'])assert(!original.includes("'"+id+"'"),id+' already used');
 let condition=fn('Trig_S38_Conditions');
 const changedCondition=condition.replace("if(not(GetSpellAbilityId()=='A0BR'))then","if(GetSpellAbilityId()!='A0BR')and(GetSpellAbilityId()!='A1HS')then");assert.notEqual(condition,changedCondition);
 const action=fn('Trig_S38_Actions'),anchor='set udg_a=0';assert.equal(action.split(anchor).length,2);
 const dispatch="if GetUnitTypeId(GetTriggerUnit())=='h045' and GetPlayerId(GetOwningPlayer(GetTriggerUnit()))>=0 and GetPlayerId(GetOwningPlayer(GetTriggerUnit()))<=6 then\ncall tkz_player_helicopter_start(GetTriggerUnit(),GetSpellTargetUnit())\nreturn\nendif\nif GetSpellAbilityId()=='A1HS' then\nreturn\nendif\n";
 const revisedAction=action.replace(anchor,dispatch+anchor);
 const helper=fs.readFileSync(path.join(__dirname,'start.j'),'utf8').trim().replace(/\r\n/g,'\n')+'\n\n';
 const patched=original.replace(condition,helper+changedCondition).replace(action,revisedAction);
 assert.equal(patched.replace(helper,'').replace(changedCondition,condition).replace(revisedAction,action),original);
 return patched;
};
