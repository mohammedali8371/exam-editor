// 3.1: الشهادات الوزارية + بطاقة الطالب الزرقاء + أسلوب التطبيقين
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.2','tab-ministry','الشهادات الوزارية','yeMinistryFinal','cert31Html','blueCard31',
 'بيانات الطالب','الرقم المدرسي','الرقم الوطني','تاريخ ومكان الميلاد',
 'شهادة تقييم التلميذ في أعمال السنة والاختبارات المدرسية لمرحلة التعليم الأساسي',
 "STUDENT'S ACADEMIC CONDUCT AND FINAL EXAM EVALUATION FOR THE BASIC EDUCATION LEVEL",
 'Republic of Yemen','Ministry Of Education and Scientific Research','EXAMS HEAD OFFICE',
 'الجمهورية اليمنية','وزارة التربية والتعليم والبحث العلمي','الإدارة العامة للاختبارات',
 'First Semester','Second Semester','Resultant','المحصلة','الاختبار','الإجمالي',
 "Holy Qur'an",'Islamic Education','Arabic Language','English Language','Mathematics','Science','Social Studies','Behavior',
 'القرآن الكريم','التربية الإسلامية','اللغة العربية','اللغة الإنجليزية','الرياضيات','العلوم','الاجتماعيات','السلوك',
 'IN NUMBERS','IN LETTERS','words31','مجموع الدرجات','Percentage%','النسبة%','Average','Position','الترتيب','التقدير','النتيجة',
 'Education Office Approval','District Education Office Approval','Principal Signature','ختم المدرسة',
 'اعتماد مكتب التربية والتعليم بالمحافظة','اعتماد إدارة التربية والتعليم بالمديرية',
 'minPreviewFs','minPrint','minPrintCard','modules31','أقسام المنظومة المدرسية',
 "goTab('ministry')","'ministry'","noRights:true,paper:'A4'"])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 3.2'),'readme 3.2');
assert(manifest.includes('android:versionCode="22"')&&manifest.includes('android:versionName="4.0"'),'manifest 3.3');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
// الشهادة الوزارية أول المعرض وزر النهائية يستخدمها دون حقوق
assert(html.indexOf("CERT_TEMPLATES.unshift({id:'yeMinistryFinal'")>0,'ministry first');
assert(html.includes('cert31Html(d,s),{raw:true,noRights:true'),'final no rights');
console.log('ministry31 OK');
