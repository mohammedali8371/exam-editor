// 2.4: إصلاح ترويسات الاستيراد + كشوف رسمية + صفوف + حضور شهري + رسوم + تصدير
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['الإصدار 4.2','renderStudents','buildKashf','exportKashf','cycleAtt','addPayment','setClassFee',
  'كشف غياب فصل','الرسوم والمدفوعات','اختر الصف','isAdminHeaderName','extractAdminMeta','monthlyAttendance',
  "exportKashf('pdf')","exportKashf('word')","exportKashf('excel')"])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 2.4'),'readme 2.4');

const grab=(name)=>{const i=html.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const female=html.slice(html.indexOf('const FEMALE_NAMES='),html.indexOf('function normalizeGender'));
const synBlock=html.slice(html.indexOf('const SYNONYMS='),html.indexOf('function rowsToEntities'));
const smartBlock=html.slice(html.indexOf('const SUBJECT_WORDS='),html.indexOf('async function parseOds'));
const code=[
  "let attMonth='2026-12';let selClass=null,selGender='الكل',classView='grades';",
  grab('escapeHtml'),grab('normalizeHeader'),synBlock,grab('cellVal'),
  smartBlock.replace(/rowsToEntities=function[\s\S]*?;\n/,''),
  female,grab('normalizeGender'),grab('studentPct'),grab('gradeLabel'),grab('weightedResult'),
  html.slice(html.indexOf('const ADMIN_NAME_RE='),html.indexOf('function isAdminHeaderName')),grab('isAdminHeaderName'),grab('extractAdminMeta'),grab('studentKey'),grab('classList'),
  grab('classStudents'),grab('subjectsOf'),grab('officialHeaderHtml'),
  "const ATT_DAYS=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء'];",
  grab('attRecord'),grab('buildKashf'),
  'globalThis.__={isAdminHeaderName,extractAdminMeta,detectSheetSmart,entitiesFromMapping,buildKashf,classList};'
].join('\n');
new Function(code)();
const {isAdminHeaderName,extractAdminMeta,detectSheetSmart,entitiesFromMapping,buildKashf,classList}=globalThis.__;

// 1) سطور الترويسة الإدارية ليست طلاباً
for(const n of ['الجمهورية اليمنية','وزارة التربية والتعليم والبحث العلمي','مكتب التربية والتعليم محافظة الضالع',
  'الادارة التعليمية بمديرية ريف إب','نوع التعليم حكومي -أهلي','توقيع المعلم','كشف غياب فصل'])
  assert(isAdminHeaderName(n),n);
assert(!isAdminHeaderName('أحمد محمد علي')&&!isAdminHeaderName('فاطمة خالد السقاف'));

// 2) استخراج بيانات المدرسة من الترويسة
const rows=[
  ['الجمهورية اليمنية'],['وزارة التربية والتعليم والبحث العلمي'],
  ['مكتب التربية والتعليم محافظة الضالع'],['الادارة التعليمية بمديرية ريف إب'],
  ['نوع التعليم حكومي -أهلي'],['مدرسة سعد بن عبادة'],
  ['م','اسم الطالب','رقم الجلوس','الصف','الجنس','رياضيات','عربي'],
  ['1','أحمد محمد علي','1001','الصف التاسع أ','بنين','45','40'],
  ['2','فاطمة خالد السقاف','1501','الصف التاسع أ','بنات','48','42'],
  ['الجمهورية اليمنية'],['توقيع المعلم'],['المجموع','','','','','93','82']
];
const meta=extractAdminMeta(rows);
assert(meta.governorate==='الضالع',JSON.stringify(meta));
assert(/ريف/.test(meta.directorate),JSON.stringify(meta));
assert(/حكومي/.test(meta.educationType),JSON.stringify(meta));
const ent=entitiesFromMapping('كشف',rows,detectSheetSmart(rows));
assert(ent.students.length===2,'students='+ent.students.length+' '+JSON.stringify(ent.students));
assert(ent.students[0].name==='أحمد محمد علي'&&ent.students[1].name==='فاطمة خالد السقاف');
assert(ent.grades.length===4,'grades='+ent.grades.length);
assert(ent.meta.governorate==='الضالع');

// 3) كشوف رسمية لكل صف وجنس
const d={exam:{school:'مدرسة سعد بن عبادة',year:'2026/2027'},schoolMeta:meta,weights:{monthly:20,term:30,final:50},
  subjects:['رياضيات','عربي'],feeDefault:5000,classes:[],
  monthlyAttendance:{'2026-12':{'1001|أحمد محمد علي':{0:'غ',1:'هـ',2:'غ'}}},
  students:[
    {name:'أحمد محمد علي',seat:'1001',className:'الصف التاسع أ',gender:'بنين',feeAmount:5000,
     payments:[{amount:2000,receipt:'77',date:'2026-12-01'}],
     grades:[{subject:'رياضيات',score:45,max:50},{subject:'عربي',score:40,max:50},{subject:'شهري',score:80,max:100},{subject:'فصلي',score:90,max:100},{subject:'نهائي',score:100,max:100}]},
    {name:'فاطمة خالد السقاف',seat:'1501',className:'الصف التاسع أ',gender:'بنات',payments:[],
     grades:[{subject:'رياضيات',score:48,max:50}]},
    {name:'يوسف عمر',seat:'2001',className:'الصف الثامن ب',gender:'بنين',payments:[],grades:[]}]};
assert(classList(d).length===2);
const att=buildKashf(d,'الصف التاسع أ','بنين','attendance');
assert(att.html.includes('الأسبوع الأول')&&att.html.includes('الأسبوع الرابع')&&att.html.includes('السبت')&&att.html.includes('الأربعاء'));
assert(att.html.includes('مكتب التربية والتعليم محافظة الضالع')&&att.html.includes('توقيع المعلم'));
assert(!att.html.includes('فاطمة'),'boys only');
assert(att.rows[1].at(-2)===2&&att.rows[1].at(-1)===1,'att totals '+att.rows[1]);
const fees=buildKashf(d,'الصف التاسع أ','الكل','fees');
assert(fees.html.includes('#77')&&fees.rows[1][5]===3000,'fees remaining');
const tot=buildKashf(d,'الصف التاسع أ','بنين','totals');
assert(tot.rows[1][6]===93,'weighted '+tot.rows[1]);
const gr=buildKashf(d,'الصف التاسع أ','بنات','grades');
assert(gr.html.includes('فاطمة')&&!gr.html.includes('أحمد'),'girls only');
console.log('test-kashf24: PASS');
