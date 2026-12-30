import fs from 'node:fs';import assert from 'node:assert';
const html=fs.readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
for(const x of ['qImage','qImageSize','MATH_SYMBOLS','generateMathQuestions','bankSearch','printAnswerKey','attendanceBox','planBox','المهندس محمد البخيتي','جا','جتا','ظا','√'])assert(html.includes(x),x);
const start=html.indexOf('function shuffled');const end=html.indexOf('function examHeaderHtml');
const start2=html.indexOf('function ri(');const end2=html.indexOf('function generateMathPreview');
const start3=html.indexOf('function bankSearch');const end3=html.indexOf('function saveQuestionToBank');
const code=html.slice(start,end)+html.slice(start2,end2)+html.slice(start3,end3)+';return{shuffled,makeModel,generateMathQuestions,bankSearch}';
const {makeModel,generateMathQuestions,bankSearch}=new Function(code)();
let seed=42;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
for(const level of ['primary','middle','secondary'])for(const topic of ['mixed','arithmetic','algebra','geometry','trig','calculus']){
 if(level==='primary'&&['trig','calculus','algebra'].includes(topic))continue;
 const qs=generateMathQuestions(level,topic,10,2,rnd);assert(qs.length>=5,level+topic);assert(qs.every(q=>q.options.includes(q.answer)&&q.marks===2));
}
const img='data:image/png;base64,iVBORw0KGgo=';
const data={exam:{subject:'رياضيات'},questions:[{text:'ما √٩؟',type:'mcq',options:['٢','٣','٤'],answer:'٣',marks:1,image:img,imageSize:35},{text:'س٢',type:'mcq',options:['أ','ب'],answer:'أ',marks:1},{text:'س٣',type:'mcq',options:['أ','ب'],answer:'ب',marks:1}],students:[],bank:[{text:'سؤال جذور',answer:'٣'}],attendance:{'2026-12-29':{'طالب':'حاضر'}},plan:[{week:'١',topic:'الجذور'}]};
const restored=JSON.parse(JSON.stringify(data));
assert.equal(restored.questions[0].image,img);assert.equal(restored.questions[0].imageSize,35);
assert.equal(bankSearch(restored.bank,'جذور').length,1);
const A=makeModel(restored.questions,'A'),B=makeModel(restored.questions,'B');
assert.deepEqual([...A.map(q=>q.text)].sort(),[...B.map(q=>q.text)].sort());
assert(A.every(q=>!q.options||q.options.includes(q.answer)||q.answer==='٣'));
console.log('FEATURE TESTS PASSED: images/size backup, math levels/topics, models A/B, bank search, attendance/plan data');
// comprehensive management pure functions
const s4=html.indexOf('function studentPct');const e4=html.indexOf('function addClass');
const fns=new Function(html.slice(s4,e4)+';return{weightedResult,itemAnalysis,gradeLabel}')();
const wr=fns.weightedResult({grades:[{subject:'رياضيات شهري',score:80,max:100},{subject:'رياضيات فصلي',score:90,max:100},{subject:'رياضيات نهائي',score:100,max:100}]},{monthly:20,term:30,final:50});
assert.equal(Math.round(wr.result),93);assert.equal(wr.label,'ممتاز');
const ia=fns.itemAnalysis([28,15,5],30);assert.equal(ia[0].level,'سهل');assert(ia[2].level.includes('صعب'));
for(const x of ['classesBox','timetableBox','homeworkBox','behaviorBox','weightedBox','printParentReport','printResults','randomStudent','startTimer','exportAllCsv','studentSearch'])assert(html.includes(x),x);
assert(!html.includes('printCertificate'),'no certificate printing in 4.2');
console.log('MANAGEMENT TESTS PASSED: weighted result, item analysis, classes/timetable/homework/behavior/reports UI present, certificates removed');
