// 4.3: ترتيب المصدر، أقسام جديدة، إحصائيات، مساعد أوامر بمعاينة وتراجع، ترحيل 4.2
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');

assert(manifest.includes('android:versionCode="25"')&&manifest.includes('android:versionName="4.3"'),'manifest 4.3/25');
assert(manifest.includes('com.mohammedalbakhti.exameditor')&&!manifest.includes('ye.muallim'),'package unchanged');
assert(manifest.includes('android:minSdkVersion="24"'),'minSdk 24');
assert(html.includes('الإصدار 4.3'),'about 4.3');
for(const x of ['tab-grades43','tab-attendance43','tab-subjects43','tab-teachers43','tab-timetable43','tab-reports43',
  'tabsCard43','stats43','sections43','© جميع الحقوق محفوظة للمهندس محمد البخيتي',
  '+967716796302','+967770256885','copyActivationMsg43','guardRights43'])
  assert(html.includes(x),x);
for(const x of ['tab-ministry','CERT_TEMPLATES','printCertificate','certHtml'])
  assert(!html.includes(x),'no certificates/templates: '+x);

// أيقونات التطبيق بكل الكثافات + دائرية + تكيفية
for(const d of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi']){
  for(const f of ['ic_launcher.png','ic_launcher_round.png']){
    const p=new URL('../android/project/res/mipmap-'+d+'/'+f,import.meta.url);
    assert(fs.existsSync(p)&&fs.statSync(p).size>500,d+'/'+f);
  }
}
assert(fs.existsSync(new URL('../android/project/res/mipmap-anydpi-v26/ic_launcher.xml',import.meta.url)),'adaptive icon');
assert(fs.existsSync(new URL('../android/project/res/mipmap-anydpi-v26/ic_launcher_round.xml',import.meta.url)),'adaptive round');

const grab=(name)=>{const i=html.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const navStart=html.indexOf('var NAV43=');const navEnd=html.indexOf('];',navStart)+2;
const wordsStart=html.indexOf('var NAV_WORDS43=');const wordsEnd=html.indexOf('];',wordsStart)+2;
const code=[
 'function normalizeGender(g){return g==="بنات"?"بنات":"بنين"}',
 html.slice(navStart,navEnd),html.slice(wordsStart,wordsEnd),
 grab('arDigits'),grab('pctOf43'),grab('stats43'),grab('planBoost43'),
 grab('applyBoost43'),grab('undoBoost43'),grab('migrate43'),grab('parseAssistant43'),
 'globalThis.__={NAV43,stats43,planBoost43,applyBoost43,undoBoost43,migrate43,parseAssistant43};'
].join('\n');
new Function(code)();
const {NAV43,stats43,planBoost43,applyBoost43,undoBoost43,migrate43,parseAssistant43}=globalThis.__;

// ترتيب المصدر حرفياً ثم إضافاتنا
assert.deepEqual(NAV43.slice(0,11).map(n=>n[1]),
  ['الرئيسية','الطلاب','الاختبارات','الدرجات','الحضور','المواد','المعلمون','الجدول','النماذج','التقارير','المدرسة']);
assert.deepEqual(NAV43.slice(11,16).map(n=>n[1]),
  ['اللجان','الكشوف','ملفاتي / المجلدات','المساعد','عن التطبيق']);
for(const n of NAV43){assert(n[2]&&n[3].startsWith('#'),'icon+color '+n[1])}

// بيانات تجريبية: طالب ينقصه 15 بالضبط، وآخر ناجح، وبنت منفصلة
const today='2026-12-30';
const data42={ // شكل بيانات 4.2 المحفوظة (بلا teachers43/subjects43)
  students:[
    {name:'أحمد علي',gender:'بنين',className:'الصف التاسع - أ',seat:'1001',
     grades:[{subject:'رياضيات',score:20,max:50},{subject:'عربي',score:15,max:50}]}, // 35/100 ينقصه 15
    {name:'سالم محمد',gender:'بنين',className:'الصف التاسع - أ',seat:'1002',
     grades:[{subject:'رياضيات',score:45,max:50},{subject:'عربي',score:40,max:50}]},
    {name:'خالد حسن',gender:'بنين',className:'الصف الثامن - ب',seat:'1003',
     grades:[{subject:'رياضيات',score:10,max:50},{subject:'عربي',score:10,max:50}]}, // ينقصه 30
    {name:'فاطمة علي',gender:'بنات',className:'الصف التاسع - أ',seat:'1501',
     grades:[{subject:'رياضيات',score:20,max:50},{subject:'عربي',score:15,max:50}]}
  ],
  classes:[],timetable:[{day:'السبت',period:1,time:'8:00',className:'الصف التاسع - أ',subject:'رياضيات'}],
  attendance:{[today]:{'أحمد علي':'غائب','سالم محمد':'حاضر','فاطمة علي':'غائب'}},
  designs:[{name:'نموذجي'}],questions:[{text:'س'}],subjects:['رياضيات','عربي'],
  committees:[],bank:[],schoolMeta:{school:'مدرستي التجريبية'}
};
const migrated=migrate43(JSON.parse(JSON.stringify(data42)));
assert.equal(migrated.students.length,4,'migration keeps students');
assert.deepEqual(migrated.teachers43,[],'teachers43 default empty');
assert.deepEqual(migrated.subjects43.map(s=>s.name),['رياضيات','عربي'],'subjects43 from 4.2 subjects');
assert.equal(migrated.timetable.length,1,'migration keeps timetable');
assert.equal(migrated.schoolMeta.school,'مدرستي التجريبية','migration keeps school meta');

// إحصائيات الرئيسية (بنين فقط)
const st=stats43(migrated,'بنين',today);
assert.equal(st.students,3);assert.equal(st.sections,2);assert.equal(st.savedExams,2);
assert.equal(st.absentToday,1);assert.equal(st.teachers,0);
assert.equal(st.passRate,33.3);assert.equal(st.byClass['الصف التاسع - أ'],2);

// معاينة تعديل الدرجات: من تنقصه 15 أو أقل فقط، وبنين فقط
const plan=planBoost43(migrated.students,15,'بنين');
assert.equal(plan.items.length,1,'only Ahmed qualifies');
assert.equal(plan.items[0].name,'أحمد علي');assert.equal(plan.items[0].missing,15);
assert.equal(plan.items[0].before,35);assert.equal(plan.items[0].after,50);
const sumChanges=plan.items[0].changes.reduce((a,c)=>a+(c.to-c.from),0);
assert.equal(sumChanges,15,'distribution sums to 15');
for(const c of plan.items[0].changes)assert(c.to<=50,'never above max');
// المعاينة لا تغيّر البيانات
assert.equal(migrated.students[0].grades[0].score,20,'preview does not mutate');
// التنفيذ ثم التراجع
const snap=applyBoost43(migrated,plan);
const total=migrated.students[0].grades.reduce((a,g)=>a+g.score,0);
assert.equal(total,50,'applied to pass mark');
assert.equal(migrated.students[3].grades[0].score,20,'girls untouched');
undoBoost43(migrated,snap);
assert.equal(migrated.students[0].grades.reduce((a,g)=>a+g.score,0),35,'undo restores exactly');

// فهم أوامر المساعد العربية
assert.deepEqual(parseAssistant43('الطالب الذي تنقصه 15 درجة للنجاح أضف له 15'),{kind:'boost',amount:15});
assert.deepEqual(parseAssistant43('الطالب الذي تنقصه ١٥ درجة للنجاح أضف له ١٥'),{kind:'boost',amount:15});
assert.equal(parseAssistant43('من المتفوقون؟').kind,'top');
assert.equal(parseAssistant43('من المتعثرون؟').kind,'struggling');
assert.equal(parseAssistant43('الغياب المتكرر').kind,'absence');
assert.equal(parseAssistant43('لخص النتائج').kind,'summary');
assert.equal(parseAssistant43('افتح الدرجات').tab,'grades43');
assert.equal(parseAssistant43('اذهب إلى الجدول').tab,'timetable43');
assert.equal(parseAssistant43('افتح المعلمون').tab,'teachers43');
const srch=parseAssistant43('ابحث عن الطالب أحمد علي');
assert.equal(srch.kind,'search');assert(srch.name.includes('أحمد'));
const qs=parseAssistant43('اقترح أسئلة رياضيات للصف التاسع');
assert.equal(qs.kind,'questions');assert.equal(qs.subject,'رياضيات');assert(qs.className.includes('التاسع'));

console.log('43 order/assistant OK: source order, stats, boost preview/apply/undo, migration, commands');
