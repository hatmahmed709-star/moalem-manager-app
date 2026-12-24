import fs from "node:fs";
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
console.log("✓ assessment/aids/poster studio static contract passed");
