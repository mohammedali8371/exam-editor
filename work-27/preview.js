/* =====================================================================
   2.7 — تدقيق وإكمال معاينة A4 (كتلة قابلة للإلحاق)
   ---------------------------------------------------------------------
   طريقة الإلحاق: ضع هذا الملف داخل وسم سكربت واحد قبل إغلاق body،
   وبعد سكربت التطبيق الرئيسي، فيعمل فوق الدوال الموجودة دون تعديلها.
   تنبيه: توجد وسوم إغلاق body أخرى داخل قوالب التصدير في السكربت
   الرئيسي (exportKashf/exportDocFile) — الإلحاق قبل الأخيرة فقط،
   ولا تكتب وسم إغلاق سكربت حرفياً داخل هذا الملف أبداً.
   الملف نفسه JS صافٍ (يُفحص بـ node --check) ولا يحتوي وسوم HTML.

   التدقيق (index.html كما هو، 4129 سطراً):
   - openPreviewFor(view) سطر 3808: يبني previewCtx builtin
     (students/grades/attendance/totals/fees) ويفتح تبويب kashf.
     pvBaseModel/pvModel/pvCellValue/pvEditCell/previewHtml 3817–4115:
     المربعات العادية input.cellIn قابلة للتعديل، والعنوان والتوقيعات
     inputs، وعنوان العمود يُضغط لتحديد العمود ثم يُعدَّل من الشريط.
   - أزرار معاينة موجودة أصلاً: school(298 students)، exams(333 grades
     — لا ورقة الامتحان نفسها)، teacher(406 attendance)،
     manage(421 totals + 448 grades)، committees(477 students)،
     students الديناميكي(3611 openBuiltinPreview للعرض الحالي فقط
     وبعد اختيار صف)، templates(519 previewTemplate داخلية لا A4)،
     designer معاينة شهادة داخلية بخطوط [data-edit]، kashf نفسه.
   - ناقص بلا زر A4: dash, import, math, bank, templates (A4),
     designer (A4), about، ورقة الامتحان في exams، الخطة في teacher،
     ملخص manage، وزرّا fees/totals صريحان داخل students قبل اختيار صف.
   - مربعات معاينة حالية غير قابلة للتعديل المباشر: عناوين المجموعات
     groupHead، عنوان العمود نفسه (تحديد فقط)، رقم التسلسل seq،
     سطور الترويسة الرسمية officialHead، سطر الشهر، رسالة «لا صفوف»،
     وجداول المعاينات الداخلية (math/import/school/bank/questions/
     committees/students/manage/teacher/template/cert) نصوص جامدة.

   ما تفعله هذه الكتلة (دون كسر أي شيء، وكل خطوة محروسة بوجود العنصر
   والدالة، وإعادة الحقن idempotent):
   1) تحقن زر «👁️ معاينة A4» في كل قسم ناقص أعلاه.
   2) الأقسام بلا كشف builtin تفتح معاينة A4 عامة (overlay بورقة
      .a4Sheet نفسها) مبنية من بيانات القسم الحية: عنوان وسطور وجدول،
      كل مربع/سطر/عنوان contenteditable بالضغط، والحفظ في
      data.previewEdits['generic:<section>'] مع orig-check حتى لا
      يلتصق تعديل قديم بقيمة حية تغيّرت (عدد/سؤال/طالب آخر).
      فيها: +سطر، +صف، حذف سطر/صف مضاف، خط +/−، أفقي/رأسي،
      إلغاء تعديلات القسم، وتصدير PDF/Word/Excel/CSV عبر exportDocFile.
   3) fees/totals داخل الطلاب: إن وُجد صف تفتحان الكشف الرسمي نفسه
      عبر openPreviewFor('fees'|'totals')، وإلا معاينة عامة مجمعة
      لكل الطلاب بدل تنبيه «أضف طلاباً أولاً».
   4) تُكمل مربعات المعاينة الحالية: groupHead وعنوان العمود ورقم
      التسلسل والترويسة وسطر الشهر ورسالة الفراغ تصبح contenteditable
      (الضغط على حافة عنوان العمود/رقم الصف يبقى للتحديد والخيارات)،
      وخلايا الحضور تبقى بالضغط للتدوير غ/هـ/فارغ وتقبل الكتابة
      بلوحة المفاتيح بعد تركيزها، والضغط على أي مربع فيه input يركّزه.
      حفظها في previewEdits للكشف نفسه (colEdits/manualCells/headLines)
      فيشملها «إلغاء تعديلات المعاينة» والتصدير والنسخة الاحتياطية.
   5) جداول/سطور المعاينات الداخلية تصبح contenteditable وتحفظ في
      previewEdits['surface:<containerId>'] (تعديل معاينة فقط، لا يمس
      البيانات الأصلية؛ المربعات المرتبطة أصلاً بـ input/select تبقى
      على حالها وتحفظ في البيانات كما كانت).
   - مستثنى عمداً: admin (لوحة مطوّر)، auth/activation، سطر الحقوق
     rightsLine، صفحة wordPage (contenteditable أصلاً)، طبقات
     الفوتوشوب (سحب + حقل نص)، وبطاقات المعرض (ضغطها للاختيار).
   - بلا جلسة (session=null) لا ينكسر شيء: الحفظ يقع في localStorage
     احتياطي ee_pv27_previewEdits حتى تسجيل الدخول.
   ===================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__pv27PreviewInstalled) return;
  window.__pv27PreviewInstalled = true;

  /* ---------- أدوات صغيرة محروسة ---------- */
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function str(x) { return x === null || x === undefined ? '' : String(x); }
  function safe(fn, fallback) { try { var v = fn(); return v === undefined ? fallback : v; } catch (e) { return fallback; } }
  function hash(s) {
    s = str(s); var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function normText(el) {
    return str(el && (el.innerText !== undefined ? el.innerText : el.textContent))
      .replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').trim();
  }
  function hasSession() { return safe(function () { return typeof session !== 'undefined' && !!session; }, false); }
  function data() {
    return safe(function () { return loadData(); }, null) ||
      { exam: {}, questions: [], students: [], bank: [], classes: [], timetable: [],
        homework: [], behavior: [], notes: [], plan: [], committees: [], templates: [],
        designs: [], customKashfs: [], weights: {}, schoolMeta: {}, feeDefault: 0, previewEdits: {} };
  }
  function fieldVal(id) { var el = $(id); return el ? str(el.value) : ''; }
  function fieldText(id) {
    var el = $(id); if (!el) return '';
    if (el.tagName === 'SELECT' && el.selectedIndex >= 0 && el.options[el.selectedIndex]) {
      return str(el.options[el.selectedIndex].textContent).trim();
    }
    return str(el.value);
  }

  /* ---------- الحفظ في previewEdits (مع احتياطي بلا جلسة) ---------- */
  var FALLBACK_KEY = 'ee_pv27_previewEdits';
  function fallbackAll() {
    return safe(function () { return JSON.parse(localStorage.getItem(FALLBACK_KEY) || '{}') || {}; }, {});
  }
  function readEdit(key) {
    if (hasSession()) {
      var d = data();
      var e = d.previewEdits && d.previewEdits[key];
      if (e && typeof e === 'object') return e;
    }
    var f = fallbackAll()[key];
    return (f && typeof f === 'object') ? f : {};
  }
  function saveEdit(key, mut) {
    if (!key || typeof mut !== 'function') return false;
    if (hasSession() && safe(function () { return typeof saveData === 'function'; }, false)) {
      var ok = safe(function () {
        var d = loadData();
        d.previewEdits = (d.previewEdits && typeof d.previewEdits === 'object') ? d.previewEdits : {};
        if (!d.previewEdits[key] || typeof d.previewEdits[key] !== 'object') d.previewEdits[key] = {};
        mut(d.previewEdits[key], d);
        saveData(d);
        return true;
      }, false);
      if (ok) return true;
    }
    return safe(function () {
      var all = fallbackAll();
      if (!all[key] || typeof all[key] !== 'object') all[key] = {};
      mut(all[key], null);
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(all));
      return true;
    }, false);
  }
  function deleteEdit(key) {
    saveEdit(key, function (e, d) {
      if (d && d.previewEdits) delete d.previewEdits[key];
      Object.keys(e).forEach(function (k) { delete e[k]; });
    });
    safe(function () {
      var all = fallbackAll(); delete all[key];
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(all));
    });
  }
  /* تجاوز محفوظ لا يُطبَّق إلا إذا بقي الأصل كما كان وقت التعديل */
  function ov(e, bucket, key, orig) {
    var b = e && e[bucket];
    var rec = b && b[key];
    if (rec && typeof rec === 'object' && str(rec.orig) === str(orig)) return str(rec.text);
    return str(orig);
  }
  function setOv(e, bucket, key, orig, text) {
    if (!e[bucket] || typeof e[bucket] !== 'object') e[bucket] = {};
    if (str(text) === str(orig)) delete e[bucket][key];
    else e[bucket][key] = { orig: str(orig), text: str(text) };
  }

  /* ---------- جعل أي عنصر قابلاً للضغط والتعديل ---------- */
  function makeEditable(el, opts) {
    if (!el || el.dataset.pv27Ed === '1') return el;
    opts = opts || {};
    el.dataset.pv27Ed = '1';
    el.classList.add('pv27-editable');
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('spellcheck', 'false');
    if (!el.getAttribute('title')) {
      el.setAttribute('title', opts.title || 'اضغط وعدّل — يُحفظ تلقائياً في تعديلات المعاينة');
    }
    var orig = opts.orig !== undefined ? str(opts.orig) : normText(el);
    var before = normText(el);
    el.addEventListener('focus', function () { before = normText(el); });
    el.addEventListener('blur', function () {
      var text = normText(el);
      if (text === before) return;
      before = text;
      safe(function () { if (opts.onSave) opts.onSave(text, orig); });
    });
    el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); el.blur(); }
      else if (ev.key === 'Escape') { el.textContent = before; el.blur(); }
      ev.stopPropagation();
    });
    el.addEventListener('paste', function (ev) {
      ev.preventDefault();
      var text = safe(function () { return (ev.clipboardData || window.clipboardData).getData('text'); }, '');
      safe(function () { document.execCommand('insertText', false, text); });
    });
    if (opts.stopClick) {
      el.addEventListener('click', function (ev) { ev.stopPropagation(); }, true);
    }
    return el;
  }

  /* ---------- أنماط الكتلة ---------- */
  function injectStyle() {
    if ($('pv27-style')) return;
    var st = document.createElement('style');
    st.id = 'pv27-style';
    st.textContent = [
      '.pv27-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}',
      '.pv27-bar .pv27-note{color:#64748b;font-size:13px;font-weight:700}',
      '.pv27-editable{cursor:text;border-radius:4px;min-width:14px}',
      '.pv27-editable:hover{outline:1.5px dashed #0e7c66;outline-offset:1px}',
      '.pv27-editable:focus{outline:2px solid #f59e0b;outline-offset:1px;background:#fffbeb}',
      'td.pv27-editable:empty,th.pv27-editable:empty{min-height:22px}',
      '.pv27-overlay{position:fixed;inset:0;z-index:200;background:rgba(2,6,23,.72);',
      'overflow:auto;padding:14px 8px 40px}',
      '.pv27-overlay .pv27-wrap{max-width:1180px;margin:0 auto}',
      '.pv27-overlay .a4Bar{top:0}',
      '.pv27-line{margin:6px 0;line-height:1.9;font-size:1.05em}',
      '.pv27-del{padding:2px 9px;font-size:13px;background:#b91c1c;color:#fff;',
      'border:0;border-radius:8px;cursor:pointer;vertical-align:middle}',
      '.pv27-sigs{display:flex;justify-content:space-between;gap:20px;margin-top:18px;font-weight:800;flex-wrap:wrap}',
      '@media print{.pv27-overlay,.pv27-bar{display:none!important}',
      '.pv27-editable{outline:none!important;background:transparent!important}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- بناة المعاينة العامة لكل قسم ---------- */
  function classNames(d) {
    var fromFn = safe(function () {
      return (typeof classList === 'function') ? classList(d) : null;
    }, null);
    if (Array.isArray(fromFn)) return fromFn;
    var set = {};
    arr(d.students).forEach(function (s) { set[s.className || 'غير مصنّف'] = 1; });
    arr(d.classes).forEach(function (c) { if (c && c.name) set[c.name] = 1; });
    return Object.keys(set).sort();
  }
  function genderOf(s) {
    return safe(function () {
      return (typeof normalizeGender === 'function') ? normalizeGender(s.gender, s.name) : str(s.gender);
    }, str(s && s.gender));
  }
  function feeOf(d, s) { return Number(s.feeAmount !== undefined && s.feeAmount !== null ? s.feeAmount : (d.feeDefault || 0)) || 0; }
  function paidOf(s) {
    return arr(s.payments).reduce(function (a, p) { return a + (Number(p && p.amount) || 0); }, 0);
  }
  function weightedOf(d, s) {
    return safe(function () {
      return (typeof weightedResult === 'function') ? weightedResult(s, d.weights || {}) : null;
    }, null);
  }
  function qRow(q, i) {
    return {
      id: 'q' + i + ':' + hash(str(q && q.text)),
      cells: [str(i + 1), str(q && q.text), arr(q && q.options).join(' / '),
              str(q && q.answer), str(q && q.marks)]
    };
  }
  function snapshotLines(el, max) {
    if (!el) return [];
    return str(el.innerText || el.textContent).split('\n')
      .map(function (x) { return x.trim(); }).filter(Boolean).slice(0, max || 24);
  }

  var BUILDERS = {
    dash: function (d) {
      var classes = classNames(d);
      var boys = arr(d.students).filter(function (s) { return genderOf(s) === 'بنين'; }).length;
      var rows = [
        { id: 'students', cells: ['الطلاب', str(arr(d.students).length)] },
        { id: 'boys', cells: ['البنين', str(boys)] },
        { id: 'girls', cells: ['البنات', str(arr(d.students).length - boys)] },
        { id: 'classes', cells: ['الصفوف', str(classes.length)] },
        { id: 'questions', cells: ['أسئلة الامتحان الحالي', str(arr(d.questions).length)] },
        { id: 'bank', cells: ['أسئلة بنك الأسئلة', str(arr(d.bank).length)] },
        { id: 'committees', cells: ['اللجان', str(arr(d.committees).length)] },
        { id: 'templates', cells: ['القوالب', str(arr(d.templates).length)] },
        { id: 'designs', cells: ['النماذج المحفوظة', str(arr(d.designs).length)] },
        { id: 'kashfs', cells: ['الكشوف المصممة', str(arr(d.customKashfs).length)] }
      ];
      classes.forEach(function (cn) {
        var list = arr(d.students).filter(function (s) { return (s.className || 'غير مصنّف') === cn; });
        var b = list.filter(function (s) { return genderOf(s) === 'بنين'; }).length;
        rows.push({ id: 'class:' + cn, cells: ['الصف ' + cn,
          list.length + ' طالباً (بنين ' + b + ' — بنات ' + (list.length - b) + ')'] });
      });
      var e = d.exam || {};
      return {
        title: 'ملخص المدرسة والامتحانات',
        lines: [
          { id: 'school', text: 'المدرسة: ' + (e.school || (d.schoolMeta && d.schoolMeta.school) || '—') },
          { id: 'exam', text: 'المادة: ' + (e.subject || '—') + ' | الصف: ' + (e.className || '—') +
              ' | نوع الامتحان: ' + (e.type || '—') },
          { id: 'term', text: 'الفصل الدراسي: ' + (e.term || '—') + ' | العام الدراسي: ' + (e.year || '—') },
          { id: 'note', text: 'ملاحظة: ' }
        ],
        heads: ['البند', 'العدد / التفاصيل'], rows: rows
      };
    },
    import: function (d) {
      var pending = safe(function () {
        return (typeof pendingImport !== 'undefined') ? pendingImport : null;
      }, null);
      var kindAr = { questions: 'أسئلة', students: 'طلاب', grades: 'طلاب ودرجات', unknown: 'غير معروف' };
      if (Array.isArray(pending) && pending.length) {
        return {
          title: 'معاينة ملف الاستيراد قبل التأكيد',
          lines: [{ id: 'note', text: 'راجع الأوراق المكتشفة ثم أكّد الاستيراد من قسم الاستيراد. ' +
                    'تعديل أي مربع هنا للمعاينة فقط ولا يغيّر الملف المستورد.' }],
          heads: ['الورقة', 'النوع المكتشف', 'أسئلة', 'طلاب', 'درجات', 'صفوف متخطاة'],
          rows: pending.map(function (p, i) {
            return { id: 'sheet' + i + ':' + hash(str(p && p.sheet)),
              cells: [str(p && p.sheet), kindAr[p && p.kind] || str(p && p.kind),
                      str(arr(p && p.questions).length), str(arr(p && p.students).length),
                      str(arr(p && p.grades).length), str((p && p.skipped) || 0)] };
          }),
          orientation: 'landscape'
        };
      }
      return {
        title: 'معاينة الاستيراد',
        lines: [
          { id: 'none', text: 'لا ملف محلَّل بانتظار التأكيد الآن — اختر ملفاً واضغط «تحليل الملف» ثم عُد للمعاينة.' },
          { id: 'current', text: 'البيانات الحالية: ' + arr(d.students).length + ' طالباً، ' +
              arr(d.questions).length + ' سؤال امتحان، ' + arr(d.bank).length + ' سؤالاً في البنك.' },
          { id: 'note', text: 'ملاحظة: ' }
        ],
        heads: ['البند', 'العدد'],
        rows: [
          { id: 'students', cells: ['الطلاب الحاليون', str(arr(d.students).length)] },
          { id: 'questions', cells: ['أسئلة الامتحان الحالي', str(arr(d.questions).length)] },
          { id: 'bank', cells: ['أسئلة البنك', str(arr(d.bank).length)] }
        ]
      };
    },
    math: function (d) {
      var gen = safe(function () {
        return (typeof generatedMath !== 'undefined' && Array.isArray(generatedMath)) ? generatedMath : [];
      }, []);
      var qs = gen.length ? gen : arr(d.questions).filter(function (q) { return q && q.subject === 'رياضيات'; });
      return {
        title: 'اختبار الرياضيات — معاينة A4',
        lines: [
          { id: 'level', text: 'المستوى: ' + (fieldText('mathLevel') || '—') +
              ' | الموضوع: ' + (fieldText('mathTopic') || '—') },
          { id: 'source', text: gen.length ? 'الأسئلة المولّدة حالياً مع إجاباتها.'
              : (qs.length ? 'أسئلة الرياضيات المحفوظة في الامتحان الحالي.'
                           : 'لا أسئلة مولّدة بعد — اضغط «توليد الاختبار» ثم عُد للمعاينة، أو اكتب أسئلتك في الجدول.') },
          { id: 'student', text: 'اسم الطالب: ............................ رقم الجلوس: ..............' }
        ],
        heads: ['#', 'السؤال', 'الخيارات', 'الإجابة', 'الدرجة'],
        rows: qs.length ? qs.map(qRow)
          : [{ id: 'empty', cells: ['1', 'اكتب السؤال هنا', 'أ / ب / ج / د', '', '1'] }]
      };
    },
    bank: function (d) {
      var term = fieldVal('bankSearch').trim();
      var found = safe(function () {
        return (typeof bankSearch === 'function') ? bankSearch(arr(d.bank), term) : arr(d.bank);
      }, arr(d.bank));
      return {
        title: 'بنك الأسئلة — معاينة A4',
        lines: [
          { id: 'count', text: 'المعروض: ' + found.length + ' سؤالاً' +
              (term ? ' (بحث: ' + term + ')' : '') + ' من أصل ' + arr(d.bank).length + ' في البنك.' },
          { id: 'note', text: 'ملاحظة: ' }
        ],
        heads: ['#', 'السؤال', 'المادة', 'الخيارات', 'الإجابة', 'الدرجة'],
        rows: found.length ? found.map(function (q, i) {
          return { id: 'q' + i + ':' + hash(str(q && q.text)),
            cells: [str(i + 1), str(q && q.text), str(q && q.subject),
                    arr(q && q.options).join(' / '), str(q && q.answer), str(q && q.marks)] };
        }) : [{ id: 'empty', cells: ['—', 'بنك الأسئلة فارغ أو لا نتائج للبحث', '', '', '', ''] }],
        orientation: 'landscape'
      };
    },
    exams: function (d) {
      var e = d.exam || {};
      var total = arr(d.questions).reduce(function (a, q) { return a + (Number(q && q.marks) || 0); }, 0);
      return {
        title: 'ورقة الامتحان — ' + (e.subject || 'المادة') + (e.type ? ' (' + e.type + ')' : ''),
        lines: [
          { id: 'school', text: 'المدرسة: ' + (e.school || '—') + ' | الصف: ' + (e.className || '—') },
          { id: 'term', text: 'الفصل الدراسي: ' + (e.term || '—') + ' | العام الدراسي: ' + (e.year || '—') +
              ' | مجموع الدرجات: ' + total },
          { id: 'student', text: 'اسم الطالب: ............................ رقم الجلوس: .............. اللجنة: ..............' }
        ],
        heads: ['#', 'السؤال', 'الخيارات', 'الإجابة', 'الدرجة'],
        rows: arr(d.questions).length ? arr(d.questions).map(qRow)
          : [{ id: 'empty', cells: ['1', 'لا أسئلة بعد — أضف سؤالاً أو استورد ملفاً', '', '', '1'] }]
      };
    },
    templates: function (d) {
      var t = safe(function () {
        if ($('tplName') && typeof collectTemplateForm === 'function') return collectTemplateForm(d);
        return (typeof activeTemplate === 'function') ? activeTemplate(d) : null;
      }, null) || arr(d.templates)[0] || {};
      return {
        title: 'معاينة القالب — ' + (t.name || 'القالب الحالي'),
        lines: [
          { id: 'school', text: 'اسم المدرسة في الترويسة: ' + (t.school || (d.exam && d.exam.school) || '—') },
          { id: 'header', text: 'سطر الترويسة الثاني: ' + (t.header || '—') },
          { id: 'footer', text: 'نص التذييل: ' + (t.footer || '—') },
          { id: 'paper', text: 'الورق: ' + (t.paper || 'A4') + ' | الاتجاه: ' +
              (t.orientation === 'landscape' ? 'أفقي' : 'رأسي') +
              ' | الهوامش: ' + (t.marginMm !== undefined ? t.marginMm : '—') + ' مم' },
          { id: 'fonts', text: 'خط النص: ' + (t.fontSizePt !== undefined ? t.fontSizePt : '—') +
              ' نقطة | العناوين: ' + (t.headingSizePt !== undefined ? t.headingSizePt : '—') +
              ' نقطة | تباعد الأسطر: ' + (t.lineHeight !== undefined ? t.lineHeight : '—') },
          { id: 'sample', text: 'اسم الطالب: ............................ رقم الجلوس: .............. اللجنة: ..............' },
          { id: 'note', text: 'تعديل هذه المعاينة يُحفظ في تعديلات المعاينة فقط؛ لتغيير القالب نفسه عدّل الحقول واضغط «حفظ القالب وتطبيقه».' }
        ],
        heads: ['الحقل', 'مثال'],
        rows: [
          { id: 'subject', cells: ['المادة', str(d.exam && d.exam.subject) || 'رياضيات'] },
          { id: 'fields', cells: ['حقول مكتشفة', arr(t.fields).join(' • ') || '—'] },
          { id: 'logo', cells: ['الشعار', t.logo ? 'موجود' : 'غير موجود'] }
        ],
        orientation: t.orientation === 'landscape' ? 'landscape' : 'portrait'
      };
    },
    designer: function (d) {
      var certLines = snapshotLines($('certPreview'), 24);
      var wordLines = certLines.length ? [] : snapshotLines($('wordPage'), 24);
      var lines = [
        { id: 'student', text: 'الطالب: ' + (fieldText('certStudent') || '—') },
        { id: 'reason', text: 'سبب/نص التكريم: ' + (fieldVal('certReason2') || '—') },
        { id: 'paper', text: 'الورق: ' + (fieldText('printPaper') || 'A4') + ' | الاتجاه: ' +
            (fieldText('printOrientation') || 'رأسي / عمودي') },
        { id: 'phrase', text: 'عبارة المعلم: ' + (fieldVal('teacherPhrase') || d.teacherPhrase || '—') }
      ];
      (certLines.length ? certLines : wordLines).forEach(function (text, i) {
        lines.push({ id: 'snap' + i + ':' + hash(text), text: text });
      });
      if (!certLines.length && !wordLines.length) {
        lines.push({ id: 'none', text: 'اختر قالباً من المعرض فتظهر سطوره هنا قابلة للتعديل بالضغط.' });
      }
      return {
        title: 'معاينة النموذج / الشهادة — A4',
        lines: lines,
        heads: ['النموذج المحفوظ', 'النوع'],
        rows: arr(d.designs).length ? arr(d.designs).map(function (x, i) {
          return { id: 'design' + i + ':' + hash(str(x && x.name)),
            cells: [str(x && x.name), (x && x.kind) === 'ps' ? 'فوتوشوب' : 'وورد'] };
        }) : [{ id: 'empty', cells: ['لا نماذج محفوظة بعد', '—'] }],
        orientation: fieldVal('printOrientation') === 'landscape' ? 'landscape' : 'portrait'
      };
    },
    about: function (d) {
      var version = '';
      var about = $('tab-about');
      if (about) {
        var ps = about.querySelectorAll('p.mut');
        if (ps.length) version = str(ps[0].textContent).trim();
      }
      return {
        title: 'بطاقة تعريف التطبيق',
        lines: [
          { id: 'name', text: 'المحرر الشامل للامتحانات' },
          { id: 'rights', text: '© جميع الحقوق محفوظة للمهندس محمد البخيتي' },
          { id: 'contact1', text: 'واتساب المطوّر: +967716796302' },
          { id: 'contact2', text: 'واتساب المطوّر: +967770256885' },
          { id: 'version', text: version || 'يعمل محلياً بالكامل دون إنترنت أو سيرفر، وبياناتك محفوظة على جهازك فقط.' },
          { id: 'note', text: 'تعديل هذه البطاقة للمعاينة والطباعة فقط، ولا يغيّر حقوق التطبيق أو أرقام التواصل فيه.' }
        ],
        heads: ['البند', 'العدد'],
        rows: [
          { id: 'students', cells: ['الطلاب', str(arr(d.students).length)] },
          { id: 'questions', cells: ['الأسئلة', str(arr(d.questions).length + arr(d.bank).length)] },
          { id: 'classes', cells: ['الصفوف', str(classNames(d).length)] }
        ]
      };
    },
    fees: function (d) {
      var tf = 0, tp = 0;
      var rows = arr(d.students).map(function (s, i) {
        var fee = feeOf(d, s), paid = paidOf(s); tf += fee; tp += paid;
        return { id: 's' + i + ':' + hash(str(s.seat) + '|' + str(s.name)),
          cells: [str(i + 1), str(s.name), str(s.className), str(s.seat),
                  str(fee), str(paid), str(fee - paid)] };
      });
      return {
        title: 'كشف الرسوم والمدفوعات — كل الصفوف',
        lines: [
          { id: 'total', text: 'الإجمالي: الرسوم ' + tf + ' | المدفوع ' + tp + ' | المتبقي ' + (tf - tp) },
          { id: 'hint', text: rows.length ? 'للكشف الرسمي لصف بعينه اختر الصف من الطلاب ثم اضغط زر الرسوم.'
                                          : 'لا طلاب بعد — استورد قاعدة المدرسة أو أضف طالباً.' }
        ],
        heads: ['م', 'اسم الطالب', 'الصف', 'رقم الجلوس', 'الرسوم', 'المدفوع', 'المتبقي'],
        rows: rows.length ? rows : [{ id: 'empty', cells: ['—', 'لا طلاب بعد', '', '', '', '', ''] }],
        orientation: 'landscape'
      };
    },
    totals: function (d) {
      var w = d.weights || {};
      var rows = arr(d.students).map(function (s, i) {
        var r = weightedOf(d, s) || {};
        var f = function (v) { return v === null || v === undefined ? '' : str(Math.round(v * 10) / 10); };
        return { id: 's' + i + ':' + hash(str(s.seat) + '|' + str(s.name)),
          cells: [str(i + 1), str(s.name), str(s.className), str(s.seat),
                  f(r.monthly), f(r.term), f(r.final), f(r.result), str(r.label),
                  r.result === null || r.result === undefined ? '' : (r.result >= 50 ? 'ناجح' : 'راسب')] };
      });
      return {
        title: 'كشف المحصلات — كل الصفوف',
        lines: [
          { id: 'weights', text: 'الأوزان: شهري ' + (w.monthly !== undefined ? w.monthly : '—') +
              '% — فصلي ' + (w.term !== undefined ? w.term : '—') +
              '% — نهائي ' + (w.final !== undefined ? w.final : '—') + '%' },
          { id: 'hint', text: rows.length ? 'للكشف الرسمي لصف بعينه اختر الصف من الطلاب ثم اضغط زر المحصلات.'
                                          : 'لا طلاب بعد — استورد قاعدة المدرسة أو أضف طالباً.' }
        ],
        heads: ['م', 'اسم الطالب', 'الصف', 'رقم الجلوس', 'شهري', 'فصلي', 'نهائي', 'المحصلة', 'التقدير', 'النتيجة'],
        rows: rows.length ? rows : [{ id: 'empty', cells: ['—', 'لا طلاب بعد', '', '', '', '', '', '', '', ''] }],
        orientation: 'landscape'
      };
    },
    plan: function (d) {
      return {
        title: 'الخطة الفصلية — ' + (str(d.exam && d.exam.subject) || 'المادة'),
        lines: [{ id: 'note', text: arr(d.plan).length ? 'اضغط أي مربع أو عنوان وعدّله.'
                                                       : 'لا خطة بعد — أضف أسبوعاً من أدوات المعلم، أو اكتب هنا.' }],
        heads: ['الأسبوع', 'الدرس', 'الهدف/النشاط', 'التقويم'],
        rows: arr(d.plan).length ? arr(d.plan).map(function (x, i) {
          return { id: 'plan' + i + ':' + hash(str(x && x.week) + '|' + str(x && x.topic)),
            cells: [str(x && x.week), str(x && x.topic), str(x && x.goal), str(x && x.eval)] };
        }) : [{ id: 'empty', cells: ['الأسبوع الأول', '', '', ''] }],
        orientation: 'landscape'
      };
    },
    manage: function (d) {
      var rows = [];
      arr(d.classes).forEach(function (c, i) {
        rows.push({ id: 'class' + i + ':' + hash(str(c && c.name)),
          cells: ['فصل', str(c && c.name), str(c && c.subject), str(c && c.count)] });
      });
      arr(d.timetable).forEach(function (x, i) {
        rows.push({ id: 'tt' + i + ':' + hash(str(x && x.day) + str(x && x.period)),
          cells: ['حصة', str(x && x.day) + ' — الحصة ' + str(x && x.period),
                  str(x && x.subject), str(x && x.className) + (x && x.time ? ' | ' + x.time : '')] });
      });
      arr(d.homework).forEach(function (x, i) {
        rows.push({ id: 'hw' + i + ':' + hash(str(x && x.title)),
          cells: ['واجب', str(x && x.title), str(x && x.className),
                  str(x && x.due) + (x && x.done ? ' | منجز' : '')] });
      });
      arr(d.notes).forEach(function (x, i) {
        rows.push({ id: 'note' + i + ':' + hash(str(x && x.title)),
          cells: ['ملاحظة/تقويم', str(x && x.title), str(x && x.type), str(x && x.date)] });
      });
      return {
        title: 'ملخص الإدارة الشاملة',
        lines: [
          { id: 'counts', text: 'الفصول: ' + arr(d.classes).length + ' | الحصص: ' + arr(d.timetable).length +
              ' | الواجبات: ' + arr(d.homework).length + ' | الملاحظات: ' + arr(d.notes).length +
              ' | سجلات السلوك: ' + arr(d.behavior).length },
          { id: 'weights', text: 'أوزان المحصلة: شهري ' + str(d.weights && d.weights.monthly) +
              '% — فصلي ' + str(d.weights && d.weights.term) +
              '% — نهائي ' + str(d.weights && d.weights.final) + '%' }
        ],
        heads: ['النوع', 'العنوان', 'المادة/الصف', 'التفاصيل'],
        rows: rows.length ? rows : [{ id: 'empty', cells: ['—', 'لا بيانات إدارة بعد', '', ''] }],
        orientation: 'landscape'
      };
    }
  };

  /* ---------- المعاينة العامة (overlay بورقة A4) ---------- */
  var genericState = null; /* {section, returnFocus, prevOverflow} */
  function genericKey(section) { return 'generic:' + section; }

  function closeGeneric() {
    var ovEl = $('pv27-overlay');
    if (ovEl && ovEl.parentNode) ovEl.parentNode.removeChild(ovEl);
    if (genericState) {
      safe(function () { document.body.style.overflow = genericState.prevOverflow || ''; });
      var f = genericState.returnFocus;
      genericState = null;
      if (f && f.focus) safe(function () { f.focus(); });
    }
  }

  function openGeneric(section) {
    if (!BUILDERS[section]) section = 'dash';
    if (!genericState) {
      genericState = { section: section, returnFocus: document.activeElement,
                       prevOverflow: safe(function () { return document.body.style.overflow; }, '') };
    }
    genericState.section = section;
    renderGeneric();
  }

  function renderGeneric() {
    if (!genericState) return;
    var section = genericState.section;
    var key = genericKey(section);
    var d = data();
    var model = safe(function () { return BUILDERS[section](d); }, null) ||
      { title: 'معاينة A4', lines: [], heads: [], rows: [] };
    var e = readEdit(key);
    var ori = e.orientation || model.orientation || 'portrait';
    var fontPt = Math.min(18, Math.max(8, Number(e.fontPt) || 12));
    var title = ov(e, 'meta', 'title', model.title);
    var extraLines = arr(e.extraLines);
    var extraRows = arr(e.extraRows);
    var colCount = Math.max(model.heads.length, 1);

    var linesHtml = arr(model.lines).map(function (ln, i) {
      return '<p class="pv27-line" data-pv27-kind="line" data-pv27-i="' + i + '">' +
        esc(ov(e, 'lines', ln.id, ln.text)) + '</p>';
    }).join('');
    linesHtml += extraLines.map(function (text, i) {
      return '<p class="pv27-line"><span data-pv27-kind="extraLine" data-pv27-i="' + i + '">' +
        esc(text) + '</span> <button type="button" class="pv27-del no-print" ' +
        'data-pv27-del-line="' + i + '" title="حذف هذا السطر المضاف">×</button></p>';
    }).join('');

    var headHtml = model.heads.length
      ? '<tr>' + model.heads.map(function (h, c) {
          return '<th data-pv27-kind="head" data-pv27-c="' + c + '">' +
            esc(ov(e, 'heads', 'c' + c + ':' + hash(h), h)) + '</th>';
        }).join('') + '</tr>'
      : '';
    var bodyHtml = arr(model.rows).map(function (row, r) {
      return '<tr>' + arr(row.cells).map(function (cell, c) {
        var cellKey = row.id + '|c' + c + ':' + hash(cell);
        return '<td data-pv27-kind="cell" data-pv27-r="' + r + '" data-pv27-c="' + c + '">' +
          esc(ov(e, 'cells', cellKey, cell)) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    bodyHtml += extraRows.map(function (row, r) {
      var cells = [];
      for (var c = 0; c < colCount; c++) cells.push(str(arr(row)[c]));
      return '<tr>' + cells.map(function (cell, c) {
        return '<td data-pv27-kind="extraCell" data-pv27-r="' + r + '" data-pv27-c="' + c + '">' +
          esc(cell) + '</td>';
      }).join('') +
      '<td class="no-print" style="border:0;background:transparent">' +
      '<button type="button" class="pv27-del" data-pv27-del-row="' + r +
      '" title="حذف هذا الصف المضاف">×</button></td></tr>';
    }).join('');

    var headerHtml = safe(function () {
      return (typeof officialHeaderHtml === 'function')
        ? officialHeaderHtml(d, '', safe(function () {
            return (typeof selClass !== 'undefined') ? selClass : '';
          }, ''), 'الكل')
        : '';
    }, '');
    var rights = safe(function () {
      return (typeof RIGHTS_LINE !== 'undefined') ? RIGHTS_LINE : '';
    }, '');

    var html =
      '<div class="pv27-wrap" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="a4Bar no-print"><b>👁️ معاينة A4</b>' +
      '<button type="button" data-pv27-act="ori">' + (ori === 'landscape' ? '📄 رأسي' : '📃 أفقي') + '</button>' +
      '<span>الخط <button type="button" data-pv27-act="font-">−</button> ' + fontPt +
      ' <button type="button" data-pv27-act="font+">+</button></span>' +
      '<span class="sep"></span>' +
      '<button type="button" class="ok" data-pv27-act="addLine">+ سطر</button>' +
      (model.heads.length ? '<button type="button" class="ok" data-pv27-act="addRow">+ صف</button>' : '') +
      '<button type="button" class="bad" data-pv27-act="reset">↩️ إلغاء تعديلات المعاينة</button>' +
      '<span class="sep"></span>' +
      '<select data-pv27-format aria-label="صيغة التصدير">' +
      ['pdf', 'word', 'excel', 'csv'].map(function (f) {
        return '<option value="' + f + '">' + f.toUpperCase() + '</option>';
      }).join('') + '</select>' +
      '<button type="button" class="gold" data-pv27-act="export">⬇️ تصدير</button>' +
      '<button type="button" data-pv27-act="close">✖ إغلاق</button>' +
      '<span class="pvHint">اضغط أي مربع أو سطر أو عنوان وعدّله — يُحفظ فوراً في تعديلات المعاينة</span></div>' +
      '<div class="a4Scroll"><div class="a4Sheet ' + ori + '" data-pv27-sheet ' +
      'style="font-size:' + fontPt + 'pt">' + headerHtml +
      '<div class="a4Title" data-pv27-kind="title">' + esc(title) + '</div>' +
      linesHtml +
      (model.heads.length
        ? '<table class="a4Grid"><thead>' + headHtml + '</thead><tbody>' + bodyHtml + '</tbody></table>'
        : '') +
      '<div class="pv27-sigs"><span data-pv27-kind="sig" data-pv27-i="0">' +
      esc(ov(e, 'meta', 'sig0', 'معلم المادة')) + ': ........................</span>' +
      '<span data-pv27-kind="sig" data-pv27-i="1">' +
      esc(ov(e, 'meta', 'sig1', 'مدير المدرسة')) + ': ........................</span></div>' +
      (rights ? '<p class="rightsLine">' + esc(rights) + '</p>' : '') +
      '</div></div></div>';

    var ovEl = $('pv27-overlay');
    if (!ovEl) {
      ovEl = document.createElement('div');
      ovEl.id = 'pv27-overlay';
      ovEl.className = 'pv27-overlay no-print';
      document.body.appendChild(ovEl);
      ovEl.addEventListener('click', function (ev) { if (ev.target === ovEl) closeGeneric(); });
    }
    ovEl.innerHTML = html;
    safe(function () { document.body.style.overflow = 'hidden'; });

    /* ربط التعديل بالضغط على كل مربع/سطر/عنوان */
    ovEl.querySelectorAll('[data-pv27-kind]').forEach(function (el) {
      var kind = el.getAttribute('data-pv27-kind');
      var i = Number(el.getAttribute('data-pv27-i') || 0);
      var r = Number(el.getAttribute('data-pv27-r') || 0);
      var c = Number(el.getAttribute('data-pv27-c') || 0);
      var orig = '';
      if (kind === 'title') orig = model.title;
      else if (kind === 'line') orig = arr(model.lines)[i] ? model.lines[i].text : '';
      else if (kind === 'head') orig = model.heads[c] || '';
      else if (kind === 'cell') {
        orig = (arr(model.rows)[r] && arr(model.rows[r].cells)[c]) || '';
      } else if (kind === 'sig') orig = i === 0 ? 'معلم المادة' : 'مدير المدرسة';
      makeEditable(el, {
        orig: orig,
        onSave: function (text) {
          saveEdit(key, function (ed) {
            if (kind === 'title') setOv(ed, 'meta', 'title', orig, text);
            else if (kind === 'sig') setOv(ed, 'meta', 'sig' + i, orig, text);
            else if (kind === 'line') setOv(ed, 'lines', model.lines[i].id, orig, text);
            else if (kind === 'head') setOv(ed, 'heads', 'c' + c + ':' + hash(orig), orig, text);
            else if (kind === 'cell') {
              setOv(ed, 'cells', model.rows[r].id + '|c' + c + ':' + hash(orig), orig, text);
            } else if (kind === 'extraLine') {
              ed.extraLines = arr(ed.extraLines); ed.extraLines[i] = text;
            } else if (kind === 'extraCell') {
              ed.extraRows = arr(ed.extraRows);
              if (!Array.isArray(ed.extraRows[r])) ed.extraRows[r] = [];
              ed.extraRows[r][c] = text;
            }
          });
        }
      });
    });

    ovEl.querySelectorAll('[data-pv27-del-line]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-pv27-del-line'));
        saveEdit(key, function (ed) { ed.extraLines = arr(ed.extraLines); ed.extraLines.splice(idx, 1); });
        renderGeneric();
      });
    });
    ovEl.querySelectorAll('[data-pv27-del-row]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-pv27-del-row'));
        saveEdit(key, function (ed) { ed.extraRows = arr(ed.extraRows); ed.extraRows.splice(idx, 1); });
        renderGeneric();
      });
    });
    ovEl.querySelectorAll('[data-pv27-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-pv27-act');
        if (act === 'close') { closeGeneric(); return; }
        if (act === 'ori') {
          saveEdit(key, function (ed) { ed.orientation = ori === 'landscape' ? 'portrait' : 'landscape'; });
          renderGeneric(); return;
        }
        if (act === 'font-' || act === 'font+') {
          saveEdit(key, function (ed) {
            ed.fontPt = Math.min(18, Math.max(8, fontPt + (act === 'font+' ? 1 : -1)));
          });
          renderGeneric(); return;
        }
        if (act === 'addLine') {
          saveEdit(key, function (ed) { ed.extraLines = arr(ed.extraLines); ed.extraLines.push('سطر جديد — اضغط وعدّله'); });
          renderGeneric(); return;
        }
        if (act === 'addRow') {
          saveEdit(key, function (ed) {
            ed.extraRows = arr(ed.extraRows);
            var row = []; for (var c2 = 0; c2 < colCount; c2++) row.push('');
            ed.extraRows.push(row);
          });
          renderGeneric(); return;
        }
        if (act === 'reset') {
          if (!safe(function () {
            return confirm('إلغاء كل تعديلات معاينة هذا القسم؟ بيانات التطبيق لا تُمس.');
          }, false)) return;
          deleteEdit(key);
          renderGeneric(); return;
        }
        if (act === 'export') { exportGeneric(section, model, ori); return; }
      });
    });
    var closeBtn = ovEl.querySelector('[data-pv27-act="close"]');
    if (closeBtn) safe(function () { closeBtn.focus(); });
  }

  function exportGeneric(section, model, ori) {
    var ovEl = $('pv27-overlay');
    var sheet = ovEl ? ovEl.querySelector('[data-pv27-sheet]') : null;
    if (!sheet) return;
    var clone = sheet.cloneNode(true);
    clone.querySelectorAll('.no-print,.pv27-del').forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    clone.querySelectorAll('[contenteditable]').forEach(function (n) {
      n.removeAttribute('contenteditable'); n.classList.remove('pv27-editable');
    });
    var rows = [];
    sheet.querySelectorAll('table tr').forEach(function (tr) {
      var cells = [];
      tr.querySelectorAll('th,td').forEach(function (td) {
        if (!td.classList.contains('no-print')) cells.push(normText(td));
      });
      if (cells.length) rows.push(cells);
    });
    var titleEl = sheet.querySelector('[data-pv27-kind="title"]');
    var title = titleEl ? normText(titleEl) : (model.title || 'معاينة A4');
    var fmtEl = ovEl.querySelector('[data-pv27-format]');
    var fmt = fmtEl ? fmtEl.value : 'pdf';
    var done = safe(function () {
      if (typeof exportDocFile === 'function') {
        exportDocFile(title, clone.outerHTML, rows, fmt, ori);
        return true;
      }
      return false;
    }, false);
    if (!done) safe(function () { window.print(); });
  }

  (document.addEventListener||function(){})('keydown', function (ev) {
    if (ev.key === 'Escape' && genericState) closeGeneric();
  });

  /* ---------- فتح المعاينة المناسبة لكل قسم ---------- */
  function openSectionPreview(section) {
    if (section === 'fees' || section === 'totals') {
      var hasClass = classNames(data()).length > 0;
      var opened = hasClass && safe(function () {
        if (typeof openPreviewFor === 'function') { openPreviewFor(section); return true; }
        return false;
      }, false);
      if (opened) {
        /* openPreviewFor يرسم ثم يمرّر؛ نُكمل المربعات بعد الرسم */
        setTimeout(enhanceAll, 80);
        return;
      }
      openGeneric(section);
      return;
    }
    if (section === 'templates') {
      safe(function () { if (typeof previewTemplate === 'function') previewTemplate(); });
    }
    if (section === 'designer' && !$('certPreview') ||
        section === 'designer' && $('certPreview') && !normText($('certPreview'))) {
      safe(function () { if (typeof renderDesigner === 'function') renderDesigner(); });
    }
    openGeneric(section);
  }

  /* ---------- حقن زر «👁️ معاينة A4» في كل قسم ناقص ---------- */
  var BUTTON_SPECS = [
    { bar: 'dash', tab: 'tab-dash', buttons: [
      { section: 'dash', label: '👁️ معاينة A4', title: 'معاينة A4 لملخص المدرسة والامتحانات — كل سطر ومربع قابل للتعديل' }] },
    { bar: 'import', tab: 'tab-import', buttons: [
      { section: 'import', label: '👁️ معاينة A4', title: 'معاينة A4 لملف الاستيراد المحلَّل قبل التأكيد' }] },
    { bar: 'exams', tab: 'tab-exams', buttons: [
      { section: 'exams', label: '👁️ معاينة A4 — ورقة الامتحان', title: 'معاينة A4 لورقة الامتحان والأسئلة نفسها' }] },
    { bar: 'students', tab: 'tab-students', buttons: [
      { section: 'fees', label: '👁️ معاينة A4 — الرسوم', title: 'معاينة A4 لكشف الرسوم والمدفوعات' },
      { section: 'totals', label: '👁️ معاينة A4 — المحصلات', title: 'معاينة A4 لكشف المحصلات' }] },
    { bar: 'math', tab: 'tab-math', buttons: [
      { section: 'math', label: '👁️ معاينة A4', title: 'معاينة A4 لاختبار الرياضيات المولّد' }] },
    { bar: 'bank', tab: 'tab-bank', buttons: [
      { section: 'bank', label: '👁️ معاينة A4', title: 'معاينة A4 لبنك الأسئلة' }] },
    { bar: 'teacher-plan', tab: 'tab-teacher', before: 'planBox', buttons: [
      { section: 'plan', label: '👁️ معاينة A4 — الخطة', title: 'معاينة A4 للخطة الفصلية' }] },
    { bar: 'manage', tab: 'tab-manage', buttons: [
      { section: 'manage', label: '👁️ معاينة A4 — ملخص الإدارة', title: 'معاينة A4 لملخص الإدارة الشاملة' }] },
    { bar: 'templates', tab: 'tab-templates', buttons: [
      { section: 'templates', label: '👁️ معاينة A4', title: 'معاينة A4 للقالب الحالي بورقة كاملة قابلة للتعديل' }] },
    { bar: 'designer', tab: 'tab-designer', buttons: [
      { section: 'designer', label: '👁️ معاينة A4', title: 'معاينة A4 للنموذج/الشهادة الحالية — كل سطر قابل للتعديل' }] },
    { bar: 'about', tab: 'tab-about', buttons: [
      { section: 'about', label: '👁️ معاينة A4', title: 'معاينة A4 لبطاقة تعريف التطبيق' }] }
  ];

  function injectButtons() {
    BUTTON_SPECS.forEach(function (spec) {
      var tab = $(spec.tab);
      if (!tab) return;
      if (tab.querySelector('[data-pv27-bar="' + spec.bar + '"]')) return;
      var bar = document.createElement('div');
      bar.className = 'pv27-bar no-print';
      bar.setAttribute('data-pv27-bar', spec.bar);
      spec.buttons.forEach(function (b) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = b.label;
        btn.title = b.title || b.label;
        btn.setAttribute('data-pv27-section', b.section);
        btn.addEventListener('click', function () { openSectionPreview(b.section); });
        bar.appendChild(btn);
      });
      var note = document.createElement('span');
      note.className = 'pv27-note';
      note.textContent = 'اضغط أي مربع أو سطر أو عنوان داخل المعاينة لتعديله';
      bar.appendChild(note);
      var anchor = spec.before ? $(spec.before) : null;
      if (anchor && anchor.parentNode === tab) {
        tab.insertBefore(bar, anchor);
        return;
      }
      var h2 = tab.querySelector('h2');
      if (h2 && h2.parentNode) h2.parentNode.insertBefore(bar, h2.nextSibling);
      else tab.insertBefore(bar, tab.firstChild);
    });
  }

  /* ---------- إكمال مربعات المعاينة الحالية (كشف A4) ---------- */
  function currentPvKey() {
    return safe(function () {
      return (typeof pvKey === 'function') ? pvKey() : '';
    }, '');
  }
  function rerenderKashf() {
    safe(function () { if (typeof renderKashfTab === 'function') renderKashfTab(); });
    setTimeout(enhanceAll, 30);
  }
  function patchColEdit(e, colId, patch) {
    e.colEdits = (e.colEdits && typeof e.colEdits === 'object') ? e.colEdits : {};
    e.extraCols = arr(e.extraCols);
    var extra = null;
    e.extraCols.forEach(function (c) { if (c && c.id === colId) extra = c; });
    if (extra) Object.keys(patch).forEach(function (k) { extra[k] = patch[k]; });
    else {
      var cur = e.colEdits[colId] || {};
      Object.keys(patch).forEach(function (k) { cur[k] = patch[k]; });
      e.colEdits[colId] = cur;
    }
  }

  function enhanceAttCell(td) {
    if (!td || td.dataset.pv27Att === '1') return;
    td.dataset.pv27Att = '1';
    td.setAttribute('tabindex', '0');
    var title = td.getAttribute('title') || 'اضغط: غائب غ ثم هارب هـ ثم حاضر فارغ';
    if (title.indexOf('لوحة المفاتيح') < 0) {
      td.setAttribute('title', title + ' — أو ركّز المربع واكتب غ أو هـ بلوحة المفاتيح، واحذف للفراغ');
    }
    td.addEventListener('keydown', function (ev) {
      var val = null;
      if (ev.key === 'غ') val = 'غ';
      else if (ev.key === 'ه' || ev.key === 'هـ') val = 'هـ';
      else if (ev.key === 'Delete' || ev.key === 'Backspace') val = '';
      else if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); td.click(); return; }
      else return;
      ev.preventDefault();
      var m = str(td.getAttribute('onclick')).match(/(?:pvCycleAtt|cycleAtt)\((\d+),(\d+)\)/);
      var done = m && safe(function () {
        var idx = Number(m[1]), cell = Number(m[2]);
        var d = loadData();
        var s = arr(d.students)[idx];
        if (!s) return false;
        var month = (typeof attMonth !== 'undefined' && attMonth) ? attMonth
          : new Date().toISOString().slice(0, 7);
        var skey = (typeof studentKey === 'function') ? studentKey(s)
          : str(s.seat) + '|' + str(s.name);
        d.monthlyAttendance = d.monthlyAttendance || {};
        d.monthlyAttendance[month] = d.monthlyAttendance[month] || {};
        d.monthlyAttendance[month][skey] = d.monthlyAttendance[month][skey] || {};
        if (val) d.monthlyAttendance[month][skey][cell] = val;
        else delete d.monthlyAttendance[month][skey][cell];
        saveData(d);
        if (typeof renderAll === 'function') renderAll();
        return true;
      }, false);
      if (!done) td.click();
    });
  }

  function enhanceInputCells(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('td > input.cellIn, td > select.cellIn').forEach(function (input) {
      if (input.dataset.pv27In === '1') return;
      input.dataset.pv27In = '1';
      if (!input.getAttribute('title')) input.setAttribute('title', 'اضغط وعدّل — يُحفظ تلقائياً');
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); }
      });
      var td = input.parentNode;
      if (td && td.dataset.pv27Td !== '1') {
        td.dataset.pv27Td = '1';
        td.style.cursor = 'text';
        td.addEventListener('click', function (ev) {
          if (ev.target === td) safe(function () { input.focus(); input.select(); });
        });
      }
    });
    root.querySelectorAll('td.attCell').forEach(enhanceAttCell);
  }

  function enhanceA4() {
    var box = $('kashfPreviewBox');
    if (!box) return;
    var sheet = box.querySelector('.a4Sheet');
    if (!sheet) return;
    var key = currentPvKey();
    if (!key) return;
    var edit = readEdit(key);
    var model = safe(function () {
      return (typeof pvModel === 'function') ? pvModel(data()) : null;
    }, null);

    /* تلميح الشريط */
    var hint = box.querySelector('.a4Bar .pvHint');
    if (hint && hint.dataset.pv27 !== '1') {
      hint.dataset.pv27 = '1';
      hint.textContent += ' — وعناوين المجموعات والترويسة وسطر الشهر قابلة للضغط والتعديل أيضاً';
    }

    /* سطور الترويسة الرسمية + سطر الشهر: contenteditable في headLines */
    var headLeaves = [];
    sheet.querySelectorAll('.officialHead > div > div').forEach(function (el) { headLeaves.push(el); });
    var officialTitle = sheet.querySelector('.officialHead > .officialTitle');
    if (officialTitle && normText(officialTitle)) headLeaves.push(officialTitle);
    headLeaves.forEach(function (el, idx) {
      if (el.dataset.pv27Ed === '1') return;
      var orig = normText(el);
      var stored = ov(edit, 'headLines', 'h' + idx, orig);
      if (stored !== orig) el.textContent = stored;
      makeEditable(el, {
        orig: orig,
        title: 'اضغط وعدّل سطر الترويسة — يُحفظ مع هذا الكشف',
        onSave: function (text) {
          saveEdit(key, function (e) { setOv(e, 'headLines', 'h' + idx, orig, text); });
        }
      });
    });
    sheet.querySelectorAll(':scope > p').forEach(function (p) {
      if (p.classList.contains('rightsLine') || p.dataset.pv27Ed === '1') return;
      var orig = normText(p);
      if (!orig) return;
      var stored = ov(edit, 'headLines', 'month', orig);
      if (stored !== orig) p.textContent = stored;
      makeEditable(p, {
        orig: orig,
        title: 'اضغط وعدّل هذا السطر — يُحفظ مع هذا الكشف',
        onSave: function (text) {
          saveEdit(key, function (e) { setOv(e, 'headLines', 'month', orig, text); });
        }
      });
    });

    /* عناوين المجموعات العلوية المدمجة */
    var groups = [];
    if (model && Array.isArray(model.cols)) {
      model.cols.forEach(function (c) {
        var last = groups[groups.length - 1];
        if (last && last.name === c.group) last.ids.push(c.id);
        else groups.push({ name: c.group, ids: [c.id] });
      });
    }
    sheet.querySelectorAll('th.groupHead').forEach(function (th, gi) {
      if (th.dataset.pv27Ed === '1') return;
      var group = groups[gi];
      makeEditable(th, {
        orig: normText(th),
        title: 'اضغط وعدّل عنوان المجموعة — تسميتها باسم مجموعة مجاورة تدمجهما',
        onSave: function (text) {
          if (!group || !text) return;
          saveEdit(key, function (e) {
            group.ids.forEach(function (id) { patchColEdit(e, id, { group: text }); });
          });
          rerenderKashf();
        }
      });
    });

    /* عنوان كل عمود: الضغط على النص يعدّله، وعلى حافة المربع يحدّد العمود */
    var headRows = sheet.querySelectorAll('table.a4Grid thead tr');
    var colRow = headRows.length > 1 ? headRows[headRows.length - 1] : null;
    if (colRow) {
      colRow.querySelectorAll('th').forEach(function (th) {
        if (th.dataset.pv27Col === '1') return;
        th.dataset.pv27Col = '1';
        var m = str(th.getAttribute('onclick')).match(/pvSelect\('col','([^']+)'\)/);
        var colId = m ? m[1] : '';
        var span = th.querySelector('.vert');
        if (!span) {
          span = document.createElement('span');
          span.textContent = normText(th);
          th.textContent = '';
          th.appendChild(span);
        }
        th.setAttribute('title', 'اضغط العنوان لتعديله، واضغط حافة المربع لخيارات العمود (لون/نقل/حذف)');
        span.addEventListener('focus', function () {
          safe(function () { pvSel = { type: 'col', id: colId }; });
        });
        makeEditable(span, {
          orig: normText(span),
          stopClick: true,
          title: 'اضغط وعدّل عنوان العمود — يُحفظ مع هذا الكشف',
          onSave: function (text) {
            if (!colId || !text) return;
            var done = safe(function () {
              if (typeof pvColPatch === 'function') { pvColPatch(colId, { title: text }); return true; }
              return false;
            }, false);
            if (!done) {
              saveEdit(key, function (e) { patchColEdit(e, colId, { title: text }); });
              rerenderKashf();
            } else {
              setTimeout(enhanceAll, 30);
            }
          }
        });
      });
    }

    /* رقم التسلسل: الضغط على الرقم يعدّله (manualCells)، وعلى الحافة يحدّد الصف */
    sheet.querySelectorAll('table.a4Grid tbody td').forEach(function (td) {
      var m = str(td.getAttribute('onclick')).match(/pvSelect\('row','([^']+)'\)/);
      if (m) {
        if (td.dataset.pv27Seq === '1') return;
        td.dataset.pv27Seq = '1';
        var rowId = m[1];
        var span = document.createElement('span');
        var override = edit.manualCells ? edit.manualCells[rowId + '|seq'] : undefined;
        span.textContent = override !== undefined ? str(override) : normText(td);
        td.textContent = '';
        td.appendChild(span);
        td.setAttribute('title', 'اضغط الرقم لتعديله، واضغط حافة المربع لخيارات الصف (نقل/حذف)');
        span.addEventListener('focus', function () {
          safe(function () { pvSel = { type: 'row', id: rowId }; });
        });
        makeEditable(span, {
          orig: normText(span),
          stopClick: true,
          title: 'اضغط وعدّل رقم التسلسل — يُحفظ مع هذا الكشف ويدخل التصدير',
          onSave: function (text) {
            saveEdit(key, function (e) {
              e.manualCells = (e.manualCells && typeof e.manualCells === 'object') ? e.manualCells : {};
              if (text === '') delete e.manualCells[rowId + '|seq'];
              else e.manualCells[rowId + '|seq'] = text;
            });
          }
        });
        return;
      }
      /* رسالة «لا صفوف بعد» */
      if (td.hasAttribute('colspan') && td.dataset.pv27Ed !== '1' && normText(td)) {
        var orig = normText(td);
        var stored = ov(edit, 'meta', 'emptyMsg', orig);
        if (stored !== orig) td.textContent = stored;
        makeEditable(td, {
          orig: orig,
          onSave: function (text) {
            saveEdit(key, function (e) { setOv(e, 'meta', 'emptyMsg', orig, text); });
          }
        });
      }
    });

    /* عنوان الكشف والتوقيعات: inputs أصلاً — عنوان توضيحي وEnter للحفظ */
    sheet.querySelectorAll('.a4Title input, .a4Sigs input').forEach(function (input) {
      if (input.dataset.pv27In === '1') return;
      input.dataset.pv27In = '1';
      if (!input.getAttribute('title')) input.setAttribute('title', 'اضغط وعدّل — يُحفظ تلقائياً');
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); }
      });
    });

    enhanceInputCells(sheet);
  }

  /* ---------- جداول وسطور المعاينات الداخلية ---------- */
  var SURFACE_IDS = [
    'templatePreview', 'certPreview', 'mathPreview', 'importPreview', 'schoolPreview',
    'bankBox', 'questionsBox', 'committeesBox', 'studentsBox', 'schoolGroups',
    'attendanceBox', 'planBox', 'classesBox', 'timetableBox', 'homeworkBox',
    'behaviorBox', 'weightedBox', 'gradeDist', 'statsBox', 'itemBox', 'notesBox'
  ];
  function enhanceSurface(id) {
    var box = $(id);
    if (!box) return;
    var edit = readEdit('surface:' + id);
    var seen = {};
    var candidates = box.querySelectorAll(
      'th, td, h1, h2, h3, h4, p, .officialHead > div > div, .officialHead > .officialTitle');
    candidates.forEach(function (el) {
      if (el.dataset.pv27Ed === '1') return;
      if (el.classList.contains('attCell') || el.classList.contains('rightsLine')) return;
      if (el.hasAttribute('data-edit')) return;
      if (el.closest('.a4Sheet, #pv27-overlay, #wordPage, .certMini, [data-edit]')) return;
      if (el.querySelector('button, input, select, textarea, a, img, label, [data-edit]')) return;
      var tag = el.tagName;
      if ((tag === 'P' || tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4') &&
          el.querySelector('table, div, ul, ol, section')) return;
      var orig = normText(el);
      if (!orig && tag !== 'TD' && tag !== 'TH') return;
      var h = hash(orig);
      seen[h] = (seen[h] || 0) + 1;
      var cellKey = 'k' + h + '#' + seen[h];
      var stored = ov(edit, 'cells', cellKey, orig);
      if (stored !== orig) el.textContent = stored;
      makeEditable(el, {
        orig: orig,
        title: 'اضغط وعدّل — تعديل معاينة يُحفظ في تعديلات المعاينة ولا يغيّر البيانات الأصلية',
        onSave: function (text) {
          saveEdit('surface:' + id, function (e) { setOv(e, 'cells', cellKey, orig, text); });
        }
      });
    });
    enhanceInputCells(box);
  }

  var enhancing = false;
  function enhanceAll() {
    if (enhancing) return;
    enhancing = true;
    try {
      safe(enhanceA4);
      SURFACE_IDS.forEach(function (id) { safe(function () { enhanceSurface(id); }); });
    } finally {
      enhancing = false;
    }
  }

  /* ---------- لفّ دوال الرسم الموجودة دون تغيير سلوكها ---------- */
  function wrapRender(name) {
    safe(function () {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__pv27) return;
      var wrapped = function () {
        var result = orig.apply(this, arguments);
        safe(injectButtons);
        safe(enhanceAll);
        return result;
      };
      wrapped.__pv27 = true;
      window[name] = wrapped;
    });
  }

  function init() {
    safe(injectStyle);
    safe(injectButtons);
    safe(enhanceAll);
    ['renderAll', 'renderKashfTab', 'showTab', 'previewTemplate', 'generateMathPreview',
     'renderBank', 'renderDesigner', 'renderStudents', 'renderSchool', 'renderCommittees',
     'renderTemplates', 'renderTeacher', 'renderManage'].forEach(wrapRender);
    /* شبكة أمان لأي رسم لا يمر بالدوال أعلاه (تحليل استيراد، ربط يدوي…) */
    setInterval(function () {
      if (document.hidden) return;
      safe(injectButtons);
      safe(enhanceAll);
    }, 1500);
  }

  window.pv27OpenPreview = openSectionPreview;
  window.pv27ClosePreview = closeGeneric;
  window.pv27InjectButtons = injectButtons;
  window.pv27EnhancePreviews = enhanceAll;

  if (document.readyState === 'loading') {
    (document.addEventListener||function(){})('DOMContentLoaded', init);
  } else {
    init();
  }
})();
