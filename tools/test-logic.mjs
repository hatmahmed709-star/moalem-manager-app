import fs from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const indexHTML=fs.readFileSync(path.join(root,"index.html"),"utf8");
const applicationJS=fs.readFileSync(path.join(root,"app.js"),"utf8");
const androidMainActivity=fs.readFileSync(path.join(root,"android/app/src/main/java/com/alkadisiya/moalem/MainActivity.java"),"utf8");
const smartToolsJS=fs.readFileSync(path.join(root,"smart-tools.js"),"utf8");
const assessmentStudioJS=fs.readFileSync(path.join(root,"assessment-print-studio.js"),"utf8");
const numeralJS=fs.readFileSync(path.join(root,"numerals.js"),"utf8");
for(const [file,source] of [["app.js",applicationJS],["smart-tools.js",smartToolsJS],["assessment-print-studio.js",assessmentStudioJS],["numerals.js",numeralJS],["index.html",indexHTML]]){
  if(/<[^>]+\son[a-z]+\s*=/i.test(source))throw new Error(`معالج HTML inline غير مسموح في ${file}`);
  const definitions=[...source.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map(match=>match[1]);
  if(new Set(definitions).size!==definitions.length)throw new Error(`تعريف دالة مكرر في ${file}`);
}
const navigationRoutes=[...indexHTML.matchAll(/class="nav-item[^\"]*"[^>]*data-route="([^"]+)"|data-route="([^"]+)"[^>]*class="nav-item/g)].map(match=>match[1]||match[2]);
const expectedNavigation=["home","classes","gradebook","materials","timetable"];
if(JSON.stringify(navigationRoutes)!==JSON.stringify(expectedNavigation))throw new Error(`التبويبات الرئيسية: ${navigationRoutes.join("، ")}`);
if(indexHTML.includes('data-route="attendance"')||indexHTML.includes('data-route="homework"')||indexHTML.includes('data-route="behavior"'))throw new Error("قسم متابعة ظاهر في التنقل الرئيسي");
if(!applicationJS.includes('id="teacher-releases"')||!applicationJS.includes('assessment:"نصف السنة"')||!applicationJS.includes('assessment:"نهاية السنة"'))throw new Error("روابط الجدول أو الامتحانات النهائية");
if(!indexHTML.includes("Content-Security-Policy")||/<[^>]+\sonclick\s*=/.test(applicationJS)||applicationJS.includes("Android?.readSecret"))throw new Error("سياسة CSP أو إزالة جسر قراءة الأسرار");
if(!androidMainActivity.includes("setAllowFileAccessFromFileURLs(false)")||!androidMainActivity.includes("setAllowUniversalAccessFromFileURLs(false)")||!androidMainActivity.includes("setAllowFileAccess(true)"))throw new Error("تقييد وصول file URL مع الحفاظ على مخزن البيانات القديم");
if(!androidMainActivity.includes('if (!"gemini_api_key".equals(name)) return;'))throw new Error("تقييد حذف المفتاح القديم في جسر Android");
if(!applicationJS.includes("released.map(escapeHTML)")||!applicationJS.includes("escapeHTML(focusLabel)")||!applicationJS.includes("function classLabel(c)")||!applicationJS.includes("GRADES.includes(c.grade)"))throw new Error("تعقيم أسماء المعلمين وعناوين الصفوف");
if(!applicationJS.includes("function validateBackupState"))throw new Error("التحقق من النسخ الاحتياطية");
if(!indexHTML.includes('class="teacher-name-banner"')||!applicationJS.includes('id="home-start-daily"')||!applicationJS.includes('id="class-primary-subject"'))throw new Error("واجهة الاسم أو التفقد أو المادة المثبتة");
if(!applicationJS.includes("function renderDailyPreflight")||!applicationJS.includes("data-notebook-task")||!applicationJS.includes("data-activity-task")||!applicationJS.includes("data-level-filter"))throw new Error("واجهة أسئلة التفقد وفصل الواجبات وتوزيع المستويات");
if(!applicationJS.includes('id="quota-target"')||!applicationJS.includes('id="add-quota-row"')||!applicationJS.includes('class="quota-teacher"'))throw new Error("واجهة مواد وحصص الصف الجديدة");
if(!applicationJS.includes('data-go="subjectsPeriods"')||!applicationJS.includes('data-go="scheduleGenerator"')||!applicationJS.includes('data-school-settings-tab="schedule"'))throw new Error("تبويبات المواد أو التوليد أو دوام المدرسة");
if(!applicationJS.includes('id="generate-full-schedule"')||!applicationJS.includes('id="print-full-schedule"')||!applicationJS.includes('full-schedule-table'))throw new Error("توليد الجدول الكامل أو طباعته");
if(!smartToolsJS.includes('function renderMaterials()')||!smartToolsJS.includes('id="upload-curriculum"')||!smartToolsJS.includes('id="smart-tool-form"'))throw new Error("تبويب المواد أو إدارة PDF أو نظام التدريس الموحد");
if(!applicationJS.includes('id="copy-quota-to-all"')||applicationJS.includes('CURRICULUM_BOOK_CATALOG')||!applicationJS.includes('function curriculumSubjectMeta')||!applicationJS.includes('startInterventionFeedback'))throw new Error("إزالة كتالوج الكتب الثابت والإبقاء على اختيار المواد");
if(!smartToolsJS.includes('function renderPdfReader()')||!smartToolsJS.includes('function renderSmartTools()')||!smartToolsJS.includes('function renderAIPlanner()')||!applicationJS.includes('key:"plan"'))throw new Error("قارئ PDF أو نظام التدريس الموحد");
if(!smartToolsJS.includes('اختر المادة والصف')||!applicationJS.includes('new URL("./vendor/pdf.mjs"'))throw new Error("اختيار المادة أو مسار قارئ PDF المحلي");
if(!applicationJS.includes('class="optional-student-fields"')||!applicationJS.includes('function openAIProviderSettings()'))throw new Error("المعلومات الاختيارية أو إعداد Gemini");
if(applicationJS.includes('النصاب الأسبوعي'))throw new Error("إضافة المعلم ما زالت تطلب النصاب");
const classList={toggle:()=>{},add:()=>{},remove:()=>{}};
const context={console,structuredClone,Intl,Date,Math,JSON,Number,String,Array,Object,Map,Set,Uint8Array,TextEncoder,TextDecoder,crypto:webcrypto,btoa:value=>Buffer.from(value,"binary").toString("base64"),atob:value=>Buffer.from(value,"base64").toString("binary"),localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},document:{body:{classList,dataset:{}},documentElement:{style:{setProperty:()=>{}}},addEventListener:()=>{},getElementById:()=>null,querySelector:()=>null},window:{},navigator:{},location:{protocol:"http:"},setTimeout,clearTimeout};
vm.createContext(context);vm.runInContext(`${applicationJS}\n${smartToolsJS}`,context);

const result=vm.runInContext(`(()=>{
  if(classLabel({grade:"<img src=x onerror=alert(1)>"})!=="صف غير معروف")throw new Error("رفض اسم صف غير موثوق");
  if(CURRICULUM_SUBJECTS.length!==GRADES.length*SUBJECTS.length||!CURRICULUM_SUBJECTS.some(item=>item.key==="MATHEMATICS_GRADE_1")||!CURRICULUM_SUBJECTS.some(item=>item.subject==="القراءة"&&item.grade===6))throw new Error("قائمة اختيار المادة والصف الديناميكية");
  const morning=buildPeriodTimes("صباحي"),evening=buildPeriodTimes("مسائي");
  if(morning[0].start!=="8:00 ص"||morning[5].end!=="12:30 م")throw new Error("توقيت الصباحي");
  if(evening[0].start!=="1:00 م"||evening[5].end!=="5:25 م")throw new Error("توقيت المسائي");
  if(schoolShiftForDay(0)!=="مسائي"||schoolShiftForDay(2)!=="صباحي")throw new Error("نظام الدوام الأصلي");
  state.schedule={"مسائي|phase-class|0|1|slot":{subject:"اللغة العربية"}};applySchedulePhase(true);
  if(schoolShiftForDay(0)!=="صباحي"||schoolShiftForDay(2)!=="مسائي")throw new Error("نظام ما بعد نصف السنة");
  if(!state.schedule["صباحي|phase-class|0|1|slot"])throw new Error("نقل الجدول عند عكس الدوام");
  applySchedulePhase(false);
  state.classes=[{id:"c1",grade:"الأول",section:"أ",shift:"صباحي",primarySubject:"العلوم"}];
  if(defaultSubjectForClass("c1")!=="العلوم")throw new Error("تثبيت مادة الصف");
  state.classes[0].primarySubject="الرياضيات";
  state.teachers=[{id:"t1",name:"معلم",monitorDays:[1]}];
  const subjectConfig=validateClassSubjectConfiguration([
    {subject:"الرياضيات",teacherId:"t1",weeklyCount:6},
    {subject:"اللغة العربية",teacherId:"t1",weeklyCount:9},
    {subject:"العلوم",teacherId:"t1",weeklyCount:4},
    {subject:"التربية الإسلامية",teacherId:"t1",weeklyCount:5},
    {subject:"اللغة الإنجليزية",teacherId:"t1",weeklyCount:6}
  ],30,30,state.teachers);
  if(subjectConfig.error||subjectConfig.total!==30||subjectConfig.rows.length!==5)throw new Error("حفظ مواد وحصص الصف");
  if(!validateClassSubjectConfiguration([...subjectConfig.rows,{subject:"الرياضيات",teacherId:"t1",weeklyCount:0}],30,30,state.teachers).error)throw new Error("منع تكرار المادة");
  if(!validateClassSubjectConfiguration(subjectConfig.rows,29,30,state.teachers).error)throw new Error("مطابقة مجموع الحصص");
  state.classes[0].subjectAssignments=subjectConfig.rows;
  if(classSubjectAssignments(state.classes[0])[0].teacherId!=="t1"||!classSubjectOptions(state.classes[0]).includes("اللغة العربية"))throw new Error("ربط المادة بالمعلم");
  state.classes=[];ensurePrimaryClasses();
  if(state.classes.length!==6||state.classes.some(cls=>cls.subjectAssignments.length!==10))throw new Error("التعبئة التلقائية للمواد العشر في الصفوف الستة");
  state.classes=[{id:"c1",grade:"الأول",weeklyTarget:30,subjectAssignments:subjectConfig.rows,subjectQuotas:Object.fromEntries(subjectConfig.activeRows.map(row=>[row.subject,row.weeklyCount]))}];
  state.releases=[{teacherId:"t1",days:[2],shift:"اليوم كاملاً"}];
  state.schedule={"صباحي|c1|0|1|slot":{teacherId:"t1",subject:"الرياضيات"}};
  if(teacherScheduleSummary("t1").count!==1||teacherScheduleSummary("t1").subjects!=="الرياضيات")throw new Error("احتساب حصص المعلم من الجدول");
  if(!validateScheduleAssignment({key:"صباحي|c1|0|1|other",shift:"صباحي",classId:"c1",day:0,period:1,subject:"العلوم",teacherId:"t1"}).hard)throw new Error("تعارض المعلم");
  if(!validateScheduleAssignment({key:"صباحي|c1|2|2|slot",shift:"صباحي",classId:"c1",day:2,period:2,subject:"الرياضيات",teacherId:"t1"}).hard)throw new Error("التفريغ");
  state.grades=[{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-01",score:8},{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-02",score:10}];
  if(summaryForStudent("s1","الرياضيات","2026-09").monthly!==9)throw new Error("متوسط الدرجات");
  state.grades=[{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-01",score:4},{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-02",score:6},{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-06",score:8},{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-07",score:10}];
  const automatic=summaryForStudent("s1","الرياضيات","2026-09");
  if(automatic.weekly!==9||automatic.monthly!==7||automatic.weeklyCount!==2)throw new Error("التجميع الأسبوعي والشهري التلقائي حسب الأسابيع");
  if(gradeLabel(0)!=="ضعيف"||gradeLabel(4)!=="ضعيف"||gradeLabel(5)!=="متوسط"||gradeLabel(6)!=="جيد"||gradeLabel(7)!=="جيد"||gradeLabel(8)!=="جيد جداً"||gradeLabel(9)!=="ممتاز"||gradeLabel(10)!=="ممتاز")throw new Error("حدود مستويات التقييم المعتمدة");
  if(numberToArabicWords(7.5)!=="سبع درجات ونصف")throw new Error("تحويل نصف الدرجة إلى كلمات");
  if(!validateBackupState({settings:{},students:[],grades:[]})||validateBackupState({settings:{},students:[],grades:{}})||validateBackupState({settings:{},students:[{id:"s1"}]}))throw new Error("التحقق البنيوي من النسخة الاحتياطية");
  state.trash=[];moveRecordToTrash("plans",{id:"p-test",title:"خطة اختبار"},"خطة دراسية: خطة اختبار");if(state.trash.length!==1||state.trash[0].kind!=="record"||state.trash[0].collection!=="plans")throw new Error("نقل السجلات المحذوفة إلى السلة العامة");
  if(average([8,10,""])!==9||average([8,10,null])!==9||average([null])!==null)throw new Error("استبعاد الدرجات الفارغة من المتوسط");
  if(DEFAULT_STATE.security.configured!==false||DEFAULT_STATE.security.username!==""||DEFAULT_STATE.security.passwordHash!=="")throw new Error("عدم تضمين بيانات دخول المدير في الحالة الافتراضية");
  if(escapeHTML('<img src=x onerror=alert(1)>')!=="&lt;img src=x onerror=alert(1)&gt;")throw new Error("تعقيم نصوص المستخدم");
  if(!safeImageDataUrl("data:image/png;base64,AAAA")||safeImageDataUrl('javascript:alert(1)')||safeImageDataUrl('data:image/svg+xml;base64,PHN2Zz4='))throw new Error("التحقق من مصدر صورة الخطة");
  const bulkAttendance={a:{status:"إجازة"},b:{status:"استئذان"},c:{status:"غائب"},d:{status:"غير مسجل"}};
  markUnrecordedPresent(bulkAttendance,[{id:"a"},{id:"b"},{id:"c"},{id:"d"},{id:"e"}],"2026-12-02T08:00:00.000Z");
  if(bulkAttendance.a.status!=="إجازة"||bulkAttendance.b.status!=="استئذان"||bulkAttendance.c.status!=="غائب"||bulkAttendance.d.status!=="حاضر"||bulkAttendance.e.status!=="حاضر")throw new Error("حضور الكل يحافظ على الحالات الخاصة");
  state.homework={"2026-09-01|c1|الرياضيات":{s1:{notebook:true,workbook:true}},"2026-09-02|c1|الرياضيات":{s1:{notebook:true,workbook:false}}};
  if(homeworkRates("s1","c1","الرياضيات","2026-09-02").month!==75)throw new Error("نسبة الواجب");
  state.homework["2026-09-03|c1|الرياضيات"]={s1:{notebook:false,workbook:false,status:"غائب"}};
  state.homework["2026-09-04|c1|الرياضيات"]={s1:{notebook:false,workbook:false,status:"لا يوجد واجب"}};
  if(homeworkRates("s1","c1","الرياضيات","2026-09-04").month!==75)throw new Error("استبعاد الغياب وعدم وجود واجب من مقام النسبة");
  const imported=parseStudentImport("الاسم,الهاتف,ولي الأمر,الميلاد\\nحسن علي كريم,07800000000,علي كريم,2020-01-01","c1");
  if(imported.length!==1||!imported[0].valid||imported[0].fullName!=="حسن علي كريم")throw new Error("استيراد التلاميذ");
  if(splitDelimitedLine('"حسن علي كريم","0780,000"',",")[1]!=="0780,000")throw new Error("CSV مقتبس");
  if(normalizeImportedDate("43831")!=="2020-01-01")throw new Error("تاريخ Excel");
  const registerMonths=schoolYearMonthRows("2027-02");
  if(registerMonths[0].key!=="2026-09"||registerMonths.at(-1).key!=="2027-05")throw new Error("أشهر سجل الصف الأول");
  const chunks=chunkEducationalText("أ".repeat(2200),1000,100);if(chunks.length<2||chunks.some(chunk=>chunk.length>1000))throw new Error("تقطيع نص PDF");
  if(curriculumIndexStatus(5,5)!=="LOCAL_INDEXED"||curriculumIndexStatus(5,2)!=="NEEDS_OCR"||curriculumIndexStatus(1,0)!=="NEEDS_OCR")throw new Error("تمييز PDF النصي عن الصفحات المصورة التي تحتاج OCR");
  const localPlan=buildOfflineTeachingPlan({subjectEnum:"SCIENCE_GRADE_3",gradeLevel:3,conceptTitle:"دورة حياة النبات",date:"2026-09-10"});
  if(localPlan.generated_methods_json.pedagogical_methods.length!==10||!localPlan.generated_methods_json.five_e_science_plan?.engage||!localPlan.differentiated_tracks_json?.weak_intervention)throw new Error("الخطة المحلية والخماسية");
  state.students=[{id:"s1",classId:"c1",fullName:"حسن علي كريم",phone:"07800000000",guardianName:"علي كريم",birthDate:"2020-01-01",studentNumber:"1",repeated:false,livesWithParents:"نعم",orphan:"غير يتيم",notes:""}];
  state.behavior=[];
  const primaryReport=primaryGradeRegister(state.students[0],"الرياضيات","2027-02",1);
  if(!primaryReport.includes("سجل الدرجات للصفوف الأولية")||!primaryReport.includes("رقم الصفحة")||!primaryReport.includes("حسن علي كريم"))throw new Error("نموذج طباعة الصف الأول");
  state.settings.periodsPerDay=6;
  const scheduleSubjects=["اللغة العربية","الرياضيات","العلوم","التربية الإسلامية","اللغة الإنجليزية"],scheduleCounts=[9,6,5,5,5];
  state.classes=GRADES.map((grade,classIndex)=>{const subjectAssignments=scheduleSubjects.map((subject,subjectIndex)=>({id:"asg"+(classIndex+1)+"_"+(subjectIndex+1),subject,teacherId:"tg"+(((classIndex*5+subjectIndex)%10)+1),weeklyCount:scheduleCounts[subjectIndex]}));return{id:"cg"+(classIndex+1),grade,weeklyTarget:30,subjectAssignments,subjectQuotas:Object.fromEntries(subjectAssignments.map(row=>[row.subject,row.weeklyCount]))};});
  state.teachers=Array.from({length:10},(_,index)=>({id:"tg"+(index+1),name:"معلم "+(index+1),monitorDays:index===1?[1]:[]}));
  state.releases=[{teacherId:"tg3",days:[0],shift:"اليوم كاملاً"}];state.monitorSchedule={1:["tg2"]};state.schedule={};
  const readiness=wholeScheduleReadiness();if(!readiness.ready||readiness.totalLessons!==180)throw new Error("جاهزية توليد الجدول الكامل");
  const generated=buildWholeSchoolSchedule(90);if(!generated.schedule||generated.unresolved.length||Object.keys(generated.schedule).length!==180)throw new Error("توليد الجدول الكامل");
  const releasedKeys=Object.entries(generated.schedule).filter(([,item])=>item.teacherId==="tg3").map(([key])=>key);if(releasedKeys.some(key=>Number(key.split("|")[2])===0))throw new Error("مراعاة تفريغ المعلم في التوليد");
  state.schedule=generated.schedule;const printable=fullSchedulePrintMarkup();if(!printable.includes('colspan="2"')||!printable.includes("جدول يوم الأحد")||!printable.includes("المادة")||!printable.includes("المعلم")||!printable.includes("السادسة"))throw new Error("نموذج طباعة الجدول الكامل");
  return {morningEnd:morning[5].end,eveningEnd:evening[5].end,grade:9,homework:75,imported:imported.length};
})()`,context);

context.salt=webcrypto.getRandomValues(new Uint8Array(16));context.iv=webcrypto.getRandomValues(new Uint8Array(12));
const key=await vm.runInContext(`backupKey("strong-pass",salt)`,context);
const raw=new TextEncoder().encode('{"students":[]}');const encrypted=await webcrypto.subtle.encrypt({name:"AES-GCM",iv:context.iv},key,raw);const decrypted=await webcrypto.subtle.decrypt({name:"AES-GCM",iv:context.iv},key,encrypted);
if(new TextDecoder().decode(decrypted)!=='{"students":[]}')throw new Error("تشفير النسخة الاحتياطية");
const accountRecord=await vm.runInContext(`createSecretRecord("test-password",1000)`,context);
context.accountRecord=accountRecord;
if(!await vm.runInContext(`verifySecret("test-password",accountRecord.hash,accountRecord.salt,accountRecord.iterations)`,context))throw new Error("حماية كلمة المرور");
if(await vm.runInContext(`verifySecret("wrong-password",accountRecord.hash,accountRecord.salt,accountRecord.iterations)`,context))throw new Error("رفض كلمة المرور الخاطئة");

let corruptWrites=0;
const corruptContext={...context,localStorage:{getItem:()=>"not-json{",setItem:()=>{corruptWrites++;}},sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}}};
vm.createContext(corruptContext);vm.runInContext(applicationJS,corruptContext);
if(!vm.runInContext("storageRecoveryRequired",corruptContext))throw new Error("اكتشاف فساد ملف البيانات");
vm.runInContext("persist()",corruptContext);
if(corruptWrites!==0)throw new Error("منع الكتابة فوق البيانات المعطوبة");

const quotaContext={...context,localStorage:{getItem:()=>null,setItem:()=>{const error=new Error("QuotaExceededError");error.name="QuotaExceededError";throw error;}},sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}}};
vm.createContext(quotaContext);vm.runInContext(applicationJS,quotaContext);
const quotaResult=vm.runInContext("persist()",quotaContext);
if(quotaResult!==false||!vm.runInContext("storageSaveFailed",quotaContext))throw new Error("التعامل مع امتلاء مساحة التخزين");

console.log("تم اجتياز اختبارات المنطق والتشفير وحماية البيانات",result);
