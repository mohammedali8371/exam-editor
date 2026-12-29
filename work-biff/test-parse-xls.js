#!/usr/bin/env node
/*
 * اختبار parse-xls.js — التشغيل: node test-parse-xls.js
 * الملفات التجريبية يولّدها make_test_xls.py (وtest-recalc.xls
 * هو test-xlwt.xls بعد إعادة فتحه وحفظه بـLibreOffice، فصارت
 * نتيجة الصيغة المخزّنة 183.5 بدل سلسلة فارغة).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const parseXls = require('./parse-xls.js');

const dir = __dirname;
function read(name) {
  return fs.readFileSync(path.join(dir, name));
}
function asArrayBuffer(buf) {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

let passed = 0;
function check(label, fn) {
  fn();
  passed++;
  console.log('PASS', label);
}

// 1) ملف xlwt الحقيقي: أسماء عربية ودرجات وrich text ومنطقيات
//    ونصوص طويلة تنقسم SST فيها عبر CONTINUE وأرقام وتاريخ وفراغات
const expectedXlwt = JSON.parse(read('expected-xlwt.json').toString('utf8'));
check('test-xlwt.xls (ArrayBuffer) يطابق المتوقع تماماً', () => {
  assert.deepStrictEqual(parseXls(asArrayBuffer(read('test-xlwt.xls'))), expectedXlwt);
});
check('test-xlwt.xls (Uint8Array) يطابق المتوقع تماماً', () => {
  assert.deepStrictEqual(parseXls(new Uint8Array(read('test-xlwt.xls'))), expectedXlwt);
});

// 2) نفس الملف بعد LibreOffice: الصيغة محسوبة ومخزّنة 183.5
check('test-recalc.xls (LibreOffice) — نتيجة الصيغة 183.5 وبقية الخلايا كما هي', () => {
  const expected = JSON.parse(JSON.stringify(expectedXlwt));
  expected[0].rows[4][2] = '183.5';
  assert.deepStrictEqual(parseXls(asArrayBuffer(read('test-recalc.xls'))), expected);
});

// 3) الملف اليدوي: LABEL/RSTRING/FORMULA بأنواع نتائجها/BOOLERR
//    وBLANK/MULBLANK وRK بأنواعه وانقسامات SST وminiFAT
const expectedHand = JSON.parse(read('expected-handcrafted.json').toString('utf8'));
check('test-handcrafted.xls يطابق المتوقع تماماً', () => {
  assert.deepStrictEqual(parseXls(asArrayBuffer(read('test-handcrafted.xls'))), expectedHand);
});
check('تيار BIFF8 خام دون OLE2 يُقرأ أيضاً', () => {
  assert.deepStrictEqual(parseXls(asArrayBuffer(read('test-workbook-stream.bin'))), expectedHand);
});
check('سلسلة DIFAT إضافية (test-difat.xls) تُقرأ', () => {
  assert.deepStrictEqual(parseXls(asArrayBuffer(read('test-difat.xls'))), expectedHand);
});
check('CFB إصدار 4 بقطاع 4096 (test-cfb4.xls) يُقرأ', () => {
  assert.deepStrictEqual(parseXls(asArrayBuffer(read('test-cfb4.xls'))), expectedHand);
});

// 4) مدخلات خاطئة ترفع خطأ واضحاً بدل نتائج صامتة خاطئة
check('ملف فارغ يرفع خطأ', () => {
  assert.throws(() => parseXls(new ArrayBuffer(0)), /فارغ/);
});
check('بيانات ليست XLS ترفع خطأ', () => {
  assert.throws(() => parseXls(asArrayBuffer(Buffer.from('hello world, not excel'))), /OLE2/);
});
check('ملف XLSX (ZIP) يرفع خطأ OLE2', () => {
  const zip = Buffer.concat([Buffer.from('PK\x03\x04'), Buffer.alloc(600)]);
  assert.throws(() => parseXls(asArrayBuffer(zip)), /OLE2/);
});
check('ملف XLS مقطوع يرفع خطأ', () => {
  assert.throws(() => parseXls(asArrayBuffer(read('test-xlwt.xls').subarray(0, 2000))));
});

console.log(`\n${passed} اختبارات ناجحة`);
const demo = parseXls(asArrayBuffer(read('test-xlwt.xls')));
console.log('عينة من أول ورقة:', JSON.stringify(demo[0].rows.slice(0, 3)));
