// 3.0: النماذج الرسمية للجمهورية افتراضية للشهادات والنتائج
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['الإصدار 3.0','yeOfficialBasic','yeOfficialSecondary','yeThanksOfficial','yeFinalOfficial','yeResultCert',
 'yeResultsOfficial','yeResultsMahsala','yeStudentResult','cert30','results30','head30','cornerSvg','medal30','stamp30',
 'شهادة تقدير رسمية — أساسي','كشف نتائج رسمي — الجمهورية','بطاقة نتيجة طالب رسمية',
 "selectedCertId='yeOfficialBasic'","certTemplateById('yeOfficialBasic')","certTemplateById('yeFinalOfficial')",
 "printTemplateById('yeResultsOfficial')",'محصلة','أخير','نسبة النجاح','الترتيب','ختم'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 3.0'),'readme 3.0');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
// الرسمية في أول المعرض
assert(html.indexOf("unshiftNew(CERT_TEMPLATES,CERT30)")>0,'unshift certs');
assert(html.indexOf("unshiftNew(DOC_TEMPLATES,DOC30)")>0,'unshift docs');
console.log('official30 OK');
