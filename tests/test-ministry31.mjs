// 4.2: قسم الشهادات الوزارية وبطاقة الطالب حُذفا كاملة
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['tab-ministry','الشهادات الوزارية','yeMinistryFinal','cert31Html','blueCard31','minPreviewFs','minPrint','__ministry31',"goTab('ministry')"])
  assert(!html.includes(x),'removed in 4.2: '+x);
assert(html.includes('الإصدار 4.2')&&readme.includes('الإصدار 4.2'),'4.2 markers');
assert(manifest.includes('android:versionCode="25"')&&manifest.includes('android:versionName="4.3"'),'manifest 4.2');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
// الكشوف المولدة من بيانات المعلم باقية
for(const x of ['buildKashf','printResults','tab-kashf'])assert(html.includes(x),x);
console.log('ministry31 OK: ministry certificates removed, kashf remains');
