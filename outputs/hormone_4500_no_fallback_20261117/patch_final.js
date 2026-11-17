const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/current.j','utf8');
const re=/^function JPX_SpawnWaveAt takes[\s\S]*?^endfunction/m;
const old=src.match(re)?.[0];assert(old);const nl=old.includes('\r\n')?'\r\n':'\n';let b=old.replace(/\r/g,'');
for(const line of ['    local boolean farFallback=false','    local integer ring=0','    local real nearRadius=2650.0','    local real farRadius=4000.0','    local real maxRadius=SquareRoot((maxx-minx)*(maxx-minx)+(maxy-miny)*(maxy-miny))']){
 assert(b.includes(line+'\n'));b=b.replace(line+'\n','');
}
const start=b.indexOf('    if(ok==false)then\n        // Search farther');
const end=b.indexOf('    if(ok==false)then\n        // 1.0.4.47',start);
assert(start>0&&end>start);b=b.slice(0,start)+b.slice(end);
b=b.replace('该玩家2500码内','该玩家4500码内').replace('GetRandomReal(0.0,2500.0)','GetRandomReal(0.0,4500.0)');
b=b.replace('站得住的位置刷出; 近处40次失败则分圈向外找, 不放宽视野和地形限制','站得住的位置刷出; 40次均失败则取消本波, 不扩圈也不放宽视野和地形限制');
b=b.replace('周边及远处均未找到合法的视野外落点，该波龙潮取消','4500码内未找到合法的视野外落点，该波龙潮取消');
const from='if((not farFallback)or((dx-cx)*(dx-cx)+(dy-cy)*(dy-cy)>=6250000.0))and(IsVisibleToPlayer(dx,dy,pl)==false)then';
assert(b.includes(from));b=b.replace(from,'if((dx-cx)*(dx-cx)+(dy-cy)*(dy-cy)<=20250000.0)and(IsVisibleToPlayer(dx,dy,pl)==false)then');
assert(!/farFallback|nearRadius|farRadius|ring>=/.test(b));
const out=src.replace(old,b.replace(/\n/g,nl));assert.equal(out.replace(re,old),src);
fs.writeFileSync(__dirname+'/patched.j',out);
console.log('PASS: 4500 search radius; all expansion removed; hidden terrain and final radius checks retained. Only one function changed.');
