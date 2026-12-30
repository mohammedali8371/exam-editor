// 3.2: مطابقة النماذج + تقسيم اللجان باختيار الفصول أبجدياً
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.2','eagleSvg32','photo31','blank31','wm31','bcSchool','bcClass',
 'committeeClasses32','selectedCommitteeClasses32','distributeSelectedCommittees32','arabicCompare32','classList32',
 'من أي فصول يتم التوزيع','حسب الحروف الأبجدية','تقسيم اللجان وأرقام الجلوس من الفصول المختارة',
 'قطاع المناهج وتخطيط التعليم','CURRICULUM AND EDUCATION PLANNING SECTOR','صورة','fromSeat','toSeat','committeeSelection32'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 3.2'),'readme 3.2');
assert(manifest.includes('android:versionCode="19"')&&manifest.includes('android:versionName="3.7"'),'manifest 3.3');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
// منطق اللجان فعلياً
const start=html.indexOf('function defaultTemplate');const end=html.indexOf('let pendingTemplateLogo');
const ngStart=html.indexOf('const FEMALE_NAMES');const ngEnd=html.indexOf('function setGenderFilter');
const code='function escapeHtml(s){return String(s??"")}\n'+html.slice(ngStart,ngEnd)+'\n'+html.slice(start,end)
 +';return{arabicCompare32,classList32,distributeSelectedCommittees32}';
const {arabicCompare32,classList32,distributeSelectedCommittees32}=new Function(code)();
assert(arabicCompare32('إبراهيم قاسم','أحمد محمد')<0,'إبراهيم قبل أحمد');
assert(arabicCompare32('آمنة علي','بشرى علي')<0,'آمنة قبل بشرى');
assert(arabicCompare32('فاطمة الزهراء','فاطمه الزهراء')!==undefined);
let students=[
 {name:'محمد علي',className:'الصف التاسع',gender:'بنين',seat:''},
 {name:'إبراهيم قاسم',className:'الصف التاسع',gender:'بنين',seat:''},
 {name:'أحمد محمد',className:'الصف الثامن',gender:'بنين',seat:''},
 {name:'خالد عمر',className:'الصف السابع',gender:'بنين',seat:'9999'},
 {name:'فاطمة خالد',className:'الصف التاسع',gender:'بنات',seat:''},
 {name:'آمنة علي',className:'الصف الثامن',gender:'بنات',seat:''},
 {name:'بشرى سامي',className:'الصف السابع',gender:'بنات',seat:'8888'}];
const classes=classList32(students);
assert.equal(classes.length,3);assert.equal(classes.find(c=>c.name==='الصف التاسع')['بنين'],2);
const r=distributeSelectedCommittees32(students,['الصف التاسع','الصف الثامن'],2,'اللجنة',1,'',1001,4);
assert.equal(r.assigned,5,'المختارة فقط');
const boys=r.committees.filter(c=>c.gender==='بنين'),girls=r.committees.filter(c=>c.gender==='بنات');
assert.deepEqual(boys.flatMap(c=>c.students.map(s=>s.name)),['إبراهيم قاسم','أحمد محمد','محمد علي'],'بنين أبجدي');
assert.deepEqual(boys.flatMap(c=>c.students.map(s=>s.seat)),['1001','1002','1003'],'جلوس متسلسل');
assert.deepEqual(girls.flatMap(c=>c.students.map(s=>s.name)),['آمنة علي','فاطمة خالد'],'بنات أبجدي');
assert.deepEqual(girls.flatMap(c=>c.students.map(s=>s.seat)),['1501','1502'],'بنات نطاق منفصل');
assert.deepEqual(boys.map(c=>c.students.length),[2,1],'سعة اللجنة');
assert.equal(boys[0].fromSeat,'1001');assert.equal(boys[0].toSeat,'1002');
assert.equal(students.find(s=>s.name==='خالد عمر').seat,'9999','غير المختار لا يمس');
assert.equal(students.find(s=>s.name==='بشرى سامي').committee,'','غير المختارة بلا لجنة');
assert(r.committees.every(c=>new Set(c.students.map(s=>s.gender)).size===1),'لجان منفصلة');
console.log('match32 OK: نماذج مطابقة + لجان باختيار فصول أبجدياً بنين/بنات');
