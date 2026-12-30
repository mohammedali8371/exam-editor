// 4.2: الشهادات الفاخرة والقوالب المرجعية حُذفت؛ المعاينة العامة باقية
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['goldMedal','blueStars','islamicOrnament','pinkThanks','greenThanks','blackGoldLux','floralFrame','quranHonor','idealTeacher',
 'refRollcall','refControl','refCommittee','refProgressCard','refYearWork','refContribution','refRasd','CERT_READY_PHRASES','certPhrasePicker'])
  assert(!html.includes(x),'removed in 4.2: '+x);
for(const x of ['الإصدار 4.2','generic:','surface:'])assert(html.includes(x),x);
assert(readme.includes('الإصدار 4.2'),'readme 4.2');
assert.equal([...html.matchAll(/\{id:'[A-Za-z0-9]+',cat:'(certs|lists|cards|notices|exam)'/g)].length,0,'zero ready templates');
console.log('luxury27 OK: zero ready templates in 4.2');
