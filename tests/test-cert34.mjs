// 3.4: الشهائد وجه أول/ثاني + نموذج عمودي/أفقي + فلاتر + مشروع GitHub خاص
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.4','certModels34','النموذج الأول · عمودي','النموذج الثاني · أفقي',
 'certFilters34','كل الصفوف','كل الشعب','الطلاب','العدد','certStudentRow34','رقم الجلوس',
 'الوجه الأول','الوجه الثاني','back34Html','faces34Html','ملاحظات هامة',
 "STUDENT\\'S ACADEMIC CONDUCT AND FINAL EXAM EVALUATION FOR THE BASIC EDUCATION LEVEL",
 'GRADES 1-8 BASIC LEVEL','Academic Year:','اسم التلميذ:','1448',
 'أي كشط أو تعديل في هذه الوثيقة يبطلها','certModel34','certFilter34','certPick34',
 'مستودع خاص على GitHub','noRights:true'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 3.4'),'readme 3.4');
assert(manifest.includes('android:versionCode="16"')&&manifest.includes('android:versionName="3.4"'),'manifest 3.4');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
console.log('cert34 OK');
