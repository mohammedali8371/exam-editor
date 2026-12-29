// 2.7: شهادات فاخرة + قوالب مرجعية + ورقة امتحان رسمية + معاينة كل الأقسام
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['الإصدار 2.7','goldMedal','blueStars','islamicOrnament','pinkThanks','greenThanks','blackGoldLux','floralFrame','quranHonor','idealTeacher',
 'refRollcall','refControl','refCommittee','refProgressCard','refYearWork','refContribution','refRasd','CERT_READY_PHRASES','certPhrasePicker',
 '2.7 فخامة شاملة','generic:','surface:'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 2.7'),'readme 2.7');
const certIds=[...html.matchAll(/\{id:'([A-Za-z0-9]+)',cat:'certs'/g)].map(m=>m[1]);
const docIds=[...html.matchAll(/\{id:'([A-Za-z0-9]+)',cat:'(lists|cards|notices|exam)'/g)].map(m=>m[1]);
assert(certIds.length>=27,'certs '+certIds.length);
assert(docIds.length>=31,'docs '+docIds.length);
assert.equal(new Set([...certIds,...docIds]).size,certIds.length+docIds.length,'unique ids');
console.log('luxury27 OK certs='+certIds.length+' docs='+docIds.length+' total='+(certIds.length+docIds.length));
