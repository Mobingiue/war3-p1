const fs=require('fs'),path=require('path'),obj=require('../aizen_yuri_jobs_20261202/objtool.cjs');
const dir=__dirname,jobs=JSON.parse(fs.readFileSync(path.join(dir,'jobs.json'),'utf8'));
const wts=fs.readFileSync(path.join(dir,'war3map.wts'),'utf8');const strings=new Map([...wts.matchAll(/STRING (\d+)[^\r\n]*[\s\S]*?\{\r?\n([\s\S]*?)\r?\n\}/g)].map(x=>[x[1],x[2].trim()]));
const resolve=s=>{const m=s.match(/^TRIGSTR_(\d+)$/);return m?(strings.get(m[1])||s):s};
const names=new Map();for(const [file,fields] of [['war3map.w3a',['anam','atp1']],['war3map.w3t',['unam']],['war3map.w3q',['gnam']],['../plesiosaur_longneck_zombie_20261205/current.w3u',['unam']]]){const m=obj.load(path.join(dir,file)).model;for(const x of [...m.original,...m.custom]){const f=x.mods.find(y=>fields.includes(y.id));if(f)names.set(x.newId,resolve(Buffer.from(f.value,'latin1').toString('utf8')).replace(/\|c[0-9a-f]{8}|\|r/gi,'').split(/[\r\n]/)[0])}}
const label=id=>`${names.get(id)||'未命名'}（${id}）`;
const special={35:['描述含糊','只说身体异常，未说明开局寄生变化；可保留悬念，但建议点明会获得异常能力。'],65:['描述含糊','只说醒来身处迷失世界，未交代资源匮乏的职业特色。'],69:['背景联系弱','身体燃烧的原因和抵达公园的经过都未交代。'],12:['背景联系弱','只说来自外星球，未说明为何来到侏罗纪公园。'],98:['跨作品角色','蜘蛛侠是明确跨作品角色；如需统一侏罗纪世界观，可改为受变异蜘蛛影响的幸存者。'],112:['跨作品角色','绝地武士是明确跨作品角色；当前文本已有时空错位入园的解释。'],136:['描述与效果不符','描述称昏迷需急救，开局脚本却将生命设为 100%，并给 300 金和随机物品。'],149:['背景联系弱','描述只涉及追踪黑夜王，未交代来到侏罗纪公园。']};
const source=fs.readFileSync(path.join(dir,'../plesiosaur_longneck_zombie_20261205/patched.j'),'utf8');
const roll=source.slice(source.indexOf('function JPX_roll_job takes '),source.indexOf('endfunction',source.indexOf('function JPX_roll_job takes ')));
const disabled=new Set([...roll.matchAll(/if\(GetRandomInt\(1,\d+\)==0\)then(?:\/\/[^\r\n]*)?\r?\nreturn (\d+)/g)].map(x=>+x[1]));
for(const j of jobs){
 const out=[];
 for(const line of j.calls){let m;
  if(m=line.match(/^UnitAddAbilityBJ\('([^']+)'/))out.push('获得技能 '+label(m[1]));
  else if(m=line.match(/^UnitAddItemByIdSwapped\('([^']+)'/))out.push('获得物品 '+label(m[1]));
  else if(m=line.match(/^SetPlayerTechResearchedSwap\('([^']+)',([^,]+)/))out.push('获得科技 '+label(m[1])+' 等级 '+m[2]);
  else if(m=line.match(/^tkz_CreateNUnitsAtLoc\((GetRandomInt\([^)]*\)|[^,]+),'([^']+)'/))out.push('生成单位 '+label(m[2])+' × '+m[1]);
  else if(m=line.match(/^CreateUnit\([^,]+,'([^']+)'/))out.push('生成单位 '+label(m[1]));
  else if(m=line.match(/^IncUnitAbilityLevelSwapped\('([^']+)'/))out.push('提升技能等级 '+label(m[1]));
  else if(m=line.match(/^UnitRemoveAbilityBJ\('([^']+)'/))out.push('移除技能 '+label(m[1]));
  else if(m=line.match(/^SetPlayerTechMaxAllowedSwap\('([^']+)',([^,]+)/))out.push('限制科技或单位 '+m[1]+' 上限 '+m[2]);
  else if(m=line.match(/^TriggerSleepAction\(([^)]+)\)/))out.push('等待 '+m[1]+' 秒后继续初始化');
  else if(/^JPX_NineApply/.test(line))out.push('应用专属九系职业能力');
  else if(/^JPX_GrantDojoFirstPage/.test(line))out.push('解锁武馆第一页科技');
  else if(/^JPX_DojoMagicImmune/.test(line))out.push('武道法术免疫');
  else if(/^JPX_give_rand_item/.test(line))out.push('随机获得物品');
  else if(/^SetUnitLifePercentBJ/.test(line))out.push('调整开局生命比例');
  else if(/^SetPlayerState/.test(line))out.push('调整开局资源');
 }
 if(j.set.some(x=>x.startsWith('tkz_jpx_repair[')))out.push('维修专长标记');
 if(j.set.some(x=>x.startsWith('tkz_jpx_builder[')))out.push('建造专长标记');
 const [status,note]=special[j.id]||['通过',''];
 j.feature=out.join('；')||'脚本内没有直接发放技能、科技、物品；见原始开局逻辑';j.reviewStatus=status;j.reviewNote=note;
 j.randomStatus=disabled.has(j.id)?'随机池停用':'随机池可达';
}
fs.writeFileSync(path.join(dir,'review.json'),JSON.stringify(jobs,null,2));
console.log(JSON.stringify({count:jobs.length,statuses:jobs.reduce((a,x)=>(a[x.reviewStatus]=(a[x.reviewStatus]||0)+1,a),{}),disabled:jobs.filter(x=>x.randomStatus==='随机池停用').map(x=>x.id)},null,2));
