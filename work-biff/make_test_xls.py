#!/usr/bin/env python3
"""توليد ملفي XLS تجريبيين لاختبار parse-xls.js:

1. test-xlwt.xls       — ملف حقيقي بـxlwt: أسماء عربية ودرجات وrich text
                         وقيم منطقية وصيغة ونصوص طويلة تُجبر SST على
                         الانقسام عبر سجلات CONTINUE.
2. test-handcrafted.xls — BIFF8 مكتوب يدوياً داخل OLE2 مكتوب يدوياً،
                         لتغطية سجلات لا يولّدها xlwt (LABEL/RSTRING/
                         FORMULA بنتائج خاصة/BOOLERR خطأ/BLANK/MULBLANK/
                         RK بأنواعه) وانقسامات SST دقيقة (منتصف الأحرف
                         مع تبديل الضغط، ومنتصف تشغيلات التنسيق)،
                         وتيار Workbook صغير في miniFAT.

ويكتب النتائج المتوقعة في expected-xlwt.json وexpected-handcrafted.json.
التشغيل: .venv/bin/python make_test_xls.py   (يتطلب xlwt)
"""
import datetime
import json
import struct
from pathlib import Path

import xlwt

HERE = Path(__file__).resolve().parent


# ---------------------------------------------------------------- xlwt file
def make_xlwt_file():
    wb = xlwt.Workbook(encoding="utf-8")

    ws = wb.add_sheet("درجات الطلاب")
    headers = ["الاسم", "المادة", "الدرجة", "التقدير", "ناجح"]
    for c, h in enumerate(headers):
        ws.write(0, c, h)
    bold = xlwt.Font()
    bold.bold = True
    ws.write(1, 0, "أحمد علي")
    ws.write(1, 1, "رياضيات")
    ws.write(1, 2, 95.5)
    ws.write_rich_text(1, 3, [("ممتاز", bold), " جداً"])
    ws.write(1, 4, True)
    ws.write(2, 0, "سارة محمد")
    ws.write(2, 1, "علوم")
    ws.write(2, 2, 88)
    ws.write(2, 3, "جيد جداً")
    ws.write(2, 4, True)
    ws.write(3, 0, "خالد حسن")
    ws.write(3, 1, "رياضيات")
    ws.write(3, 2, 42.25)
    ws.write(3, 3, "ضعيف")
    ws.write(3, 4, False)
    ws.write(4, 0, "المجموع")
    # xlwt لا يحسب الصيغة؛ القيمة المخزّنة (cached) سلسلة فارغة
    ws.write(4, 2, xlwt.Formula("SUM(C2:C3)"))

    # نصوص طويلة فريدة: SST تتجاوز حد السجل 8224 بايت فتنقسم CONTINUE
    ws2 = wb.add_sheet("نصوص طويلة")
    ws2.write(0, 0, "نص")
    long_texts = []
    for i in range(60):
        text = (
            f"هذا نص عربي طويل رقم {i} "
            + "لاختبار انقسام جدول النصوص المشتركة عبر سجلات الاستمرار " * 4
        ).strip()
        long_texts.append(text)
        ws2.write(i + 1, 0, text)

    ws3 = wb.add_sheet("أرقام")
    for c, v in enumerate([0, -3.25, 1000000, 0.125]):
        ws3.write(0, c, v)
    date_cell = datetime.date(2026, 1, 15)
    style = xlwt.easyxf(num_format_str="YYYY-MM-DD")
    ws3.write(1, 0, "تاريخ")
    ws3.write(1, 1, date_cell, style)
    serial = (date_cell - datetime.date(1899, 12, 30)).days
    ws3.write(2, 0, "بداية")
    ws3.row(2).set_cell_mulblanks(1, 2)
    ws3.write(2, 3, "نهاية")

    wb.add_sheet("ورقة فارغة")

    path = HERE / "test-xlwt.xls"
    wb.save(str(path))

    expected = [
        {
            "name": "درجات الطلاب",
            "rows": [
                headers,
                ["أحمد علي", "رياضيات", "95.5", "ممتاز جداً", "TRUE"],
                ["سارة محمد", "علوم", "88", "جيد جداً", "TRUE"],
                ["خالد حسن", "رياضيات", "42.25", "ضعيف", "FALSE"],
                ["المجموع", "", ""],  # نتيجة صيغة مخزّنة فارغة من xlwt
            ],
        },
        {"name": "نصوص طويلة", "rows": [["نص"]] + [[t] for t in long_texts]},
        {
            "name": "أرقام",
            "rows": [
                ["0", "-3.25", "1000000", "0.125"],
                ["تاريخ", str(serial)],
                ["بداية", "", "", "نهاية"],
            ],
        },
        {"name": "ورقة فارغة", "rows": []},
    ]
    (HERE / "expected-xlwt.json").write_text(
        json.dumps(expected, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    print(f"{path.name}: {path.stat().st_size} bytes")


# ------------------------------------------------------- handcrafted BIFF8
def rec(rid, payload):
    return struct.pack("<HH", rid, len(payload)) + payload


def bof(substream_type):
    return rec(0x0809, struct.pack("<HHHHII", 0x0600, substream_type, 0x0DBB, 0x07CC, 0, 0))


def chars(s, compressed):
    if compressed:
        return s.encode("latin-1")
    return s.encode("utf-16-le")


def unicode_string(s, compressed, rich_runs=None, ext=b""):
    """XLUnicodeRichExtendedString كاملة في مقطع واحد."""
    flags = (0 if compressed else 1) | (8 if rich_runs else 0) | (4 if ext else 0)
    out = struct.pack("<HB", len(s), flags)
    if rich_runs:
        out += struct.pack("<H", len(rich_runs))
    if ext:
        out += struct.pack("<i", len(ext))
    out += chars(s, compressed)
    if rich_runs:
        for pos, font in rich_runs:
            out += struct.pack("<HH", pos, font)
    out += ext
    return out


def boundsheet(offset, name, compressed):
    payload = struct.pack("<IBBBB", offset, 0, 0, len(name), 0 if compressed else 1)
    return rec(0x0085, payload + chars(name, compressed))


def cell_header(row, col):
    return struct.pack("<HHH", row, col, 0)  # row, col, xf=0


def rk_int(v):
    # بت 1 = عدد صحيح، بت 0 = مقسوم على 100
    return ((v << 2) | 2) & 0xFFFFFFFF


def rk_div100(v100):
    return ((v100 << 2) | 3) & 0xFFFFFFFF


def rk_float(v):
    high = struct.unpack("<I", struct.pack("<d", v)[4:])[0]
    assert struct.pack("<d", v)[:4] == b"\0\0\0\0", v
    return high & 0xFFFFFFFC


def rk_float_div100(v):
    # double للقيمة×100 مع بت القسمة على 100
    return rk_float(v * 100) | 1


def formula(row, col, result8, tokens):
    payload = cell_header(row, col) + result8 + struct.pack("<HIH", 0, 0, len(tokens)) + tokens
    return rec(0x0006, payload)


def build_workbook_stream():
    # --- SST منقسمة يدوياً إلى 4 مقاطع ---
    sst_strings = [
        unicode_string("أحمد علي", compressed=False),
        unicode_string("Science", compressed=True),
        unicode_string("ناجح جداً", compressed=False, rich_runs=[(0, 0), (4, 0)]),
        unicode_string("ممتاز", compressed=False, ext=b"\x01\x00\x06\x00\x00\x00\x00\x00"),
    ]
    seg0 = struct.pack("<II", 7, 7) + b"".join(sst_strings)
    # النص 4: "ABسلامCD" يبدأ مضغوطاً بـAB ثم ينقسم؛ CONTINUE يبدأ
    # ببايت أعلام 0x01 (غير مضغوط) وتأتي بقية الأحرف UTF-16
    seg0 += struct.pack("<HB", 8, 0) + b"AB"
    seg1 = b"\x01" + chars("سلامCD", compressed=False)
    # النص 5: rich text "جيد"؛ أحرفه كاملة هنا وتشغيلات التنسيق تنقسم
    s5 = unicode_string("جيد", compressed=False, rich_runs=[(0, 0), (2, 0)])
    seg1 += s5[: 2 + 1 + 2 + 6 + 2]  # ترويسة + أحرف + أول بايتين من التشغيلات
    seg2 = s5[2 + 1 + 2 + 6 + 2:]    # بقية التشغيلات دون بايت أعلام
    # النص 6: "خالد" يبدأ كاملاً في مقطع CONTINUE التالي
    seg3 = unicode_string("خالد", compressed=False)
    sst_records = rec(0x00FC, seg0) + rec(0x003C, seg1) + rec(0x003C, seg2) + rec(0x003C, seg3)

    # --- ورقة 1 ---
    sheet1 = b"".join([
        bof(0x0010),
        rec(0x0200, struct.pack("<IIHHH", 0, 4, 0, 9, 0)),  # DIMENSION
        # صف 0
        rec(0x00FD, cell_header(0, 0) + struct.pack("<I", 0)),                    # LABELSST
        rec(0x0204, cell_header(0, 1) + struct.pack("<HB", 7, 0) + b"Subject"),   # LABEL مضغوط
        rec(0x0204, cell_header(0, 2) + struct.pack("<HB", 6, 1) + chars("الدرجة", False)),
        rec(0x0203, cell_header(0, 3) + struct.pack("<d", 95.5)),                 # NUMBER
        rec(0x027E, cell_header(0, 4) + struct.pack("<I", rk_int(90))),           # RK عدد صحيح
        rec(0x027E, cell_header(0, 5) + struct.pack("<I", rk_float(12.5))),       # RK عشري
        rec(0x027E, cell_header(0, 6) + struct.pack("<I", rk_div100(9025))),      # RK ‏/100
        # صف 1
        rec(0x00FD, cell_header(1, 0) + struct.pack("<I", 1)),
        rec(0x00BD, struct.pack("<HH", 1, 1)
            + struct.pack("<HI", 0, rk_int(80))
            + struct.pack("<HI", 0, rk_float_div100(77.5))
            + struct.pack("<HI", 0, rk_div100(8825))
            + struct.pack("<H", 3)),                                              # MULRK
        # صف 2
        formula(2, 0, struct.pack("<d", 180.75), b"\x1f" + struct.pack("<d", 180.75)),
        formula(2, 1, b"\x00" + b"\0" * 5 + b"\xff\xff",
                b"\x17" + struct.pack("<HB", 4, 1) + chars("ناجح", False)),
        rec(0x0207, struct.pack("<HB", 4, 1) + chars("ناجح", False)),             # STRING
        formula(2, 2, b"\x01\0\x01" + b"\0" * 3 + b"\xff\xff", b"\x1d\x01"),     # FORMULA منطقية
        formula(2, 3, b"\x02\0\x07" + b"\0" * 3 + b"\xff\xff", b"\x1c\x07"),     # FORMULA خطأ
        rec(0x0205, cell_header(2, 4) + b"\x00\x00"),                             # BOOLERR FALSE
        rec(0x0205, cell_header(2, 5) + b"\x2a\x01"),                             # BOOLERR #N/A
        rec(0x0201, cell_header(2, 6)),                                           # BLANK
        rec(0x00BE, struct.pack("<HH", 2, 7) + struct.pack("<HH", 0, 0)
            + struct.pack("<H", 8)),                                              # MULBLANK
        # صف 3: نصوص SST الخاصة (rich/ext/منقسمة) + RSTRING
        rec(0x00FD, cell_header(3, 0) + struct.pack("<I", 2)),
        rec(0x00FD, cell_header(3, 1) + struct.pack("<I", 3)),
        rec(0x00FD, cell_header(3, 2) + struct.pack("<I", 4)),
        rec(0x00FD, cell_header(3, 3) + struct.pack("<I", 5)),
        rec(0x00FD, cell_header(3, 4) + struct.pack("<I", 6)),
        rec(0x00D6, cell_header(3, 5) + struct.pack("<HB", 6, 1)
            + chars("ملاحظة", False) + struct.pack("<H", 1) + struct.pack("<HH", 0, 0)),
        rec(0x000A, b""),                                                         # EOF
    ])

    # --- ورقة 2 (اسم مضغوط في BOUNDSHEET) ---
    sheet2 = b"".join([
        bof(0x0010),
        rec(0x0200, struct.pack("<IIHHH", 0, 3, 0, 2, 0)),
        rec(0x0203, cell_header(0, 0) + struct.pack("<d", -3.25)),
        rec(0x00FD, cell_header(0, 1) + struct.pack("<I", 0)),
        rec(0x0204, cell_header(2, 0) + struct.pack("<HB", 5, 1) + chars("نهاية", False)),
        formula(2, 1, b"\x03" + b"\0" * 5 + b"\xff\xff", b"\x17\x00\x00\x00"),
        rec(0x000A, b""),
    ])

    def globals_records(off1, off2):
        font = rec(0x0031, struct.pack("<HHHHHBBBB", 200, 0, 0x7FFF, 400, 0, 0, 0, 0, 0)
                   + bytes([5, 0]) + b"Arial")
        xf = rec(0x00E0, struct.pack("<HHHBBBB", 0, 0, 1, 0, 0, 0, 0) + b"\0" * 10)
        return b"".join([
            bof(0x0005),
            rec(0x0042, struct.pack("<H", 1200)),  # CODEPAGE UTF-16
            font,
            xf,
            boundsheet(off1, "الدرجات", compressed=False),
            boundsheet(off2, "Sheet2", compressed=True),
            sst_records,
            rec(0x000A, b""),
        ])

    globals_len = len(globals_records(0, 0))
    stream = globals_records(globals_len, globals_len + len(sheet1)) + sheet1 + sheet2
    assert len(stream) < 4096, len(stream)  # ليُخزَّن في miniFAT
    return stream


# ------------------------------------------------------------ OLE2 writer
def dir_entry(name, obj_type, start, size, child=0xFFFFFFFF):
    name_bytes = name.encode("utf-16-le") + b"\0\0"
    entry = name_bytes.ljust(64, b"\0")
    entry += struct.pack("<HBBIII", len(name_bytes), obj_type, 1,
                         0xFFFFFFFF, 0xFFFFFFFF, child)
    entry += b"\0" * 16          # CLSID
    entry += struct.pack("<I", 0)  # state bits
    entry += b"\0" * 16          # creation + modification times
    entry += struct.pack("<IQ", start, size)
    assert len(entry) == 128
    return entry


def wrap_ole2(workbook_stream, sector_size=512, extra_difat=False):
    """CFB: Workbook في miniFAT (بعد تيار صغير آخر)، وتيار كبير وهمي
    في FAT العادي، للتحقق من تجاهل التيارات الأخرى.
    sector_size=4096 يعطي إصدار CFB ‏4، وextra_difat يضيف قطاع
    DIFAT إضافياً يشير لقطاع FAT ثانٍ (كما في الملفات الكبيرة)."""
    summary = b"S" * 100
    big_dummy = bytes(i % 251 for i in range(4608))
    entries_per_sector = sector_size // 4

    mini = 64
    summary_mini = (len(summary) + mini - 1) // mini          # 2
    wb_start_mini = summary_mini
    wb_mini = (len(workbook_stream) + mini - 1) // mini
    mini_stream = summary.ljust(summary_mini * mini, b"\0") + \
        workbook_stream.ljust(wb_mini * mini, b"\0")
    mini_stream_sectors = (len(mini_stream) + sector_size - 1) // sector_size
    mini_stream = mini_stream.ljust(mini_stream_sectors * sector_size, b"\0")
    big_sectors = (len(big_dummy) + sector_size - 1) // sector_size

    # ترتيب القطاعات: FAT(s) ثم DIFAT إضافي ثم Directory ثم miniFAT
    # ثم mini stream ثم التيار الكبير
    fat_sectors = [0, 1] if extra_difat else [0]
    difat_sector = 2 if extra_difat else None
    dir_sector = len(fat_sectors) + (1 if extra_difat else 0)
    minifat_sector = dir_sector + 1
    mini_first = minifat_sector + 1
    big_first = mini_first + mini_stream_sectors
    total_sectors = big_first + big_sectors

    END, FREE, FATSECT, DIFSECT = 0xFFFFFFFE, 0xFFFFFFFF, 0xFFFFFFFD, 0xFFFFFFFC
    fat = [FREE] * entries_per_sector
    for s in fat_sectors:
        fat[s] = FATSECT
    if difat_sector is not None:
        fat[difat_sector] = DIFSECT
    fat[dir_sector] = END
    fat[minifat_sector] = END
    for i in range(mini_stream_sectors):
        fat[mini_first + i] = mini_first + i + 1 if i + 1 < mini_stream_sectors else END
    for i in range(big_sectors):
        fat[big_first + i] = big_first + i + 1 if i + 1 < big_sectors else END

    minifat = [FREE] * entries_per_sector
    for start, count in [(0, summary_mini), (wb_start_mini, wb_mini)]:
        for i in range(count):
            minifat[start + i] = start + i + 1 if i + 1 < count else END

    directory = b"".join([
        dir_entry("Root Entry", 5, mini_first, len(mini_stream), child=1),
        dir_entry("Workbook", 2, wb_start_mini, len(workbook_stream)),
        dir_entry("Summary", 2, 0, len(summary)),
        dir_entry("BigDummy", 2, big_first, len(big_dummy)),
    ]).ljust(sector_size, b"\0")

    major = 4 if sector_size == 4096 else 3
    sector_shift = sector_size.bit_length() - 1
    header = bytearray(sector_size)  # الترويسة قطاع كامل
    header[0:8] = bytes([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1])
    struct.pack_into("<HHHHH", header, 24, 0x003E, major, 0xFFFE, sector_shift, 6)
    struct.pack_into("<IIIIIIIII", header, 40,
                     1 if major == 4 else 0,  # قطاعات الدليل
                     len(fat_sectors),         # قطاعات FAT
                     dir_sector,
                     0,                        # transaction
                     4096,                     # حد التيار المصغّر
                     minifat_sector,
                     1,                        # قطاعات miniFAT
                     difat_sector if difat_sector is not None else END,
                     1 if difat_sector is not None else 0)
    struct.pack_into("<I", header, 76, fat_sectors[0])
    for i in range(1, 109):
        struct.pack_into("<I", header, 76 + i * 4, FREE)

    sectors = [b""] * total_sectors
    for s in fat_sectors:
        sectors[s] = struct.pack(f"<{entries_per_sector}I", *fat)
    if difat_sector is not None:
        difat = [fat_sectors[1]] + [FREE] * (entries_per_sector - 2) + [END]
        sectors[difat_sector] = struct.pack(f"<{entries_per_sector}I", *difat)
    sectors[dir_sector] = directory
    sectors[minifat_sector] = struct.pack(f"<{entries_per_sector}I", *minifat)
    for i in range(mini_stream_sectors):
        sectors[mini_first + i] = mini_stream[i * sector_size:(i + 1) * sector_size]
    big_padded = big_dummy.ljust(big_sectors * sector_size, b"\0")
    for i in range(big_sectors):
        sectors[big_first + i] = big_padded[i * sector_size:(i + 1) * sector_size]
    return bytes(header) + b"".join(sectors)


def make_handcrafted_file():
    stream = build_workbook_stream()
    # التيار الخام أيضاً، لاختبار قبول parseXls لتيار BIFF دون OLE2
    (HERE / "test-workbook-stream.bin").write_bytes(stream)
    data = wrap_ole2(stream)
    path = HERE / "test-handcrafted.xls"
    path.write_bytes(data)
    # نفس التيار في غلافين آخرين: سلسلة DIFAT إضافية، وCFB إصدار 4
    (HERE / "test-difat.xls").write_bytes(wrap_ole2(stream, extra_difat=True))
    (HERE / "test-cfb4.xls").write_bytes(wrap_ole2(stream, sector_size=4096))
    expected = [
        {
            "name": "الدرجات",
            "rows": [
                ["أحمد علي", "Subject", "الدرجة", "95.5", "90", "12.5", "90.25"],
                ["Science", "80", "77.5", "88.25"],
                ["180.75", "ناجح", "TRUE", "#DIV/0!", "FALSE", "#N/A", "", "", ""],
                ["ناجح جداً", "ممتاز", "ABسلامCD", "جيد", "خالد", "ملاحظة"],
            ],
        },
        {
            "name": "Sheet2",
            "rows": [["-3.25", "أحمد علي"], [], ["نهاية", ""]],
        },
    ]
    (HERE / "expected-handcrafted.json").write_text(
        json.dumps(expected, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    print(f"{path.name}: {len(data)} bytes (Workbook stream {len(stream)} bytes, in miniFAT)")


if __name__ == "__main__":
    make_xlwt_file()
    make_handcrafted_file()
