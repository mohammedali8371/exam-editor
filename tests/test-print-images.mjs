import fs from 'node:fs';import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
for(const x of ['tplPaperWidth','tplFontSize','tplHeadingSize','tplMargin','tplLineHeight','qImageColumns','multiple onchange="previewQuestionImages','اكتب تحت كل صورة اسم الحيوان','A3','مخصص بالسنتيمتر','رأسي / عمودي','أفقي'])assert(html.includes(x),x);
const start=html.indexOf('/* print & multi-image pure helpers */');
const end=html.indexOf('/* end print & multi-image pure helpers */');
assert(start>=0&&end>start);
const code='function escapeHtml(s){return String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;")}\n'+html.slice(start,end)+';return{PAPER_SIZES_CM,defaultTemplate,normalizeTemplate,paperDimensionsCm,printPageCss,normalizeQuestion,normalizeQuestionImages,questionImagesHtml}';
const {PAPER_SIZES_CM,normalizeTemplate,paperDimensionsCm,printPageCss,normalizeQuestion,questionImagesHtml}=new Function(code)();

// paper sizes + orientation + custom + font/margins/line height
assert.deepEqual(PAPER_SIZES_CM.A4,[21,29.7]);
assert.deepEqual(PAPER_SIZES_CM.A5,[14.8,21]);
assert.deepEqual(PAPER_SIZES_CM.A3,[29.7,42]);
assert.deepEqual(PAPER_SIZES_CM.Letter,[21.59,27.94]);
let t=normalizeTemplate({paper:'A5',orientation:'landscape',fontSizePt:18,headingSizePt:26,marginMm:8,lineHeight:1.9});
assert.deepEqual(paperDimensionsCm(t),[21,14.8]);
assert.equal(printPageCss(t),'@page{size:21cm 14.8cm;margin:8mm}');
assert.equal(t.fontSizePt,18);assert.equal(t.headingSizePt,26);assert.equal(t.lineHeight,1.9);
t=normalizeTemplate({paper:'Custom',paperWidthCm:17,paperHeightCm:24,orientation:'portrait',fontSizePt:99,marginMm:1});
assert.deepEqual(paperDimensionsCm(t),[17,24]);
assert.equal(t.fontSizePt,28);assert.equal(t.marginMm,3); // clamped
t=normalizeTemplate({paper:'Custom',paperWidthCm:17,paperHeightCm:24,orientation:'landscape'});
assert.deepEqual(paperDimensionsCm(t),[24,17]);

// four images, grid, captions, answer lines (grade-1 animal example)
const img=n=>'data:image/png;base64,IMG'+n;
const q=normalizeQuestion({text:'اكتب تحت كل صورة اسم الحيوان الموجود في الصورة:',type:'short',marks:4,answer:'أرنب، أسد، فيل، قطة',imageColumns:2,
 images:[1,2,3,4].map(n=>({src:img(n),size:80+n,caption:'صورة '+n,answerLine:true,answerLabel:'اسم الحيوان:'}))});
assert.equal(q.images.length,4);assert.equal(q.image,img(1));assert.equal(q.imageSize,81);
const out=questionImagesHtml(q);
assert(out.includes('grid-template-columns:repeat(2,1fr)'));
assert.equal((out.match(/<img /g)||[]).length,4);
assert.equal((out.match(/class="answerLine"/g)||[]).length,4);
assert.equal((out.match(/اسم الحيوان:/g)||[]).length,4);
assert(out.includes('صورة 4')&&out.includes('width:84%'));
// 3/4 columns
assert(questionImagesHtml({...q,imageColumns:4}).includes('repeat(4,1fr)'));
// legacy single image compatibility
const legacy=normalizeQuestion({text:'س',image:img(9),imageSize:35});
assert.equal(legacy.images.length,1);assert.equal(legacy.images[0].size,35);assert.equal(legacy.images[0].answerLine,false);
assert(questionImagesHtml(legacy).includes(img(9)));
// save/restore round-trip incl template print settings + images + bank copy
const data={questions:[q],bank:[JSON.parse(JSON.stringify(q))],templates:[normalizeTemplate({paper:'A3',orientation:'landscape',fontSizePt:16,headingSizePt:24,marginMm:10,lineHeight:1.8})]};
const restored=JSON.parse(JSON.stringify(data));
assert.equal(restored.questions[0].images.length,4);
assert.equal(restored.bank[0].images[3].caption,'صورة 4');
assert.equal(restored.templates[0].paper,'A3');assert.equal(restored.templates[0].fontSizePt,16);
assert.deepEqual(paperDimensionsCm(restored.templates[0]),[42,29.7]);
console.log('PRINT/IMAGE TESTS PASSED: A3/A4/A5/Letter/custom, portrait+landscape, font/heading/margins/line-height, 4-image grid with captions+answer lines, legacy image, save/restore');
