// 2.5: تنظيف طلاب وهميين بدرجات + معاينة كاملة + مصمّم كشوف متزامن
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['الإصدار 2.5','openBuiltinPreview','openCustomPreview','previewExport','saveCustomKashf',
  'customKashfRows','editCustomCell','syncCustomKashf','معاينة كاملة وتعديل وتصدير','مصمّم الكشوف',
  "setPreviewOpt('format',this.value)"])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 2.5'),'readme 2.5');

const grab=(name)=>{const i=html.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const female=html.slice(html.indexOf('const FEMALE_NAMES='),html.indexOf('function normalizeGender'));
const code=[
  "let attMonth='2026-12';",
  grab('escapeHtml'),female,grab('normalizeGender'),grab('studentPct'),grab('gradeLabel'),grab('weightedResult'),
  grab('studentKey'),grab('classStudents'),grab('attRecord'),grab('kashfFieldValue'),
  grab('customKashfStudents'),grab('customKashfRows'),
  'globalThis.__={customKashfRows,kashfFieldValue};'
].join('\n');
new Function(code)();
const {customKashfRows}=globalThis.__;

// كشف مصمم يتزامن مع القاعدة + تعديل يدوي + صف يدوي
const d={weights:{monthly:20,term:30,final:50},feeDefault:2000,monthlyAttendance:{},
  students:[
    {name:'أحمد محمد علي',seat:'1001',className:'الصف التاسع أ',gender:'بنين',feeAmount:2000,payments:[{amount:500,receipt:'7'}],
     grades:[{subject:'رياضيات',score:45,max:50},{subject:'عربي',score:40,max:50}]},
    {name:'فاطمة خالد',seat:'1501',className:'الصف التاسع أ',gender:'بنات',grades:[{subject:'رياضيات',score:48,max:50}]},
    {name:'يوسف سامي',seat:'2001',className:'الصف الثامن ب',gender:'بنين',grades:[]}]};
const k={id:'k1',title:'كشف تجريبي',className:'الصف التاسع أ',gender:'بنين',
  columns:[{title:'م',field:'seq'},{title:'الاسم',field:'name'},{title:'رياضيات',field:'grade',subject:'رياضيات'},
           {title:'النسبة',field:'pct'},{title:'المتبقي',field:'remaining'},{title:'ملاحظات',field:'blank'}],
  manual:{'1001|أحمد محمد علي':{5:'متفوق'}},extraRows:[{cells:{1:'طالب مضاف يدوياً',5:'بانتظار البيانات'}}]};
let rows=customKashfRows(d,k);
assert.equal(rows.length,3); // عنوان + طالب بنين واحد + صف يدوي (البنات والصف الآخر منفصلان)
assert.deepEqual(rows[1],[1,'أحمد محمد علي',45,'85%',1500,'متفوق']);
assert.equal(rows[2][1],'طالب مضاف يدوياً');
// مزامنة: طالب جديد في القاعدة يظهر فوراً
d.students.push({name:'خالد عمر',seat:'1002',className:'الصف التاسع أ',gender:'بنين',grades:[{subject:'رياضيات',score:30,max:50}]});
rows=customKashfRows(d,k);
assert.equal(rows.length,4);assert.equal(rows[2][1],'خالد عمر');assert.equal(rows[2][2],30);
console.log('test-kashf25 PASS');
