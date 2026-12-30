// تجربة افتراضية 4.0: مدرستي كما هي، والتعديل فقط قبول أي نوع من ملفات الإكسل
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(ROOT, 'screenshots');
const server = http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(path.join(ROOT,'app','index.html')));});

// بناء ملف XLSB حقيقي البنية لاستيراده من الواجهة
const enc = new TextEncoder();
const vi = n => { const out=[]; do { let b=n&0x7f; n>>>=7; if(n)b|=0x80; out.push(b); } while(n); return out; };
const rec = (type,payload=[]) => [...vi(type),...vi(payload.length),...payload];
const u32 = n => [n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
const wide = s => { const out=[...u32(s.length)]; for(const ch of s){const c=ch.codePointAt(0);out.push(c&255,(c>>>8)&255);} return out; };
const cell = (col,value) => [...u32(col),0,0,0,0,...value];
const rowHdr = row => rec(0,[...u32(row),...u32(0),44,1,0,0,0,...u32(1),...u32(0),...u32(1)]);
const shared = ['اسم الطالب','الدرجة','أحمد محمد علي','محمد علي حسن'];
const sst = new Uint8Array([...rec(159,[...u32(4),...u32(4)]),
  ...shared.flatMap(s=>rec(19,[0,...wide(s)])),...rec(160)]);
const workbook = new Uint8Array([...rec(131),...rec(143),
  ...rec(156,[...u32(0),...u32(1),...wide('rId1'),...wide('كشف البنين')]),
  ...rec(144),...rec(132)]);
const sheet = new Uint8Array([...rec(129),...rec(145),
  ...rowHdr(0),...rec(7,cell(0,u32(0))),...rec(7,cell(1,u32(1))),
  ...rowHdr(1),...rec(7,cell(0,u32(2))),...rec(2,cell(1,u32((90<<2)|2))),
  ...rowHdr(2),...rec(7,cell(0,u32(3))),...rec(2,cell(1,u32((85<<2)|2))),
  ...rec(146),...rec(130)]);
const rels = enc.encode('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.microsoft.com/office/2006/relationships/xlWorksheet" Target="worksheets/sheet1.bin"/>' +
  '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.bin"/></Relationships>');
function zipStored(entries){
  const chunks=[],central=[];let offset=0;
  for(const [name,data] of entries){
    const nameBytes=enc.encode(name);
    const local=new DataView(new ArrayBuffer(30));
    local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);
    local.setUint32(18,data.length,true);local.setUint32(22,data.length,true);
    local.setUint16(26,nameBytes.length,true);
    chunks.push(new Uint8Array(local.buffer),nameBytes,data);
    const cen=new DataView(new ArrayBuffer(46));
    cen.setUint32(0,0x02014b50,true);cen.setUint16(4,20,true);cen.setUint16(6,20,true);
    cen.setUint32(20,data.length,true);cen.setUint32(24,data.length,true);
    cen.setUint16(28,nameBytes.length,true);cen.setUint32(42,offset,true);
    central.push(new Uint8Array(cen.buffer),nameBytes);
    offset+=30+nameBytes.length+data.length;
  }
  const centralSize=central.reduce((a,c)=>a+c.length,0);
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);
  end.setUint16(10,entries.length,true);end.setUint32(12,centralSize,true);
  end.setUint32(16,offset,true);
  return Buffer.concat([...chunks,...central,new Uint8Array(end.buffer)].map(c=>Buffer.from(c)));
}
const xlsb = zipStored([
  ['xl/workbook.bin',workbook],['xl/_rels/workbook.bin.rels',rels],
  ['xl/sharedStrings.bin',sst],['xl/worksheets/sheet1.bin',sheet]
]);

(async()=>{
 await new Promise(r=>server.listen(8782,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:path.join(__dirname,'browsers','chromium_headless_shell-1260','chrome-headless-shell-linux64','chrome-headless-shell'),args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});
 const page=await ctx.newPage(); const errors=[],log=[];
 page.on('pageerror',e=>errors.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
 page.on('dialog',d=>d.accept());
 const assert=(n,c)=>{log.push(n+': '+(c?'PASS':'FAIL'));if(!c)process.exitCode=1};
 await page.goto('http://127.0.0.1:8782/',{waitUntil:'load'});
 await page.evaluate(()=>{
   sessionStorage.removeItem('ee_gender_chosen');localStorage.removeItem('ee_active_gender');localStorage.setItem('ee_help_seen','1');
   const subs=['قرآن','إسلامية','عربي','إنجليزي','رياضيات','علوم','اجتماعيات','سلوك'];
   const mk=(name,cls,gender,base,extra)=>Object.assign({name,seat:'',className:cls,section:'أ',gender,
     grades:subs.map((s,i)=>({subject:s,score:Math.max(20,base-i*2),max:50}))},extra||{});
   const old={exam:{school:'مدرسة سعد بن عبادة الأساسية',subject:'رياضيات',className:'السادس الأساسي',term:'الفصل الأول',year:'2026 / 2027'},
     schoolMeta:{governorate:'إب',directorate:'ريف إب',educationType:'حكومي'},
     students:[mk('محمد','السادس الأساسي','بنين',46,{seat:'1',schoolNo:'STU1',birthDate:'16/12/2026',birthPlace:'إب - جبل معود - المنضر'}),
       mk('إبراهيم قاسم علي','السادس الأساسي','بنين',42,{seat:'2'}),
       mk('فاطمة خالد السقاف','السادس الأساسي','بنات',48,{seat:'1501',schoolNo:'STU2'})],questions:[]};
   localStorage.setItem('ee_data_test@local',JSON.stringify(old));
   session={email:'test@local',name:'محمد',admin:false};enterApp();
 });
 await page.waitForSelector('#appView:not(.hidden)');await page.waitForTimeout(700);
 await page.evaluate(()=>{const g=document.querySelector('#guideOverlay');if(g)g.classList.add('hidden');goTab('import')});
 await page.waitForTimeout(500);
 await page.evaluate(()=>{const b=document.querySelector('#pickBoys');if(b)b.click()});
 await page.waitForTimeout(700);
 let st=await page.evaluate(()=>({
   accept:document.querySelector('#excelFile')?.getAttribute('accept')||'',
   note:document.querySelector('#excelFormats33')?.textContent||'',
   rights:document.body.textContent.includes('للمهندس محمد البخيتي')
 }));
 assert('منتقي الملفات يقبل XLSB وXLAM وDBF',st.accept.includes('.xlsb')&&st.accept.includes('.xlam')&&st.accept.includes('.dbf'));
 assert('نص الصيغ يشمل XLSB وDIF وSLK',st.note.includes('XLSB')&&st.note.includes('DIF')&&st.note.includes('SLK'));
 assert('حقوق محمد ظاهرة',st.rights);
 await page.evaluate(()=>document.querySelector('#tab-import').scrollIntoView());
 await page.waitForTimeout(300);
 await page.screenshot({path:path.join(SHOTS,'120-استيراد-اي-اكسل-40.png')});
 await page.setInputFiles('#excelFile',{name:'كشوفات-سعد-بن-عبادة.xlsb',
   mimeType:'application/vnd.ms-excel.sheet.binary.macroEnabled.12',buffer:xlsb});
 await page.evaluate(()=>analyzeExcel());
 await page.waitForTimeout(900);
 st=await page.evaluate(()=>({
   msg:document.querySelector('#importMsg')?.textContent||'',
   preview:document.querySelector('#importPreview')?.textContent||''
 }));
 console.log(JSON.stringify(st,null,1));
 assert('قُرئ XLSB من الواجهة',st.msg.includes('xlsb'));
 assert('التحليل عرف الطلاب',st.preview.includes('أحمد محمد علي')&&st.preview.includes('محمد علي حسن'));
 await page.evaluate(()=>document.querySelector('#importMsg').scrollIntoView());
 await page.waitForTimeout(300);
 await page.screenshot({path:path.join(SHOTS,'121-تحليل-xlsb-40.png')});
 await page.evaluate(()=>goTab('ministry'));
 await page.waitForTimeout(400);
 await page.evaluate(()=>{const b=document.querySelector('#pickBoys');if(b)b.click()});
 await page.waitForTimeout(900);
 st=await page.evaluate(()=>({
   top:document.querySelector('#certTop39')?.textContent||'',
   faces:document.querySelectorAll('.face34').length,
   eagles:document.querySelectorAll('#certFaces34 .eagle32').length,
   notes:document.querySelector('.back34 .notes34')?.textContent.includes('ملاحظات هامة')||false,
   assistant:document.body.textContent.includes('المساعد الذكي')
 }));
 assert('الشهادات والطير كما هي دون تعديل',st.top.includes('الشهائد')&&st.faces===2&&st.eagles>=3&&st.notes);
 assert('المساعد الذكي موجود',st.assistant);
 await page.evaluate(()=>document.querySelector('#certTop39').scrollIntoView());
 await page.waitForTimeout(300);
 await page.screenshot({path:path.join(SHOTS,'122-شهائد-مدرستي-كما-هي-40.png')});
 console.log(log.join('\n'));console.log('errors:',errors);
 assert('بلا أخطاء JS',errors.length===0);
 await browser.close();server.close();
 if(process.exitCode)console.log('FLOW40 FAIL');else console.log('FLOW40 PASS '+log.length+'/'+log.length);
})().catch(e=>{console.error(e);process.exit(1)});
