// 2.9: وضع ملء الشاشة المقفل + محرر ورقة الامتحان من داخلها
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 4.2','fsLock','fsBack','enterFsLock','exitFsLock','وضع ملء الشاشة المقفل',
 'openExamSheet','sheet29Add','sheet29AddImages','sheet29Table','sheet29Print','sheet29Export',
 'افتح ورقة الامتحان A4 وعدّل وأضف داخلها','أضف داخل الورقة','examBlocks','examSheet',
 'LOCK_TABS','popstate','data-rights-locked','restoreRightsLines'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 2.9'),'readme 2.9');
assert(/versionCode="(1[3-9]|[2-9]\d)"/.test(manifest),'manifest versionCode>=13');
// أقسام التصميم/المعاينة مقفلة ملء الشاشة، والمعاينة تقفل الورقة وحدها
for(const t of ['designer','templates','kashf'])assert(html.includes(t+':'),'lock tab '+t);
assert(html.includes("enterFsLock('👁️ معاينة الكشف A4"),'preview locks sheet only');
assert(html.includes('@media print{#fsLock{display:none!important}'),'lock hidden in print');
// أنواع الأسئلة داخل الورقة كلها
for(const k of ['mcq','tf','fill','bracket','match','explain','list','essay'])
  assert(html.includes(k+': { text:'),'sheet question type '+k);
// منطق مزامنة الورقة: استخراج sheetData وتجربتها ببيانات قديمة بلا examSheet
const grab=(name)=>{const i=html.indexOf('function '+name);assert(i>=0,name);
  let depth=0,j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){if(html[k]==='{')depth++;else if(html[k]==='}'){depth--;if(!depth)return html.slice(i,k+1)}}
  throw new Error('unbalanced '+name)};
const code=`
let store={exam:{subject:'رياضيات'},questions:[{text:'س1',type:'mcq',options:['أ','ب'],marks:2},{id:'qold',text:'س2',type:'tf',marks:1}],
 examBlocks:[{id:'b1',kind:'table',rows:[['أ','ب'],['1','2']]}],
 examSheet:[{kind:'block',id:'b1'},{kind:'q',id:'qold'},{kind:'q',id:'gone'}]};
function loadData(){return JSON.parse(JSON.stringify(store))}
function uid(p){return p+'test1'}
${grab('sheetData')}
const d=sheetData();
if(d.examSheet.length!==3)throw new Error('sheet items '+d.examSheet.length);
if(d.examSheet[0].id!=='b1'||d.examSheet[1].id!=='qold')throw new Error('order kept');
if(!d.questions[0].id)throw new Error('question id assigned');
if(d.examSheet[2].id!==d.questions[0].id)throw new Error('missing question appended');
console.log('fullscreen29 logic ok');`;
eval(code);
console.log('test-fullscreen29 PASS');
