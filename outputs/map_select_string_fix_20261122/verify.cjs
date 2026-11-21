const assert=require('assert/strict'),{scan,split}=require('./strings.cjs');
module.exports=function(before,after){
 const a=scan(before),b=scan(after),long=a.filter(x=>x.bytes>900);
 assert.equal(long.length,3);assert.equal(a.filter(x=>x.bytes>=1024).length,1);
 assert(b.every(x=>x.bytes<1024),'Warcraft string literal byte limit');
 assert(b.every(x=>x.bytes<=900),'Conservative source byte guard');
 let restored=after;const changes=[];
 for(const x of long){const parts=split(x.body);const expression='('+parts.map(t=>'"'+t+'"').join('+')+')';assert.equal(restored.split(expression).length,2);restored=restored.replace(expression,'"'+x.body+'"');changes.push({line:x.line,beforeBytes:x.bytes,afterFragmentBytes:parts.map(t=>Buffer.byteLength(t)),contentPreserved:parts.join('')===x.body});}
 assert.equal(restored,before,'Only splitting literal expressions is allowed');
 // Check the scanner and splitter at byte boundaries, with comments, escapes and multibyte text.
 const sample='// a comment with "quotes"\nset x=\'o000\'\nset s="甲\\n乙\\\"丙\\\\丁"';assert.equal(scan(sample).length,1);
 for(const text of ['汉'.repeat(700),'x'.repeat(1024),'甲'.repeat(199)+'\\n'+'乙'.repeat(210),'x'.repeat(599)+'\\"'+'y'.repeat(620),'😀'.repeat(400)]){const p=split(text);assert.equal(p.join(''),text);assert(p.every(x=>Buffer.byteLength(x)<=600));}
 return {passed:true,changes,allLiteralCount:b.length,maxBeforeBytes:Math.max(...a.map(x=>x.bytes)),maxAfterBytes:Math.max(...b.map(x=>x.bytes)),allLiteralSourceBytesBelow1024:true,allTextAndGameplayPreserved:true,inGameTested:false};
};
