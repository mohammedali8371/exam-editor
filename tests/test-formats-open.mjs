import fs from 'fs';
const html=fs.readFileSync(process.env.HOME+'/workspace/exam-editor/app/index.html','utf8');
let script=html.match(/<script>([\s\S]*)<\/script>/)[1];
const el=()=>({classList:{toggle(){},add(){},remove(){}},style:{},value:'',innerHTML:'',textContent:'',files:[],dataset:{}});
globalThis.document={getElementById:()=>el(),querySelectorAll:()=>[],createElement:()=>el()};
globalThis.localStorage={_:{},getItem(k){return this._[k]??null},setItem(k,v){this._[k]=v},removeItem(k){delete this._[k]}};
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'Test',platform:'Test',clipboard:{writeText:async()=>{}}}});
globalThis.screen={width:1080,height:1920};globalThis.window={print(){}};
script=script.replace("showOnly('authView');","");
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
const privJwk=JSON.parse(fs.readFileSync(process.env.HOME+'/workspace/exam-editor/developer-only/developer-private-key.json','utf8'));
const priv=await crypto.subtle.importKey('jwk',privJwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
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
