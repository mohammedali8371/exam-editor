// 4.2: محرر نماذج فارغة فقط — لا معرض ولا شهادات جاهزة؛ المعلم يصمم أو يرفع نموذجه
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
for(const x of ['tab-designer','محرر النماذج الفارغة','قسم وورد','قسم فوتوشوب','psLayer','psPrintHtml','saveDesign','printDesign','designs:[]','designCtx','fillVars','wordNew','psNew','designStudent'])
  assert(html.includes(x),x);
for(const x of ['CERT_TEMPLATES','DOC_TEMPLATES','certHtml','docTemplateHtml','certGallery','galleryCats','printReadyCert','loadCertIntoWord','شهادة تقدير</h1>','تُمنح هذه الشهادة'])
  assert(!html.includes(x),'removed in 4.2: '+x);
// المحرر يبدأ فارغاً تماماً
assert(html.includes("$('wordPage').innerHTML='<p><br></p>'"),'word starts blank');
assert(html.includes('psLayersState=[]'),'layers start blank');
// متغيرات الطالب في نموذج المعلم نفسه ما تزال تعمل
const grab=(name)=>{const i=html.indexOf('function '+name);assert(i>=0,name);let d=0,j=html.indexOf('{',i);for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const fillVarsLine=html.split('\n').find(l=>l.startsWith('function fillVars'));
const code=["const $=id=>({value:''});",grab('escapeHtml'),grab('studentPct'),grab('gradeLabel'),grab('designCtx'),fillVarsLine,
 'globalThis.__={designCtx,fillVars};'].join('\n');
new Function(code)();
const {designCtx,fillVars}=globalThis.__;
const d={exam:{school:'مدرسة تجريبية',subject:'رياضيات',className:'التاسع',year:'2026/2027',term:'الأول'}};
const s={name:'أحمد محمد علي',className:'التاسع أ',seat:'1001',grades:[{score:45,max:50},{score:38,max:40}]};
const ctx=designCtx(d,s);
assert(ctx['اسم الطالب']==='أحمد محمد علي'&&ctx['النسبة']==='92.2%'&&ctx['التقدير']==='ممتاز',JSON.stringify(ctx));
assert(fillVars('الطالب {{اسم الطالب}} — {{التقدير}}',ctx)==='الطالب أحمد محمد علي — ممتاز');
console.log('test-designer: ALL PASS (blank editor, no ready certificates)');
