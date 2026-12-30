import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.8 — الشهائد حق تطبيق مدرستي نفسه لا حق تطبيقنا','دون أي تعديل أو تصميم من عندنا','قبول جميع صيغ الملفات','المساعد الذكي','حقوق المهندس محمد البخيتي المقفلة'])
  assert(html.includes(x),x);
// prune keeps only Madrasaty/official template ids
assert(html.includes(String.raw`var KEEP=/^(ye|madrasaty|ref|saad)/;`),'KEEP tightened');
assert(!html.includes('cardSeat|cardStudent'),'our card templates pruned');
assert(manifest.includes('android:versionCode="22"')&&manifest.includes('android:versionName="4.0"'));
console.log('merge38 OK');
