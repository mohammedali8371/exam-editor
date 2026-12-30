// تجربة افتراضية 3.6: الشهائد وجه أول/ثاني + نموذج عمودي/أفقي + فلاتر
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(ROOT, 'screenshots');
const server = http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(path.join(ROOT,'app','index.html')));});
(async()=>{
 await new Promise(r=>server.listen(8782,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:path.join(__dirname,'browsers','chromium_headless_shell-1260','chrome-headless-shell-linux64','chrome-headless-shell'),args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true});
 const page=await ctx.newPage(); const errors=[],log=[];
 page.on('pageerror',e=>errors.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
 page.on('dialog',d=>d.accept());
 const assert=(n,c)=>{log.push(n+': '+(c?'PASS':'FAIL'));if(!c)process.exitCode=1};
 const shotEl=async(sel,name)=>{await page.waitForTimeout(700);const el=await page.$(sel);
   if(el){await el.scrollIntoViewIfNeeded();await page.waitForTimeout(250);await el.screenshot({path:path.join(SHOTS,name)})}
   else await page.screenshot({path:path.join(SHOTS,name)});console.log('shot',name)};
 await page.goto('http://127.0.0.1:8782/',{waitUntil:'load'});await page.waitForTimeout(1000);console.log('pre-errors',errors);console.log('enterApp',await page.evaluate(()=>typeof enterApp));
 await page.evaluate(()=>{
   sessionStorage.setItem('ee_gender_chosen','1');localStorage.setItem('ee_active_gender','بنين');localStorage.setItem('ee_help_seen','1');
   const subs=['قرآن','إسلامية','عربي','إنجليزي','رياضيات','علوم','اجتماعيات','سلوك'];
   const mk=(name,cls,gender,base,extra)=>Object.assign({name,seat:'',className:cls,gender,section:'أ',
     grades:subs.map((s,i)=>({subject:s,score:Math.max(20,base-i*2),max:50}))},extra||{});
   const old={exam:{school:'مدرسة سعد بن عبادة الأساسية',subject:'رياضيات',className:'السادس الأساسي',term:'الفصل الأول',year:'2026 / 2027'},
     schoolMeta:{governorate:'إب',directorate:'ريف إب',educationType:'حكومي'},
     students:[
       mk('محمد','السادس الأساسي','بنين',46,{schoolNo:'STU1',seat:'1',birthDate:'16/12/2026',birthPlace:'إب - جبل معود - المنضر'}),
       mk('إبراهيم قاسم علي','السادس الأساسي','بنين',24,{seat:'2'}),
       mk('أحمد محمد حسن','الصف الثامن','بنين',42,{seat:'3'}),
       mk('فاطمة خالد السقاف','السادس الأساسي','بنات',48,{schoolNo:'STU2'})],
     questions:[]};
   localStorage.setItem('ee_data_test@local',JSON.stringify(old));
   session={email:'test@local',name:'محمد',admin:false};enterApp();
 });
 await page.waitForSelector('#appView:not(.hidden)');await page.waitForTimeout(800);
 await page.evaluate(()=>{const g=document.querySelector('#guideOverlay');if(g)g.classList.add('hidden');setActiveGender('بنين',true);showTab('ministry')});
 await page.waitForTimeout(900);
 let st=await page.evaluate(()=>({
   models:[...document.querySelectorAll('.certModels34 button')].map(b=>b.textContent.trim()),
   filters:[...document.querySelectorAll('.certFilters34 label')].map(b=>b.textContent.trim().slice(0,30)),
   count:document.querySelector('#fCount34')?.textContent||'',
   rows:document.querySelectorAll('.certStudentRow34').length,
   faces:[...document.querySelectorAll('.face34 h4')].map(b=>b.textContent.trim()),
   front:document.querySelector('.faces34 .minCert31')?.textContent.includes('شهادة تقييم التلميذ')||false,
   back:document.querySelector('.back34')?.textContent||'',
   mint:document.querySelector('.face34 .sheet34')?getComputedStyle(document.querySelector('.face34 .sheet34')).backgroundColor:'none',
   dbg:document.querySelector('#tab-ministry')?.className+' students='+loadData().students.length+' gender='+activeGender+' sel='+(document.querySelector('#minStudent')?.innerHTML||'').slice(0,120),
   model:window.__cert34.getModel()
 }));
 console.log(st.dbg);console.log(JSON.stringify({models:st.models,filters:st.filters,count:st.count,rows:st.rows,faces:st.faces,mint:st.mint,model:st.model},null,1));
 assert('نموذجان عمودي وأفقي',st.models.join().includes('النموذج الأول · عمودي')&&st.models.join().includes('النموذج الثاني · أفقي'));
 assert('فلاتر الصف والشعبة والطلاب والعدد',st.filters.length===4&&st.count.includes('3 طالب'));
 assert('قائمة طلاب بنين فقط بمربع اختيار',st.rows===3);
 assert('وجه أول ووجه ثانٍ',JSON.stringify(st.faces)===JSON.stringify(['الوجه الأول','الوجه الثاني']));
 assert('الوجه الأول شهادة وزارية',st.front);
 assert('الوجه الثاني ملاحظات وعام واسم',st.back.includes('ملاحظات هامة')&&st.back.includes('1448')&&st.back.includes('اسم التلميذ')&&st.back.includes('ACADEMIC CONDUCT'));
 assert('خلفية نعناعية',st.mint==='rgb(185, 231, 218)');
 let boxes=await page.evaluate(()=>[...document.querySelectorAll('.face34')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width}}));
 console.log('boxes',boxes);
 assert('الوجهان جنباً إلى جنب كما في الصورة',boxes.length===2&&Math.abs(boxes[0].y-boxes[1].y)<5&&boxes[0].x!==boxes[1].x&&boxes[0].w<220);
 await shotEl('#certUi34','104-دمج-مدرستي-شهائد.png');
 await shotEl('#certFaces34','105-دمج-وجه-اول-وثاني.png');
 await page.evaluate(()=>certModel34('landscape'));await page.waitForTimeout(500);
 st=await page.evaluate(()=>({model:window.__cert34.getModel(),land:document.querySelector('.faces34').classList.contains('land'),
   on:document.querySelector('#modelLand34').classList.contains('on')}));
 assert('النموذج الثاني أفقي يعمل',st.model==='landscape'&&st.land&&st.on);
 await shotEl('#certFaces34','106-دمج-نموذج-افقي.png');
 await page.evaluate(()=>{certModel34('portrait');const s=document.querySelector('#fClass34');s.value='الصف الثامن';certFilter34()});
 await page.waitForTimeout(500);
 st=await page.evaluate(()=>({rows:document.querySelectorAll('.certStudentRow34').length,
   count:document.querySelector('#fCount34').textContent,
   name:document.querySelector('.certStudentRow34 .nm')?.textContent||''}));
 assert('فلتر الصف يضيّق القائمة',st.rows===1&&st.count.includes('1 طالب'));
 await page.evaluate(()=>{const s=document.querySelector('#fClass34');s.value='الكل';certFilter34()});
 await page.waitForTimeout(400);
 await shotEl('.back34','107-دمج-وجه-ثاني.png');
 st=await page.evaluate(()=>({front:document.querySelector('.faces34 .minCert31')?.textContent||'',back:document.querySelector('.back34')?.textContent||'',
   faceW:[...document.querySelectorAll('.face34')].map(e=>e.getBoundingClientRect().width),
   sheetW:[...document.querySelectorAll('.face34 .sheet34')].map(e=>e.scrollWidth)}));
 assert('نص مدرستي الدقيق وجه أول',st.front.includes('ACADEMIC CONDUCT')&&st.front.includes('قطاع المناهج وتخطيط التعليم')&&st.front.includes('Academic No.')&&st.front.includes('(1)'));
 assert('ملاحظات مدرستي الدقيقة وجه ثانٍ',st.back.includes('لا يُعد الطالب ناجحاً')&&st.back.includes('يُدوّن اسم التلميذ رباعياً'));
 await page.evaluate(()=>{const d=loadData();const tpl=printTemplateById('yeResultsMahsala');
   const students=d.students.filter(x=>normalizeGender(x.gender,x.name)==='بنين');
   const w=document.createElement('div');w.id='kashf36';w.innerHTML=window.__official30.results30Html(tpl,d,students,true);
   document.body.appendChild(w);w.scrollIntoView();});
 await page.waitForTimeout(500);
 st=await page.evaluate(()=>{const e=document.querySelector('#kashf36 .results30');const r=e.getBoundingClientRect();
   return{w:r.width,vw:innerWidth,scroll:e.scrollWidth,text:e.textContent}});
 assert('كشف محصلة كامل دون قص على الهاتف',st.w<=st.vw&&st.text.includes('كشف النتائج والمحصلة'));
 await shotEl('#kashf36','108-دمج-كشف-محصلة.png');
 st=await page.evaluate(()=>({m:window.__merge37,note:document.querySelector('#merge37Note')?.textContent||''}));
 console.log('merge37',JSON.stringify(st.m));
 assert('قوالب مدرستي فقط دون تصميم من عندنا',st.m.removedTemplates>0&&st.m.certs.every(id=>/^(ye|madrasaty|ref|saad)/.test(id))&&!st.m.certs.includes('goldMedal'));
 assert('ملاحظة الدمج',st.note.includes('مدرستي كاملة كما هي'));
 await page.evaluate(()=>showTab('dash'));await page.waitForTimeout(600);
 await shotEl('#merge37Note','109-دمج-مدرستي-الرئيسية.png');
 console.log(log.join('\n'));console.log('errors:',errors.length?errors:'none');
 if(errors.length)process.exitCode=1;
 await browser.close();server.close();
})();
