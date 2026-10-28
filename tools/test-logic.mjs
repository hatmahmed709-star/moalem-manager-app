import fs from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const indexHTML=fs.readFileSync(path.join(root,"index.html"),"utf8");
const applicationJS=fs.readFileSync(path.join(root,"app.js"),"utf8");
const stylesCSS=fs.readFileSync(path.join(root,"styles.css"),"utf8");
const smartToolsJS=fs.readFileSync(path.join(root,"smart-tools.js"),"utf8");
const navigationRoutes=[...indexHTML.matchAll(/class="nav-item[^\"]*"[^>]*data-route="([^"]+)"|data-route="([^"]+)"[^>]*class="nav-item/g)].map(match=>match[1]||match[2]);
if(/passwordHash:\s*"[a-f0-9]{64}"/i.test(applicationJS))throw new Error("توجد بصمة كلمة مرور افتراضية ثابتة داخل التطبيق");
if(!applicationJS.includes("configured: false")||!applicationJS.includes("showMandatoryPasswordChange")||!applicationJS.includes("saveEncryptedDocument")||!applicationJS.includes("bindSessionGuard"))throw new Error("حماية الحساب أو التخزين المشفر أو مهلة الجلسة غير مكتملة");
if(!applicationJS.includes("requestBiometricUnlock")||!applicationJS.includes("screenProtectionEnabled"))throw new Error("البصمة أو حماية الشاشة غير موصولة");
if(!applicationJS.includes("const concurrentLessons=")||!applicationJS.includes("homeSubjectGrades")||!applicationJS.includes("period-time-large"))throw new Error("موجز الحصص المتزامنة أو تخصيص مواد الصفحة الرئيسية غير مكتمل");
if(!applicationJS.includes("optimizeBrandImage")||!applicationJS.includes("brandImageData")||!stylesCSS.includes("--brand-image"))throw new Error("رفع صورة الهوية أو استعمالها في الترويسة والخلفية غير مكتمل");
if(!applicationJS.includes("applyAppearance")||!applicationJS.includes('id="theme-defaults"')||!applicationJS.includes("themeIntensity"))throw new Error("معاينة الثيم أو قوة اللون أو الاستعادة الافتراضية غير مكتملة");
if(applicationJS.includes("openLegacySchoolInfoSettings"))throw new Error("توجد نسخة مكررة قديمة من إعدادات المدرسة");
if(!applicationJS.includes("student-mobile-list")||!applicationJS.includes("data-birth-suggestion")||!applicationJS.includes("classSortPreferences"))throw new Error("قائمة التلاميذ للهاتف أو اقتراح المواليد أو حفظ الترتيب غير مكتمل");
if(!applicationJS.includes("normalizeStudentNameKey")||!applicationJS.includes("normalizeGuardianPhone")||!applicationJS.includes('data-profile-student'))throw new Error("تطبيع بيانات التلميذ أو فتح ملفه بالاسم غير مكتمل");
if(!applicationJS.includes('id="daily-setup-form"')||!applicationJS.includes('question("hasPreparation"')||!applicationJS.includes('question("hasActivityBook"'))throw new Error("أسئلة ما قبل التفقد غير مكتملة");
if(!applicationJS.includes("Array.from({length:11}")||!applicationJS.includes('class="attendance-actions daily-attendance-top"')||!applicationJS.includes('id="open-current-student"'))throw new Error("تقييم 0–10 أو أزرار الحضور العلوية أو ملف التلميذ غير مكتمل");
if(!applicationJS.includes("قائمة الغياب وعدم الحضور")||!applicationJS.includes("data-summary-profile")||!stylesCSS.includes(".absence-name-list"))throw new Error("قائمة الغياب أو فتح ملف الغائب غير مكتمل");

const expectedNavigation=["home","classes","gradebook","materials","timetable"];
if(JSON.stringify(navigationRoutes)!==JSON.stringify(expectedNavigation))throw new Error(`التبويبات الرئيسية: ${navigationRoutes.join("، ")}`);
if(indexHTML.includes('data-route="attendance"')||indexHTML.includes('data-route="homework"')||indexHTML.includes('data-route="behavior"'))throw new Error("قسم متابعة ظاهر في التنقل الرئيسي");
if(!applicationJS.includes('id="teacher-releases"')||!applicationJS.includes('assessment:"نصف السنة"')||!applicationJS.includes('assessment:"نهاية السنة"'))throw new Error("روابط الجدول أو الامتحانات النهائية");
if(!indexHTML.includes('class="teacher-name-banner"')||!applicationJS.includes('id="home-start-daily"')||!applicationJS.includes('id="class-primary-subject"'))throw new Error("واجهة الاسم أو التفقد أو المادة المثبتة");
if(!applicationJS.includes('id="quota-target"')||!applicationJS.includes('id="add-quota-row"')||!applicationJS.includes('class="quota-teacher"'))throw new Error("واجهة مواد وحصص الصف الجديدة");
if(!applicationJS.includes('data-go="subjectsPeriods"')||!applicationJS.includes('data-go="scheduleGenerator"')||!applicationJS.includes('data-school-settings-tab="schedule"'))throw new Error("تبويبات المواد أو التوليد أو دوام المدرسة");
if(!applicationJS.includes('id="generate-full-schedule"')||!applicationJS.includes('id="print-full-schedule"')||!applicationJS.includes('full-schedule-table'))throw new Error("توليد الجدول الكامل أو طباعته");
if(!smartToolsJS.includes('function renderMaterials()')||!smartToolsJS.includes('id="upload-curriculum"')||!smartToolsJS.includes('id="ai-generate-form"'))throw new Error("تبويب المواد أو إدارة PDF أو التخطيط الذكي");
if(!applicationJS.includes('id="copy-quota-to-all"')||!applicationJS.includes('CURRICULUM_BOOK_CATALOG')||!applicationJS.includes('startInterventionFeedback'))throw new Error("نسخ المواد أو سجل الكتب أو حلقة التدخل");
if(!smartToolsJS.includes('function renderPdfReader()')||!smartToolsJS.includes('function renderSmartTools()')||!smartToolsJS.includes('SMART_TEACHER_TOOLS'))throw new Error("قارئ PDF أو أدوات المعلم الذكي");
if(!applicationJS.includes("data-grade-book-read")||!applicationJS.includes("data-grade-book-index")||!applicationJS.includes("data-grade-book-plan"))throw new Error("ربط كتب الصف بالقراءة والفهرسة والخطة غير مكتمل");
if(!smartToolsJS.includes("function manualFiveEFields")||!smartToolsJS.includes("fiveE:manualFiveE"))throw new Error("نقل الخطة الخماسية إلى الخطط المحفوظة غير مكتمل");
if(!applicationJS.includes('class="optional-student-fields"')||!applicationJS.includes('function openAIProviderSettings()'))throw new Error("المعلومات الاختيارية أو إعداد Gemini");
if(applicationJS.includes('النصاب الأسبوعي'))throw new Error("إضافة المعلم ما زالت تطلب النصاب");
const classList={toggle:()=>{},add:()=>{},remove:()=>{}};
const context={console,structuredClone,Intl,Date,Math,JSON,Number,String,Array,Object,Map,Set,Uint8Array,TextEncoder,TextDecoder,crypto:webcrypto,btoa:value=>Buffer.from(value,"binary").toString("base64"),atob:value=>Buffer.from(value,"base64").toString("binary"),localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},document:{body:{classList,dataset:{}},documentElement:{style:{setProperty:()=>{}}},addEventListener:()=>{},getElementById:()=>null,querySelector:()=>null},window:{},navigator:{},location:{protocol:"http:"},setTimeout,clearTimeout};
vm.createContext(context);vm.runInContext(`${applicationJS}\n${smartToolsJS}`,context);

const result=vm.runInContext(`(()=>{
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
  state.homework={"2026-09-01|c1|الرياضيات":{s1:{notebook:true,workbook:true}},"2026-09-02|c1|الرياضيات":{s1:{notebook:true,workbook:false}},"2026-09-03|c1|الرياضيات":{s1:{notebook:false,workbook:false,status:"لا يوجد واجب"}}};
  if(homeworkRates("s1","c1","الرياضيات","2026-09-02").month!==75)throw new Error("نسبة الواجب");
  const imported=parseStudentImport("الاسم,الهاتف,ولي الأمر,الميلاد\\nحسن علي كريم,07800000000,علي كريم,2020-01-01","c1");
  if(imported.length!==1||!imported[0].valid||imported[0].fullName!=="حسن علي كريم")throw new Error("استيراد التلاميذ");
  if(normalizeGuardianPhone("+964 780 000 0000")!=="07800000000")throw new Error("توحيد رقم هاتف ولي الأمر");
  if(normalizeStudentNameKey("حَسَن ـ علي كريم")!==normalizeStudentNameKey("حسن علي كريم"))throw new Error("توحيد الاسم العربي");
  state.students=[{id:"existing",classId:"c1",fullName:"حسن علي كريم",phone:"07800000000"}];
  const sibling=parseStudentImport("حسين علي كريم,07800000000,علي كريم,2020-01-01","c1")[0];
  if(!sibling.valid||sibling.duplicate)throw new Error("السماح باشتراك الإخوة في هاتف ولي الأمر");
  if(splitDelimitedLine('"حسن علي كريم","0780,000"',",")[1]!=="0780,000")throw new Error("CSV مقتبس");
  if(normalizeImportedDate("43831")!=="2020-01-01")throw new Error("تاريخ Excel");
  const registerMonths=schoolYearMonthRows("2027-02");
  if(registerMonths[0].key!=="2026-09"||registerMonths.at(-1).key!=="2027-05")throw new Error("أشهر سجل الصف الأول");
  const chunks=chunkEducationalText("أ".repeat(2200),1000,100);if(chunks.length<2||chunks.some(chunk=>chunk.length>1000))throw new Error("تقطيع نص PDF");
  const localPlan=buildOfflineTeachingPlan({subjectEnum:"SCIENCE_GRADE_3",gradeLevel:3,conceptTitle:"دورة حياة النبات",date:"2026-09-10"});
  if(localPlan.generated_methods_json.pedagogical_methods.length!==10||!localPlan.generated_methods_json.five_e_science_plan?.engage||!localPlan.differentiated_tracks_json?.weak_intervention)throw new Error("الخطة المحلية والخماسية");
  state.plans=[];saveAIPlanToManualPlans(localPlan);
  if(state.plans.length!==1||state.plans[0].type!=="five"||!state.plans[0].fiveE?.exploreSteps||!state.plans[0].fiveE?.kwlKnow)throw new Error("حفظ حقول خطة العلوم الخماسية كاملة");
  state.students=[{id:"s1",classId:"c1",fullName:"حسن علي كريم",phone:"07800000000",guardianName:"علي كريم",birthDate:"2020-01-01",studentNumber:"1",repeated:false,livesWithParents:"نعم",orphan:"غير يتيم",notes:""}];
  state.behavior=[];state.attendance={};state.grades=[];state.homework={};state.operations=[];state.notifications=[];
  navigate=()=>{};
  const dailySession={date:"2026-09-03",classId:"c1",records:{},cursor:0,completed:false};
  saveDailyInspection({session:dailySession,pupils:state.students,index:0,student:state.students[0],cls:{id:"c1",grade:"الأول"},subject:"الرياضيات",status:"حاضر",score:0,skill:"عام",homework:"لا يوجد واجب",behavior:"طبيعي",note:""});
  if(state.attendance["2026-09-03|c1"].s1.status!=="حاضر"||state.grades[0]?.score!==0||dailySession.cursor!==1)throw new Error("الحفظ الفوري للتفقد أو قبول درجة صفر");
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
console.log("تم اجتياز اختبارات المنطق والتشفير",result);

