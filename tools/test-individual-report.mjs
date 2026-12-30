import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const app=fs.readFileSync(new URL("../app.js",import.meta.url),"utf8");
function extract(source,marker){
 const start=source.indexOf(marker);assert.notEqual(start,-1,"Missing source: "+marker);
 const open=source.indexOf("){",start)+1;assert.ok(open>0,"Missing function body");
 let depth=0,quote="",escaped=false;
 for(let i=open;i<source.length;i++){const c=source[i];
  if(quote){if(escaped)escaped=false;else if(c==="\\")escaped=true;else if(c===quote)quote="";continue;}
  if(c==='"'||c==="'"){quote=c;continue;}
  if(c==="{")depth++;else if(c==="}"&&--depth===0)return source.slice(start,i+1);
 }
 throw new Error("Unclosed source: "+marker);
}
const state={classes:[{id:"c1",grade:"الأول"}],grades:[{studentId:"s1",date:"2026-09-10",subject:"القراءة",score:8,maxScore:10},{studentId:"s1",date:"2026-12-10",subject:"القراءة",score:9,maxScore:10},{studentId:"other",date:"2026-12-10",score:4}],behavior:[{studentId:"s1",date:"2026-12-11",kind:"إيجابي"},{studentId:"s1",date:"2026-08-01",kind:"تنبيه"}],dailySessions:{"2026-12-10|c1":{date:"2026-12-10",classId:"c1",subject:"القراءة",records:{s1:{status:"حاضر",dailyTotal:8,skill:"تمييز الحرف"}}},"2026-08-10|c1":{date:"2026-08-10",classId:"c1",records:{s1:{status:"غائب"}}}},interventionFeedback:[{studentId:"s1",createdAt:"2026-12-12T09:00:00Z",succeeded:true,notes:"تحسن"},{studentId:"s1",createdAt:"2026-07-12T09:00:00Z",succeeded:false}],attendance:{},homework:{}};
const sandbox={state,Date,byId:(items,id)=>items.find(item=>item.id===id),classLabel:cls=>cls?.grade||"—",escapeHTML:value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"),displayGrade:value=>String(value??"—"),defaultSubjectForClass:()=>"القراءة",unifiedStudentAttendance:()=>[{date:"2026-09-01",status:"حاضر"},{date:"2026-12-10",status:"غائب"}],unifiedStudentHomework:()=>[{date:"2026-08-02",subject:"القراءة",notebookRequired:true,notebook:false},{date:"2026-12-11",subject:"القراءة",notebookRequired:true,notebook:true}],unifiedPrintTable:(headers,rows)=>"<table><thead><tr>"+headers.map(x=>"<th>"+x+"</th>").join("")+"</tr></thead><tbody>"+rows.map(row=>"<tr><td>"+row.map(x=>String(x??"")).join("|")+"</td></tr>").join("")+"</tbody></table>"};
vm.createContext(sandbox);vm.runInContext(extract(app,"function unifiedIndividualPrint("),sandbox);
const student={id:"s1",classId:"c1",fullName:"تلميذ تجريبي",birthDate:"2018-01-01",studentNumber:"12"};
const filtered=sandbox.unifiedIndividualPrint(student,{from:"2026-12-01",to:"2026-12-31",sections:["profile","attendance","grades","inspection","interventions"]});
assert.match(filtered,/تلميذ تجريبي/);assert.match(filtered,/2026-12-10/);assert.doesNotMatch(filtered,/2026-09-10/);assert.doesNotMatch(filtered,/2026-08-10/);assert.doesNotMatch(filtered,/2026-07-12/);assert.match(filtered,/تمييز الحرف/);assert.match(filtered,/نجح التدخل/);assert.doesNotMatch(filtered,/الواجبات والأنشطة/);assert.doesNotMatch(filtered,/السلوك والملاحظات/);
assert.match(sandbox.unifiedIndividualPrint(student,{sections:[]}),/لم يتم اختيار أي قسم/);
const full=sandbox.unifiedIndividualPrint(student,{});assert.match(full,/السلوك والملاحظات/);assert.match(full,/الواجبات والأنشطة/);assert.match(full,/التدخلات العلاجية/);
console.log("PASS: individual report date-range filtering, selected sections, empty selection guard and complete default report.");
