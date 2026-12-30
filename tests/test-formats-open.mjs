import fs from 'fs';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
let script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
const el=()=>({classList:{toggle(){},add(){},remove(){},contains:()=>false},style:{},value:'',innerHTML:'',textContent:'',files:[],dataset:{},children:[],setAttribute(){},getAttribute:()=>null,appendChild(c){this.children.push(c);return c},insertBefore(c){this.children.push(c);return c},remove(){},focus(){},click(){},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}});
globalThis.document={head:el(),body:el(),getElementById:()=>el(),querySelector:()=>el(),querySelectorAll:()=>[],createElement:()=>el(),addEventListener(){}};
globalThis.localStorage={_:{},getItem(k){return this._[k]??null},setItem(k,v){this._[k]=v},removeItem(k){delete this._[k]}};
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'Test',platform:'Test',clipboard:{writeText:async()=>{}}}});
globalThis.screen={width:1080,height:1920};globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.removeEventListener=()=>{};globalThis.scrollTo=()=>{};globalThis.matchMedia=()=>({matches:false,addEventListener(){}});globalThis.history={pushState(){},back(){}};globalThis.location={href:'https://exam-editor.local/',reload(){}};globalThis.print=()=>{};globalThis.MutationObserver=class{observe(){}disconnect(){}};globalThis.IntersectionObserver=class{observe(){}disconnect(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=f=>setTimeout(f,0);
script=script.replace("showOnly('authView');","");
const __kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const __pubJwk=await crypto.subtle.exportKey('jwk',__kp.publicKey);
script=script.replace(/"x": "[^"]+"/,'"x": "'+__pubJwk.x+'"').replace(/"y": "[^"]+"/,'"y": "'+__pubJwk.y+'"');

const api=new Function(script+`;return {rowsToEntities,parseCsv,parseAnyFile,signOpenToken,verifyOpenToken,isOpenMode,decodeTextSmart};`)();
let pass=0,fail=0;const check=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};

// Yemeni kashf: merged titles, multi-subject columns
const kashf=[["الجمهورية اليمنية - وزارة التربية والتعليم"],["مدرسة سعد بن عبادة الأساسية"],["كشف درجات الصف التاسع - العام الدراسي 2025/2026"],
["م","اسم الطالب رباعي","رياضيات","لغة عربية","علوم","المجموع"],
[1,"أحمد محمد علي حسن",45,48,40,133],[2,"سارة خالد سالم ناصر",50,49,47,146],[3,"المجموع","","","",""]];
const k=api.rowsToEntities('كشف',kashf);
check('yemeni kashf students',k.students.length===2);
check('yemeni kashf subject grades',k.grades.length===6&&k.grades.some(g=>g.subject==='رياضيات'&&g.score===45));
check('yemeni kashf meta school',/سعد بن عبادة/.test(k.meta.school||''));

// No standard headers at all -> heuristic
const bare=[[1,"محمد أحمد علي صالح",88],[2,"فاطمة خالد حسن عمر",92],[3,"يوسف سالم ناصر علي",75]];
const b=api.rowsToEntities('x',bare);
check('heuristic names+grades',b.students.length===3&&b.grades.length===3);

// windows-1256 csv decoding
const cp1256=Buffer.from([0xC7,0xE1,0xC7,0xD3,0xE3,0x2C,0xC7,0xE1,0xCF,0xD1,0xCC,0xC9]); // الاسم,الدرجة
check('windows-1256 decode',api.decodeTextSmart(cp1256.buffer.slice(cp1256.byteOffset,cp1256.byteOffset+cp1256.length)).includes('الاسم'));

// open mode token
const priv=__kp.privateKey; // مفتاح مؤقت للاختبار فقط، لا سر حقيقي
const tok=await api.signOpenToken(priv,0);
check('open token verifies',await api.verifyOpenToken(tok)===true);
check('tampered open token rejected',await api.verifyOpenToken(tok.slice(0,-4)+'AAAA')===false);
globalThis.localStorage.setItem('ee_open_mode',tok);
check('isOpenMode true',await api.isOpenMode()===true);
globalThis.localStorage.removeItem('ee_open_mode');
check('isOpenMode false after relock',await api.isOpenMode()===false);

// whatsapp numbers present in UI
check('whatsapp numbers in activation UI',html.includes('+967716796302')&&html.includes('+967770256885'));

console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
