// 4.0/4.2: قبول أي نوع من ملفات الإكسل، والشهادات والقوالب الجاهزة محذوفة في 4.2
import fs from 'node:fs';
import assert from 'node:assert';

const html = fs.readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
const readme = fs.readFileSync(new URL('../app/اقرأني-أولاً.txt', import.meta.url), 'utf8');
const manifest = fs.readFileSync(new URL('../android/project/AndroidManifest.xml', import.meta.url), 'utf8');
for (const x of ['الإصدار 4.2', 'parseXlsb40', 'parseDif40', 'parseSlk40', 'parsePrn40', 'parseDbf40',
  '.xlsb', '.xlam', '.dif', '.slk', '.prn', '.dbf',
  'ملفاتي / المجلدات', '© جميع الحقوق محفوظة للمهندس محمد البخيتي'])
  assert(html.includes(x), x);
assert(!html.includes('ملف XLSB الثنائي لا يُقرأ مباشرة'), 'XLSB لم يعد مرفوضاً');
assert(!html.includes('.xlw')&&!html.includes('.xla,'), 'لا ادعاء دعم XLA/XLW/XLM');
assert(readme.includes('الإصدار 4.2'), 'readme 4.2');
assert(!html.includes('CERT_TEMPLATES') && !html.includes('tab-ministry'), 'no certs/templates in 4.2');
assert(manifest.includes('android:versionCode="24"') && manifest.includes('android:versionName="4.2"'), 'manifest 4.1');

let script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const el = () => ({ classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, style: {}, value: '',
  innerHTML: '', textContent: '', files: [], dataset: {}, children: [],
  setAttribute() {}, getAttribute: () => null, appendChild(c) { this.children.push(c); return c; },
  insertBefore(c) { this.children.push(c); return c; }, remove() {}, focus() {}, click() {},
  querySelector: () => null, querySelectorAll: () => [], addEventListener() {} });
globalThis.document = { head: el(), body: el(), getElementById: () => el(),
  querySelector: () => el(), querySelectorAll: () => [], createElement: () => el(),
  addEventListener() {} };
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; },
  setItem(k, v) { this._[k] = v; }, removeItem(k) { delete this._[k]; } };
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Test', platform: 'Test',
  clipboard: { writeText: async () => {} } } });
globalThis.screen = { width: 1080, height: 1920 };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.scrollTo = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.history = { pushState() {}, back() {} };
globalThis.location = { href: 'https://exam-editor.local/', reload() {} };
globalThis.print = () => {};
globalThis.MutationObserver = class { observe() {} disconnect() {} };
globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = fn => setTimeout(fn, 0);
script = script.replace("showOnly('authView');", '');
const api = new Function(script + ';return {parseAnyFile:window.parseAnyFile,parseXls,excel40:window.__excel40};')();
const file = (name, bytes) => ({ name, arrayBuffer: async () =>
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
const enc = new TextEncoder();

// --- بناء XLSB حقيقي البنية (BIFF12) للاختبار ---
const vi = n => { const out = []; do { let b = n & 0x7f; n >>>= 7; if (n) b |= 0x80; out.push(b); } while (n); return out; };
const rec = (type, payload = []) => new Uint8Array([...vi(type), ...vi(payload.length), ...payload]);
const u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
const wide = s => { const out = [...u32(s.length)];
  for (const ch of s) { const c = ch.codePointAt(0); out.push(c & 255, (c >>> 8) & 255); } return out; };
const cell = (col, value) => [...u32(col), 0, 0, 0, 0, ...value];
const f64 = v => [...new Uint8Array(new Float64Array([v]).buffer)];
const sharedStrings = ['اسم الطالب', 'الدرجة', 'أحمد محمد علي'];
const sst = new Uint8Array([
  ...rec(159, [...u32(3), ...u32(3)]),
  ...sharedStrings.flatMap(s => [...rec(19, [0, ...wide(s)])]),
  ...rec(160)
]);
const workbook = new Uint8Array([
  ...rec(131), ...rec(143),
  ...rec(156, [...u32(0), ...u32(1), ...wide('rId1'), ...wide('كشف البنين')]),
  ...rec(144), ...rec(132)
]);
const rowHdr = row => rec(0, [...u32(row), ...u32(0), 44, 1, 0, 0, 0, ...u32(1), ...u32(0), ...u32(1)]);
const sheet = new Uint8Array([
  ...rec(129), ...rec(145),
  ...rowHdr(0), ...rec(7, cell(0, u32(0))), ...rec(7, cell(1, u32(1))),
  ...rowHdr(1), ...rec(7, cell(0, u32(2))), ...rec(2, cell(1, u32((90 << 2) | 2))),
  ...rowHdr(2), ...rec(6, cell(0, wide('محمد علي حسن'))), ...rec(9, cell(1, f64(185))),
  ...rec(146), ...rec(130)
]);
const rels = enc.encode('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.microsoft.com/office/2006/relationships/xlWorksheet" Target="worksheets/sheet1.bin"/>' +
  '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.bin"/></Relationships>');
function zipStored(entries) {
  const chunks = [], central = []; let offset = 0;
  for (const [name, data] of entries) {
    const nameBytes = enc.encode(name);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true);
    local.setUint32(18, data.length, true); local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true);
    cen.setUint32(20, data.length, true); cen.setUint32(24, data.length, true);
    cen.setUint16(28, nameBytes.length, true); cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = central.reduce((a, c) => a + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true); end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  const all = [...chunks, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
  let pos = 0; for (const c of all) { out.set(c, pos); pos += c.length; }
  return out;
}
const xlsb = zipStored([
  ['xl/workbook.bin', workbook],
  ['xl/_rels/workbook.bin.rels', rels],
  ['xl/sharedStrings.bin', sst],
  ['xl/worksheets/sheet1.bin', sheet]
]);
let out = await api.parseAnyFile(file('كشوفات.xlsb', xlsb));
assert.equal(out.format, 'xlsb');
assert.equal(out.sheets[0].name, 'كشف البنين');
assert.deepEqual(out.sheets[0].rows, [
  ['اسم الطالب', 'الدرجة'],
  ['أحمد محمد علي', '90'],
  ['محمد علي حسن', '185']
]);

// --- DIF / SYLK / PRN ---
out = await api.parseAnyFile(file('كشف.dif', enc.encode(
  'TABLE\n0,1\n"EXCEL"\nVECTORS\n0,2\n""\nTUPLES\n0,2\n""\nDATA\n0,0\n""\n-1,0\nBOT\n' +
  '0,0\n"اسم الطالب"\n0,0\n"الدرجة"\n-1,0\nBOT\n0,0\n"أحمد محمد علي"\n1,0\n90\n-1,0\nEOD\n')));
assert.equal(out.format, 'dif');
assert.deepEqual(out.sheets[0].rows, [['اسم الطالب', 'الدرجة'], ['أحمد محمد علي', '90']]);

out = await api.parseAnyFile(file('كشف.slk', enc.encode(
  'ID;PWXL\nC;Y1;X1;K"اسم الطالب"\nC;Y1;X2;K"الدرجة"\nC;Y2;X1;K"أحمد محمد علي"\nC;Y2;X2;K90\nE\n')));
assert.equal(out.format, 'slk');
assert.deepEqual(out.sheets[0].rows, [['اسم الطالب', 'الدرجة'], ['أحمد محمد علي', '90']]);

out = await api.parseAnyFile(file('كشف.prn', enc.encode('اسم الطالب  الدرجة\nأحمد محمد علي  90\n')));
assert.equal(out.format, 'prn');
assert.deepEqual(out.sheets[0].rows, [['اسم الطالب', 'الدرجة'], ['أحمد محمد علي', '90']]);

// --- DBF ---
function dbf() {
  const fields = [['NAME', 'C', 20], ['SCORE', 'N', 5]];
  const headerLen = 32 + fields.length * 32 + 1;
  const recordLen = 1 + fields.reduce((a, f) => a + f[2], 0);
  const bytes = new Uint8Array(headerLen + recordLen + 1);
  bytes[0] = 0x03;
  new DataView(bytes.buffer).setUint32(4, 1, true);
  new DataView(bytes.buffer).setUint16(8, headerLen, true);
  new DataView(bytes.buffer).setUint16(10, recordLen, true);
  fields.forEach(([name, type, len], i) => {
    const off = 32 + i * 32;
    bytes.set(enc.encode(name), off);
    bytes[off + 11] = type.charCodeAt(0);
    bytes[off + 16] = len;
  });
  bytes[headerLen - 1] = 0x0d;
  bytes[headerLen] = 0x20;
  bytes.set(enc.encode('Ahmed Ali'.padEnd(20)), headerLen + 1);
  bytes.set(enc.encode('   90'), headerLen + 21);
  bytes[bytes.length - 1] = 0x1a;
  return bytes;
}
out = await api.parseAnyFile(file('كشف.dbf', dbf()));
assert.equal(out.format, 'dbf');
assert.deepEqual(out.sheets[0].rows, [['NAME', 'SCORE'], ['Ahmed Ali', '90']]);

// --- BIFF5 (Excel 5.0/95) بترميز Windows-1256 ---
const cp1256 = s => {
  const map = { 'ا': 0xc7, 'ل': 0xe1, 'س': 0xd3, 'م': 0xe3, ' ': 0x20, 'ط': 0xd8,
    'ب': 0xc8, 'ح': 0xcd, 'د': 0xcf, 'أ': 0xc3, 'ر': 0xd1, 'ج': 0xcc, 'ة': 0xc9, 'ع': 0xda, 'ي': 0xed,
    'ك': 0xdf, 'ش': 0xd4, 'ف': 0xdd };
  return [...s].map(ch => map[ch] ?? ch.charCodeAt(0));
};
const biffRec = (id, payload) => [id & 255, (id >>> 8) & 255, payload.length & 255,
  (payload.length >>> 8) & 255, ...payload];
const label5 = (row, col, text) => {
  const bytes = cp1256(text);
  return biffRec(0x0204, [row & 255, row >>> 8, col & 255, col >>> 8, 0, 0,
    bytes.length & 255, bytes.length >>> 8, ...bytes]);
};
const number5 = (row, col, value) => biffRec(0x0203,
  [row & 255, row >>> 8, col & 255, col >>> 8, 0, 0, ...f64(value)]);
const sheet5 = [
  ...biffRec(0x0809, [0x00, 0x05, 0x10, 0x00]),
  ...label5(0, 0, 'اسم الطالب'), ...label5(0, 1, 'الدرجة'),
  ...label5(1, 0, 'أحمد محمد علي'), ...number5(1, 1, 90),
  ...biffRec(0x000a, [])
];
const name5 = cp1256('كشف');
const globals5 = [
  ...biffRec(0x0809, [0x00, 0x05, 0x05, 0x00]),
  ...biffRec(0x0042, [0xe8, 0x04]), // 1256
  ...biffRec(0x0085, [0, 0, 0, 0, 0, 0, name5.length, ...name5]),
  ...biffRec(0x000a, [])
];
const offset5 = globals5.length;
globals5.splice(18, 4, ...u32(offset5)); // حمولة BOUNDSHEET بعد BOF وCODEPAGE وترويسة السجل
const sheets5 = api.parseXls(new Uint8Array([...globals5, ...sheet5]).buffer);
assert.equal(sheets5[0].name, 'كشف');
assert.deepEqual(sheets5[0].rows, [['اسم الطالب', 'الدرجة'], ['أحمد محمد علي', '90']]);

console.log('excel40 OK: XLSB + DIF + SYLK + PRN + DBF + BIFF5');
process.exit(0);
