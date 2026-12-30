// 4.2: ملفاتي / المجلدات — أسماء مجلدات مدرستي نفسها، فارغة تماماً، يرفع المعلم بنفسه
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
const manifest=fs.readFileSync(new URL('../android/project/AndroidManifest.xml',import.meta.url),'utf8');

// لا شهادات ولا قوالب جاهزة ولا محتوى محمي
for(const x of ['tab-ministry','CERT_TEMPLATES','DOC_TEMPLATES','certHtml','docTemplateHtml',
  'printCertificate','printFinalCertificate','printReadyCert','certGallery','protected_bundled','protected_certificates'])
  assert(!html.includes(x),'absent in 4.2: '+x);
for(const x of ['الإصدار 4.2','tab-files','ملفاتي / المجلدات','smartTeacher42','robot42','إحصائيات سريعة'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 4.2'),'readme 4.2');
assert(manifest.includes('android:versionCode="25"')&&manifest.includes('android:versionName="4.3"'),'manifest 4.2');
assert(manifest.includes('android:minSdkVersion="24"'),'Android 7 minimum');

// استخراج منطق المجلدات النقي وتجربته
const grab=(name)=>{const i=html.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const rootsStart=html.indexOf('var FILES42_ROOTS=');
const rootsEnd=html.indexOf('function files42Root(');
const code=[html.slice(rootsStart,rootsEnd),grab('files42Root'),grab('files42Ext'),grab('files42Validate'),
  grab('files42FormatSize'),grab('files42FontFamily'),grab('files42FontOptions'),
  'globalThis.__={FILES42_ROOTS,FILES42_ORNAMENT_SUBS,files42Validate,files42FormatSize,files42FontFamily,files42FontOptions};'].join('\n');
new Function(code)();
const {FILES42_ROOTS,FILES42_ORNAMENT_SUBS,files42Validate,files42FormatSize,files42FontFamily,files42FontOptions}=globalThis.__;

// المجلدات السبعة بأسماء مدرستي نفسها + اسم عربي، وكلها بلا أي ملف مضمّن
assert.deepEqual(FILES42_ROOTS.map(r=>r.key),
  ['designer_resources','exam_math','fonts','ornaments','pdf_fonts','reference_exam_frames','reference_exam_math']);
for(const r of FILES42_ROOTS){
  assert(r.name&&/[\u0600-\u06FF]/.test(r.name),'Arabic label for '+r.key);
  assert(html.includes(r.key)&&html.includes(r.name),'UI shows '+r.key+' / '+r.name);
  assert(!('files' in r)&&!('seed' in r)&&!('items' in r),'starts empty: '+r.key);
}
assert.deepEqual(FILES42_ORNAMENT_SUBS,
  ['added_v83','default','exam_reference','imported_v1','model_dependencies','modern_v2','reference_2026']);

// حدود الأنواع والأحجام برسائل عربية
assert(files42Validate('fonts','خطي.ttf',1024).ok);
assert(files42Validate('fonts','خطي.WOFF2',1024).ok);
assert(files42Validate('pdf_fonts','خط-بي-دي-اف.otf',1024).ok);
let v=files42Validate('fonts','صورة.png',1024);
assert(!v.ok&&v.error.includes('غير مدعوم')&&v.error.includes('الخطوط'),v.error);
v=files42Validate('fonts','كبير.ttf',11*1024*1024);
assert(!v.ok&&v.error.includes('يتجاوز حد')&&v.error.includes('10 ميغابايت'),v.error);
assert(files42Validate('reference_exam_frames','نموذجي.pdf',1024).ok);
assert(files42Validate('reference_exam_frames','نموذجي.docx',1024).ok);
assert(files42Validate('reference_exam_frames','نموذجي.xlsx',1024).ok);
assert(files42Validate('reference_exam_frames','نموذجي.html',1024).ok);
assert(files42Validate('ornaments','إطار.svg',1024).ok);
assert(files42Validate('designer_resources','خلفية.png',1024).ok);
assert(files42Validate('exam_math','مسألة.jpg',1024).ok);
assert(files42Validate('reference_exam_math','مرجع.pdf',1024).ok);
v=files42Validate('ornaments','برنامج.exe',1024);
assert(!v.ok&&v.error.includes('غير مدعوم'),v.error);
v=files42Validate('fonts','فارغ.ttf',0);
assert(!v.ok&&v.error.includes('فارغ'),v.error);
assert(files42FormatSize(512).includes('بايت'));
assert(files42FormatSize(2048).includes('كيلوبايت'));
assert(files42FormatSize(5*1024*1024).includes('ميغابايت'));

// خط مرفوع يُسجَّل في قوائم الخطوط (محاكاة منطق الدمج + FontFace في الكود)
assert.equal(files42FontFamily('Amiri-Bold.ttf'),'Amiri-Bold');
assert.equal(files42FontFamily('خط المدرسة.woff2'),'خط المدرسة');
assert.deepEqual(files42FontOptions(['Tahoma','Amiri'],['Amiri-Bold','Tahoma','خط المدرسة']),
  ['Tahoma','Amiri','Amiri-Bold','خط المدرسة']);
for(const x of ['FontFace','document.fonts.add','files42InjectFontOptions','tplFont','psFont','sheet29Font','designFont29','data-ew="font"','files42ApplyFont'])
  assert(html.includes(x),'font wiring: '+x);

// حفظ دائم IndexedDB + نسخة احتياطية base64 مع تحذير الحجم + إدارة المجلدات
for(const x of ['indexedDB.open','smartTeacherFiles42','files42Upload','files42NewFolder','files42RenameFolder',
  'files42DeleteFolder','files42RenameFile','files42DeleteFile','files42Preview','files42Print',
  'files42UseBackground','files42OpenInEditor','files42ExportBackup','files42ImportBackup','base64'])
  assert(html.includes(x),'files wiring: '+x);
assert(html.includes("total>25*1024*1024"),'backup size warning threshold');
assert(html.includes('فارغ تماماً'),'empty state text');

console.log('test-files42: ALL PASS (7 named empty folders, ornaments subs, limits, fonts, IndexedDB, backup)');
