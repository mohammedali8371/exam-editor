// 4.2: معرض القوالب حُذف؛ إعدادات الطباعة والترويسة والحقوق والترحيل باقية
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['galleryCats','certGallery','tplGalleryBox','id="teacherPhrase"','phraseScope','printCustoms:{},','CERT_TEMPLATES','DOC_TEMPLATES','معرض القوالب الجاهزة'])
  assert(!html.includes(x),'removed in 4.2: '+x);
for(const x of ['الإصدار 4.2','إعدادات الطباعة والترويسة','ثبّت التحديث فوق النسخة السابقة دون حذفها',
  "localStorage.getItem('ee_users')","'ee_data_'+session.email.toLowerCase()","'ee_device_id'","'ee_open_mode'"])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 4.2')&&readme.includes('ثبّت التحديث فوق النسخة السابقة دون حذفها'),'readme 4.2 + update-in-place');
const rightsCss=html.match(/\.rightsLine\{[^}]+\}/)[0];
assert(rightsCss.includes('font-size:7pt')&&rightsCss.includes('border:0')&&rightsCss.includes('white-space:nowrap'),rightsCss);
const grab=(name)=>{const i=html.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=html.indexOf('{',i);for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
let capturedStyle='';
const documentStub={getElementById:()=>null,createElement:()=>({set textContent(v){capturedStyle=v},get textContent(){return capturedStyle}}),head:{appendChild(){}}};
const code=[grab('escapeHtml'),grab('clampNum'),grab('defaultTemplate'),
 'const PAPER_SIZES_CM={A3:[29.7,42],A4:[21,29.7],A5:[14.8,21],Letter:[21.59,27.94]};',
 grab('normalizeTemplate'),grab('paperDimensionsCm'),grab('printPageCss'),grab('activeTemplate'),
 grab('normalizeQuestionImages'),grab('normalizeQuestion'),grab('emptyData'),grab('normalizeData'),
 grab('paperSetupFromCustom'),grab('paperDimsForSetup'),grab('templateHeaderHtml'),grab('rightsLineHtml'),grab('applyPrintTemplate'),
 'globalThis.__={normalizeData,emptyData,applyPrintTemplate,paperSetupFromCustom,paperDimsForSetup};'].join('\n');
new Function('document',code)(documentStub);
const {normalizeData,emptyData,applyPrintTemplate,paperSetupFromCustom,paperDimsForSetup}=globalThis.__;
// حجم/اتجاه الورقة من إعدادات الطباعة
assert.deepEqual(paperDimsForSetup(paperSetupFromCustom({paper:'A5',orientation:'landscape'})),[21,14.8]);
const d={exam:{school:'مدرسة تجريبية'},templates:[],activeTemplateId:''};
const printed=applyPrintTemplate(d,'كشف','<p>نتائج</p>',{paperSetup:paperSetupFromCustom({paper:'A5',orientation:'landscape'})});
assert(printed.includes('rightsLine')&&printed.includes('+967716796302'),'locked rights once');
assert.equal((printed.match(/rightsLine/g)||[]).length,1,'rights exactly once');
// ترحيل: بيانات الشهادات/القوالب القديمة تُحذف وباقي العمل يبقى
const old={exam:{school:'مدرستي القديمة',subject:'عربي'},questions:[{text:'سؤال قديم',marks:2}],
 students:[{name:'طالب قديم',seat:'7',className:'الأول',teacherPhrase:'عبارة قديمة',grades:[{score:9,max:10}]}],
 bank:[],attendance:{'2026-01-01':{'طالب قديم':'حاضر'}},committees:[{name:'اللجنة 1',students:[]}],
 templates:[{id:'mine',name:'إعدادي',school:'مدرستي القديمة',paper:'A5',orientation:'landscape'}],activeTemplateId:'mine',
 designs:[{name:'نموذجي',kind:'word',html:'<p>عملي</p>'},{name:'نهائية قديمة',kind:'word',final:true,html:'<p>x</p>'}],
 printCustoms:{gold:{phrase:'قديم'}},teacherPhrase:'عبارة عامة قديمة'};
const m=normalizeData(JSON.parse(JSON.stringify(old)));
assert(m.exam.school==='مدرستي القديمة'&&m.students[0].name==='طالب قديم'&&m.questions[0].text==='سؤال قديم','work preserved');
assert(m.templates[0].id==='mine'&&m.templates[0].paper==='A5','print settings preserved');
assert(m.designs.length===1&&m.designs[0].name==='نموذجي','own blank design kept, final-cert design dropped');
assert(!('printCustoms' in m)&&!('teacherPhrase' in m)&&!('teacherPhrase' in m.students[0]),'old cert/template data removed');
assert(!('printCustoms' in emptyData())&&!('teacherPhrase' in emptyData()),'empty data has no cert fields');
console.log('test-templates23: ALL PASS (gallery removed; print settings, rights, migration)');
