import fs from 'node:fs/promises';
import path from 'node:path';
import {Workbook,SpreadsheetFile} from '@oai/artifact-tool';
const dir=path.dirname(new URL(import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/,''));
const jobs=JSON.parse(await fs.readFile(path.join(dir,'review.json'),'utf8'));
const wb=Workbook.create();
const main=wb.worksheets.add('职业总览'),issues=wb.worksheets.add('审查发现'),evidence=wb.worksheets.add('脚本依据');
const navy='#233B50',blue='#336B87',pale='#E9F1F5',gray='#F2F2F2',white='#FFFFFF';
function title(sh,label,last){sh.showGridLines=false;sh.getRange('A:A').format.columnWidth=2.83203125;sh.getRange('B2').values=[[label]];sh.getRange('B3').values=[[sh.name]];sh.getRange(`B2:${last}2`).format.borders={bottom:{style:'thin',color:blue}};sh.getRange('B2').format.font={name:'Helvetica Neue',size:14,bold:true,color:navy};sh.getRange('B3').format.font={name:'Helvetica Neue',size:10,color:blue};}
function head(sh,range){const r=sh.getRange(range);r.format.fill=navy;r.format.font={name:'Helvetica Neue',size:10,bold:true,color:white};r.format.horizontalAlignment='center';r.format.verticalAlignment='center';r.format.rowHeight=28;}
function body(sh,range){const r=sh.getRange(range);r.format.font={name:'Helvetica Neue',size:10,color:'#202B33'};r.format.verticalAlignment='center';r.format.wrapText=true;}
const name=j=>j.preview.split(/[，。；]/)[0].slice(0,30);
title(main,'侏罗纪公园职业特色与开局描述','K');
main.getRange('B5').values=[['共 155 个职业；20 个不进入随机池，但可在职业选择窗口指定。审查基于当前地图的开局脚本。']];
main.getRange('B6:K6').values=[['编号','开局身份','随机状态','职业特色（开局效果）','开局描述','补充描述','审查结论','审查意见','技能与物品调用','源码行']];
head(main,'B6:K6');
const rows=jobs.map(j=>[j.id,name(j),j.randomStatus,j.feature,j.descriptions[0]||'',j.descriptions.slice(1).join(' '),j.reviewStatus,j.reviewNote,j.calls.join('；'),j.line]);
main.getRange(`B7:K${6+rows.length}`).values=rows;body(main,`B7:K${6+rows.length}`);
for(const [col,width] of Object.entries({B:8,C:34,D:16,E:88,F:100,G:70,H:18,I:90,J:100,K:10}))main.getRange(`${col}:${col}`).format.columnWidth=width;
main.getRange(`B7:B${6+rows.length}`).setNumberFormat('0');main.getRange(`K7:K${6+rows.length}`).setNumberFormat('0');
main.freezePanes.freezeRows(6);main.freezePanes.freezeColumns(3);
main.tables.add(`B6:K${6+rows.length}`,true,'JobsOverview').style='TableStyleMedium2';
title(issues,'需要复核的职业描述','G');
issues.getRange('B5').values=[['所有职业均有开局描述，预览与正式开局首段一致。以下 8 项为文案审查建议，不涉及本次地图修改。']];
issues.getRange('B6:G6').values=[['编号','开局身份','审查类型','现有开局描述','审查意见','随机状态']];head(issues,'B6:G6');
const flagged=jobs.filter(j=>j.reviewStatus!=='通过');issues.getRange(`B7:G${6+flagged.length}`).values=flagged.map(j=>[j.id,name(j),j.reviewStatus,j.descriptions[0],j.reviewNote,j.randomStatus]);body(issues,`B7:G${6+flagged.length}`);
for(const [col,width] of Object.entries({B:8,C:36,D:18,E:110,F:110,G:18}))issues.getRange(`${col}:${col}`).format.columnWidth=width;
issues.getRange(`B7:G${6+flagged.length}`).format.rowHeight=58;
issues.tables.add(`B6:G${6+flagged.length}`,true,'JobsIssues').style='TableStyleMedium2';
title(evidence,'职业开局脚本依据','G');
evidence.getRange('B5').values=[['逐职业保留脚本原文，可核对动态效果、条件分支及后续触发；职业总览的特色栏只概括开局直接动作。']];
evidence.getRange('B6:G6').values=[['编号','职业身份','描述段数','开局调用','状态变量','开局脚本原文']];head(evidence,'B6:G6');
evidence.getRange(`B7:G${6+jobs.length}`).values=jobs.map(j=>[j.id,name(j),j.descriptions.length,j.calls.join('\n'),j.set.join('\n'),j.body]);body(evidence,`B7:G${6+jobs.length}`);
for(const [col,width] of Object.entries({B:8,C:36,D:12,E:110,F:65,G:160}))evidence.getRange(`${col}:${col}`).format.columnWidth=width;
evidence.freezePanes.freezeRows(6);evidence.freezePanes.freezeColumns(3);
evidence.tables.add(`B6:G${6+jobs.length}`,true,'JobsEvidence').style='TableStyleMedium2';
wb.recalculate();
for(const [s,r] of [['职业总览','B2:K10'],['审查发现','B2:G14'],['脚本依据','B2:G9']]){const blob=await wb.render({sheetName:s,range:r,scale:1,format:'png'});await fs.writeFile(path.join(dir,`${s}.png`),new Uint8Array(await blob.arrayBuffer()))}
const x=await SpreadsheetFile.exportXlsx(wb);await x.save(path.join(dir,'侏罗纪公园职业特色与描述审查.xlsx'));
const check=await wb.inspect({kind:'table',sheetId:'职业总览',range:'B6:K10',tableMaxRows:5,tableMaxCols:10,maxChars:2000});console.log(check.ndjson);
console.log(JSON.stringify({jobs:jobs.length,issues:flagged.length,file:path.join(dir,'侏罗纪公园职业特色与描述审查.xlsx')}));
