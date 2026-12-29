// 2.8: فصل صارم بنين/بنات عند دخول الأقسام + مساعد ذكي محلي
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['الإصدار 2.8','genderOverlay','pickGender','goTab','setActiveGender','switchGender',
 'كشوف بنين','كشوف بنات','tab-ai','المساعد الذكي المحلي','دون إنترنت ودون سيرفر ودون أي تكلفة',
 'aiAnalyze','aiBalancedCommittees','aiSuggestedQuestions','aiCommand','committeeGenderOf',
 'cert28','results28','saadMahsala','saadMonthly','كشف المحصلة الأولى ونصف العام','محرم','ربيع أول','واجبات','مواظبة','showHelp','showGuide','toggleEditAnywhere','شرح هذا القسم','دليل الاستخدام','data-rights-locked','restoreRightsLines','RIGHTS_LOCKED_TEXT','تذييل إضافي اختياري','سطر حقوق المطوّر الصغير أسفل كل ورقة ثابت','madrasatyBasic','madrasatySecondary','editor38Gold','editor38Final','refResultsOfficial','refResults38','officialResultsHtml','بِسْمِ اللَّهِ'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 2.8'),'readme 2.8');
// لا خيار «الكل» للجنس في الواجهات الأساسية
assert(!html.includes('id="genderAllBtn"'),'no genderAllBtn');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'heads say بنين/بنات only');
assert(!html.includes('<select id="kashfGender"><option>الكل</option>'),'kashf gender no all');
assert(!html.includes("['الكل','بنين','بنات']"),'students tabs no all');
// كل أزرار التنقل للأقسام تمر باختيار الصنف
for(const t of ['school','students','teacher','committees','designer','kashf','ai'])
  assert(html.includes(`onclick="goTab('${t}')"`),'goTab '+t);
// منطق المساعد واللجان المنفصلة: استخراج الدوال النقية وتجربتها
const grab=(name)=>{const i=html.indexOf('function '+name);assert(i>=0,name);
  let depth=0,j=html.indexOf('{',i);const start=i;
  for(let k=j;k<html.length;k++){if(html[k]==='{')depth++;else if(html[k]==='}'){depth--;if(!depth)return html.slice(start,k+1)}}
  throw new Error('unbalanced '+name)};
const ctx={};
const bankStart=html.indexOf('const AI_QUESTION_BANK');const bankEnd=html.indexOf('function aiSuggestedQuestions');
const code=['normalizeGender','aiStudents','aiPct','aiAbsenceCount','aiAnalyze','aiBalancedCommittees','aiSuggestedQuestions','distributeCommitteesData','committeeGenderOf']
  .map(grab).join('\n')+'\n'+html.slice(bankStart,bankEnd)+`
const FEMALE_NAMES=['فاطمة','مريم'];
let activeGender='بنين';
const d={students:[
 {name:'أحمد علي',seat:'1001',className:'التاسع',gender:'بنين',grades:[{subject:'رياضيات',score:20,max:100},{subject:'عربي',score:30,max:100}]},
 {name:'يوسف عمر',seat:'1001',className:'التاسع',gender:'بنين',grades:[{subject:'رياضيات',score:90,max:100}]},
 {name:'فاطمة خالد',seat:'1501',className:'التاسع',gender:'بنات',grades:[{subject:'رياضيات',score:95,max:100}]},
 {name:'مريم سامي',seat:'',className:'التاسع',gender:'بنات',grades:[{subject:'رياضيات',score:120,max:100}]}],
 attendance:{'2026-12-01':{'أحمد علي':'غائب'},'2026-12-02':{'أحمد علي':'غائب'},'2026-12-03':{'أحمد علي':'غائب'}},
 monthlyAttendance:{},committees:[]};
const boys=aiAnalyze(d,'بنين'),girls=aiAnalyze(d,'بنات');
if(boys.count!==2||girls.count!==2)throw new Error('counts');
if(boys.struggling.length!==1||boys.struggling[0].s.name!=='أحمد علي')throw new Error('struggling');
if(boys.absence[0].absent!==3)throw new Error('absence');
if(!boys.errors.some(e=>e.includes('رقم جلوس مكرر')))throw new Error('dup seat');
if(!girls.errors.some(e=>e.includes('أكبر من النهاية')))throw new Error('grade>max');
if(boys.subjects[0].name!=='عربي')throw new Error('hard subject');
const groups=aiBalancedCommittees(d,'بنات',1);
if(groups.length!==2||groups.some(g=>g.students.some(s=>s.gender!=='بنات')))throw new Error('balanced girls only');
const comms=distributeCommitteesData(d.students,1,'اللجنة',1,'sequential');
if(comms.length!==4)throw new Error('committees '+comms.length);
for(const c of comms){const gs=new Set(c.students.map(s=>s.gender));if(gs.size!==1)throw new Error('mixed committee '+c.name)}
if(committeeGenderOf(comms.find(c=>c.gender==='بنات'),d)!=='بنات')throw new Error('committee gender');
const sug=aiSuggestedQuestions('رياضيات','الصف التاسع');
if(sug.questions.length<4)throw new Error('questions');
console.log('gender-ai28 OK boys='+boys.count+' girls='+girls.count+' committees='+comms.length);`;
const FEMALE_NAMES=['فاطمة','مريم','نور','سارة','هند','ريم','ليلى','خديجة','عائشة','زينب'];
eval(code.replace("const FEMALE_NAMES=['فاطمة','مريم'];","") .replace('let activeGender','var activeGender'));
// normalizeGender يحتاج FEMALE_NAMES من التطبيق
