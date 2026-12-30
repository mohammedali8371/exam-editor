// حقوق أسفل كل مطبوعة دون استثناء + قسم عن التطبيق (الشهادات محذوفة في 4.2)
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
// about section + numbers + bird
for(const x of ['tab-about','عن التطبيق','+967716796302','+967770256885','birdLogo','printResults','rightsLineHtml','RIGHTS_LINE','الإصدار 4.2'])assert(html.includes(x),x);
for(const x of ['printFinalCertificate','printCertificate','tab-ministry','CERT_TEMPLATES'])assert(!html.includes(x),'removed in 4.2: '+x);
// extract pure-ish print helpers and run them
const grab=(name)=>{const i=html.indexOf('function '+name);assert(i>=0,name);let d=0,j=html.indexOf('{',i);for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const code=[grab('escapeHtml'),grab('clampNum'),grab('defaultTemplate'),grab('normalizeTemplate'),
 'const PAPER_SIZES_CM={A3:[29.7,42],A4:[21,29.7],A5:[14.8,21],Letter:[21.59,27.94]};',
 grab('paperDimensionsCm'),grab('printPageCss'),grab('activeTemplate'),grab('templateHeaderHtml'),grab('rightsLineHtml'),grab('applyPrintTemplate'),
 'globalThis.__apply=applyPrintTemplate;'].join('\n');
const documentStub={getElementById:()=>({}),createElement:()=>({}),head:{appendChild(){}}};
new Function('document','loadData',code)(documentStub,()=>({templates:[],activeTemplateId:'',exam:{school:'مدرسة تجريبية'}}));
const d={templates:[],activeTemplateId:'',exam:{school:'مدرسة تجريبية'}};
const exam=globalThis.__apply(d,'امتحان','<p>سؤال</p>');
assert((exam.match(/rightsLine/g)||[]).length===1,'rights once on exam');
assert(exam.includes('+967716796302')&&exam.includes('+967770256885')&&exam.includes('المهندس محمد البخيتي'));
assert(!exam.includes('جميع الحقوق محفوظة للمهندس'),'no duplicate old footer');
const cert=globalThis.__apply(d,'نموذج المعلم','<p>نموذجي</p>');
assert(cert.includes('rightsLine'),'teacher model print has rights');
const results=globalThis.__apply(d,'كشف النتائج','<p>نتائج</p>');
assert(results.includes('rightsLine'),'results has rights');
const fin=globalThis.__apply(d,'كشف','<p>كشف</p>');
assert(fin.includes('rightsLine')&&fin.includes('716796302'),'every print carries locked rights in 4.2');
// custom template footer preserved once, rights still enforced
const d2={templates:[{id:'t',footer:'شعار المدرسة التعليمي'}],activeTemplateId:'t',exam:{school:'س'}};
const custom=globalThis.__apply(d2,'كشف','<p>x</p>');
assert(custom.includes('شعار المدرسة التعليمي')&&(custom.match(/rightsLine/g)||[]).length===1);
console.log('test-rights-about: ALL PASS');
