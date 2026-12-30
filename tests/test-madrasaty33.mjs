// 3.3: منظومة مدرسية بهوية مختلفة + إصلاح Excel + تحليل شامل
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.3','modules33','MODULES33','BOTTOM33','rights33','style33',
 'المدرسة والعام الدراسي','الكنترول واللجان','المالية والمساهمة','التحليل الذكي',
 '.xlsm','.xltx','.xltm','utf-16le','windows-1256','parseCsv33','decodeText33',
 'analyzeData33','aiAnalyze33','تحليل شامل: صفوف ومواد ومتعثرون ورسوم',
 '© جميع الحقوق محفوظة للمهندس محمد البخيتي'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 3.3'),'readme 3.3');
assert(manifest.includes('android:versionCode="20"')&&manifest.includes('android:versionName="3.8"'),'manifest 3.3');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
// منطق CSV: فاصلة منقوطة واقتباس
const csvStart=html.indexOf('function parseCsv33');
const csvEnd=html.indexOf('function decodeText33');
const parseCsv33=new Function(html.slice(csvStart,csvEnd)+';return parseCsv33')();
assert.deepEqual(parseCsv33('الاسم;الصف;الدرجة\n"أحمد; علي";التاسع;90\nفاطمة;التاسع;80'),
 [['الاسم','الصف','الدرجة'],['أحمد; علي','التاسع','90'],['فاطمة','التاسع','80']]);
assert.deepEqual(parseCsv33('الاسم\tالدرجة\nأحمد\t90'),[['الاسم','الدرجة'],['أحمد','90']]);
// منطق التحليل الشامل منفصل بنين/بنات
const aStart=html.indexOf('function studentPct33');
const aEnd=html.indexOf('window.aiAnalyze33');
const analyzeData33=new Function(
 'function normalizeGender(g){return g}\n'+html.slice(html.indexOf('function num(x){var n=Number(String(x'),html.indexOf('function pct1'))+'\n'+
 html.slice(aStart,aEnd)+';return analyzeData33')();
const d={feeDefault:100,students:[
 {name:'أحمد',gender:'بنين',className:'التاسع',feeAmount:100,payments:[{amount:40}],
  grades:[{subject:'رياضيات',score:40,max:100},{subject:'عربي',score:80,max:100}]},
 {name:'محمد',gender:'بنين',className:'الثامن',feeAmount:100,payments:[{amount:100}],
  grades:[{subject:'رياضيات',score:90,max:100},{subject:'عربي',score:95,max:100}]},
 {name:'فاطمة',gender:'بنات',className:'التاسع',feeAmount:100,payments:[],
  grades:[{subject:'رياضيات',score:100,max:100}]}]};
const boys=analyzeData33(d,'بنين'),girls=analyzeData33(d,'بنات');
assert.equal(boys.count,2);assert.equal(girls.count,1);
assert.equal(Math.round(boys.avg),76);assert.equal(boys.pass,100);
assert.equal(boys.subjects[0].name,'رياضيات');assert.equal(boys.remaining,60);
assert.equal(boys.top[0].s.name,'محمد');assert.equal(girls.top[0].s.name,'فاطمة');
console.log('madrasaty33 OK: هوية مختلفة + Excel موسع + تحليل شامل بنين/بنات');
// مساعد تعديل الكشوف بأمر المعلم
for(const x of ['aiPreviewEdit33','aiExecuteEdit33','aiUndoEdit33','aiStrugglingSheet33','distributeWeak33','معاينة تعديل الكشف قبل التنفيذ','كشف المتعثرين المنظم'])
  assert(html.includes(x),x);
const pStart=html.indexOf('function arNum(s)');
const pEnd=html.indexOf('function strugglingTable(rows)');
const aiFns=new Function(
 'function normalizeGender(g){return g}\nlet activeGender="بنين";const window={};function esc(x){return String(x??"")}\n'+
 html.slice(html.indexOf('function num(x){var n=Number(String(x'),html.indexOf('function pct1'))+'\n'+
 html.slice(pStart,pEnd)+';return{parseAiEditCommand,distributeWeak33,makePlan,strugglingRows,totals}')();
const parsed=aiFns.parseAiEditCommand('الطالب الذي تنقصه 15 درجة لدرجة النجاح أضف له 15 درجة');
assert.equal(parsed.amount,15);assert.equal(parsed.shortfall,15);
const dist=aiFns.distributeWeak33([
 {subject:'رياضيات',score:10,max:50},{subject:'عربي',score:45,max:50},{subject:'علوم',score:20,max:50}],15);
assert.equal(dist.allocated,15);assert.equal(dist.unallocated,0);
assert(dist.grades.every(g=>g.score<=g.max),'لا تجاوز للحد الأقصى');
assert(dist.added[0]>0&&dist.added[2]>0&&!dist.added[1],'التوزيع على الضعيفة فقط');
const cap=aiFns.distributeWeak33([{subject:'رياضيات',score:48,max:50}],15);
assert.equal(cap.grades[0].score,50);assert.equal(cap.unallocated,13);
const d2={students:[
 {name:'طالب ناقص',gender:'بنين',className:'التاسع',seat:'1001',grades:[
   {subject:'رياضيات',score:10,max:50},{subject:'عربي',score:25,max:50}]},
 {name:'طالبة ناقصة',gender:'بنات',className:'التاسع',seat:'1501',grades:[
   {subject:'رياضيات',score:10,max:50},{subject:'عربي',score:25,max:50}]}]};
const plan=aiFns.makePlan(d2,parsed);
assert.equal(plan.items.length,1);assert.equal(plan.items[0].name,'طالب ناقص');
assert.equal(plan.items[0].before.shortfall,15);assert.equal(plan.items[0].after.pct,50);
const rows=aiFns.strugglingRows(d2);
assert.equal(rows.length,1);assert.equal(rows[0].className,'التاسع');assert.equal(rows[0].shortfall,15);
console.log('ai-edit33 OK: أمر عربي + توزيع ضعيفة بسقف + كشف متعثرين');
