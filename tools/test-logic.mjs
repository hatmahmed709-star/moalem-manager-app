import fs from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const indexHTML=fs.readFileSync(path.join(root,"index.html"),"utf8");
const applicationJS=fs.readFileSync(path.join(root,"app.js"),"utf8");
const navigationRoutes=[...indexHTML.matchAll(/class="nav-item[^\"]*"[^>]*data-route="([^"]+)"|data-route="([^"]+)"[^>]*class="nav-item/g)].map(match=>match[1]||match[2]);
const expectedNavigation=["home","classes","gradebook","plans","timetable"];
if(JSON.stringify(navigationRoutes)!==JSON.stringify(expectedNavigation))throw new Error(`التبويبات الرئيسية: ${navigationRoutes.join("، ")}`);
if(indexHTML.includes('data-route="attendance"')||indexHTML.includes('data-route="homework"')||indexHTML.includes('data-route="behavior"'))throw new Error("قسم متابعة ظاهر في التنقل الرئيسي");
if(!applicationJS.includes('id="teacher-releases"')||!applicationJS.includes('assessment:"نصف السنة"')||!applicationJS.includes('assessment:"نهاية السنة"'))throw new Error("روابط الجدول أو الامتحانات النهائية");
if(!indexHTML.includes('class="teacher-name-banner"')||!applicationJS.includes('id="home-start-daily"')||!applicationJS.includes('id="class-primary-subject"'))throw new Error("واجهة الاسم أو التفقد أو المادة المثبتة");
if(!applicationJS.includes('id="quota-target"')||!applicationJS.includes('id="add-quota-row"')||!applicationJS.includes('class="quota-teacher"'))throw new Error("واجهة مواد وحصص الصف الجديدة");
if(applicationJS.includes('النصاب الأسبوعي'))throw new Error("إضافة المعلم ما زالت تطلب النصاب");
const context={console,structuredClone,Intl,Date,Math,JSON,Number,String,Array,Object,Map,Set,Uint8Array,TextEncoder,TextDecoder,crypto:webcrypto,btoa:value=>Buffer.from(value,"binary").toString("base64"),atob:value=>Buffer.from(value,"base64").toString("binary"),localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},document:{addEventListener:()=>{},getElementById:()=>null,querySelector:()=>null},window:{},navigator:{},location:{protocol:"http:"},setTimeout,clearTimeout};
vm.createContext(context);vm.runInContext(applicationJS,context);

const result=vm.runInContext(`(()=>{
  const morning=buildPeriodTimes("صباحي"),evening=buildPeriodTimes("مسائي");
  if(morning[0].start!=="8:00 ص"||morning[5].end!=="12:30 م")throw new Error("توقيت الصباحي");
  if(evening[0].start!=="1:00 م"||evening[5].end!=="5:25 م")throw new Error("توقيت المسائي");
  if(schoolShiftForDay(0)!=="مسائي"||schoolShiftForDay(2)!=="صباحي")throw new Error("نظام الدوام الأصلي");
  state.settings.scheduleReversed=true;
  if(schoolShiftForDay(0)!=="صباحي"||schoolShiftForDay(2)!=="مسائي")throw new Error("نظام ما بعد نصف السنة");
  state.settings.scheduleReversed=false;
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
  state.releases=[{teacherId:"t1",days:[2],shift:"اليوم كاملاً"}];
  state.schedule={"صباحي|c1|0|1|slot":{teacherId:"t1",subject:"الرياضيات"}};
  if(teacherScheduleSummary("t1").count!==1||teacherScheduleSummary("t1").subjects!=="الرياضيات")throw new Error("احتساب حصص المعلم من الجدول");
  if(!validateScheduleAssignment({key:"صباحي|c1|0|1|other",shift:"صباحي",classId:"c1",day:0,period:1,subject:"العلوم",teacherId:"t1"}).hard)throw new Error("تعارض المعلم");
  if(!validateScheduleAssignment({key:"صباحي|c1|2|2|slot",shift:"صباحي",classId:"c1",day:2,period:2,subject:"الرياضيات",teacherId:"t1"}).hard)throw new Error("التفريغ");
  state.grades=[{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-01",score:8},{studentId:"s1",subject:"الرياضيات",assessment:"يومي",date:"2026-09-02",score:10}];
  if(summaryForStudent("s1","الرياضيات","2026-09").monthly!==9)throw new Error("متوسط الدرجات");
  state.homework={"2026-09-01|c1|الرياضيات":{s1:{notebook:true,workbook:true}},"2026-09-02|c1|الرياضيات":{s1:{notebook:true,workbook:false}}};
  if(homeworkRates("s1","c1","الرياضيات","2026-09-02").month!==75)throw new Error("نسبة الواجب");
  const imported=parseStudentImport("الاسم,الهاتف,ولي الأمر,الميلاد\\nحسن علي كريم,07800000000,علي كريم,2020-01-01","c1");
  if(imported.length!==1||!imported[0].valid||imported[0].fullName!=="حسن علي كريم")throw new Error("استيراد التلاميذ");
  if(splitDelimitedLine('"حسن علي كريم","0780,000"',",")[1]!=="0780,000")throw new Error("CSV مقتبس");
  if(normalizeImportedDate("43831")!=="2020-01-01")throw new Error("تاريخ Excel");
  const registerMonths=schoolYearMonthRows("2027-02");
  if(registerMonths[0].key!=="2026-09"||registerMonths.at(-1).key!=="2027-05")throw new Error("أشهر سجل الصف الأول");
  state.students=[{id:"s1",classId:"c1",fullName:"حسن علي كريم",phone:"07800000000",guardianName:"علي كريم",birthDate:"2020-01-01",studentNumber:"1",repeated:false,livesWithParents:"نعم",orphan:"غير يتيم",notes:""}];
  state.behavior=[];
  const primaryReport=primaryGradeRegister(state.students[0],"الرياضيات","2027-02",1);
  if(!primaryReport.includes("سجل الدرجات للصفوف الأولية")||!primaryReport.includes("رقم الصفحة")||!primaryReport.includes("حسن علي كريم"))throw new Error("نموذج طباعة الصف الأول");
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
