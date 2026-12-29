// مصمم النماذج: شهادات جاهزة + وورد + فوتوشوب + متغيرات + قاعدة التذييل
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
for(const x of ['tab-designer','مصمّم النماذج والشهادات','قسم وورد','قسم فوتوشوب','CERT_TEMPLATES','certHtml','fillVars','psLayer','psPrintHtml','saveDesign','printReadyCert','designs:[]','opts.raw'])
  assert(html.includes(x),x);
const grab=(name)=>{const i=html.indexOf('function '+name);assert(i>=0,name);let d=0,j=html.indexOf('{',i);for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
// extract cert templates array + pure helpers with stubs
const tplStart=html.indexOf('const CERT_TEMPLATES=');
const tplEnd=html.indexOf('];',tplStart)+2;
const code=[
 "const $=id=>({value:'لتميّزه وتفوّقه'});",
 grab('escapeHtml'),grab('studentPct'),grab('gradeLabel'),
 "function activeTemplate(){return{}}",
 html.slice(tplStart,tplEnd),
 grab('designCtx'),html.split('\n').find(l=>l.startsWith('function fillVars')),grab('certTemplateById'),grab('certHtml'),
 'globalThis.__={CERT_TEMPLATES,designCtx,fillVars,certHtml,certTemplateById};'
].join('\n');
new Function(code)();
const {CERT_TEMPLATES,designCtx,fillVars,certHtml,certTemplateById}=globalThis.__;
assert(CERT_TEMPLATES.length>=8,'8+ ready certs');
assert(CERT_TEMPLATES.some(t=>t.final),'final cert exists');
const d={exam:{school:'مدرسة سعد بن عبادة',subject:'رياضيات',className:'التاسع',year:'2026/2027',term:'الأول'}};
const s={name:'أحمد محمد علي',className:'التاسع أ',seat:'1001',grades:[{score:45,max:50},{score:38,max:40}]};
const ctx=designCtx(d,s);
assert(ctx['اسم الطالب']==='أحمد محمد علي'&&ctx['النسبة']==='92.2%'&&ctx['التقدير']==='ممتاز',JSON.stringify(ctx));
assert(fillVars('الطالب {{اسم الطالب}} — {{التقدير}}',ctx)==='الطالب أحمد محمد علي — ممتاز');
for(const t of CERT_TEMPLATES){
  const h=certHtml(t,d,s);
  assert(h.includes('أحمد محمد علي')&&h.includes('مدرسة سعد بن عبادة')&&h.includes(t.kind),t.id);
  assert(h.includes('birdLogo'),t.id+' bird');
}
assert(certTemplateById('navy').final===true);
console.log('test-designer: ALL PASS ('+CERT_TEMPLATES.length+' ready certificates)');
