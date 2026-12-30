import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.7 — دمج التطبيقين: مدرستي أساساً كاملاً','__merge37','قوالب الشهادات والكشوف المرجعية','من مدرستي دون أي تصميم أو قالب من عندنا','merge37Note','حقوق المهندس محمد البخيتي'])
  assert(html.includes(x),x);
assert(/android:versionCode="(1[9]|2\d)"/.test(manifest));
console.log('merge37 OK');
