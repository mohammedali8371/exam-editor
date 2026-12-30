// 4.2: النماذج الرسمية الجاهزة للشهادات والنتائج حُذفت؛ النتائج من بيانات المعلم باقية
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['yeOfficialBasic','yeOfficialSecondary','yeThanksOfficial','yeFinalOfficial','yeResultCert',
 'yeResultsOfficial','yeResultsMahsala','yeStudentResult','cert30','results30','head30','cornerSvg','medal30','stamp30','__official30'])
  assert(!html.includes(x),'removed in 4.2: '+x);
assert(html.includes('الإصدار 4.2')&&readme.includes('الإصدار 4.2'),'4.2 markers');
for(const x of ['printResults','buildKashf','محصلة','الترتيب'])assert(html.includes(x),x);
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
console.log('official30 OK: ready official forms removed in 4.2');
