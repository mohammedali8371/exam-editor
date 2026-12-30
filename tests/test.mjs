import fs from 'fs';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
let script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
// stubs
const el=()=>({classList:{toggle(){},add(){},remove(){},contains:()=>false},style:{},value:'',innerHTML:'',textContent:'',files:[],dataset:{},children:[],setAttribute(){},getAttribute:()=>null,appendChild(c){this.children.push(c);return c},insertBefore(c){this.children.push(c);return c},remove(){},focus(){},click(){},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}});
globalThis.document={head:el(),body:el(),getElementById:()=>el(),querySelector:()=>el(),querySelectorAll:()=>[],createElement:()=>el(),addEventListener(){}};
globalThis.localStorage={_:{},getItem(k){return this._[k]??null},setItem(k,v){this._[k]=v}};
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'TestBrowser',platform:'TestOS',clipboard:{writeText:async()=>{}}}});
globalThis.screen={width:1080,height:1920};
globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.removeEventListener=()=>{};globalThis.scrollTo=()=>{};globalThis.matchMedia=()=>({matches:false,addEventListener(){}});globalThis.history={pushState(){},back(){}};globalThis.location={href:'https://exam-editor.local/',reload(){}};globalThis.print=()=>{};globalThis.MutationObserver=class{observe(){}disconnect(){}};globalThis.IntersectionObserver=class{observe(){}disconnect(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=f=>setTimeout(f,0);
script=script.replace("showOnly('authView');","");
const __kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const __pubJwk=await crypto.subtle.exportKey('jwk',__kp.publicKey);
script=script.replace(/"x": "[^"]+"/,'"x": "'+__pubJwk.x+'"').replace(/"y": "[^"]+"/,'"y": "'+__pubJwk.y+'"');

const api=new Function(script+`;return {rowsToEntities,parseCsv,signActivationCode,verifyActivationCode,unzipEntries,inflate,hashPassword,deviceFingerprint};`)();
let pass=0,fail=0;
const check=(name,cond)=>{console.log((cond?'PASS':'FAIL')+' '+name);cond?pass++:fail++};

// Excel rows (as parsed from sample.xlsx sheets)
const qRows=[["المدرسة: مدرسة النور","المادة: الرياضيات","الصف: التاسع"],
["السؤال","الخيار أ","الخيار ب","الخيار ج","الخيار د","الإجابة الصحيحة","الدرجة"],
["ما ناتج 2+2؟","3","4","5","6","ب",2],
["الأرض كروية","صح","خطأ","","","أ",1],
["اشرح نظرية فيثاغورس","","","","","",5]];
const sRows=[["اسم الطالب","رقم الجلوس","الصف","المادة","الدرجة الكلية","الدرجة العظمى"],
["أحمد محمد","101","تاسع/1","الرياضيات",45,50],
["سارة علي","102","تاسع/1","الرياضيات",38,50],
["خالد سالم","103","تاسع/2","الرياضيات",20,50]];
const q=api.rowsToEntities('الأسئلة',qRows);
check('questions classified',q.kind==='questions');
check('3 questions imported',q.questions.length===3);
check('answer letter ب resolved to 4',q.questions[0].answer==='4');
check('marks parsed',q.questions[0].marks===2&&q.questions[2].marks===5);
check('meta school/subject/class detected',q.meta.school==='مدرسة النور'&&q.meta.subject==='الرياضيات'&&q.meta.className==='التاسع');
const s=api.rowsToEntities('الطلاب والدرجات',sRows);
check('grades sheet classified',s.kind==='grades');
check('3 students + 3 grades',s.students.length===3&&s.grades.length===3);
check('grade values',s.grades[0].score===45&&s.grades[0].max===50&&s.grades[0].subject==='الرياضيات');

// xlsx zip reading
const buf=fs.readFileSync(new URL('./sample.xlsx',import.meta.url));
const entries=await api.unzipEntries(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));
check('xlsx entries found',!!entries['xl/workbook.xml']&&Object.keys(entries).some(k=>k.includes('worksheets')));
const wbXml=new TextDecoder().decode(await api.inflate(entries['xl/workbook.xml']));
check('xlsx workbook inflated',wbXml.includes('الأسئلة'));

// activation crypto
const priv=__kp.privateKey; // مفتاح مؤقت للاختبار فقط، لا سر حقيقي
const fp=await api.deviceFingerprint();
check('fingerprint format',/^[0-9A-F]{4}(-[0-9A-F]{4}){3}$/.test(fp));
const code=await api.signActivationCode(priv,'teacher@example.com',fp,0);
const ok=await api.verifyActivationCode(code,'teacher@example.com',fp);
check('valid code activates',ok.ok===true);
const wrongDevice=await api.verifyActivationCode(code,'teacher@example.com','AAAA-BBBB-CCCC-DDDD');
check('code rejected on other device',wrongDevice.ok===false);
const wrongEmail=await api.verifyActivationCode(code,'other@example.com',fp);
check('code rejected for other email',wrongEmail.ok===false);
const tampered=code.slice(0,-4)+'AAAA';
check('tampered code rejected',(await api.verifyActivationCode(tampered,'teacher@example.com',fp)).ok===false);
const expired=await api.signActivationCode(priv,'teacher@example.com',fp,-1);
check('expired code rejected',(await api.verifyActivationCode(expired,'teacher@example.com',fp)).ok===false);

// password hashing
const h1=await api.hashPassword('secret123',Buffer.from('0123456789abcdef').toString('base64'));
const h2=await api.hashPassword('secret123',Buffer.from('0123456789abcdef').toString('base64'));
const h3=await api.hashPassword('wrong',Buffer.from('0123456789abcdef').toString('base64'));
check('password hash deterministic + distinct',h1===h2&&h1!==h3);

// csv
const csv=api.parseCsv('السؤال,الإجابة,الدرجة\n"ما عاصمة اليمن, أجب",صنعاء,2');
check('csv quoted parse',csv[1][0]==='ما عاصمة اليمن, أجب'&&csv[1][2]==='2');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
