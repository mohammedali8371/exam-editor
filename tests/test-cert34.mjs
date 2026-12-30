// 3.5: الشهائد كما هي دون تعديل — الشهائد وجه أول/ثاني + نموذج عمودي/أفقي + فلاتر + مشروع GitHub خاص
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.6 — الشهائد والكشوف كما في مدرستي محفوظة عنصراً عنصراً','certModels34','النموذج الأول · عمودي','النموذج الثاني · أفقي',
 'certFilters34','كل الصفوف','كل الشعب','الطلاب','العدد','certStudentRow34','رقم الجلوس',
 'الوجه الأول','الوجه الثاني','back34Html','faces34Html','ملاحظات هامة',
 "STUDENT\\'S ACADEMIC CONDUCT AND FINAL EXAM EVALUATION FOR THE BASIC EDUCATION LEVEL",
 'GRADES 1-8 BASIC LEVEL','Academic Year:','اسم التلميذ:','1448',
 'أي كشط أو تعديل في هذه الوثيقة يبطلها','certModel34','certFilter34','certPick34',
 'مستودع خاص على GitHub','noRights:true'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 3.6 — الشهائد والكشوف كما في مدرستي محفوظة عنصراً عنصراً'),'readme 3.4');
assert(manifest.includes('android:versionCode="23"')&&manifest.includes('android:versionName="4.1"'),'manifest 3.5');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
assert(html.includes('.faces34{grid-template-columns:minmax(0,1fr) minmax(0,1fr)')&&html.includes('zoom:.198'),'وجها الشهادة جنباً إلى جنب كما في الصورة');
console.log('cert35 OK');
// 3.6 exact Madrasaty wording/structure additions
for(const x of ['قطاع المناهج وتخطيط التعليم','CURRICULUM AND EDUCATION PLANNING SECTOR','Academic No.','الرقم الأكاديمي','لا يُعد الطالب ناجحاً ما لم يتم دخوله','يُدوّن اسم التلميذ رباعياً','zoom:.198','@media screen and (max-width:640px){.results30'])
  assert(html.includes(x),x);
console.log('cert36 OK');
