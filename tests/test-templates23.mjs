// ترقية 2.3: معرض قوالب مصنّف + حجم/اتجاه + تحرير سطر وكلمة + عبارة المعلم + تذييل صغير + ترحيل بيانات قديمة دون مسح
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');

// واجهة وإصدار وشرح التحديث فوق النسخة
for(const x of ['الإصدار 2.3','galleryCats','certGallery','printPaper','printOrientation','printPaperWidth','teacherPhrase','phraseScope',
  'editSizePt','editColor','editFont','editWord','tplGalleryBox','wordFontDelta','psFontDelta','معرض القوالب الجاهزة',
  'ثبّت التحديث فوق النسخة السابقة دون حذفها، وستبقى حساباتك وتفعيلك وعملك كله محفوظاً',
  "localStorage.getItem('ee_users')","'ee_data_'+session.email.toLowerCase()","'ee_device_id'","'ee_open_mode'"])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 2.3')&&readme.includes('ثبّت التحديث فوق النسخة السابقة دون حذفها'),'readme 2.3 + update-in-place');

// تذييل صغير جداً بلا حدود/مسافات كبيرة
const rightsCss=html.match(/\.rightsLine\{[^}]+\}/)[0];
assert(rightsCss.includes('font-size:7pt')&&rightsCss.includes('border:0')&&rightsCss.includes('white-space:nowrap'),rightsCss);
assert(!rightsCss.includes('border-top')&&!rightsCss.includes('margin:14px'),rightsCss);

const grab=(name)=>{const i=html.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=html.indexOf('{',i);for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
// كتلة المصمم كاملة: شهادات + كشوف/بطاقات/إشعارات/امتحانات + تخصيص
const designerBlock=html.slice(html.indexOf('const CERT_TEMPLATES='),html.indexOf('function certStudentObj'));
let capturedStyle='';
const documentStub={getElementById:()=>null,createElement:()=>({set textContent(v){capturedStyle=v},get textContent(){return capturedStyle}}),head:{appendChild(){}}};
const code=[
 "const $=id=>id==='certReason2'?{value:'لتميّزه وتفوّقه ممتاز'}:{value:''};",
 grab('escapeHtml'),grab('clampNum'),grab('defaultTemplate'),
 'const PAPER_SIZES_CM={A3:[29.7,42],A4:[21,29.7],A5:[14.8,21],Letter:[21.59,27.94]};',
 grab('normalizeTemplate'),grab('paperDimensionsCm'),grab('printPageCss'),grab('activeTemplate'),
 grab('normalizeQuestionImages'),grab('normalizeQuestion'),grab('emptyData'),grab('normalizeData'),
 grab('studentPct'),grab('gradeLabel'),grab('templateHeaderHtml'),grab('rightsLineHtml'),grab('applyPrintTemplate'),
 designerBlock,
 'globalThis.__={CERT_TEMPLATES,DOC_TEMPLATES,GALLERY_CATEGORIES,galleryTemplates,galleryCounts,printTemplateById,certHtml,docTemplateHtml,normalizePrintCustom,getPrintCustom,savePrintCustomData,paperSetupFromCustom,paperDimsForSetup,paperPreviewStyle,applyPrintTemplate,normalizeData,emptyData};'
].join('\n');
new Function('document','loadData',code)(documentStub,()=>({templates:[],activeTemplateId:'',exam:{school:'مدرسة تجريبية'}}));
const {CERT_TEMPLATES,DOC_TEMPLATES,GALLERY_CATEGORIES,galleryTemplates,galleryCounts,printTemplateById,certHtml,docTemplateHtml,
  normalizePrintCustom,getPrintCustom,savePrintCustomData,paperSetupFromCustom,paperDimsForSetup,paperPreviewStyle,
  applyPrintTemplate,normalizeData,emptyData}=globalThis.__;

// 1) عدد القوالب وتصنيفاتها
const counts=galleryCounts();
assert(CERT_TEMPLATES.length>=16,'certs 16+: '+CERT_TEMPLATES.length);
assert(counts.certs>=16&&counts.lists>=6&&counts.cards>=3&&counts.notices>=3&&counts.exam>=3,JSON.stringify(counts));
assert(counts.all===galleryTemplates().length&&counts.all>=36,'total '+counts.all);
assert(new Set(galleryTemplates().map(t=>t.id)).size===counts.all,'unique ids');
for(const cat of ['certs','lists','cards','notices','exam'])assert(GALLERY_CATEGORIES.some(c=>c.id===cat),cat);
for(const id of ['yemeni','kids','grad','quran','sport','art','listRollcall','listRasd','listContribution','cardStudent','cardProgress','noticeParent','examAnswerSheet'])
  assert(printTemplateById(id).id===id,id);

const d={exam:{school:'مدرسة سعد بن عبادة',subject:'رياضيات',className:'التاسع',year:'2026/2027',term:'الأول'},
  students:[
    {name:'أحمد محمد علي',className:'التاسع أ',seat:'1001',committee:'اللجنة 1',grades:[{subject:'رياضيات',score:45,max:50},{subject:'عربي',score:38,max:40}]},
    {name:'سارة خالد',className:'التاسع أ',seat:'1002',committee:'اللجنة 1',grades:[{subject:'رياضيات',score:40,max:50}]}],
  questions:[{text:'كم ٢+٢؟',marks:5,options:['٣','٤'],answer:'٤'}],behavior:[],templates:[],activeTemplateId:'',printCustoms:{}};
const s=d.students[0];

// كل قالب يُرسم بمعاينة/مطبوعة حقيقية من البيانات الموجودة
for(const t of galleryTemplates()){
  const h=t.cat==='certs'?certHtml(t,d,s):docTemplateHtml(t,d,s,null,{mini:true});
  assert(h.includes(t.kind)&&h.includes('birdLogo')&&h.includes('data-edit='),t.id);
}
assert(docTemplateHtml(printTemplateById('listRollcall'),d,s).includes('حاضر'));
assert(docTemplateHtml(printTemplateById('listRasd'),d,s).includes('رياضيات'));
assert(docTemplateHtml(printTemplateById('listContribution'),d,s).includes('توقيع ولي الأمر'));
assert(docTemplateHtml(printTemplateById('examAnswerSheet'),d,s).includes('ظلّل'));
assert(docTemplateHtml(printTemplateById('noticeParent'),d,s).includes('أحمد محمد علي'));
assert(docTemplateHtml(printTemplateById('cardSeat'),d,s).includes('1001'));

// 2) حجم/اتجاه يؤثر في @page والمعاينة
const setupA5=paperSetupFromCustom({paper:'A5',orientation:'landscape'});
assert.deepEqual(paperDimsForSetup(setupA5),[21,14.8]);
assert(paperPreviewStyle({paper:'A5',orientation:'landscape'}).includes('aspect-ratio:21/14.8'));
const printed=applyPrintTemplate(d,'','<p>شهادة</p>',{raw:true,paperSetup:setupA5});
assert(printed.includes('data-paper="A5"')&&printed.includes('data-orientation="landscape"'),printed.slice(0,200));
assert(capturedStyle.includes('@page{size:21cm 14.8cm'),capturedStyle);
applyPrintTemplate(d,'','<p>x</p>',{raw:true,paperSetup:paperSetupFromCustom({paper:'Custom',orientation:'portrait',paperWidthCm:20,paperHeightCm:10})});
assert(capturedStyle.includes('@page{size:10cm 20cm'),capturedStyle);
applyPrintTemplate(d,'','<p>x</p>',{raw:true,paperSetup:paperSetupFromCustom({paper:'A3',orientation:'landscape'})});
assert(capturedStyle.includes('@page{size:42cm 29.7cm'),capturedStyle);

// 3) تكبير سطر وكلمة وتلوينهما + خط وعريض ونص مخصص
const custom=normalizePrintCustom({paper:'A4',orientation:'landscape',phrase:'أنت ممتاز يا بطل',
  lines:{title:{sizePt:48,color:'#ff0000',font:'Amiri',bold:true},name:{sizePt:36,color:'#00aa55'}},
  word:{text:'ممتاز',sizePt:30,color:'#00aa00',bold:true}});
const cert=certHtml(printTemplateById('gold'),d,s,custom);
assert(cert.includes('data-edit="title"')&&cert.includes('font-size:48pt')&&cert.includes('color:#ff0000')&&cert.includes("font-family:'Amiri'"),'title style');
assert(cert.includes('font-size:36pt')&&cert.includes('color:#00aa55'),'name style');
assert(cert.includes('class="wordStyled"')&&cert.includes('font-size:30pt')&&cert.includes('color:#00aa00'),'word style');
assert(cert.includes('أنت')&&cert.includes('يا بطل'),'teacher phrase in cert');
const renamed=certHtml(printTemplateById('gold'),d,s,{lines:{title:{text:'شهادة البطل الذهبي'}}});
assert(renamed.includes('شهادة البطل الذهبي'),'line text override');
const docStyled=docTemplateHtml(printTemplateById('listResults'),d,s,custom);
assert(docStyled.includes('font-size:48pt')&&docStyled.includes('wordStyled')||docStyled.includes('font-size:48pt'),'doc line style');

// 4) عبارة خاصة لكل طالب مقابل عامة + حفظ محلي مع القالب/الطالب
const store={students:JSON.parse(JSON.stringify(d.students)),printCustoms:{}};
savePrintCustomData(store,'gold',store.students[0],{phrase:'عبارة أحمد الخاصة',paper:'A5',orientation:'landscape',lines:{title:{sizePt:44}}},'student');
assert(store.students[0].teacherPhrase==='عبارة أحمد الخاصة');
assert(getPrintCustom(store,'gold',store.students[0]).phrase==='عبارة أحمد الخاصة');
assert(getPrintCustom(store,'gold',store.students[0]).paper==='A5');
assert(getPrintCustom(store,'gold',store.students[1]).phrase==='','other student unaffected');
savePrintCustomData(store,'gold',store.students[1],{phrase:'عبارة عامة للجميع'},'general');
assert(getPrintCustom(store,'gold',store.students[1]).phrase==='عبارة عامة للجميع');
assert(getPrintCustom(store,'gold',store.students[0]).phrase==='عبارة أحمد الخاصة','student override wins over general');
assert(getPrintCustom(store,'gold',store.students[0],'general').phrase==='عبارة عامة للجميع');
const restored=JSON.parse(JSON.stringify(store));
assert(getPrintCustom(restored,'gold',restored.students[0]).lines.title.sizePt===44,'custom survives backup JSON roundtrip');

// 5) تذييل صغير مرة واحدة وصفر للنهائية
const normal=applyPrintTemplate(d,'كشف','<p>x</p>');
assert((normal.match(/rightsLine/g)||[]).length===1,'rights once');
assert(normal.includes('+967716796302')&&normal.includes('+967770256885'));
const finalCert=applyPrintTemplate(d,'','<p>نهائية</p>',{raw:true,noRights:!!printTemplateById('navy').final});
assert(!finalCert.includes('rightsLine')&&!finalCert.includes('716796302'),'final zero rights');
assert(printTemplateById('finalGold').final===true&&printTemplateById('gold').final!==true);

// 6) ترحيل بيانات قديمة: قيم افتراضية للحقول الجديدة دون مسح الحساب/العمل
const oldData={exam:{school:'مدرستي القديمة',subject:'عربي'},questions:[{text:'سؤال قديم',marks:2}],
  students:[{name:'طالب قديم',seat:'7',className:'الأول',grades:[{score:9,max:10}]}],
  bank:[],attendance:{'2026-01-01':{'طالب قديم':'حاضر'}},plan:[],classes:[],timetable:[],homework:[],behavior:[],notes:[],calendar:[],
  weights:{monthly:20,term:30,final:50},committees:[{name:'اللجنة 1',students:[]}],
  templates:[{id:'mine',name:'قالب المعلم',school:'مدرستي القديمة',paper:'A5',orientation:'landscape'}],activeTemplateId:'mine',
  seatSettings:{prefix:'',start:1,digits:3},designs:[{name:'نموذجي',kind:'word',html:'<p>عملي</p>'}]};
const migrated=normalizeData(JSON.parse(JSON.stringify(oldData)));
assert(migrated.exam.school==='مدرستي القديمة'&&migrated.students[0].name==='طالب قديم'&&migrated.questions[0].text==='سؤال قديم');
assert(migrated.templates[0].id==='mine'&&migrated.templates[0].paper==='A5'&&migrated.designs[0].name==='نموذجي');
assert(migrated.attendance['2026-01-01']['طالب قديم']==='حاضر'&&migrated.committees.length===1);
assert(migrated.printCustoms&&Object.keys(migrated.printCustoms).length===0&&migrated.teacherPhrase==='','new fields default, nothing wiped');
const withCustom=normalizeData({...JSON.parse(JSON.stringify(oldData)),printCustoms:store.printCustoms,teacherPhrase:'عبارة عامة للجميع'});
assert(getPrintCustom(withCustom,'gold',withCustom.students[0],'general').phrase==='عبارة عامة للجميع','saved custom preserved on reload');
assert(emptyData().printCustoms&&emptyData().teacherPhrase==='');

console.log(`test-templates23: ALL PASS (${counts.all} templates: certs=${counts.certs} lists=${counts.lists} cards=${counts.cards} notices=${counts.notices} exam=${counts.exam}; paper/word/phrase/rights/migration)`);
