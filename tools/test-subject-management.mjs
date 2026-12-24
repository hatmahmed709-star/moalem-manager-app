import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source=fs.readFileSync(new URL("../subject-management.js",import.meta.url),"utf8");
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
console.log("نجحت اختبارات إدارة المواد: أرشيف المنهج، إسنادات الصفوف، تعارض توزيع الحصص، تعارض الواجبات، الأسماء المكررة، ومنع الحذف المرتبط.");
