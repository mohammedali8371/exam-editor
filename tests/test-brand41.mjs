import fs from 'node:fs';
import assert from 'node:assert';

const root = new URL('../', import.meta.url);
const html = fs.readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
const manifest = fs.readFileSync(new URL('../android/project/AndroidManifest.xml', import.meta.url), 'utf8');
const activity = fs.readFileSync(new URL('../android/project/src/com/mohammedalbakhti/exameditor/MainActivity.java', import.meta.url), 'utf8');
const adaptive = fs.readFileSync(new URL('../android/project/res/mipmap-anydpi-v26/ic_launcher.xml', import.meta.url), 'utf8');
const icon = fs.readFileSync(new URL('../android/project/res/drawable/ic_smart_teacher_foreground.xml', import.meta.url), 'utf8');
const legacyIcon = fs.readFileSync(new URL('../android/project/res/drawable/ic_smart_teacher_foreground.xml', import.meta.url), 'utf8');
const densityIcons = ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi'].map(d => fs.existsSync(new URL('../android/project/res/mipmap-' + d + '/ic_launcher.png', import.meta.url)) && fs.existsSync(new URL('../android/project/res/mipmap-' + d + '/ic_launcher_round.png', import.meta.url)));

assert(html.includes('<title>المعلم الذكي — المهندس محمد البخيتي</title>'), 'new app title');
assert(html.includes('smartTeacher42'), 'violet/blue 4.2 design styles');
assert(html.includes('robot42'), 'own robot svg');
assert(html.includes('الإصدار 4.2'), 'version 4.2 in about');
assert(html.includes('المساعد الذكي المحلي'), 'local AI remains available');
assert(html.includes('parseAnyFile'), 'smart file import remains available');
for (const ext of ['.xlsb','.xlsm','.xlsx','.xls','.xltx','.xltm','.xlam','.csv','.ods','.dif','.slk','.dbf'])
  assert(html.includes(ext), 'Excel/data format ' + ext);
assert(html.includes('© المهندس محمد البخيتي'), 'owner rights line retained');
assert(!html.includes('المحرر الشامل للامتحانات'), 'old app title removed from UI source');

assert(manifest.includes('android:label="المعلم الذكي"'), 'Android launcher label');
assert(manifest.includes('android:versionCode="25"'), 'version code 24');
assert(manifest.includes('android:versionName="4.3"'), 'version 4.2');
assert(manifest.includes('android:minSdkVersion="24"'), 'Android 7.0 minimum');
assert(activity.includes('المعلم الذكي'), 'Android print label');
assert(adaptive.includes('@drawable/ic_smart_teacher_foreground'), 'adaptive icon uses new mark');
assert(icon.includes('viewportWidth="108"') && icon.includes('M17,35'), 'adaptive vector cap/book icon');
assert(legacyIcon.includes('#1E1B4B') && legacyIcon.includes('M17,35'), 'cap/book/phone vector icon');
assert(densityIcons.every(Boolean), 'launcher PNGs in all densities + round');
console.log('test-brand41: ALL PASS');
