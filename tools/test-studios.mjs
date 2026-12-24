import fs from "node:fs";
import vm from "node:vm";
const js=fs.readFileSync("assessment-print-studio.js","utf8");
const html=fs.readFileSync("index.html","utf8");
const sync=fs.readFileSync("sync-assets.sh","utf8");
const required=[
  "renderAssessmentStudio","renderEducationalAidsStudio","renderPosterStudio","generateQuestions","openAssessmentGrades",
  "HP LaserJet Pro M12w","Canon imageCLASS MF3010","Epson EcoTank L8050","Brother DCP-T420W",
  "printPosterTiles","overlap","printerProfiles","assessmentId","questionBank","educationalAids","printProjects","normalizePrinterProfile","state.printerProfiles[p.id]=normalizePrinterProfile(f.margin.value,f.mono.checked)","المشروع يتجاوز الحد الآمن: 36 ورقة A4 كحد أقصى",
  "function islamicQuestion","requiresTeacherReview","reviewStatus","اعتماد الاختبار بعد المراجعة","gradeKey(s.id,subject,assessment,date)","rawScore/a.questionsPerForm","generated.flatMap(form=>form.questions.map(question=>({...question,formLabel:form.label})))","escapeHTML(s.fullName)"
];
for(const token of required){if(!js.includes(token))throw new Error(`ميزة الاستوديو مفقودة: ${token}`);}
if(!html.includes('assessment-print-studio.js'))throw new Error("ملف الاستوديو غير مربوط بواجهة الويب");
if(!sync.includes('assessment-print-studio.js'))throw new Error("ملف الاستوديو غير مضاف إلى مزامنة Android");
if(!/max=\"10\" value=\"1\"/.test(js))throw new Error("عدد النماذج لا يدعم حتى 10");
if(!js.includes('اختبار أسبوعي'))throw new Error("الاختبار الأسبوعي غير موجود");
if(!js.includes('ترتيب الأعداد تصاعدياً وتنازلياً')||!js.includes('قصص الجمع والطرح')||!js.includes('الجمع والطرح على خط الأعداد'))throw new Error("مهارات رياضيات الأول ناقصة");
if(!js.includes('دورة حياة النبات')||!js.includes('دورة حياة الحيوان'))throw new Error("وسائل دورات الحياة ناقصة");
if(!js.includes('a.reviewStatus!=="APPROVED"&&a.status!=="APPROVED"'))throw new Error("إدخال درجات الاختبار متاح قبل مراجعة المعلم");
const aidStart=js.indexOf("function aidTemplates(");
const aidEnd=js.indexOf("\\n  function renderEducationalAidsStudio",aidStart);
if(aidStart<0||aidEnd<=aidStart)throw new Error("مولد الوسائل التعليمية غير قابل للاختبار");
const aidSandbox={subjectMeta:()=>({subjectId:"subject_arabic_reading_g1",grade:1})};
vm.runInNewContext(`${js.slice(aidStart,aidEnd)};globalThis.aidTemplates=aidTemplates;`,aidSandbox);
const readingKey="SUBJECT_subject_arabic_reading_g1_GRADE_1";
const readingTopics=["الحروف الصديقة (ا، و، ي)","التعرّف إلى الحرف وصوته وأشكاله","حروف المد والحركات القصيرة","الفتحة والضمة والكسرة","تنوين الضم والسكون","تركيب المقاطع والتقويم"];
if(!js.includes(readingKey)||!readingTopics.every(topic=>js.includes(topic)))throw new Error("موضوعات القراءة العربية الست غير مكتملة");
for(const topic of readingTopics){
  const aids=aidSandbox.aidTemplates(readingKey,topic);
  if(aids.length!==3||aids.some(aid=>!aid.name||!aid.materials||!aid.steps||!aid.teacherNote))throw new Error(`اقتراحات وسائل القراءة غير مكتملة: ${topic}`);
  if(aids.some(aid=>/تنوين الفتح|تنوين الكسر|الشدة/.test(aid.name+" "+aid.steps)))throw new Error("تم إدخال حركة مؤجلة قبل اعتمادها في المنهج");
}
const sukunAids=aidSandbox.aidTemplates(readingKey,"تنوين الضم والسكون");
if(!sukunAids.some(aid=>aid.steps.includes("تنوين الضم والسكون فقط")))throw new Error("قيد الحركات الحالية غير مطبق");
console.log("✓ grade-one Arabic reading aid templates passed");
console.log("✓ assessment/aids/poster studio static contract passed");
