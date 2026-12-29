// 2.6: معاينة A4 رسمية قابلة للتعديل الحر (أعمدة/صفوف/ألوان/دمج/خط/اتجاه)
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL('../app/اقرأني-أولاً.txt',import.meta.url),'utf8');
for(const x of ['الإصدار 2.6','openPreviewFor','pvModel','pvStaticHtml','pvAddColumn','pvDeleteColumn',
  'pvAddRow','pvDeleteRow','pvMoveColumn','pvMoveRow','pvColPatch','pvToggleOrientation','pvSetFont',
  'a4Sheet','groupHead','👁️ معاينة A4','previewEdits'])
  assert(html.includes(x),x);
assert(readme.includes('الإصدار 2.6'),'readme 2.6');
assert((html.match(/openPreviewFor\(/g)||[]).length>=6,'preview button in sections');

const grab=(name)=>{const i=html.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const female=html.slice(html.indexOf('const FEMALE_NAMES='),html.indexOf('function normalizeGender'));
const palette=html.slice(html.indexOf('const PV_PALETTE='),html.indexOf('function openPreviewFor'));
const code=[
  "const ATT_DAYS=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء'];let attMonth='2026-12';let selClass='الصف التاسع',selGender='بنين',classView='grades';",
  "let previewCtx={kind:'builtin',cn:'الصف التاسع',g:'بنين',view:'grades',format:'pdf',orientation:'landscape'};",
  grab('escapeHtml'),female,grab('normalizeGender'),grab('studentPct'),grab('gradeLabel'),grab('weightedResult'),
  grab('studentKey'),grab('classStudents'),grab('subjectsOf'),grab('attRecord'),grab('kashfFieldValue'),
  grab('customKashfStudents'),grab('officialHeaderHtml'),palette,
  grab('pvKey'),grab('pvEdit'),grab('pvBaseModel'),grab('pvModel'),grab('pvCellValue'),grab('pvGroupRow'),grab('pvStaticHtml'),
  'globalThis.__={pvModel,pvStaticHtml,pvCellValue,setCtx:v=>{previewCtx=v}};'
].join('\n');
new Function(code)();
const {pvModel,pvStaticHtml,setCtx}=globalThis.__;

const d={weights:{monthly:20,term:30,final:50},feeDefault:0,monthlyAttendance:{},subjects:['رياضيات','عربي','علوم'],
  exam:{school:'مدرسة سعد بن عبادة',year:'2026/2027'},schoolMeta:{governorate:'الضالع',directorate:'ريف إب'},
  previewEdits:{},
  students:[
    {name:'أحمد محمد علي',seat:'1011',className:'الصف التاسع',gender:'بنين',
     grades:[{subject:'رياضيات',score:45,max:50},{subject:'عربي',score:40,max:50}]},
    {name:'خالد عمر حسن',seat:'1012',className:'الصف التاسع',gender:'بنين',grades:[{subject:'رياضيات',score:38,max:50}]},
    {name:'فاطمة خالد',seat:'1501',className:'الصف التاسع',gender:'بنات',grades:[{subject:'رياضيات',score:48,max:50}]}]};

let m=pvModel(d);
assert.equal(m.rows.length,2,'boys only separated');
assert(m.cols.some(c=>c.title==='رياضيات'&&c.group==='المواد الدراسية'),'subject group');
assert(m.cols.every(c=>c.color),'colored columns');

// تعديلات حرة محفوظة في overlay: عنوان/لون/مجموعة/عمود مضاف/صف مضاف/حذف عمود وصف/خط/اتجاه
d.previewEdits['builtin:الصف التاسع|بنين|grades']={
  fontPt:12,orientation:'portrait',title:'سجل تقييم معدل',sig1:'معلم المادة',
  colEdits:{'grade:رياضيات':{title:'رياضيات تطبيقية',group:'التطبيقات',color:'#ff0000',vertical:true}},
  extraCols:[{id:'x1',title:'ملاحظات المعلم',group:'أعمدة المعلم',color:'#e0e7ff'}],
  hiddenCols:['seat'],colOrder:null,
  extraRows:[{id:'r1',cells:{name:'طالب مضاف',x1:'يحتاج متابعة'}}],
  hiddenRows:['s1'],rowOrder:null,manualCells:{'s0|x1':'ممتاز'}};
m=pvModel(d);
assert.equal(m.title,'سجل تقييم معدل');
assert(!m.cols.some(c=>c.id==='seat'),'column deleted/hidden');
const math=m.cols.find(c=>c.id==='grade:رياضيات');
assert.equal(math.title,'رياضيات تطبيقية');assert.equal(math.color,'#ff0000');assert.equal(math.vertical,true);
assert(m.cols.some(c=>c.id==='x1'),'column added');
assert.equal(m.rows.length,2,'one hidden + one added'); // أحمد + صف مضاف
assert.equal(m.rows[1].id,'r1');
const st=pvStaticHtml(d);
assert(st.html.includes('a4Sheet portrait'),'A4 portrait sheet');
assert(st.html.includes('groupHead')&&st.html.includes('التطبيقات'),'merged group header');
assert(st.html.includes('ممتاز')&&st.html.includes('يحتاج متابعة'),'manual cells in export');
assert(st.html.includes('معلم المادة'),'signatures');
assert.equal(st.orientation,'portrait');
assert(st.rows[1].includes('ملاحظات المعلم'));

// كشف غياب: مجموعات أسابيع ملونة وعناوين عمودية
setCtx({kind:'builtin',cn:'الصف التاسع',g:'بنات',view:'attendance',format:'pdf',orientation:'landscape'});
m=pvModel(d);
assert.equal(m.rows.length,1,'girls only');
assert.equal(m.cols.filter(c=>c.field==='att').length,20,'4 weeks x Sat-Wed');
assert(m.cols.filter(c=>c.field==='att').every(c=>c.vertical),'vertical day headers');
assert.equal(new Set(m.cols.filter(c=>c.field==='att').map(c=>c.group)).size,4,'week groups');
console.log('test-preview26 PASS');
