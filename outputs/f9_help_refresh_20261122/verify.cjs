const assert=require('assert/strict'),content=require('./content.json');
module.exports=function(before,after){
 const lit='"(?:\\\\[\\s\\S]|[^"\\\\])*"',re=new RegExp('(call CreateQuestBJ\\([^,]+,)('+lit+'),('+lit+'),('+lit+')\\)','g');
 const a=[...before.matchAll(re)],b=[...after.matchAll(re)];assert.equal(a.length,14);assert.equal(b.length,14);
 const strip=s=>s.replace(re,(_,prefix,title,desc,icon)=>prefix+'TITLE,DESCRIPTION,'+icon+')');
 assert.equal(strip(before),strip(after),'Only F9 quest titles/descriptions may change');
 let n=0;for(let i=0;i<a.length;i++){const k=a[i][2].slice(1,-1);if(content[k]){assert.notEqual(a[i][0],b[i][0]);n++;}else assert.equal(a[i][0],b[i][0]);}
 assert.equal(n,Object.keys(content).length);
 const text=Object.values(content).map(x=>x.description).join('\n');for(const cmd of ['-qc1','-qcall','-bzqc','-go','-dc','-stt','-limits','-is','-wt','-mb','-cf','-sell','-give','-ju'])assert(text.includes(cmd));
 assert(!/\b-qc\b(?!1|all)/.test(text));
 assert(before.includes('tkz_ground_cleanup_timer,1770.0'));assert(before.includes('tkz_ground_cleanup_timer,270.0'));assert(before.includes('tkz_ground_cleanup_timer,30.0'));
 assert(before.includes('call TriggerRegisterPlayerChatEvent(gg_trg_Limits,Player(0),"-limits",true)'));
 return {passed:true,fixedEntries:14,updatedEntries:n,onlyQuestTextChanged:true,questTimingAndAllGameplayUnchanged:true,normalCommandsDocumented:true,obsoleteQcRemoved:true,cleanupTimingVerified:true,inGameTested:false};
};
