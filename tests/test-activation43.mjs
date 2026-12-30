// 4.3: أكواد التفعيل من الطرفين — توقيع ECDSA وربط بالبريد+الجهاز ورفض كل ما عداه
// يعمل بمفتاح مؤقت يولّده الاختبار (لا أسرار في المستودع ولا في CI).
import fs from 'node:fs'; import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');

// المفتاح العام فقط في التطبيق؛ لا مفتاح خاص أبداً
assert(html.includes('PUBLIC_KEY_JWK')&&html.includes('"crv": "P-256"'),'embedded public key');
assert(!html.includes('BEGIN PRIVATE KEY')&&!html.includes('"d":'),'no private key material');
assert(html.includes('adminKeyFile')&&html.includes('unlockAdmin'),'developer panel needs private key file');
assert(html.includes('activated:false'),'new user starts locked');
assert(html.includes('showActivation'),'locked user sees activation screen');

const grab=(name)=>{const i=html.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){if(html[k]==='{')d++;if(html[k]==='}'){d--;if(!d)return html.slice(i,k+1)}}throw new Error(name)};
const grabAsync=(name)=>grab(name).replace('function '+name,'async function '+name);

// مفتاح مطوّر مؤقت للاختبار فقط
const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const pubJwk=await crypto.subtle.exportKey('jwk',pair.publicKey);

const code=[
 'const enc=new TextEncoder(),dec=new TextDecoder();',
 'const PUBLIC_KEY_JWK='+JSON.stringify(pubJwk)+';',
 grab('b64'),grab('unb64'),grab('b64url'),grab('unb64url'),
 grabAsync('importPublicKey'),grabAsync('verifyActivationCode'),grabAsync('signActivationCode'),
 grabAsync('signOpenToken'),grabAsync('verifyOpenToken'),
 'globalThis.__={signActivationCode,verifyActivationCode,signOpenToken,verifyOpenToken};'
].join('\n');
new Function(code)();
const {signActivationCode,verifyActivationCode,signOpenToken,verifyOpenToken}=globalThis.__;

const email='teacher@example.com',fp='ABCD-1234-EF56-7890';

// كود دائم صحيح يفتح لصاحبه وجهازه فقط
const code1=await signActivationCode(pair.privateKey,email,fp,0);
let r=await verifyActivationCode(code1,email,fp);
assert(r.ok&&r.expiry===0,'permanent code accepted for owner+device');
r=await verifyActivationCode(code1,'other@example.com',fp);
assert(!r.ok&&r.reason.includes('بريد آخر'),'rejects other email: '+r.reason);
r=await verifyActivationCode(code1,email,'FFFF-0000-1111-2222');
assert(!r.ok&&r.reason.includes('جهاز آخر'),'rejects other device: '+r.reason);

// كود مؤقت ساري ثم منتهٍ
const code2=await signActivationCode(pair.privateKey,email,fp,30);
r=await verifyActivationCode(code2,email,fp);
assert(r.ok&&r.expiry>Date.now(),'temporary code accepted');
const codeExpired=await signActivationCode(pair.privateKey,email,fp,-1);
r=await verifyActivationCode(codeExpired,email,fp);
assert(!r.ok&&r.reason.includes('انتهت'),'rejects expired code: '+r.reason);

// كود معدّل / مزيّف / من مفتاح آخر
const tampered=code1.slice(0,-4)+(code1.endsWith('AAAA')?'BBBB':'AAAA');
r=await verifyActivationCode(tampered,email,fp);
assert(!r.ok,'rejects tampered signature');
const payloadForged=Buffer.from('v1|'+email+'|'+fp+'|'+Date.now()+'|0').toString('base64url')
  +'.'+code1.split('.')[1];
r=await verifyActivationCode(payloadForged,email,fp);
assert(!r.ok,'rejects forged payload with stolen signature');
const other=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const codeForeign=await signActivationCode(other.privateKey,email,fp,0);
r=await verifyActivationCode(codeForeign,email,fp);
assert(!r.ok,'rejects code signed by another key');
r=await verifyActivationCode('not-a-code',email,fp);
assert(!r.ok,'rejects malformed code');
r=await verifyActivationCode('',email,fp);
assert(!r.ok,'rejects empty code');

// وضع مفتوح بلا كود ثم إعادة قفل (رمز موقّع، ورفض المزيّف/المنتهي)
const open=await signOpenToken(pair.privateKey,0);
assert(await verifyOpenToken(open),'open token accepted');
assert(!(await verifyOpenToken(open.slice(0,-4)+'AAAA')),'tampered open token rejected');
const openExpired=await signOpenToken(pair.privateKey,-1);
assert(!(await verifyOpenToken(openExpired)),'expired open token rejected');
const openForeign=await signOpenToken(other.privateKey,0);
assert(!(await verifyOpenToken(openForeign)),'foreign open token rejected');

console.log('activation43 OK: ECDSA bound to email+device, expiry/tamper/foreign rejected, open mode signed');
