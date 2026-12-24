import fs from "node:fs";
import vm from "node:vm";
const js=fs.readFileSync("assessment-print-studio.js","utf8");
const html=fs.readFileSync("index.html","utf8");
const sync=fs.readFileSync("sync-assets.sh","utf8");
const required=[
  "renderAssessmentStudio","renderEducationalAidsStudio","renderPosterStudio","generateQuestions","openAssessmentGrades",
  "HP LaserJet Pro M12w","Canon imageCLASS MF3010","Epson EcoTank L8050","Brother DCP-T420W",
  "printPosterTiles","overlap","printerProfiles","assessmentId","questionBank","educationalAids","printProjects","normalizePrinterProfile","state.printerProfiles[p.id]=normalizePrinterProfile(f.margin.value,f.mono.checked)","المشروع يتجاوز الحد الآمن: 36 ورقة A4 كحد أقصى",
  "function islamicQuestion","requiresTeacherReview","reviewStatus","اعتماد الاختبار بعد المراجعة","makeKey(pupil.id,subject,assessmentType,date)","rawScore/maxScore","prepareAssessmentGradeCommit","generated.flatMap(form=>form.questions.map(question=>({...question,formLabel:form.label})))","escapeHTML(s.fullName)",'name="classId"',"visibleClasses().filter(c=>c.grade===meta.gradeName)","classId:cls.id",'step="0.5"',"function commitAssessmentGradesTransaction("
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
const aidEnd=js.indexOf("\n  function renderEducationalAidsStudio",aidStart);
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

const gradeHelperStart=js.indexOf("function prepareAssessmentGradeCommit(");
const gradeHelperEnd=js.indexOf("\n  function generateQuestions(",gradeHelperStart);
if(gradeHelperStart<0||gradeHelperEnd<=gradeHelperStart)throw new Error("دالة تجهيز درجات الاختبار الذرية غير موجودة");
const gradeSandbox={};
vm.runInNewContext(`${js.slice(gradeHelperStart,gradeHelperEnd)};globalThis.prepareAssessmentGradeCommit=prepareAssessmentGradeCommit;`,gradeSandbox);
const prepare=gradeSandbox.prepareAssessmentGradeCommit;
const exam={id:"exam-1",classId:"class-4",kind:"اختبار أسبوعي",topic:"دورة حياة النبات",questionsPerForm:10,forms:[{label:"A"},{label:"B"}]};
const pupils=[{id:"p1",classId:"class-4",fullName:"تلميذ أول"},{id:"p2",classId:"class-4",fullName:"تلميذ ثان"}];
const makeKey=(id,subject,kind,date)=>[id,subject,kind,date].join("|");
const makeId=(()=>{let n=0;return()=>`grade-${++n}`;})();
const originalGrades=[{id:"old",assessmentId:"exam-1",studentId:"p1",score:2}];
const invalidScores={p1:"8",p2:"11"};
let rejected=false;
try{prepare({assessment:exam,pupils,grades:originalGrades,scoreValues:invalidScores,formValues:{p1:"A",p2:"B"},subject:"علوم الرابع الابتدائي",date:"2026-12-25",makeId,makeKey});}catch(error){rejected=/درجة غير صالحة/.test(error.message);}
if(!rejected||originalGrades.length!==1||originalGrades[0].score!==2)throw new Error("الدرجة غير الصالحة يجب أن ترفض المعاملة كاملة دون تعديل السجل الأصلي");
const valid=prepare({assessment:exam,pupils,grades:originalGrades,scoreValues:{p1:"8.5",p2:""},formValues:{p1:"B"},subject:"علوم الرابع الابتدائي",date:"2026-12-25",makeId,makeKey});
if(valid.saved!==1||valid.grades.length!==1||valid.grades[0].id!=="old"||valid.grades[0].score!==8.5||valid.grades[0].assessment!=="أسبوعي"||valid.grades[0].assessmentForm!=="B")throw new Error("تحديث درجة الاختبار لا يحافظ على الدرجة والنموذج وتصنيف التقييم");
const dailyExam={...exam,kind:"ورقة عمل"};
const daily=prepare({assessment:dailyExam,pupils:[pupils[0]],grades:[],scoreValues:{p1:"5"},formValues:{p1:"A"},subject:"علوم الرابع الابتدائي",date:"2026-12-25",makeId,makeKey});
if(daily.grades[0].assessment!=="يومي")throw new Error("ورقة العمل يجب أن تندرج تحت التقييم اليومي كما في سجل الدرجات");
const transactionStart=js.indexOf("function commitAssessmentGradesTransaction(");
const transactionEnd=js.indexOf("\n  function generateQuestions(",transactionStart);
if(transactionStart<0||transactionEnd<=transactionStart)throw new Error("معاملة حفظ درجات الاختبار غير قابلة للاختبار");
const transactionSandbox={};
vm.runInNewContext(`${js.slice(transactionStart,transactionEnd)};globalThis.commitAssessmentGradesTransaction=commitAssessmentGradesTransaction;`,transactionSandbox);
const transactionState={grades:originalGrades,operations:[{id:"old-op"}]};
const transactionExam={...exam,gradesStatus:"PENDING",status:"DRAFT"};
const failedCommit=transactionSandbox.commitAssessmentGradesTransaction({targetState:transactionState,assessment:transactionExam,prepared:valid,persistState:()=>false,operationId:"new-op",at:"2026-12-25T00:00:00.000Z"});
if(failedCommit!==false||transactionState.grades!==originalGrades||transactionState.operations[0].id!=="old-op"||transactionExam.gradesStatus!=="PENDING"||transactionExam.status!=="DRAFT")throw new Error("فشل التخزين يجب أن يعيد سجل الدرجات وحالة الاختبار وسجل العمليات بالكامل");
const successfulCommit=transactionSandbox.commitAssessmentGradesTransaction({targetState:transactionState,assessment:transactionExam,prepared:valid,persistState:()=>true,operationId:"new-op",at:"2026-12-25T00:00:00.000Z"});
if(successfulCommit!==true||transactionState.grades!==valid.grades||transactionState.operations[0].action!=="اعتماد درجات اختبار"||transactionExam.gradesStatus!=="APPROVED")throw new Error("نجاح التخزين يجب أن يعتمد الدرجات وسجل العملية وحالة الاختبار معاً");

rejected=false;
try{prepare({assessment:exam,pupils,grades:[],scoreValues:{p1:"2.25"},formValues:{p1:"A"},subject:"علوم الرابع الابتدائي",date:"2026-12-25",makeId,makeKey});}catch(error){rejected=/درجة غير صالحة/.test(error.message);}
if(!rejected)throw new Error("يجب رفض الدرجات التي لا تطابق خطوة نصف درجة");
rejected=false;
try{prepare({assessment:exam,pupils:[pupils[0],{...pupils[1],classId:"class-1"}],grades:[],scoreValues:{p1:"2"},formValues:{p1:"A"},subject:"علوم الرابع الابتدائي",date:"2026-12-25",makeId,makeKey});}catch(error){rejected=/لا ينتمي إلى صف الاختبار/.test(error.message);}
if(!rejected)throw new Error("يجب رفض تلميذ من صف مختلف");

const generatorStart=js.indexOf("function generateQuestions(");
const generatorEnd=js.indexOf("\n\n  function renderAssessmentStudio",generatorStart);
if(generatorStart<0||generatorEnd<=generatorStart)throw new Error("مولد الأسئلة غير قابل للاختبار");
let scienceCalls=0,readingCalls=0;
const activeArabic="SUBJECT_subject_arabic_reading_g1_GRADE_1",activeScience="SUBJECT_subject_science_g4_GRADE_4";
const generatorSandbox={
 subjectMeta:key=>key===activeArabic?({active:true,subjectId:"subject_arabic_reading_g1",grade:1,subject:"اللغة العربية للصف الأول الابتدائي (القراءة الجديدة)"}):key===activeScience?({active:true,subjectId:"subject_science_g4",grade:4,subject:"علوم الرابع الابتدائي"}):({active:false,subjectId:"subject_math",grade:1,subject:"الرياضيات"}),
 curriculumSubjectOptions:()=>[{key:activeArabic,subjectId:"subject_arabic_reading_g1",grade:1},{key:activeScience,subjectId:"subject_science_g4",grade:4}],
 TOPICS:{[activeArabic]:readingTopics,[activeScience]:["دورة حياة النبات","دورة حياة الحيوان"]},
 rand:()=>()=>0.5,uid:()=> "question-id",
 readingQuestion:(topic,i)=>{readingCalls++;return {text:"سؤال قراءة",answer:"وفق الكتاب",topicIndex:i,requiresTeacherReview:true};},
 scienceQuestion:(topic,i)=>{scienceCalls++;return {text:"سؤال علوم",answer:"وفق الدرس",topicIndex:i};},
 genericSubjectQuestion:()=>({text:"عام",answer:"عام"})
};
vm.runInNewContext(`${js.slice(generatorStart,generatorEnd)};globalThis.generateQuestions=generateQuestions;`,generatorSandbox);
const generatedScience=generatorSandbox.generateQuestions(activeScience,"دورة حياة النبات",2,"متوسط",123);
if(generatedScience.length!==2||scienceCalls!==2||generatedScience.some(q=>q.subjectId!=="subject_science_g4"||q.grade!==4))throw new Error("توليد أسئلة علوم الرابع لا يستخدم مولد العلوم والصف الصحيح");
const generatedReading=generatorSandbox.generateQuestions(activeArabic,readingTopics[0],1,"متوسط",123);
if(generatedReading.length!==1||readingCalls!==1||generatedReading[0].subjectId!=="subject_arabic_reading_g1"||!generatedReading[0].requiresTeacherReview)throw new Error("توليد القراءة لا يستخدم أسئلة قراءة مناسبة أو لا يشترط مراجعة المعلم");
rejected=false;
try{generatorSandbox.generateQuestions("SUBJECT_subject_math_GRADE_1","الجمع",1,"متوسط",123);}catch(error){rejected=/مادة غير نشطة/.test(error.message);}
if(!rejected)throw new Error("يجب منع توليد الأسئلة لمادة غير نشطة");
rejected=false;
try{generatorSandbox.generateQuestions(activeScience,"موضوع خارج المنهج",1,"متوسط",123);}catch(error){rejected=/لا ينتمي/.test(error.message);}
if(!rejected)throw new Error("يجب منع اختيار موضوع خارج موضوعات المادة والصف");
for(const token of ["function commitAssessmentGradesTransaction(","commitAssessmentGradesTransaction({targetState:state,assessment:a,prepared,persistState:persist","state.assessments=[item,...previousAssessments]","if(!persist()){state.assessments=previousAssessments;state.questionBank=previousBank;state.operations=previousOperations;return;}",'a.reviewStatus="APPROVED"'])if(!js.includes(token))throw new Error("حفظ الاختبارات والمراجعة والدرجات يجب أن يكون ذرياً مع التراجع عند فشل التخزين: "+token);
console.log("✓ assessment grade transaction and rollback behavior passed");
console.log("✓ active curriculum question generation passed");

console.log("✓ grade-one Arabic reading aid templates passed");
console.log("✓ assessment/aids/poster studio static contract passed");
