/*
 * parse-xls.js — قارئ ملفات XLS قديمة (BIFF8 داخل OLE2 Compound File)
 * بجافاسكربت خالص، دون أي مكتبات، يعمل في المتصفح وNode.
 *
 * الاستخدام:
 *   var sheets = parseXls(arrayBuffer);
 *   // sheets: [{ name: "درجات الطلاب", rows: [["الاسم", "الدرجة"], ["أحمد", "95.5"]] }]
 *
 * كل الخلايا سلاسل نصية: النصوص كما هي، والأرقام بصيغتها العشرية
 * (مثل "95.5")، والقيم المنطقية "TRUE"/"FALSE"، والأخطاء مثل "#DIV/0!".
 * الخلايا الفارغة أو المفقودة داخل الصف تكون "".
 *
 * الدعم:
 *   - OLE2/CFB: FAT وminiFAT وDIFAT (بما فيه سلاسل DIFAT الإضافية)
 *     والدليل (directory)، لاستخراج تيار "Workbook" أو "Book".
 *     إصدارا CFB ‏3 (قطاع 512) و4 (قطاع 4096).
 *   - BIFF8: ‏BOUNDSHEET، وSST مع CONTINUE (نصوص Unicode مضغوطة
 *     8-بت وغير مضغوطة 16-بت، مع rich text وextended strings،
 *     وانقسام الأحرف أو تشغيلات التنسيق عبر سجلات CONTINUE)،
 *     وLABELSST وLABEL وRSTRING وNUMBER وRK وMULRK
 *     وFORMULA (رقمية/منطقية/خطأ/نصية عبر سجل STRING التالي)
 *     وBOOLERR وBLANK وMULBLANK.
 *   - يقبل أيضاً تيار BIFF8 خاماً (دون غلاف OLE2) إن بدأ بسجل BOF.
 *
 * حدود معروفة:
 *   - BIFF8 فقط (Excel 97–2003). ملفات BIFF5 الأقدم وXLSX غير مدعومة.
 *   - الملفات المحمية بكلمة مرور (FILEPASS) تُرفض بخطأ واضح.
 *   - لا تفسير لتنسيقات الأرقام: التواريخ والنسب والعملات تخرج
 *     كأرقام خام (الرقم التسلسلي للتاريخ مثلاً)، ولا تُطبَّق صيغ
 *     العرض. نتيجة FORMULA هي القيمة المخزّنة في الملف (cached)
 *     لا إعادة حساب.
 *   - التنسيق (ألوان/خطوط/دمج خلايا/صور/رسوم) يُتجاهل؛ تُعاد
 *     كل أوراق BOUNDSHEET بما فيها المخفية وغير أوراق العمل
 *     (تلك الأخيرة بصفوف فارغة غالباً).
 *   - النصوص المضغوطة تُفكّ كبايت = نقطة Unicode ‏U+00xx كما
 *     يفرض BIFF8 (لا تحويل من صفحة ترميز قديمة).
 */
(function (global) {
  'use strict';

  /* ================= أدوات عامة ================= */

  var ERROR_CODES = {
    0x00: '#NULL!',
    0x07: '#DIV/0!',
    0x0f: '#VALUE!',
    0x17: '#REF!',
    0x1d: '#NAME?',
    0x24: '#NUM!',
    0x2a: '#N/A',
    0x2b: '#GETTING_DATA'
  };

  function fail(msg) {
    throw new Error('parseXls: ' + msg);
  }

  // رقم -> سلسلة عشرية نظيفة (دون ترميز علمي للأعداد الصحيحة المعقولة)
  function numberToString(v) {
    if (typeof v !== 'number' || isNaN(v)) return '';
    if (!isFinite(v)) return v > 0 ? '#NUM!' : '-#NUM!';
    if (v === 0) return '0'; // يوحّد -0
    if (Math.floor(v) === v && Math.abs(v) < 1e21) return v.toFixed(0);
    return String(v);
  }

  // فك ترميز RK (قيمة رقمية مضغوطة في 4 بايت):
  // بت 0 = القيمة مقسومة على 100، بت 1 = عدد صحيح 30-بت
  // (وإلا فهي البتات العليا من double)
  var rkScratch = new DataView(new ArrayBuffer(8));
  function decodeRK(rk) {
    var divideBy100 = (rk & 0x01) !== 0;
    var isInteger = (rk & 0x02) !== 0;
    var value;
    if (isInteger) {
      value = rk >> 2; // إزاحة حسابية: عدد صحيح موقّع 30-بت
    } else {
      // البتات العليا 32 من double IEEE-754، والدنيا صفر
      rkScratch.setUint32(0, 0, true);
      rkScratch.setUint32(4, rk & 0xfffffffc, true);
      value = rkScratch.getFloat64(0, true);
    }
    return divideBy100 ? value / 100 : value;
  }

  /* ================= OLE2 / Compound File ================= */

  var ENDOFCHAIN = 0xfffffffe;
  var FREESECT = 0xffffffff;
  var SPECIAL_SECTOR = 0xfffffffa; // أي قيمة >= هذه ليست قطاع بيانات

  function extractWorkbookStream(bytes) {
    // تيار BIFF خام دون غلاف OLE2؟
    if (bytes.length >= 2 && bytes[0] === 0x09 && bytes[1] === 0x08) {
      return bytes;
    }
    var sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
    if (bytes.length < 512) fail('الملف أصغر من أن يكون XLS (OLE2)');
    for (var i = 0; i < 8; i++) {
      if (bytes[i] !== sig[i]) fail('ليس ملف XLS قديماً (توقيع OLE2 غير موجود)');
    }
    var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    function u16(off) { return dv.getUint16(off, true); }
    function u32(off) { return dv.getUint32(off, true); }

    var majorVersion = u16(26);
    var sectorShift = u16(30);
    var miniSectorShift = u16(32);
    if (sectorShift < 7 || sectorShift > 16) fail('حجم قطاع OLE2 غير صالح');
    var sectorSize = 1 << sectorShift;
    var miniSectorSize = 1 << miniSectorShift;
    var numFatSectors = u32(44);
    var firstDirSector = u32(48);
    var miniCutoff = u32(56);
    var firstMiniFatSector = u32(60);
    var numMiniFatSectors = u32(64);
    var firstDifatSector = u32(68);

    function sectorOffset(id) {
      // القطاع n يبدأ عند (n+1)*sectorSize (الترويسة قطاع كامل)
      return (id + 1) * sectorSize;
    }
    function readSector(id) {
      var off = sectorOffset(id);
      if (id >= SPECIAL_SECTOR || off + sectorSize > bytes.length) {
        fail('قطاع OLE2 خارج حدود الملف: ' + id);
      }
      return bytes.subarray(off, off + sectorSize);
    }

    // DIFAT: أول 109 مداخل في الترويسة ثم سلسلة قطاعات DIFAT إضافية
    var fatSectorIds = [];
    for (i = 0; i < 109; i++) {
      var id = u32(76 + i * 4);
      if (id !== FREESECT) fatSectorIds.push(id);
    }
    var difatId = firstDifatSector;
    var difatGuard = 0;
    while (difatId < SPECIAL_SECTOR) {
      if (++difatGuard > 100000) fail('حلقة لا نهائية في سلسلة DIFAT');
      var difatSector = readSector(difatId);
      var entriesPerDifat = sectorSize / 4 - 1;
      var ddv = new DataView(difatSector.buffer, difatSector.byteOffset, sectorSize);
      for (i = 0; i < entriesPerDifat; i++) {
        id = ddv.getUint32(i * 4, true);
        if (id !== FREESECT) fatSectorIds.push(id);
      }
      difatId = ddv.getUint32(entriesPerDifat * 4, true);
    }
    if (numFatSectors > 0 && fatSectorIds.length > numFatSectors) {
      fatSectorIds.length = numFatSectors;
    }

    // FAT
    var fat = [];
    fatSectorIds.forEach(function (fatId) {
      var s = readSector(fatId);
      var sdv = new DataView(s.buffer, s.byteOffset, sectorSize);
      for (var j = 0; j < sectorSize / 4; j++) fat.push(sdv.getUint32(j * 4, true));
    });

    // قراءة سلسلة قطاعات عادية عبر FAT
    function readFatChain(startId) {
      var chunks = [];
      var seen = {};
      var cur = startId;
      while (cur < SPECIAL_SECTOR) {
        if (seen[cur]) fail('حلقة لا نهائية في سلسلة قطاعات OLE2');
        seen[cur] = true;
        chunks.push(readSector(cur));
        if (cur >= fat.length) fail('قطاع OLE2 خارج FAT: ' + cur);
        cur = fat[cur];
      }
      return concatBytes(chunks);
    }

    // الدليل (directory)
    var dirBytes = readFatChain(firstDirSector);
    var entries = [];
    var rootEntry = null;
    for (var off = 0; off + 128 <= dirBytes.length; off += 128) {
      var nameLen = dirBytes[off + 64] | (dirBytes[off + 65] << 8); // بالبايت، شاملاً الصفر الختامي
      var type = dirBytes[off + 66];
      if (type === 0 || nameLen < 2) { entries.push(null); continue; }
      var name = '';
      var nameChars = Math.min((nameLen - 2) / 2, 31);
      for (i = 0; i < nameChars; i++) {
        name += String.fromCharCode(dirBytes[off + i * 2] | (dirBytes[off + i * 2 + 1] << 8));
      }
      var edv = new DataView(dirBytes.buffer, dirBytes.byteOffset + off, 128);
      var entry = {
        name: name,
        type: type, // 1 تخزين، 2 تيار، 5 جذر
        startSector: edv.getUint32(116, true),
        size: edv.getUint32(120, true) + edv.getUint32(124, true) * 4294967296
      };
      entries.push(entry);
      if (type === 5) rootEntry = entry;
    }

    // miniFAT وتيار الجذر المصغّر (حاوية القطاعات المصغّرة)
    var miniFat = [];
    if (firstMiniFatSector < SPECIAL_SECTOR && numMiniFatSectors > 0) {
      var miniFatBytes = readFatChain(firstMiniFatSector);
      var mcount = Math.min(miniFatBytes.length, numMiniFatSectors * sectorSize) / 4;
      var mdv = new DataView(miniFatBytes.buffer, miniFatBytes.byteOffset, miniFatBytes.byteLength);
      for (i = 0; i < mcount; i++) miniFat.push(mdv.getUint32(i * 4, true));
    }
    var miniStream = new Uint8Array(0);
    if (rootEntry && rootEntry.size > 0 && rootEntry.startSector < SPECIAL_SECTOR) {
      miniStream = readFatChain(rootEntry.startSector).subarray(0, rootEntry.size);
    }

    function readMiniChain(startId, size) {
      var chunks = [];
      var seen = {};
      var cur = startId;
      while (cur < SPECIAL_SECTOR) {
        if (seen[cur]) fail('حلقة لا نهائية في سلسلة miniFAT');
        seen[cur] = true;
        var moff = cur * miniSectorSize;
        if (moff + miniSectorSize > miniStream.length) {
          fail('قطاع مصغّر خارج حدود تيار الجذر: ' + cur);
        }
        chunks.push(miniStream.subarray(moff, moff + miniSectorSize));
        if (cur >= miniFat.length) fail('قطاع مصغّر خارج miniFAT: ' + cur);
        cur = miniFat[cur];
      }
      return concatBytes(chunks).subarray(0, size);
    }

    function readStream(entry) {
      if (entry.size === 0) return new Uint8Array(0);
      var data;
      if (entry.size < miniCutoff) {
        data = readMiniChain(entry.startSector, entry.size);
      } else {
        data = readFatChain(entry.startSector).subarray(0, entry.size);
      }
      if (data.length < entry.size) fail('تيار "' + entry.name + '" مقطوع في ملف OLE2');
      return data;
    }

    // البحث عن Workbook ثم Book (دون حساسية لحالة الأحرف)
    var wanted = ['workbook', 'book'];
    for (var w = 0; w < wanted.length; w++) {
      for (i = 0; i < entries.length; i++) {
        var e = entries[i];
        if (e && e.type === 2 && e.name.toLowerCase() === wanted[w]) {
          return readStream(e);
        }
      }
    }
    var found = entries.filter(Boolean).map(function (e) { return e.name; }).join(', ');
    fail('لا يوجد تيار Workbook/Book في الملف (التيارات الموجودة: ' + found + ')');
  }

  function concatBytes(chunks) {
    var total = 0;
    chunks.forEach(function (c) { total += c.length; });
    var out = new Uint8Array(total);
    var pos = 0;
    chunks.forEach(function (c) { out.set(c, pos); pos += c.length; });
    return out;
  }

  /* ================= قارئ مقاطع (SST/CONTINUE) =================
   * يقرأ عبر حمولات سجلّ وسجلات CONTINUE التابعة له.
   * القاعدة الأساسية (MS-XLS): إذا انقسمت مصفوفة أحرف نصّ عبر
   * CONTINUE، يبدأ CONTINUE ببايت أعلام خيارات يحدّد ضغط بقية
   * الأحرف (بت 0: ‏0=مضغوط 8-بت، 1=غير مضغوط 16-بت).
   * أما الانقسام في الترويسة أو تشغيلات التنسيق أو البيانات
   * الممتدة فلا بايت أعلام فيه — لذلك القراءات "الخام" تعبر
   * المقاطع مباشرة، وقراءة الأحرف وحدها تستهلك بايت الأعلام.
   */
  function SegmentReader(segments) {
    this.segments = segments;
    this.seg = 0;
    this.pos = 0;
  }
  SegmentReader.prototype._advanceRaw = function () {
    while (this.seg < this.segments.length && this.pos >= this.segments[this.seg].length) {
      this.seg++;
      this.pos = 0;
    }
    return this.seg < this.segments.length;
  };
  SegmentReader.prototype.readU8 = function () {
    if (!this._advanceRaw()) fail('بيانات نص مقطوعة (نهاية SST/CONTINUE)');
    return this.segments[this.seg][this.pos++];
  };
  SegmentReader.prototype.readU16 = function () {
    return this.readU8() | (this.readU8() << 8);
  };
  SegmentReader.prototype.readU32 = function () {
    return (this.readU8() | (this.readU8() << 8) |
      (this.readU8() << 16) | (this.readU8() << 24)) >>> 0;
  };
  SegmentReader.prototype.skip = function (n) {
    while (n > 0) {
      if (!this._advanceRaw()) fail('بيانات نص مقطوعة أثناء تخطي تنسيق/امتداد');
      var take = Math.min(n, this.segments[this.seg].length - this.pos);
      this.pos += take;
      n -= take;
    }
  };
  // الانتقال لمقطع تالٍ أثناء قراءة الأحرف: استهلاك بايت الأعلام
  SegmentReader.prototype._advanceForChars = function () {
    for (;;) {
      this.seg++;
      this.pos = 0;
      if (this.seg >= this.segments.length) fail('نص مقطوع (لا يوجد CONTINUE تالٍ)');
      if (this.segments[this.seg].length > 0) {
        var flags = this.segments[this.seg][this.pos++];
        return (flags & 0x01) === 0; // true = مضغوط
      }
      // مقطع فارغ: تابع للمقطع الذي بعده دون بايت أعلام
    }
  };
  SegmentReader.prototype.readChars = function (count, compressed) {
    var parts = [];
    var codes = [];
    var remaining = count;
    var comp = compressed;
    function flush() {
      if (codes.length) {
        parts.push(String.fromCharCode.apply(null, codes));
        codes = [];
      }
    }
    while (remaining > 0) {
      if (this.seg >= this.segments.length) fail('نص مقطوع في SST/CONTINUE');
      var segBytes = this.segments[this.seg];
      var avail = segBytes.length - this.pos;
      if (avail <= 0) {
        comp = this._advanceForChars();
        continue;
      }
      if (comp) {
        var take = Math.min(avail, remaining);
        for (var i = 0; i < take; i++) {
          codes.push(segBytes[this.pos + i]); // بايت = U+00xx
          if (codes.length >= 8192) flush();
        }
        this.pos += take;
        remaining -= take;
      } else if (avail === 1) {
        // حرف 16-بت منقسم بين مقطعين: بايت سفلي هنا، ثم بايت
        // الأعلام في CONTINUE، ثم البايت العلوي
        var low = segBytes[this.pos++];
        comp = this._advanceForChars();
        var high = this.segments[this.seg][this.pos++];
        codes.push(low | (high << 8));
        if (codes.length >= 8192) flush();
        remaining--;
      } else {
        var takeChars = Math.min(Math.floor(avail / 2), remaining);
        for (var j = 0; j < takeChars; j++) {
          codes.push(segBytes[this.pos + j * 2] | (segBytes[this.pos + j * 2 + 1] << 8));
          if (codes.length >= 8192) flush();
        }
        this.pos += takeChars * 2;
        remaining -= takeChars;
      }
    }
    flush();
    return parts.join('');
  };
  // XLUnicodeString: ‏cch(u16) + أعلام(u8) + أحرف
  SegmentReader.prototype.readUnicodeString = function () {
    var cch = this.readU16();
    var flags = this.readU8();
    return this.readChars(cch, (flags & 0x01) === 0);
  };

  /* ================= BIFF8 ================= */

  var REC = {
    BOF: 0x0809,
    EOF: 0x000a,
    CONTINUE: 0x003c,
    BOUNDSHEET: 0x0085,
    SST: 0x00fc,
    FILEPASS: 0x002f,
    BLANK: 0x0201,
    NUMBER: 0x0203,
    LABEL: 0x0204,
    BOOLERR: 0x0205,
    STRING: 0x0207,
    FORMULA: 0x0006,
    RK: 0x027e,
    MULRK: 0x00bd,
    MULBLANK: 0x00be,
    LABELSST: 0x00fd,
    RSTRING: 0x00d6
  };

  // قراءة سجل واحد عند pos؛ يعيد {id, data, next} أو null عند النهاية
  function readRecord(stream, pos) {
    if (pos + 4 > stream.length) return null;
    var id = stream[pos] | (stream[pos + 1] << 8);
    var len = stream[pos + 2] | (stream[pos + 3] << 8);
    var start = pos + 4;
    var end = Math.min(start + len, stream.length);
    return { id: id, data: stream.subarray(start, end), next: start + len, truncated: end < start + len };
  }

  function u16At(data, off) { return data[off] | (data[off + 1] << 8); }
  function u32At(data, off) {
    return (data[off] | (data[off + 1] << 8) | (data[off + 2] << 16) | (data[off + 3] << 24)) >>> 0;
  }

  // جمع حمولة سجل + سجلات CONTINUE التابعة له مباشرة
  function collectSegments(stream, firstRecord) {
    var segments = [firstRecord.data];
    var pos = firstRecord.next;
    for (;;) {
      var rec = readRecord(stream, pos);
      if (!rec || rec.id !== REC.CONTINUE) break;
      segments.push(rec.data);
      pos = rec.next;
    }
    return { segments: segments, next: pos };
  }

  function parseSST(segments) {
    var reader = new SegmentReader(segments);
    reader.readU32(); // العدد الكلي (مع التكرار) — لا حاجة له
    var unique = reader.readU32();
    var strings = new Array(unique);
    for (var i = 0; i < unique; i++) {
      var cch = reader.readU16();
      var flags = reader.readU8();
      var richRuns = 0;
      var extBytes = 0;
      if (flags & 0x08) richRuns = reader.readU16();
      if (flags & 0x04) {
        extBytes = reader.readU32();
        if (extBytes > 0x7fffffff) fail('حجم بيانات ممتدة غير صالح في SST');
      }
      strings[i] = reader.readChars(cch, (flags & 0x01) === 0);
      if (richRuns) reader.skip(richRuns * 4); // كل تشغيلة تنسيق 4 بايت
      if (extBytes) reader.skip(extBytes);
    }
    return strings;
  }

  function parseSheet(stream, startOffset, sst) {
    var rows = [];
    var maxRow = -1;
    function setCell(row, col, value) {
      if (row < 0 || col < 0 || row > 1048575 || col > 16383) return;
      if (!rows[row]) rows[row] = [];
      rows[row][col] = value;
      if (row > maxRow) maxRow = row;
    }

    var pos = startOffset;
    var pendingFormulaCell = null; // {row, col} بانتظار سجل STRING
    while (pos < stream.length) {
      var rec = readRecord(stream, pos);
      if (!rec) break;
      pos = rec.next;
      var d = rec.data;

      if (rec.id === REC.EOF) break;

      // سجل STRING يلي FORMULA النصية مباشرة
      if (rec.id === REC.STRING) {
        var collectedStr = collectSegments(stream, rec);
        pos = collectedStr.next;
        if (pendingFormulaCell) {
          var sr = new SegmentReader(collectedStr.segments);
          setCell(pendingFormulaCell.row, pendingFormulaCell.col, sr.readUnicodeString());
          pendingFormulaCell = null;
        }
        continue;
      }
      // أي سجل آخر يلغي انتظار STRING (لا ينبغي أن يحدث في ملف سليم)
      if (rec.id !== REC.CONTINUE) pendingFormulaCell = null;

      switch (rec.id) {
        case REC.NUMBER: {
          if (d.length < 14) break;
          var dv = new DataView(d.buffer, d.byteOffset + 6, 8);
          setCell(u16At(d, 0), u16At(d, 2), numberToString(dv.getFloat64(0, true)));
          break;
        }
        case REC.RK: {
          if (d.length < 10) break;
          setCell(u16At(d, 0), u16At(d, 2), numberToString(decodeRK(u32At(d, 6))));
          break;
        }
        case REC.MULRK: {
          if (d.length < 6) break;
          var mRow = u16At(d, 0);
          var firstCol = u16At(d, 2);
          var count = Math.floor((d.length - 6) / 6);
          for (var k = 0; k < count; k++) {
            // كل خلية: xf(u16) + rk(u32)
            setCell(mRow, firstCol + k, numberToString(decodeRK(u32At(d, 4 + k * 6 + 2))));
          }
          break;
        }
        case REC.LABELSST: {
          if (d.length < 10) break;
          var idx = u32At(d, 6);
          setCell(u16At(d, 0), u16At(d, 2), idx < sst.length ? sst[idx] : '');
          break;
        }
        case REC.LABEL:
        case REC.RSTRING: {
          // row, col, xf ثم XLUnicodeString (RSTRING تتبعه تشغيلات تنسيق تُتجاهل)
          if (d.length < 9) break;
          var collected = collectSegments(stream, rec);
          pos = collected.next;
          var lr = new SegmentReader(collected.segments);
          lr.skip(6);
          setCell(u16At(d, 0), u16At(d, 2), lr.readUnicodeString());
          break;
        }
        case REC.BOOLERR: {
          if (d.length < 8) break;
          var bv = d[6];
          var isError = d[7] !== 0;
          setCell(u16At(d, 0), u16At(d, 2),
            isError ? (ERROR_CODES[bv] || '#ERR!') : (bv ? 'TRUE' : 'FALSE'));
          break;
        }
        case REC.BLANK: {
          if (d.length < 6) break;
          setCell(u16At(d, 0), u16At(d, 2), '');
          break;
        }
        case REC.MULBLANK: {
          if (d.length < 6) break;
          var bRow = u16At(d, 0);
          var bFirst = u16At(d, 2);
          var bLast = u16At(d, d.length - 2);
          for (var c = bFirst; c <= bLast; c++) setCell(bRow, c, '');
          break;
        }
        case REC.FORMULA: {
          if (d.length < 14) break;
          var fRow = u16At(d, 0);
          var fCol = u16At(d, 2);
          // النتيجة المخزّنة 8 بايت عند الإزاحة 6؛ إن كان آخر
          // بايتين 0xFFFF فالنتيجة خاصة يحدّدها البايت الأول
          if (d[12] === 0xff && d[13] === 0xff) {
            var kind = d[6];
            if (kind === 0) {
              pendingFormulaCell = { row: fRow, col: fCol }; // النص في STRING التالي
              setCell(fRow, fCol, '');
            } else if (kind === 1) {
              setCell(fRow, fCol, d[8] ? 'TRUE' : 'FALSE');
            } else if (kind === 2) {
              setCell(fRow, fCol, ERROR_CODES[d[8]] || '#ERR!');
            } else if (kind === 3) {
              setCell(fRow, fCol, '');
            } else {
              setCell(fRow, fCol, '');
            }
          } else {
            var fdv = new DataView(d.buffer, d.byteOffset + 6, 8);
            setCell(fRow, fCol, numberToString(fdv.getFloat64(0, true)));
          }
          break;
        }
        default:
          break; // سجلات تنسيق/أبعاد/دمج... تُتجاهل
      }
    }

    // تطبيع: صفوف كاملة من 0 حتى آخر صف فيه خلية، وثقوب = ""
    var out = [];
    for (var r = 0; r <= maxRow; r++) {
      var row = rows[r] || [];
      var normalized = new Array(row.length);
      for (var cc = 0; cc < row.length; cc++) {
        normalized[cc] = row[cc] === undefined ? '' : row[cc];
      }
      out.push(normalized);
    }
    return out;
  }

  function parseWorkbookStream(stream) {
    var sheetsMeta = []; // {name, offset}
    var sst = [];
    var pos = 0;
    var sawBof = false;

    // الجزء العام (globals) حتى أول EOF: BOUNDSHEET وSST هنا
    while (pos < stream.length) {
      var rec = readRecord(stream, pos);
      if (!rec) break;
      pos = rec.next;
      if (rec.id === REC.EOF) break;
      if (rec.id === REC.BOF) {
        sawBof = true;
        if (rec.data.length >= 2) {
          var version = u16At(rec.data, 0);
          if (version < 0x0600) {
            fail('إصدار BIFF أقدم من BIFF8 غير مدعوم (0x' + version.toString(16) + ')');
          }
        }
      } else if (rec.id === REC.FILEPASS) {
        fail('الملف محمي بكلمة مرور — فك التشفير غير مدعوم');
      } else if (rec.id === REC.BOUNDSHEET) {
        var d = rec.data;
        if (d.length < 8) continue;
        var offset = u32At(d, 0);
        // d[4]=حالة الإظهار، d[5]=النوع، ثم ShortXLUnicodeString:
        // cch(u8) + أعلام(u8) + أحرف
        var cch = d[6];
        var compressed = (d[7] & 0x01) === 0;
        var name = '';
        var p = 8;
        for (var i = 0; i < cch && p < d.length; i++) {
          if (compressed) {
            name += String.fromCharCode(d[p++]);
          } else {
            if (p + 1 >= d.length) break;
            name += String.fromCharCode(d[p] | (d[p + 1] << 8));
            p += 2;
          }
        }
        sheetsMeta.push({ name: name, offset: offset });
      } else if (rec.id === REC.SST) {
        var collected = collectSegments(stream, rec);
        pos = collected.next;
        sst = parseSST(collected.segments);
      }
    }
    if (!sawBof && sheetsMeta.length === 0) {
      fail('تيار Workbook لا يحتوي سجلات BIFF صالحة');
    }
    if (sheetsMeta.length === 0) fail('لا توجد أوراق (BOUNDSHEET) في الملف');

    return sheetsMeta.map(function (meta) {
      var rows = (meta.offset > 0 && meta.offset < stream.length)
        ? parseSheet(stream, meta.offset, sst)
        : [];
      return { name: meta.name, rows: rows };
    });
  }

  /* ================= الواجهة ================= */

  function parseXls(input) {
    var bytes;
    if (input instanceof ArrayBuffer) {
      bytes = new Uint8Array(input);
    } else if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView && ArrayBuffer.isView(input)) {
      bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    } else {
      fail('المدخل يجب أن يكون ArrayBuffer أو Uint8Array');
    }
    if (bytes.length === 0) fail('الملف فارغ');
    var stream = extractWorkbookStream(bytes);
    return parseWorkbookStream(stream);
  }

  global.parseXls = parseXls;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = parseXls;
    module.exports.parseXls = parseXls;
  }
})(typeof window !== 'undefined' ? window : globalThis);
