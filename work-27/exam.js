/* =====================================================================
   work-27 / exam.js — تحسين قسم الامتحان (ترويسة رسمية يمنية + أنواع أسئلة
   سريعة + ورقة امتحان رسمية للطباعة)
   طريقة الإلحاق: الصق محتوى هذا الملف داخل وسم <script> ... <\/script>
   قبل </body> مباشرة، أي بعد سكربت التطبيق الرئيسي، حتى تكون الدوال
   الموجودة (loadData/saveData/escapeHtml/normalizeQuestion/questionImagesHtml/
   shuffled/doPrint/applyPrintTemplate/renderAll/addQuestion/saveExamMeta)
   معرّفة. لا يعدّل هذا الملف index.html بذاته؛ يحقن واجهته في #tab-exams
   ويتجاوز printExam وexamHeaderHtml ويلفّ saveExamMeta وaddQuestion وrenderAll.
   ===================================================================== */
(function () {
  'use strict';
  if (typeof window !== 'undefined' && window.__ex27Loaded) return;
  if (typeof window !== 'undefined') window.__ex27Loaded = true;

  /* ---------- أدوات مساعدة (تعتمد على دوال التطبيق إن وُجدت) ---------- */
  var esc = function (s) {
    if (typeof escapeHtml === 'function') return escapeHtml(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var el = function (id) { return (typeof document !== 'undefined') ? document.getElementById(id) : null; };
  var val = function (id) { var e = el(id); return e ? String(e.value || '').trim() : ''; };
  var hasSession = function () { try { return typeof session !== 'undefined' && !!session; } catch (e) { return false; } };
  var LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي'];
  var TYPE_LABEL = {
    tf: 'صح / خطأ', fill: 'أكمل الفراغات', bracket: 'اختر من بين الأقواس',
    match: 'توصيل', explain: 'علل', list: 'اذكر', essay: 'مقالي',
    mcq: 'اختيار من متعدد', short: 'إجابة قصيرة'
  };
  var DEFAULT_LINES = { explain: 3, list: 4, essay: 6, short: 2 };

  function marksLabel(m) {
    m = Number(m) || 0;
    if (m === 1) return 'درجة واحدة';
    if (m === 2) return 'درجتان';
    if (m >= 3 && m <= 10) return m + ' درجات';
    return m + ' درجة';
  }
  function modelLabel(model, e) {
    var m = model === 'A' ? 'أ' : model === 'B' ? 'ب' : (model || '');
    var named = (e && e.modelName) ? String(e.modelName).trim() : '';
    if (m && named && named !== m) return 'نموذج ' + m + ' (' + named + ')';
    if (m) return 'نموذج ' + m;
    return named ? ('نموذج ' + named) : '';
  }

  /* =====================================================================
     (1) حقول الترويسة الرسمية الإضافية — تُحفظ في d.exam
     ملاحظة: saveExamMeta الأصلية تستبدل d.exam كاملة بستة حقول فقط،
     لذلك نلفّها ونعيد دمج هذه الحقول بعدها حتى لا تضيع عند الحفظ.
     ===================================================================== */
  var HEADER_FIELDS = [
    { key: 'governorate', id: 'ex27Governorate', label: 'المحافظة', ph: 'مثال: تعز' },
    { key: 'directorate', id: 'ex27Directorate', label: 'المديرية', ph: 'مثال: مديرية المظفر' },
    { key: 'office',      id: 'ex27Office',      label: 'المكتب',   ph: 'مثال: مكتب التربية والتعليم بمحافظة تعز' },
    { key: 'duration',    id: 'ex27Duration',    label: 'زمن الامتحان', ph: 'مثال: ساعتان' },
    { key: 'modelName',   id: 'ex27ModelName',   label: 'النموذج',  ph: 'مثال: أ / ب / الأول' },
    { key: 'section',     id: 'ex27Section',     label: 'الفصل / الشعبة', ph: 'مثال: أ' }
  ];

  function headerValuesFromInputs() {
    var out = {}, any = false;
    HEADER_FIELDS.forEach(function (f) {
      var e = el(f.id);
      if (e) { out[f.key] = String(e.value || '').trim(); any = true; }
    });
    return any ? out : null;
  }
  /* دمج قيم الحقول في d.exam (ومرآة المحافظة/المديرية في schoolMeta
     حتى تظهر أيضاً في ترويسات الكشوف الرسمية officialHeaderHtml) */
  function mergeHeaderInto(d) {
    var v = headerValuesFromInputs();
    if (!v || !d) return d;
    d.exam = d.exam || {};
    Object.keys(v).forEach(function (k) { d.exam[k] = v[k]; });
    d.schoolMeta = d.schoolMeta || {};
    if (v.governorate) d.schoolMeta.governorate = v.governorate;
    if (v.directorate) d.schoolMeta.directorate = v.directorate;
    return d;
  }
  function persistHeader() {
    if (!hasSession() || typeof loadData !== 'function' || typeof saveData !== 'function') return;
    var d = mergeHeaderInto(loadData());
    saveData(d);
  }
  function fillHeaderInputs() {
    if (!hasSession() || typeof loadData !== 'function') return;
    var d = loadData(), e = d.exam || {}, m = d.schoolMeta || {};
    HEADER_FIELDS.forEach(function (f) {
      var input = el(f.id);
      if (!input || document.activeElement === input) return; /* لا نمسح ما يكتبه المستخدم */
      input.value = e[f.key] || m[f.key] || '';
    });
  }

  function injectHeaderFields(tab) {
    if (el('ex27HeaderFields')) return;
    var row = document.createElement('div');
    row.className = 'row';
    row.id = 'ex27HeaderFields';
    row.innerHTML = HEADER_FIELDS.map(function (f) {
      return '<div class="grow"><label>' + esc(f.label) + '</label>' +
        '<input id="' + f.id + '" placeholder="' + esc(f.ph) + '"></div>';
    }).join('');
    var firstRow = tab.querySelector('.row');
    if (firstRow && firstRow.parentNode) firstRow.parentNode.insertBefore(row, firstRow.nextSibling);
    else tab.insertBefore(row, tab.firstChild);
    HEADER_FIELDS.forEach(function (f) {
      var input = el(f.id);
      if (input) input.addEventListener('change', function () {
        persistHeader();
        if (typeof msg === 'function' && el('examMsg')) msg('examMsg', 'حُفظت بيانات الترويسة الرسمية', 'good');
      });
    });
  }

  /* =====================================================================
     (2) أزرار الإضافة السريعة لأنواع الأسئلة
     الضغط على نوع يجهّز قالباً قابلاً للتعديل في نموذج «إضافة سؤال يدوياً»
     الحالي (qText/qType/qOptions/qAnswer/qMarks + الصور المعلّقة)، ثم يضغط
     المستخدم «إضافة السؤال» فتنشأ بصيغة متوافقة مع normalizeQuestion
     (نفس حقول addQuestion: text/type/marks/answer/options/images...).
     الأنواع الجديدة fill/bracket/explain/list تُضاف كخيارات في #qType،
     وnormalizeQuestion لا يقيّد type ويحفظ الحقول الإضافية (lines/pairs).
     ===================================================================== */
  var QUICK = {
    tf:      { label: '✓ / ✗ صح / خطأ', type: 'tf', marks: 1, lines: '',
               text: 'ضع علامة (✓) أمام العبارة الصحيحة وعلامة (✗) أمام العبارة الخاطئة:\n....................',
               options: '', answer: 'صح',
               hint: 'اكتب العبارة مكان النقاط، واختر الإجابة: صح أو خطأ.' },
    fill:    { label: 'أكمل الفراغات', type: 'fill', marks: 2, lines: '',
               text: 'أكمل الفراغات بما يناسب:\nعاصمة الجمهورية اليمنية هي ______ وتقع في ______.',
               options: '', answer: '',
               hint: 'كل ______ (شرطات سفلية) تتحول إلى فراغ منقّط في الطباعة.' },
    bracket: { label: 'اختر من بين الأقواس', type: 'bracket', marks: 1, lines: '',
               text: 'اختر الإجابة الصحيحة من بين الأقواس:\n....................',
               options: 'الخيار الأول\nالخيار الثاني\nالخيار الثالث', answer: 'الخيار الأول',
               hint: 'اكتب البدائل في «الخيارات» كل بديل في سطر؛ تظهر بين قوسين في الطباعة.' },
    match:   { label: 'توصيل (أ / ب)', type: 'match', marks: 4, lines: '',
               text: 'صِل من العمود (أ) بما يناسبه من العمود (ب):',
               options: 'العنصر الأول = ما يناسبه الأول\nالعنصر الثاني = ما يناسبه الثاني\nالعنصر الثالث = ما يناسبه الثالث\nالعنصر الرابع = ما يناسبه الرابع',
               answer: '',
               hint: 'كل سطر في «الخيارات» زوج بصيغة: عنصر العمود (أ) = عنصر العمود (ب). يُخلط العمود (ب) تلقائياً في الطباعة.' },
    explain: { label: 'علل', type: 'explain', marks: 3, lines: 3,
               text: 'علل: ....................',
               options: '', answer: '',
               hint: 'سؤال تعليل؛ تظهر أسطر إجابة بعدد «أسطر الإجابة» بالأسفل.' },
    list:    { label: 'اذكر', type: 'list', marks: 4, lines: 4,
               text: 'اذكر: ....................',
               options: '', answer: '',
               hint: 'تظهر أسطر إجابة مرقّمة بعدد «أسطر الإجابة» بالأسفل.' },
    essay:   { label: 'مقالي بأسطر', type: 'essay', marks: 5, lines: 6,
               text: 'اشرح / تحدّث عن: ....................',
               options: '', answer: '',
               hint: 'سؤال مقالي؛ عدّل عدد أسطر الإجابة بالأسفل قبل الإضافة.' },
    mcq:     { label: 'اختيار من متعدد', type: 'mcq', marks: 1, lines: '',
               text: 'اختر الإجابة الصحيحة:\n....................',
               options: 'الخيار الأول\nالخيار الثاني\nالخيار الثالث\nالخيار الرابع', answer: 'الخيار الأول',
               hint: 'كل خيار في سطر في «الخيارات»، واكتب الإجابة الصحيحة كما هي.' }
  };

  function ensureTypeOptions() {
    var sel = el('qType');
    if (!sel || !sel.options) return;
    [['fill', 'أكمل الفراغات'], ['bracket', 'اختر من بين الأقواس'],
     ['explain', 'علل'], ['list', 'اذكر']].forEach(function (pair) {
      var exists = Array.prototype.some.call(sel.options, function (o) { return o.value === pair[0]; });
      if (!exists) {
        var o = document.createElement('option');
        o.value = pair[0]; o.textContent = pair[1];
        sel.appendChild(o);
      }
    });
  }

  function quickAdd(kind) {
    var t = QUICK[kind];
    if (!t) return;
    ensureTypeOptions();
    if (el('qText')) el('qText').value = t.text;
    if (el('qType')) el('qType').value = t.type;
    if (el('qOptions')) el('qOptions').value = t.options;
    if (el('qAnswer')) el('qAnswer').value = t.answer;
    if (el('qMarks')) el('qMarks').value = t.marks;
    if (el('ex27Lines')) el('ex27Lines').value = t.lines;
    if (typeof msg === 'function' && el('examMsg'))
      msg('examMsg', 'قالب «' + (TYPE_LABEL[t.type] || t.type) + '» جاهز: ' + t.hint + ' عدّله ثم اضغط «إضافة السؤال».', 'good');
    var qt = el('qText');
    if (qt) { qt.focus(); try { qt.setSelectionRange(qt.value.length, qt.value.length); } catch (e) {} }
  }

  function injectQuickPanel(tab) {
    if (el('ex27QuickPanel')) return;
    var panel = document.createElement('div');
    panel.id = 'ex27QuickPanel';
    panel.innerHTML =
      '<h3>⚡ إضافة سريعة بحسب نوع السؤال</h3>' +
      '<p class="mut">اختر النوع فيُجهَّز قالبه في نموذج إضافة السؤال بالأسفل؛ عدّل النص والخيارات والدرجة ثم اضغط «إضافة السؤال».</p>' +
      '<div class="row" id="ex27QuickBtns">' +
      Object.keys(QUICK).map(function (k) {
        return '<button type="button" class="ghost" data-ex27-kind="' + k + '">' + esc(QUICK[k].label) + '</button>';
      }).join('') +
      '</div>' +
      '<div class="row"><div class="grow"><label>عدد أسطر الإجابة (للمقالي / علل / اذكر / القصير)</label>' +
      '<input id="ex27Lines" type="number" min="1" max="20" step="1" placeholder="تلقائي بحسب النوع"></div></div>';
    var h3 = null, heads = tab.querySelectorAll('h3');
    for (var i = 0; i < heads.length; i++) {
      if (/إضافة سؤال/.test(heads[i].textContent || '')) { h3 = heads[i]; break; }
    }
    if (h3 && h3.parentNode) h3.parentNode.insertBefore(panel, h3);
    else tab.appendChild(panel);
    panel.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-ex27-kind]') : null;
      if (b) quickAdd(b.getAttribute('data-ex27-kind'));
    });
  }

  /* تحليل أزواج التوصيل من options: «أ = ب» أو «أ | ب» أو «أ ← ب» */
  function parsePairs(q) {
    if (q && Array.isArray(q.pairs) && q.pairs.length)
      return q.pairs.filter(function (p) { return p && (p.a || p.b); })
                    .map(function (p) { return { a: String(p.a || ''), b: String(p.b || '') }; });
    return ((q && q.options) || []).map(function (o) {
      var parts = String(o).split(/\s*(?:=|\||←|->|=>)\s*/);
      return parts.length > 1
        ? { a: parts[0].trim(), b: parts.slice(1).join(' = ').trim() }
        : { a: String(o).trim(), b: '' };
    }).filter(function (p) { return p.a || p.b; });
  }

  /* =====================================================================
     (3) ورقة امتحان رسمية — تجاوز printExam وexamHeaderHtml
     ===================================================================== */
  function officialHeaderHtml(e, model) {
    e = e || {};
    var m = {};
    if (hasSession() && typeof loadData === 'function') { try { m = loadData().schoolMeta || {}; } catch (err) { m = {}; } }
    var gov = e.governorate || m.governorate || '';
    var dir = e.directorate || m.directorate || '';
    var office = e.office || (gov ? 'مكتب التربية والتعليم بمحافظة ' + gov : '');
    var right = ['الجمهورية اليمنية', 'وزارة التربية والتعليم والبحث العلمي', office,
                 dir ? ('الإدارة التعليمية بمديرية ' + String(dir).replace(/^مديرية\s*/, '')) : '']
                .filter(Boolean);
    var cls = (e.className || '') + (e.section ? ' / ' + e.section : '');
    var left = [
      e.school ? 'المدرسة: ' + e.school : '',
      cls ? 'الصف: ' + cls : '',
      e.term ? 'الفصل الدراسي: ' + e.term : '',
      e.year ? 'العام الدراسي: ' + e.year : '',
      e.duration ? 'الزمن: ' + e.duration : '',
      (e._total != null) ? 'الدرجة الكلية: ' + e._total : ''
    ].filter(Boolean);
    var title = 'امتحان ' + (e.type || '') + (e.subject ? ' لمادة ' + e.subject : '');
    var mdl = modelLabel(model, e);
    return '<div style="display:flex;justify-content:space-between;gap:14px;align-items:flex-start;font-weight:700;line-height:1.8">' +
      '<div style="flex:1">' + right.map(function (x) { return '<div>' + esc(x) + '</div>'; }).join('') + '</div>' +
      '<div style="flex:1.2;text-align:center">' +
        '<div style="font-size:.95em">بسم الله الرحمن الرحيم</div>' +
        '<div style="font-size:1.35em;font-weight:900;text-decoration:underline">' + esc(title.trim()) + '</div>' +
        (mdl ? '<div style="display:inline-block;border:2px solid #111;border-radius:8px;padding:1px 18px;font-weight:900;margin-top:4px">' + esc(mdl) + '</div>' : '') +
      '</div>' +
      '<div style="flex:1;text-align:left">' + left.map(function (x) { return '<div>' + esc(x) + '</div>'; }).join('') + '</div>' +
      '</div>' +
      '<table style="width:100%;border-collapse:collapse;margin:10px 0 4px"><tr>' +
      '<td style="border:1.5px solid #111;padding:7px 10px;width:46%"><b>اسم الطالب:</b> ....................................</td>' +
      '<td style="border:1.5px solid #111;padding:7px 10px;width:27%"><b>رقم الجلوس:</b> ................</td>' +
      '<td style="border:1.5px solid #111;padding:7px 10px;width:27%"><b>اللجنة:</b> ................</td>' +
      '</tr></table>';
  }

  function answerLines(n, numbered) {
    n = Math.max(1, Math.min(20, Math.round(Number(n)) || 2));
    var out = '';
    for (var i = 0; i < n; i++)
      out += '<div style="display:flex;gap:8px;align-items:flex-end;height:34px">' +
        (numbered ? '<span style="font-weight:700">' + (i + 1) + ' -</span>' : '') +
        '<span style="flex:1;border-bottom:1.5px dotted #555;height:1.5em"></span></div>';
    return out;
  }
  function blankify(text) {
    var found = false;
    var html = esc(text).replace(/_{2,}|\.{4,}|…/g, function () {
      found = true;
      return '<span style="display:inline-block;min-width:130px;border-bottom:1.5px dotted #111">&nbsp;</span>';
    });
    return { html: html, found: found };
  }

  function questionHtml(q, i, model) {
    q = (typeof normalizeQuestion === 'function') ? normalizeQuestion(q) : (q || {});
    var type = q.type || 'short';
    var opts = Array.isArray(q.options) ? q.options : [];
    var body = '';
    var textHtml = esc(q.text || '').replace(/\n/g, '<br>');

    if (type === 'fill') {
      var b = blankify(q.text || '');
      textHtml = b.html.replace(/\n/g, '<br>');
      if (!b.found) body += answerLines(1, false);
    }
    if (typeof questionImagesHtml === 'function') body += questionImagesHtml(q);

    if (type === 'tf') {
      body += '<div style="margin-top:6px;font-weight:700">( &nbsp;&nbsp; ) ✓ صح &nbsp;&nbsp;&nbsp;&nbsp; ( &nbsp;&nbsp; ) ✗ خطأ</div>';
    } else if (type === 'bracket') {
      if (opts.length)
        body += '<div class="math" style="margin-top:6px;font-weight:700">( ' +
                opts.map(esc).join(' &nbsp;/&nbsp; ') + ' )</div>';
    } else if (type === 'mcq') {
      if (opts.length)
        body += '<div class="math" style="display:grid;grid-template-columns:1fr 1fr;gap:4px 22px;margin-top:6px">' +
          opts.map(function (o, j) {
            return '<div>○ ' + (LETTERS[j] || (j + 1)) + ') ' + esc(o) + '</div>';
          }).join('') + '</div>';
    } else if (type === 'match') {
      var pairs = parsePairs(q);
      if (pairs.length) {
        /* خلط العمود (ب) ببذرة ثابتة بحسب النموذج، دون أن يبقى مقابلاً لإجابته */
        var seed = (model === 'B' ? 777 : model === 'A' ? 555 : 333) + pairs.length * 31;
        var bCol = (typeof shuffled === 'function')
          ? shuffled(pairs.map(function (p, j) { return { b: p.b, j: j }; }), seed)
          : pairs.map(function (p, j) { return { b: p.b, j: j }; });
        if (pairs.length > 1 && bCol.every(function (x, j) { return x.j === j; }))
          bCol.push(bCol.shift());
        body += '<table style="width:100%;border-collapse:collapse;margin-top:8px">' +
          '<tr><th style="border:1px solid #111;padding:6px;width:6%">م</th>' +
          '<th style="border:1px solid #111;padding:6px">العمود (أ)</th>' +
          '<th style="border:1px solid #111;padding:6px;width:16%">رقم الإجابة</th>' +
          '<th style="border:1px solid #111;padding:6px;width:6%">م</th>' +
          '<th style="border:1px solid #111;padding:6px">العمود (ب)</th></tr>' +
          pairs.map(function (p, j) {
            return '<tr><td style="border:1px solid #111;padding:7px;text-align:center;font-weight:700">' + (LETTERS[j] || (j + 1)) + '</td>' +
              '<td style="border:1px solid #111;padding:7px" class="math">' + esc(p.a) + '</td>' +
              '<td style="border:1px solid #111;padding:7px;text-align:center">( &nbsp;&nbsp; )</td>' +
              '<td style="border:1px solid #111;padding:7px;text-align:center;font-weight:700">' + (j + 1) + '</td>' +
              '<td style="border:1px solid #111;padding:7px" class="math">' + esc(bCol[j].b) + '</td></tr>';
          }).join('') + '</table>';
      }
    } else if (type === 'explain' || type === 'list' || type === 'essay' || type === 'short') {
      body += answerLines(q.lines || DEFAULT_LINES[type] || 2, type === 'list');
    } else if (opts.length) {
      body += '<div class="math" style="margin-top:6px">' +
        opts.map(function (o, j) { return (LETTERS[j] || (j + 1)) + ') ' + esc(o); }).join(' &nbsp;&nbsp;&nbsp; ') + '</div>';
    } else {
      body += answerLines(q.lines || 2, false);
    }

    var avoid = (type === 'tf' || type === 'fill' || type === 'bracket' || type === 'mcq' || type === 'match');
    return '<div style="margin:16px 0;' + (avoid ? 'page-break-inside:avoid;break-inside:avoid;' : '') + '">' +
      '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">' +
      '<div><b>السؤال ' + (i + 1) + ':</b> ' +
      (TYPE_LABEL[type] ? '<span style="font-size:.88em;font-weight:700">(' + esc(TYPE_LABEL[type]) + ')</span> ' : '') +
      '<span class="math">' + textHtml + '</span></div>' +
      '<span style="white-space:nowrap;border:1.5px solid #111;border-radius:8px;padding:1px 10px;font-weight:900">' +
      esc(marksLabel(q.marks)) + '</span></div>' + body + '</div>';
  }

  /* نماذج أ/ب: نفس بذور makeModel الأصلية لترتيب الأسئلة وخيارات
     الاختيار من متعدد/الأقواس، لكن دون خلط خيارات التوصيل حتى لا تنكسر
     أزواج (أ = ب) — العمود (ب) وحده يُخلط داخل جدول التوصيل. */
  function modelQuestions(questions, model) {
    var qs = (questions || []).map(function (q) { return Object.assign({}, q); });
    if (!model || typeof shuffled !== 'function') return qs;
    var seed = model === 'A' ? 202601 : 202602;
    return shuffled(qs, seed).map(function (q, i) {
      if ((q.type === 'mcq' || q.type === 'bracket') && q.options && q.options.length)
        q.options = shuffled(q.options, seed + i * 97);
      return q;
    });
  }

  function distributionHtml(qs) {
    if (!qs.length) return '';
    var total = qs.reduce(function (a, q) { return a + (Number(q.marks) || 0); }, 0);
    var chunks = [];
    for (var s = 0; s < qs.length; s += 10) chunks.push(qs.slice(s, s + 10));
    var tables = chunks.map(function (chunk, ci) {
      var base = ci * 10;
      var head = '<th style="border:1px solid #111;padding:6px">السؤال</th>' +
        chunk.map(function (_, j) {
          return '<th style="border:1px solid #111;padding:6px">س' + (base + j + 1) + '</th>';
        }).join('') +
        (ci === chunks.length - 1 ? '<th style="border:1px solid #111;padding:6px">المجموع</th>' : '');
      var marks = '<td style="border:1px solid #111;padding:6px;font-weight:700">الدرجة</td>' +
        chunk.map(function (q) {
          return '<td style="border:1px solid #111;padding:6px;text-align:center">' + esc(q.marks == null ? '' : q.marks) + '</td>';
        }).join('') +
        (ci === chunks.length - 1 ? '<td style="border:1px solid #111;padding:6px;text-align:center;font-weight:900">' + esc(total) + '</td>' : '');
      var got = '<td style="border:1px solid #111;padding:6px;font-weight:700">الدرجة المستحقة</td>' +
        chunk.map(function () { return '<td style="border:1px solid #111;padding:12px 6px"></td>'; }).join('') +
        (ci === chunks.length - 1 ? '<td style="border:1px solid #111;padding:12px 6px"></td>' : '');
      return '<table style="width:100%;border-collapse:collapse;margin-top:6px;text-align:center"><tr>' + head +
             '</tr><tr>' + marks + '</tr><tr>' + got + '</tr></table>';
    }).join('');
    return '<div style="margin-top:22px;page-break-inside:avoid;break-inside:avoid">' +
      '<div style="font-weight:900;text-decoration:underline">جدول توزيع الدرجات</div>' + tables +
      '<div style="display:flex;justify-content:space-between;gap:20px;margin-top:26px;font-weight:700">' +
      '<span>واضع الامتحان: ........................</span>' +
      '<span>رئيس لجنة الامتحانات: ........................</span>' +
      '<span>مدير المدرسة: ........................</span></div>' +
      '<p style="text-align:center;font-weight:900;margin-top:16px">انتهت الأسئلة — بالتوفيق والنجاح</p></div>';
  }

  function printExamOfficial(model) {
    if (typeof loadData !== 'function') return;
    var d = loadData();
    /* اعتماد ما هو مكتوب الآن في حقول الامتحان والترويسة حتى لو لم يُضغط «حفظ» */
    d.exam = d.exam || {};
    [['school', 'exSchool'], ['subject', 'exSubject'], ['className', 'exClass'],
     ['term', 'exTerm'], ['year', 'exYear'], ['type', 'exType']].forEach(function (pair) {
      if (el(pair[1])) d.exam[pair[0]] = val(pair[1]);
    });
    mergeHeaderInto(d);
    if (typeof saveData === 'function' && hasSession()) saveData(d);

    var qs = modelQuestions(d.questions || [], model);
    if (!qs.length) {
      if (typeof msg === 'function' && el('examMsg'))
        msg('examMsg', 'لا توجد أسئلة بعد؛ أضف أسئلة أولاً ثم اطبع ورقة الامتحان.', 'err');
      return;
    }
    var total = qs.reduce(function (a, q) { return a + (Number(q.marks) || 0); }, 0);
    var e = Object.assign({}, d.exam, { _total: total });
    var instructions = '<p style="margin:6px 0 2px;font-weight:700">تعليمات: أجب عن جميع الأسئلة الآتية وعددها (' +
      qs.length + ')، والدرجة الكلية (' + esc(total) + ')' +
      (e.duration ? '، وزمن الامتحان ' + esc(e.duration) : '') +
      '. اكتب إجابتك في المكان المخصص لها.</p><hr style="border:0;border-top:2px solid #111;margin:8px 0">';
    var body = '<div style="font-family:Tahoma,Arial,sans-serif;color:#111;line-height:1.8;font-size:12pt">' +
      officialHeaderHtml(e, model) + instructions +
      qs.map(function (q, i) { return questionHtml(q, i, model); }).join('') +
      distributionHtml(qs) + '</div>';

    /* raw:true حتى لا تتكرر ترويسة القالب فوق الترويسة الرسمية الثلاثية،
       مع بقاء إعدادات الورقة/الخط وحقوق المطوّر الصغيرة من applyPrintTemplate */
    if (typeof doPrint === 'function') { doPrint(d, '', body, { raw: true }); return; }
    var area = el('printArea');
    if (area) {
      area.innerHTML = (typeof applyPrintTemplate === 'function')
        ? applyPrintTemplate(d, '', body, { raw: true }) : body;
      area.classList.remove('hidden');
      if (typeof appPrint === 'function') appPrint(); else window.print();
    }
  }

  /* ---------- لفّ الدوال الموجودة وتجاوز الطباعة ---------- */
  var origRenderAll = (typeof renderAll === 'function') ? renderAll : null;
  var origSaveExamMeta = (typeof saveExamMeta === 'function') ? saveExamMeta : null;
  var origAddQuestion = (typeof addQuestion === 'function') ? addQuestion : null;

  if (typeof window !== 'undefined') {
    window.examHeaderHtml = officialHeaderHtml;
    window.printExam = printExamOfficial;
    window.ex27QuickAdd = quickAdd;

    if (origSaveExamMeta) window.saveExamMeta = function () {
      var v = headerValuesFromInputs();       /* الأصلية تستبدل d.exam كاملة */
      origSaveExamMeta();
      if (v && hasSession()) {
        var d = loadData();
        d.exam = d.exam || {};
        Object.keys(v).forEach(function (k) { d.exam[k] = v[k]; });
        d.schoolMeta = d.schoolMeta || {};
        if (v.governorate) d.schoolMeta.governorate = v.governorate;
        if (v.directorate) d.schoolMeta.directorate = v.directorate;
        saveData(d);
      }
    };

    if (origAddQuestion) window.addQuestion = function () {
      var type = val('qType'), lines = val('ex27Lines');
      var before = (hasSession() && typeof loadData === 'function') ? loadData().questions.length : -1;
      origAddQuestion();
      if (before < 0 || typeof loadData !== 'function') return;
      var d = loadData();
      if (d.questions.length <= before) return; /* لم تُضف (تحقق الأصلية من النص) */
      var q = d.questions[d.questions.length - 1];
      q.kind = q.type || type;
      if (lines) q.lines = Math.max(1, Math.min(20, Math.round(Number(lines)) || 0)) || q.lines;
      else if (DEFAULT_LINES[q.type]) q.lines = DEFAULT_LINES[q.type];
      if (q.type === 'match') q.pairs = parsePairs(q);
      if (q.type === 'fill') q.blanks = (String(q.text || '').match(/_{2,}|\.{4,}|…/g) || []).length;
      d.questions[d.questions.length - 1] =
        (typeof normalizeQuestion === 'function') ? normalizeQuestion(q) : q;
      saveData(d);
      if (origRenderAll) origRenderAll();
    };

    if (origRenderAll) window.renderAll = function () {
      origRenderAll();
      fillHeaderInputs();
    };
  }

  /* ---------- حقن الواجهة في قسم الامتحان ---------- */
  function inject() {
    var tab = el('tab-exams');
    if (!tab) return;
    injectHeaderFields(tab);
    ensureTypeOptions();
    injectQuickPanel(tab);
    fillHeaderInputs();
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') (document.addEventListener||function(){})('DOMContentLoaded', inject);
    else inject();
  }
})();
