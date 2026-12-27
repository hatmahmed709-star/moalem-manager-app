import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const app=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
function extract(source,marker){
  const start=source.indexOf(marker);assert.notEqual(start,-1,"Missing source: "+marker);
  const open=source.indexOf("{",start);let depth=0,quote="",escaped=false;
  for(let i=open;i<source.length;i++){const c=source[i];
    if(quote){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c===quote)quote="";continue;}
    if(c==='"'||c==="'"||c==="`"){quote=c;continue;}
    if(c==="{")depth++;else if(c==="}"&&--depth===0)return source.slice(start,i+1);
  }throw new Error("Unclosed source: "+marker);
}
const sandbox={
  state:{classes:[],students:[],grades:[],behavior:[],parentContacts:[],interventionFeedback:[],plans:[],aiPlans:[],aiToolHistory:[],notifications:[],announcements:[],attendance:{},homework:{},curriculumLetterProgress:{},dailySessions:{},trash:[]},
  structuredClone,console,byId:(items,id)=>items.find(item=>item.id===id),
  guardianFromName:name=>String(name).split(/\\s+/).slice(0,2).join(" "),
  splitDelimitedLine(line,delimiter){const out=[];let value="",quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(c===delimiter&&!quoted){out.push(value);value="";}else value+=c;}out.push(value);return out;}
};
vm.createContext(sandbox);
sandbox.sanitizeAuditText=value=>String(value||"").slice(0,240);
for(const name of ["STUDENT_LINKED_ARRAYS","STUDENT_LINKED_MAPS"]){const declaration=app.match(new RegExp("const "+name+"=[^;]+;"));assert.ok(declaration,"Missing linked collection declaration: "+name);vm.runInContext(declaration[0].replace(/^const /,"var "),sandbox);}
for(const marker of [
  "function normalizeStudentName(","function normalizeIraqiPhone(","function isValidIraqiMobile(","function isValidStudentBirthDate(","function isAllowedStudentBirthDate(","function findStudentDuplicate(","function captureStudentLinkedRecords(","function removeStudentLinkedRecords(","function appendUniqueStudentRows(","function restoreStudentLinkedRecords(","function commitStudentState(","function normalizeImportedDate(","function normalizeImportedPhone(","function parseStudentImport("
])vm.runInContext(extract(app,marker),sandbox);

assert.equal(sandbox.normalizeStudentName("  أَكْرَمـ   حاتم  "),"اكرم حاتم");
assert.equal(sandbox.normalizeIraqiPhone("+964 770 123 4567"),"07701234567");
assert.equal(sandbox.normalizeIraqiPhone("٠٧٧٠١٢٣٤٥٦٧"),"07701234567");
assert.equal(sandbox.isValidIraqiMobile("07701234567"),true);
assert.equal(sandbox.isValidIraqiMobile("+9647701234567"),true);
assert.equal(sandbox.isValidIraqiMobile("12345"),false);
assert.equal(sandbox.isValidStudentBirthDate("2020-02-29"),true);
assert.equal(sandbox.isValidStudentBirthDate("2021-02-29"),false);
assert.equal(sandbox.isValidStudentBirthDate("2020-13-01"),false);
sandbox.state.classes=[{id:"grade1",grade:"الأول"},{id:"grade4",grade:"الرابع"}];
assert.equal(sandbox.isAllowedStudentBirthDate("2021-01-31","grade1"),true);
assert.equal(sandbox.isAllowedStudentBirthDate("2021-02-01","grade1"),false);
assert.equal(sandbox.isAllowedStudentBirthDate("2021-02-01","grade4"),true);

sandbox.state.students=[{id:"s1",classId:"c1",fullName:"أكرم حاتم الغزالي",phone:"07701234567"},{id:"s2",classId:"c2",fullName:"أكرم حاتم الغزالي",phone:"07800000000"}];
assert.equal(sandbox.findStudentDuplicate({classId:"c1",fullName:"اكرم حاتم الغزالي",phone:"07900000000"}).id,"s1");
assert.equal(sandbox.findStudentDuplicate({classId:"c1",fullName:"اسم مختلف",phone:"+9647800000000"}),null);
assert.equal(sandbox.findStudentDuplicate({classId:"c2",fullName:"اسم مختلف",phone:"07800000000"}).id,"s2");

const sid="s-delete";
sandbox.state.grades=[{id:"g1",studentId:sid,score:8},{id:"g2",studentId:"other",score:9}];
sandbox.state.behavior=[{id:"b1",studentId:sid,kind:"إيجابي"}];
sandbox.state.parentContacts=[{id:"p1",studentId:sid}];
sandbox.state.interventionFeedback=[{id:"i1",studentId:sid}];
sandbox.state.announcements=[{id:"a1",studentId:sid}];
sandbox.state.attendance={"2026-12-01|c1":{[sid]:{status:"حاضر"},other:{status:"غائب"}}};
sandbox.state.homework={"2026-12-01|c1|علوم":{[sid]:{notebook:true}}};
sandbox.state.curriculumLetterProgress={[sid]:{AR1_LETTER_A:true}};
sandbox.state.dailySessions={"2026-12-01|c1":{cursor:2,records:{[sid]:{assessment:8},other:{assessment:5}}}};
const original=sandbox.captureStudentLinkedRecords(sandbox.state,sid);
sandbox.removeStudentLinkedRecords(sandbox.state,sid);
assert.equal(sandbox.state.grades.some(x=>x.studentId===sid),false);
assert.equal(sandbox.state.attendance["2026-12-01|c1"][sid],undefined);
assert.equal(sandbox.state.curriculumLetterProgress[sid],undefined);
sandbox.restoreStudentLinkedRecords(sandbox.state,{student:{id:sid},linkedRecords:original});
assert.equal(sandbox.state.grades.find(x=>x.id==="g1").score,8);
assert.equal(sandbox.state.behavior[0].id,"b1");
assert.equal(sandbox.state.parentContacts[0].id,"p1");
assert.equal(sandbox.state.interventionFeedback[0].id,"i1");
assert.equal(sandbox.state.announcements[0].id,"a1");
assert.equal(sandbox.state.attendance["2026-12-01|c1"][sid].status,"حاضر");
assert.equal(sandbox.state.homework["2026-12-01|c1|علوم"][sid].notebook,true);
assert.equal(sandbox.state.curriculumLetterProgress[sid].AR1_LETTER_A,true);
assert.equal(sandbox.state.dailySessions["2026-12-01|c1"].records[sid].assessment,8);

sandbox.state.students=[];
sandbox.state.students.push({id:"old",classId:"c1",fullName:"محمد علي حسن",phone:"07701234567"});
let rows=sandbox.parseStudentImport("محمد علي حسن,07701234567\nحيدر كريم جاسم,07812345678\nحيدر كريم جاسم,07812345678","c1");
assert.equal(rows.length,3);
assert.equal(rows[0].duplicate,true,"Import must detect a duplicate already stored");
assert.equal(rows[1].valid,true);
assert.equal(rows[2].duplicate,true,"Import must detect duplicates within the same batch");
rows=sandbox.parseStudentImport("اسم غير,123\nاسم ثلاثي صحيح,07812345678,ولي الأمر,2021-02-29","c1");
assert.equal(rows[0].valid,false);
assert.match(rows[0].errors.join(" "),/ثلاثي/);
assert.equal(rows[1].valid,false);
assert.match(rows[1].errors.join(" "),/تاريخ الميلاد/);

assert.match(app,/if\(!safetySnapshot\(\`قبل حذف/,"Delete must abort when its safety snapshot fails");
assert.match(app,/if\(!safetySnapshot\("قبل استعادة التلميذ/,"Restore must abort when its safety snapshot fails");
assert.doesNotMatch(app,/state\.trash=state\.trash\.slice\(0,100\)/,"Trash must not silently discard entries beyond 100");
assert.match(app,/rows\.some\(r=>!r\.valid\|\|r\.duplicate\)/,"Import must reject partial batches");
assert.match(app,/const pageSize=60,pageCount=/,"Large student directories must render in bounded pages");
assert.match(app,/normalizeStudentName\(query\),phoneQuery=normalizeIraqiPhone\(query\)/,"Student search must normalize Arabic names and Iraqi phone formats");
assert.match(app,/!isValidIraqiMobile\(student\.phone\)/,"Legacy malformed guardian phone numbers must be flagged for review");
assert.match(app,/if\(!persist\(\)\)\{state=previous;return false;\}/,"Failed persistence must roll back in-memory student state");
sandbox.uid=prefix=>prefix+"_test";
sandbox.persist=()=>true;
sandbox.state={operations:[]};
const committed={students:[{id:"new"}],operations:[]};
assert.equal(sandbox.commitStudentState(committed,"إضافة تلميذ: اختبار"),true);
assert.equal(sandbox.state.students[0].id,"new");
assert.equal(sandbox.state.operations[0].details,"إضافة تلميذ: اختبار");
const previous=sandbox.state,failed={students:[],operations:[]};
sandbox.persist=()=>false;
assert.equal(sandbox.commitStudentState(failed,"يجب التراجع"),false);
assert.equal(sandbox.state,previous,"A failed local write must restore the previous in-memory state");

console.log("PASS: Iraqi phone normalization, Arabic name matching, date validation, complete student-linked record trash/restore, batch duplicate detection and atomic import safeguards.");
