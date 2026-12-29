/* ===== شهادات فاخرة وقوالب مرجعية إضافية (work-27) =====
   كتلة JS خالصة: تُلصق داخل <script>...<\/script> قبل </body>، بعد السكربت الرئيسي.
   CERT_TEMPLATES وDOC_TEMPLATES معرّفتان بـ const لكنهما مصفوفتان قابلتان للدفع (push)،
   وكل عنصر هنا بنفس حقول العناصر الحالية تماماً حتى تعمل المعاينة (certHtml/docTemplateHtml)
   والطباعة (printReadyCert) والتخصيص المحفوظ (printCustoms) دون أي تعديل آخر.
   docType من الأنواع التي يعرفها docTemplateHtml أصلاً، فلا يقع أي قالب في الجدول العام. */
(function () {
  'use strict';

  /* ---- 1) شهادات شكر وتقدير فاخرة بأساليب الصور المرجعية ---- */
  var NEW_CERTS = [
    {id:'goldMedal',cat:'certs',name:'🎖️ وسام ذهبي فاخر',kind:'شهادة شكر وتقدير',color:'#92400e',color2:'#d4af37',bg:'#fffbeb',frame:'double',seal:'🎖️',body:'بوسام الفخر والاعتزاز تُمنح هذه الشهادة تقديراً وعرفاناً للطالب'},
    {id:'blueStars',cat:'certs',name:'✨ أزرق النجوم',kind:'شهادة شكر وتقدير',color:'#1e40af',color2:'#38bdf8',bg:'#eff6ff',frame:'double',seal:'✨',body:'كنجمٍ يلمع في سماء التفوق تُمنح هذه الشهادة للطالب'},
    {id:'islamicOrnament',cat:'certs',name:'🕌 إسلامي بزخارف',kind:'شهادة شكر وتقدير',color:'#065f46',color2:'#b45309',bg:'#fffdf5',frame:'double',seal:'🕌',body:'بسم الله الرحمن الرحيم، تقديراً لجهوده المباركة تُمنح هذه الشهادة للطالب'},
    {id:'pinkThanks',cat:'certs',name:'🌷 شكر وردي ناعم',kind:'شهادة شكر وتقدير',color:'#be185d',color2:'#f9a8d4',bg:'#fdf2f8',frame:'double',seal:'🌷',body:'بأرقّ عبارات الشكر والامتنان تُمنح هذه الشهادة للطالبة'},
    {id:'greenThanks',cat:'certs',name:'🕊️ شكر أخضر هادئ',kind:'شهادة شكر وتقدير',color:'#166534',color2:'#4ade80',bg:'#f0fdf4',frame:'solid',seal:'🕊️',body:'تقديراً لعطائه وتميّزه تتقدّم إدارة المدرسة بالشكر للطالب'},
    {id:'blackGoldLux',cat:'certs',name:'⚜️ أسود وذهبي ملكي',kind:'شهادة شكر وتقدير',color:'#0a0a0a',color2:'#d4af37',bg:'#fffdf5',frame:'double',seal:'⚜️',body:'بكل فخرٍ واعتزاز وبأسمى آيات التقدير تُمنح هذه الشهادة للطالب'},
    {id:'floralFrame',cat:'certs',name:'💐 إطار زهري',kind:'شهادة شكر وتقدير',color:'#9d174d',color2:'#fb7185',bg:'#fff1f2',frame:'dashed',seal:'💐',body:'بباقةٍ من الشكر والتقدير تُمنح هذه الشهادة للطالبة'},
    {id:'quranHonor',cat:'certs',name:'📿 تكريم حفظ القرآن',kind:'شهادة تكريم لحفظ القرآن الكريم',color:'#134e4a',color2:'#d4af37',bg:'#ecfdf5',frame:'double',seal:'📿',body:'«خيركم من تعلّم القرآن وعلّمه» — لإتقانه حفظ كتاب الله تعالى يُكرَّم الطالب'},
    {id:'idealTeacher',cat:'certs',name:'🧑‍🏫 المعلم المثالي',kind:'شهادة المعلم المثالي',color:'#7c2d12',color2:'#f59e0b',bg:'#fff7ed',frame:'double',seal:'🧑‍🏫',body:'تقديراً لعطائه المخلص وجهوده المتميزة في تعليم أبنائنا تُمنح هذه الشهادة للمعلم/ة الفاضل/ة'}
  ];

  /* ---- 2) قوالب مرجعية إدارية (docType مدعوم أصلاً في docTemplateHtml) ---- */
  var NEW_DOCS = [
    {id:'refRollcall',cat:'lists',docType:'rollcall',name:'📣 مناداة مرجعية',kind:'كشف مناداة الطلاب',color:'#1d4ed8',color2:'#60a5fa',bg:'#eff6ff',frame:'solid',seal:'📣'},
    {id:'refControl',cat:'lists',docType:'committees',name:'🎛️ كشف كنترول',kind:'كشف كنترول الاختبارات',color:'#111827',color2:'#d4af37',bg:'#fffdf5',frame:'double',seal:'🎛️'},
    {id:'refCommittee',cat:'lists',docType:'committees',name:'🧾 كشف لجنة مرجعي',kind:'كشف لجنة الاختبار',color:'#7f1d1d',color2:'#f97316',bg:'#fff7ed',frame:'solid',seal:'🧾'},
    {id:'refProgressCard',cat:'cards',docType:'progressCard',perStudent:true,name:'📈 بطاقة تقدم مرجعية',kind:'بطاقة تقدم الطالب الدراسي',color:'#0369a1',color2:'#38bdf8',bg:'#f0f9ff',frame:'double',seal:'📈'},
    {id:'refYearWork',cat:'lists',docType:'grades',name:'🗂️ كشف أعمال السنة',kind:'كشف أعمال السنة والمحصلة',color:'#5b21b6',color2:'#a78bfa',bg:'#f5f3ff',frame:'solid',seal:'🗂️'},
    {id:'refContribution',cat:'lists',docType:'contribution',name:'💰 كشف مساهمة مرجعي',kind:'كشف مساهمة الطلاب المجتمعية',color:'#854d0e',color2:'#facc15',bg:'#fefce8',frame:'solid',seal:'💰'},
    {id:'refRasd',cat:'lists',docType:'rasd',name:'✏️ كشف رصد مرجعي',kind:'كشف رصد درجات الطلاب',color:'#0f766e',color2:'#2dd4bf',bg:'#f0fdfa',frame:'solid',seal:'✏️'}
  ];

  /* ---- 3) عبارات جاهزة لعبارة المعلم (تظهر في الشهادة/المطبوعة) ---- */
  var READY_PHRASES = [
    'فخور بك يا بطل، واصل التميّز 🌟',
    'بارك الله فيك وزادك علماً ونوراً 📖',
    'تميّزك ثمرة اجتهادك، فحافظ على القمة 🏆',
    'أحسنت يا نجم المستقبل، إلى الأمام دائماً ✨',
    'جهدك المثابر يستحق كل تقدير واحترام 👏',
    'مبارك التفوق، ومن نجاح إلى نجاح أكبر 🎓',
    'أخلاقك الرفيعة قبل تفوقك، فهنيئاً لك 🌿',
    'واصل الحفظ والمراجعة، فالقرآن نور دربك 🕌',
    'إبداعك يلهم زملاءك، استمر في التألق 🎨',
    'انضباطك وحضورك نموذج يُحتذى به ⏰',
    'روحك الرياضية البطولية تستحق التكريم 🏅',
    'شكراً لولي الأمر على المتابعة والتعاون المثمر 🤝',
    'معلمك يعتز بك ويتمنى لك دوام التوفيق 💐',
    'خطوة مباركة نحو مستقبل مشرق بإذن الله 🌅',
    'تفوقك اليوم بداية لإنجازات أعظم غداً 🚀',
    'جزاك الله خيراً على عطائك المخلص يا معلمنا الفاضل 🧑‍🏫'
  ];

  function pushNew(list, items) {
    if (!Array.isArray(list)) return 0;
    var added = 0;
    items.forEach(function (t) {
      if (!list.some(function (x) { return x && x.id === t.id; })) { list.push(t); added++; }
    });
    return added;
  }

  var addedCerts = (typeof CERT_TEMPLATES !== 'undefined') ? pushNew(CERT_TEMPLATES, NEW_CERTS) : 0;
  var addedDocs = (typeof DOC_TEMPLATES !== 'undefined') ? pushNew(DOC_TEMPLATES, NEW_DOCS) : 0;

  if (typeof window !== 'undefined') {
    window.CERT_READY_PHRASES = READY_PHRASES;
    window.applyCertPhrase = function (text) {
      var input = document.getElementById('teacherPhrase');
      if (!input) return;
      input.value = String(text || '');
      if (typeof onPhraseControl === 'function') onPhraseControl();
    };
  }

  /* قائمة اختيار عبارة جاهزة تحت حقل «عبارة المعلم» الحالي، دون لمس بنيته */
  function injectPhrasePicker() {
    if (typeof document === 'undefined') return;
    var input = document.getElementById('teacherPhrase');
    if (!input || document.getElementById('certPhrasePicker')) return;
    var sel = document.createElement('select');
    sel.id = 'certPhrasePicker';
    sel.style.marginTop = '6px';
    var first = document.createElement('option');
    first.value = '';
    first.textContent = '✍️ اختر عبارة جاهزة…';
    sel.appendChild(first);
    READY_PHRASES.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p;
      o.textContent = p;
      sel.appendChild(o);
    });
    sel.onchange = function () {
      if (sel.value) window.applyCertPhrase(sel.value);
    };
    input.parentNode.appendChild(sel);
  }
  injectPhrasePicker();

  /* إن كان المعرض مرسوماً أصلاً عند الإلحاق، أعد رسمه لتظهر القوالب الجديدة فوراً */
  try {
    var gallery = (typeof document !== 'undefined') && document.getElementById('certGallery');
    if ((addedCerts || addedDocs) && gallery && gallery.innerHTML && typeof renderDesigner === 'function') {
      renderDesigner();
    }
  } catch (e) { /* المعرض سيُرسم عند دخول التطبيق/التبويب كالمعتاد */ }
})();
