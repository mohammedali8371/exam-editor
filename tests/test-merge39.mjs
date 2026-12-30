import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');
for(const x of ['الإصدار 3.9 — الشهائد بطير مدرستي وتنظيمها كما في صور محمد تماماً','certTop39','الشهائد','النموذج الأول · عمودي','النموذج الثاني · أفقي','الوجه الأول','الوجه الثاني','ملاحظات هامة','قبول جميع صيغ الملفات','المساعد الذكي','حقوق المهندس محمد البخيتي المقفلة','eagleSvg32','viewBox="0 0 260 190"'])
  assert(html.includes(x),x);
assert(manifest.includes('android:versionCode="21"')&&manifest.includes('android:versionName="3.9"'));
console.log('merge39 OK');
