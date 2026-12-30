// مصفوفة صيغ وأرقام عربية وتحقق استيراد — دون أسرار
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
const grab=(name)=>{const i=html.indexOf('function '+name);assert(i>=0,name);let d=0,j=html.indexOf('{',i);for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const code=[grab('arNum'),grab('isNumCell'),grab('numCell'),
 "function normalizeGender(v){return v==='بنات'?'بنات':'بنين'}",
 grab('importValidationReport'),
 'globalThis.__={arNum,isNumCell,numCell,importValidationReport};'].join('\n');
new Function(code)();
const {arNum,isNumCell,numCell,importValidationReport}=globalThis.__;
assert.equal(arNum('٩٠'),90); assert.equal(arNum('۹۰'),90);
assert.equal(arNum('1,000'),1000); assert.equal(arNum('٨٥٫٥'.replace('٫','.')),85.5);
assert(isNumCell('٩٥')&&!isNumCell('غائب')); assert.equal(numCell('٧٥٪'),75);
for(const x of ["elsNS(doc,'table')","elsNS(doc,'tr')","getElementsByTagNameNS","تقرير التحقق قبل الحفظ","_corrupt_backup","تعذّر حفظ البيانات"])
  assert(html.includes(x),x);
assert(!html.includes('.xlw'),'no XLW claim');
const rep=importValidationReport([{students:[{name:'أحمد',className:'تاسع',gender:'بنين'},{name:'أحمد',className:'تاسع',gender:'بنين'},{name:'فاطمة',className:'تاسع',gender:'بنات'}],
  grades:[{name:'أحمد',score:120,max:100},{name:'أحمد',score:-5,max:100}]}]);
assert(rep.includes('مكررة')&&rep.includes('فوق النهاية')&&rep.includes('سالبة')&&rep.includes('بلا درجات'),rep);
console.log('formats-matrix OK: arabic numerals + ODS/DOCX namespace + validation report');
