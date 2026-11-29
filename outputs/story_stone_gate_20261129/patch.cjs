const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),f=n=>path.join(__dirname,n),prev=path.join(root,'outputs/shark_guardian_hp_20261129');
const base=JSON.parse(fs.readFileSync(path.join(prev,'baseline.json'))),expected=JSON.parse(fs.readFileSync(path.join(prev,'package_validation.json'))).after;
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),run=(exe,args,cwd=root)=>cp.execFileSync(exe,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024}),w=path.join(root,'工具/w3x2lni/w2l.exe');
for(const m of base.maps)assert.equal(hash(m),expected);
run(w,['mpqget',base.maps[0],'war3map.j',f('before_war3map.j')],path.dirname(w));
let s=fs.readFileSync(f('before_war3map.j'),'utf8');const edits=[];function once(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);edits.push({before:a,after:b});}
once('boolean tkz_base_gate_broken=false','boolean tkz_base_gate_broken=false\ndestructable tkz_base_gate_keep=null\ninteger tkz_base_gate_type=0\nreal tkz_base_gate_x=0.0\nreal tkz_base_gate_y=0.0');
once('function CreateAllDestructables takes nothing returns nothing',fs.readFileSync(f('gates.j'),'utf8')+'\nfunction CreateAllDestructables takes nothing returns nothing');
const gates=[['ZTd7','0363',-6784,2176,90],['ZTd8','0376',-7296,1600,180]];
for(const [id,n,x,y,a]of gates){const name='gg_dest_'+id+'_'+n;once(`set ${name}=CreateDestructable('${id}',${x.toFixed(3)},${y.toFixed(3)},${a.toFixed(3)},0.900,0)`,`set ${name}=tkz_base_gate_bind(null,'${id}',${x.toFixed(1)},${y.toFixed(1)},${a.toFixed(1)})`);}
const start='set tkz_base_gate_broken=GetDestructableLife(gg_dest_ZTd7_0363)<=0.0';
once(start,gates.map(([id,n,x,y,a])=>`set gg_dest_${id}_${n}=tkz_base_gate_bind(gg_dest_${id}_${n},'${id}',${x.toFixed(1)},${y.toFixed(1)},${a.toFixed(1)})`).join('\n')+'\n'+start);
once('call SetDestructableLifePercentBJ(gg_dest_ZTd7_0363,76.00)','if not tkz_base_gate_broken then\ncall SetDestructableLifePercentBJ(gg_dest_ZTd7_0363,76.00)\nendif');
once('function Trig_AttackDoor_Actions takes nothing returns nothing','function Trig_AttackDoor_Actions takes nothing returns nothing\nif tkz_base_attackers==null then\nset tkz_base_attackers=CreateGroup()\nendif\ncall GroupAddUnit(tkz_base_attackers,GetTriggerUnit())');
once('set tkz_base_gate_broken=true\ncall DisableTrigger(gg_trg_AttackDoor)','set tkz_base_gate_broken=true\n// Keep the entrance listener active: later enemies must attack into the base.\nset gg_dest_ZTd7_0363=tkz_base_gate_bind(gg_dest_ZTd7_0363,\'ZTd7\',-6784.0,2176.0,90.0)');
once('function Trig_IncomeDoor_Actions takes nothing returns nothing','function Trig_IncomeDoor_Actions takes nothing returns nothing\nset gg_dest_ZTd8_0376=tkz_base_gate_bind(gg_dest_ZTd8_0376,\'ZTd8\',-7296.0,1600.0,180.0)');
let reverse=s;for(const e of [...edits].reverse())reverse=reverse.replace(e.after,e.before);assert.equal(reverse,fs.readFileSync(f('before_war3map.j'),'utf8'));
fs.writeFileSync(f('war3map.j'),s);fs.writeFileSync(f('changes.json'),JSON.stringify(edits,null,2));
run(process.execPath,[f('verify.cjs')]);
const jass=run(path.join(root,'工具/w3x2lni/bin/w3x2lni-lua.exe'),[path.join(root,'地图解码/scripts/check_jass_jpx.lua'),f('war3map.j'),path.join(root,'outputs/aquatic_expansion_20261128/current_scripts_blizzard.j')]);assert(/RESULT errors=0 warnings=2/.test(jass),jass);
const candidate=f('candidate.w3x');fs.copyFileSync(base.maps[0],candidate);run(w,['putfile',candidate,'war3map.j',f('war3map.j'),f('put.log')],path.dirname(w));run(w,['mpqget',candidate,'war3map.j',f('readback.j')],path.dirname(w));assert.equal(hash(f('readback.j')),hash(f('war3map.j')));
const diff=run('C:/Users/Mobingiue/Desktop/Games/War3_1.27a/YDWE_1.32.13/YDWE_1.32.13/bin/lua.exe',[path.join(root,'outputs/safe_corpse_cleanup_20261120/compare_maps.lua'),base.maps[0],candidate]);for(const line of diff.split(/\r?\n/))if(/^(DIFF|ADD|REMOVE)/.test(line))assert(/^DIFF\t(?:\(attributes\)|war3map.j)\t/.test(line),line);assert(/added=0 removed=0/.test(diff));
fs.writeFileSync(f('baseline.json'),JSON.stringify({maps:base.maps,sha256:expected},null,2));fs.writeFileSync(f('package_validation.json'),JSON.stringify({before:expected,after:hash(candidate),jass,archiveDiff:diff,inGameTested:false},null,2));
fs.writeFileSync(f('effective_check.txt'),'PASS: singleton gate binding and post-death attack routing tested; only JASS changed; archive readback matched.\n');fs.copyFileSync(path.join(prev,'deploy.ps1'),f('deploy.ps1'));console.log(jass,diff);
