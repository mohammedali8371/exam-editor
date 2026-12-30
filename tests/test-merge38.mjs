// 4.2: لا قوالب مرجعية ولا شهادات من أي مصدر؛ ملفات المعلم وحده في مجلداته
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['__merge37','merge37Note','CERT_TEMPLATES','DOC_TEMPLATES','tab-ministry','protected_bundled','protected_certificates'])
  assert(!html.includes(x),'removed/absent in 4.2: '+x);
for(const x of ['الإصدار 4.2','ملفاتي / المجلدات','المساعد الذكي','© جميع الحقوق محفوظة للمهندس محمد البخيتي'])
  assert(html.includes(x),x);
assert(manifest.includes('android:versionCode="24"')&&manifest.includes('android:versionName="4.2"'),'manifest 4.2');
console.log('merge38 OK: no reference templates in 4.2');
