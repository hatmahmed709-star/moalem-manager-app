import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source=fs.readFileSync(new URL("../subject-management.js",import.meta.url),"utf8");
const appSource=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
const subject={id:"subject-1",name:"العلوم",aliases:[],active:true,gradeIds:[4]};
const context={
  state:{
    subjects:[subject],
    classes:[],
    schedule:{},
    savedFullSchedule:{schedule:{}},
    scheduleHistory:[],
    grades:[],
    curriculumDocuments:[],
    curriculumArchive:[{subjectId:"subject-1",subjectName:"العلوم"}],
    aiPlans:[],plans:[],questionBank:[],assessments:[],educationalAids:[],
    homework:{},announcements:[]
  },
  GRADES:["الأول","الثاني","الثالث","الرابع","الخامس","السادس"],
  CURRICULUM_SUBJECTS:[]
};
vm.createContext(context);
vm.runInContext(source,context,{filename:"subject-management.js"});

assert.equal(context.subjectReferenceCount(subject),1,"يجب احتساب سجلات أرشيف المنهج ضمن الارتباطات التي تمنع الحذف");
context.state.curriculumArchive=[{subjectEnum:"SCIENCE_GRADE_4",gradeLevel:4}];
context.CURRICULUM_SUBJECTS=[{key:"SCIENCE_GRADE_4",subject:"العلوم",grade:4,gradeName:"الرابع",icon:"🧪"},{key:"SCIENCE_GRADE_3",subject:"العلوم",grade:3,gradeName:"الثالث",icon:"🔬"}];
assert.equal(context.subjectReferenceCount(subject),1,"يجب احتساب ارتباط أرشيف الكتاب عبر مفتاح المنهج القديم حتى عند غياب الاسم والمعرف");
context.state.curriculumArchive=[{subjectEnum:"SCIENCE_GRADE_3",gradeLevel:3}];
assert.equal(context.subjectReferenceCount(subject),0,"يجب عدم احتساب كتاب العلوم للصف الثالث ارتباطاً بمادة الصف الرابع");
context.state.curriculumArchive=[{subjectName:"العلوم",gradeLevel:3}];
assert.equal(context.subjectReferenceCount(subject),0,"يجب أن يمنع الصف المخزن وحده الخلط بين سجل العلوم الثالث والرابع");
context.state.curriculumArchive=[];

context.state.curriculumArchive=[];
context.state.classes=[{subjectAssignments:[{subjectId:"subject-1",subject:"العلوم"}],subjectQuotas:{}}];
assert.equal(context.subjectReferenceCount(subject),1,"يجب احتساب إسنادات المادة إلى الصفوف");

context.state.classes=[{subjectAssignments:[],subjectQuotas:{"العلوم":4,"علوم جديدة":2}}];
assert.equal(context.subjectRenameConflict(subject,"علوم جديدة").length>0,true,"يجب منع إعادة التسمية عند وجود توزيع حصص بالاسم الجديد");
context.state.classes=[];
context.state.homework={"2026|class-1|العلوم":{done:true},"2026|class-1|علوم جديدة":{done:false}};
assert.match(context.subjectRenameConflict(subject,"علوم جديدة"),/سجل واجب محفوظ/,"يجب منع الكتابة فوق سجل واجب موجود");
context.state.homework={};
context.state.subjects.push({id:"subject-2",name:"علوم جديدة",aliases:[]});
assert.match(context.subjectRenameConflict(subject,"علوم جديدة"),/سجل مادة آخر/,"يجب منع تكرار الاسم أو أحد الأسماء السابقة");
context.state.subjects=[subject];
assert.equal(context.subjectRenameConflict(subject,"العلوم"),"","السماح بالاسم الحالي دون اعتبار ذلك تعارضاً");

assert.match(source,/const refs=subjectReferenceCount\(item\),nextActive=!item\.active/,"يجب إظهار عدد الارتباطات وطلب التأكيد قبل الإيقاف أو الاستعادة");
assert.match(source,/if\(refs\)\{toast\(/,"يجب منع حذف أي مادة مرتبطة بسجلات");
assert.match(source,/id="subject-search"/,"يجب توفير بحث محلي في سجل المواد");
assert.match(source,/card\.textContent\.toLocaleLowerCase\("ar"\)\.includes\(query\)/,"يجب أن يرشح البحث بطاقات المواد دون اتصال");

const migrationContext={
  state:{
    subjects:[
      {id:"subject_arabic_reading_g1",name:"اللغة العربية (القراءة الجديدة)",gradeIds:[1],active:false,aliases:[]},
      {id:"subject_science",name:"العلوم",gradeIds:[3,4],active:false,aliases:[]},
      {id:"subject_math_g1",name:"الرياضيات",gradeIds:[1],active:true,aliases:[]},
      {id:"subject_islamic",name:"التربية الإسلامية",gradeIds:[2],active:true,aliases:[]}
    ],
    subjectsInitialized:true,userManagedSubjectsVersion:1,classes:[],schedule:{},savedFullSchedule:null,
    scheduleHistory:[],grades:[],homework:{},curriculumDocuments:[],curriculumArchive:[],
    aiPlans:[],plans:[],questionBank:[],assessments:[],educationalAids:[],announcements:[]
  },
  GRADES:["الأول","الثاني","الثالث","الرابع","الخامس","السادس"],
  CURRICULUM_SUBJECTS:[
    {key:"ARABIC_READING_GRADE_1",subject:"اللغة العربية (القراءة الجديدة)",grade:1,gradeName:"الأول",icon:"📖"},
    {key:"SCIENCE_GRADE_3",subject:"العلوم",grade:3,gradeName:"الثالث",icon:"🔬"},
    {key:"SCIENCE_GRADE_4",subject:"العلوم",grade:4,gradeName:"الرابع",icon:"🧪"}
  ],
  uid:(prefix)=>prefix+"_test",
  persist:()=>true
};
vm.createContext(migrationContext);
vm.runInContext(source,migrationContext,{filename:"subject-management-migration.js"});
migrationContext.ensureSubjectRegistry();
const activeNames=migrationContext.state.subjects.filter(item=>item.active!==false).map(item=>item.name).sort();
assert.equal(JSON.stringify(activeNames),JSON.stringify(["اللغة العربية للصف الأول الابتدائي (القراءة الجديدة)","علوم الرابع الابتدائي"].sort()),"يجب أن يقتصر سجل المواد الافتراضي النشط على مادتي المعلم المعتمدتين");
assert.equal(migrationContext.state.subjects.find(item=>item.id==="subject_arabic_reading_g1").active,true,"يجب استعادة مادة القراءة الجديدة دون تغيير معرفها");
assert.equal(migrationContext.state.subjects.find(item=>item.id==="subject_arabic_reading_g1").aliases.includes("اللغة العربية (القراءة الجديدة)"),true,"يجب حفظ الاسم التاريخي كاسم بديل");
assert.equal(migrationContext.state.subjects.find(item=>item.id==="subject_science").active,false,"يجب أرشفة سجل العلوم القديم");
assert.equal(JSON.stringify(migrationContext.state.subjects.find(item=>item.id==="subject_science").gradeIds),JSON.stringify([3]),"يجب فصل الصف الرابع عن سجل العلوم التاريخي دون حذف ارتباط الصف الثالث");
assert.equal(migrationContext.subjectMetaFromKey("SCIENCE_GRADE_4").subject,"علوم الرابع الابتدائي","يجب ربط مفتاح كتاب العلوم الرابع بالمادة الجديدة الصحيحة");
assert.equal(migrationContext.subjectMetaFromKey("SCIENCE_GRADE_4").active,true,"يجب تفعيل مرجع العلوم للصف الرابع");
assert.equal(migrationContext.subjectMetaFromKey("SCIENCE_GRADE_3").active,false,"يجب إبقاء مرجع العلوم الثالث التاريخي غير نشط");
migrationContext.state.curriculumArchive=[
  {id:"legacy-science-3",subjectEnum:"SCIENCE_GRADE_3",gradeLevel:3},
  {id:"current-science-4",subjectEnum:"SCIENCE_GRADE_4",gradeLevel:4}
];
migrationContext.ensureSubjectRegistry();
assert.equal(migrationContext.state.curriculumArchive.find(row=>row.id==="legacy-science-3").subjectId,"subject_science","يجب إبقاء مرجع كتاب الصف الثالث مرتبطاً بسجله التاريخي");
assert.equal(migrationContext.state.curriculumArchive.find(row=>row.id==="current-science-4").subjectId,"subject_science_g4","يجب ربط كتاب الصف الرابع بالمادة النشطة الصحيحة");

const countBefore=migrationContext.state.subjects.length;
migrationContext.ensureSubjectRegistry();
assert.equal(migrationContext.state.subjects.length,countBefore,"يجب أن تكون ترقية سجل المواد آمنة عند تكرار تشغيلها");
migrationContext.state={
  subjects:[],subjectsInitialized:false,userManagedSubjectsVersion:0,classes:[],schedule:{},savedFullSchedule:null,
  scheduleHistory:[],grades:[],homework:{},curriculumDocuments:[],curriculumArchive:[],
  aiPlans:[],plans:[],questionBank:[],assessments:[],educationalAids:[],announcements:[]
};
migrationContext.ensureSubjectRegistry();
assert.equal(JSON.stringify(migrationContext.state.subjects.filter(item=>item.active!==false).map(item=>item.name).sort()),JSON.stringify(["اللغة العربية للصف الأول الابتدائي (القراءة الجديدة)","علوم الرابع الابتدائي"].sort()),"يجب إعداد المادتين المعتمدتين تلقائياً للحساب الجديد");


assert.match(source,/subject\.shortName=normalizeSubjectName\(subject\.shortName\|\|""\)/,"يجب ترحيل الاسم المختصر افتراضياً دون فقد البيانات");
assert.match(source,/subject\.description=String\(subject\.description\|\|""\)\.trim\(\)/,"يجب توفير وصف آمن للمادة");
assert.match(source,/subject\.colorToken=String\(subject\.colorToken\|\|"subject-default"\)/,"يجب استخدام رمز لون متوافق مع السمات بدلاً من لون ثابت");
assert.match(source,/subject\.sortOrder=Number\.isFinite\(Number\(subject\.sortOrder\)\)/,"يجب دعم ترتيب مستقل للمواد");
assert.match(source,/name="shortName"/,"يجب إتاحة الاسم المختصر في محرر المادة");
assert.match(source,/name="description"/,"يجب إتاحة وصف المادة في محررها");
assert.match(source,/sort\(\(a,b\)=>\(Number\(a\.sortOrder\)\|\|0\)-\(Number\(b\.sortOrder\)\|\|0\)/,"يجب ترتيب المواد حسب ترتيبها المخصص");

assert.ok(source.includes("function renderSubjectDetails()"),"يجب توفير ملف مستقل لتفاصيل المادة");
assert.ok(source.includes("data-subject-book-open"),"يجب إظهار الكتب المرتبطة بالمادة وفتحها");
assert.ok(source.includes("data-subject-plan-open"),"يجب إظهار التحاضير المرتبطة بالمادة");
assert.ok(appSource.includes("subjectDetails:renderSubjectDetails"),"يجب تسجيل صفحة تفاصيل المادة في مسارات التطبيق");
assert.ok(appSource.includes("data-subject-open"),"يجب توفير مدخل لملف المادة من سجل الإدارة");
assert.ok(source.includes("function openSubjectDeleteConfirmation(item)"),"يجب عرض نافذة تأكيد مخصصة قبل الحذف النهائي");
assert.ok(source.includes('const words=["قلم","كتاب","دفتر","مسطرة","سبورة","مدرسة","ممحاة","حقيبة"]'),"يجب توليد كلمة تأكيد عشوائية");
assert.ok(source.includes("Math.floor(100+Math.random()*900)"),"يجب إلحاق أرقام عشوائية بكلمة التأكيد");
assert.ok(source.includes("confirmButton.disabled=input.value.trim()!==token"),"يجب تعطيل زر الحذف حتى مطابقة الرمز بدقة");
assert.ok(source.includes("openSubjectDeleteConfirmation(item)"),"يجب أن يستخدم زر حذف المادة نافذة الرمز العشوائي");
assert.ok(source.includes("subjectReferenceCount(current)"),"يجب إعادة فحص الارتباطات قبل الحذف النهائي");

console.log("نجحت اختبارات إدارة المواد: أرشيف المنهج، إسنادات الصفوف، تعارض توزيع الحصص، تعارض الواجبات، الأسماء المكررة، ومنع الحذف المرتبط.");
