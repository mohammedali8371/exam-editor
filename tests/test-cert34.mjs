// 4.2: الشهادات بوجهيها ونماذجها حُذفت كاملة؛ لا قسم ولا قوالب ولا بيانات قديمة
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['certModels34','certFilters34','certStudentRow34','back34Html','faces34Html','certModel34','certTop39','__cert34','__cert39','tab-ministry','CERT_TEMPLATES','DOC_TEMPLATES','certHtml','printReadyCert','printCertificate','printFinalCertificate'])
  assert(!html.includes(x),'removed in 4.2: '+x);
assert(html.includes('الإصدار 4.2')&&readme.includes('الإصدار 4.2'),'4.2 markers');
assert(manifest.includes('android:versionCode="24"')&&manifest.includes('android:versionName="4.2"'),'manifest 4.2');
assert(html.includes('delete d.printCustoms')&&html.includes('delete d.teacherPhrase'),'migration removes old cert/template data');
assert(!html.includes('وحدهم')&&!html.includes('وحدهن'),'بنين/بنات فقط');
console.log('cert34 OK: certificates fully removed in 4.2');
