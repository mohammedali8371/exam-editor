// تجربة افتراضية 3.9: الشهائد بطير مدرستي وتنظيمها كما في صور محمد
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(ROOT, 'screenshots');
const server = http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(path.join(ROOT,'app','index.html')));});
(async()=>{
 await new Promise(r=>server.listen(8781,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:path.join(__dirname,'browsers','chromium_headless_shell-1260','chrome-headless-shell-linux64','chrome-headless-shell'),args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});
 const page=await ctx.newPage(); const errors=[],log=[];
 page.on('pageerror',e=>errors.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
 page.on('dialog',d=>d.accept());
 const assert=(n,c)=>{log.push(n+': '+(c?'PASS':'FAIL'));if(!c)process.exitCode=1};
 await page.goto('http://127.0.0.1:8781/',{waitUntil:'load'});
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
 await page.evaluate(()=>{const g=document.querySelector('#guideOverlay');if(g)g.classList.add('hidden');goTab('ministry')});
 await page.waitForTimeout(400);
 await page.evaluate(()=>{const b=document.querySelector('#pickBoys');if(b)b.click()});
 await page.waitForTimeout(900);
 let st=await page.evaluate(()=>({
   top:document.querySelector('#certTop39')?.textContent||'',
   topBg:document.querySelector('#certTop39')?getComputedStyle(document.querySelector('#certTop39')).backgroundColor:'',
   models:[...document.querySelectorAll('.certModels34 button')].map(b=>b.textContent.trim()),
   filters:[...document.querySelectorAll('.certFilters34 label')].map(l=>l.textContent.trim().replace(/\s+/g,' ')),
   rows:document.querySelectorAll('.certStudentRow34').length,
   rowH:document.querySelector('.certStudentRow34')?.getBoundingClientRect().height||0,
   faces:document.querySelectorAll('.face34').length,
   sheetBg:document.querySelector('.face34 .sheet34')?getComputedStyle(document.querySelector('.face34 .sheet34')).backgroundColor:'',
   eagles:document.querySelectorAll('#certFaces34 .eagle32').length,
   wm:document.querySelector('.back34 .wmBack34')?getComputedStyle(document.querySelector('.back34 .wmBack34')).opacity:'',
   notes:document.querySelector('.back34 .notes34')?.textContent.includes('ملاحظات هامة')||false,
   blue:document.querySelector('#minBlueCard')?.textContent.includes('بيانات الطالب')||false,
   rights:document.body.textContent.includes('للمهندس محمد البخيتي')
 }));
 console.log(JSON.stringify(st,null,1));
 assert('ترويسة الشهائد الكحلية',st.top.includes('الشهائد')&&st.topBg==='rgb(11, 61, 92)');
 assert('النموذجان عمودي/أفقي',st.models.join().includes('عمودي')&&st.models.join().includes('أفقي'));
 assert('الفلاتر الأربعة',st.filters.length===4&&st.filters.join().includes('كل الصفوف'));
 assert('قائمة بنين مدمجة',st.rows===2&&st.rowH<90);
 assert('وجهان نعناعيان',st.faces===2&&st.sheetBg==='rgb(201, 242, 228)');
 assert('طير بالوجهين وعلامة مائية',st.eagles>=3&&Number(st.wm)>=0.3);
 assert('ملاحظات وبطاقة وحقوق',st.notes&&st.blue&&st.rights);
 await page.evaluate(()=>document.querySelector('#certTop39').scrollIntoView());
 await page.waitForTimeout(300);
 await page.evaluate(()=>{document.querySelector('header').style.display='none';document.querySelector('#certTop39').scrollIntoView()});await page.waitForTimeout(300);await page.screenshot({path:path.join(SHOTS,'116-شهائد-مدرستي-39.png')});await page.evaluate(()=>{document.querySelector('header').style.display=''});
 const faces=await page.$('#certFaces34');await faces.scrollIntoViewIfNeeded();await page.waitForTimeout(300);
 await faces.screenshot({path:path.join(SHOTS,'117-وجه-اول-وثاني-39.png')});
 await page.evaluate(()=>certModel34('landscape'));await page.waitForTimeout(700);
 st=await page.evaluate(()=>({land:document.querySelector('.faces34')?.classList.contains('land')}));
 assert('النموذج الأفقي',!!st.land);
 const f2=await page.$('#certFaces34');await f2.scrollIntoViewIfNeeded();await page.waitForTimeout(300);
 await f2.screenshot({path:path.join(SHOTS,'118-نموذج-افقي-39.png')});
 const card=await page.$('#minBlueCard');await card.scrollIntoViewIfNeeded();await page.waitForTimeout(300);
 await card.screenshot({path:path.join(SHOTS,'119-بطاقة-بيانات-الطالب-39.png')});
 console.log(log.join('\n'));console.log('errors:',errors);
 assert('بلا أخطاء JS',errors.length===0);
 await browser.close();server.close();
 if(process.exitCode)console.log('FLOW39 FAIL');else console.log('FLOW39 PASS '+log.length+'/'+log.length);
})().catch(e=>{console.error(e);process.exit(1)});
