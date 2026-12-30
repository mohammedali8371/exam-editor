import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.7 — دمج التطبيقين: مدرستي أساساً كاملاً','__merge37','قوالب مدرستي — الشهائد والكشوف كما هي','دون أي تصميم أو قالب من عندنا','merge37Note'])
  assert(html.includes(x),x);
assert(manifest.includes('android:versionCode="19"')&&manifest.includes('android:versionName="3.7"'));
console.log('merge37 OK');
