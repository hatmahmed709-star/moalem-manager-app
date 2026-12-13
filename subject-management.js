"use strict";

/* سجل المواد الموحد: المعرّف ثابت، والاسم قابل للتعديل، والسجلات التاريخية لا تُحذف عند الإيقاف. */
const DEFAULT_SUBJECT_DEFINITIONS = [
  {id:"subject_arabic_reading_g1",name:"اللغة العربية (القراءة الجديدة)",gradeIds:[1],icon:"📖",active:true,legacyKeys:{1:"ARABIC_READING_GRADE_1"}},
  {id:"subject_science",name:"العلوم",gradeIds:[4],icon:"🔬",active:true,legacyKeys:{4:"SCIENCE_GRADE_4"}},
  {id:"subject_math",name:"الرياضيات",gradeIds:[1],icon:"➗",active:false,legacyKeys:{1:"MATHEMATICS_GRADE_1"}},
  {id:"subject_islamic",name:"التربية الإسلامية",gradeIds:[2],icon:"📖",active:false,legacyKeys:{2:"ISLAMIC_GRADE_2"}}
];

function normalizeSubjectName(value){return String(value||"").replace(/\s+/g," ").trim();}
function subjectNameMatches(subject,name){const target=normalizeSubjectName(name).toLocaleLowerCase("ar");return [subject?.name,...(subject?.aliases||[])].some(value=>normalizeSubjectName(value).toLocaleLowerCase("ar")===target);}
function subjectById(id){return (state.subjects||[]).find(item=>item.id===id)||null;}
function subjectByName(name){return (state.subjects||[]).find(item=>subjectNameMatches(item,name))||null;}
function subjectIdForName(name){return subjectByName(name)?.id||"";}
function applyTeacherSubjectProfile(){
  if(Number(state.teacherSubjectProfileVersion||0)>=1)return false;
  const now=new Date().toISOString();
  let arabic=state.subjects.find(item=>item.id==="subject_arabic_reading_g1")||state.subjects.find(item=>normalizeSubjectName(item.name)==="اللغة العربية (القراءة الجديدة)");
  if(!arabic){arabic={id:"subject_arabic_reading_g1",name:"اللغة العربية (القراءة الجديدة)",gradeIds:[1],icon:"📖",active:true,aliases:[],createdAt:now,updatedAt:now};state.subjects.push(arabic);}
  let science=state.subjects.find(item=>item.id==="subject_science")||state.subjects.find(item=>normalizeSubjectName(item.name)==="العلوم");
  if(!science){science={id:"subject_science",name:"العلوم",gradeIds:[4],icon:"🔬",active:true,aliases:[],createdAt:now,updatedAt:now};state.subjects.push(science);}
  let changed=true;
  for(const subject of state.subjects){
    const isArabic=subject===arabic,isScience=subject===science,shouldBeActive=isArabic||isScience;
    if(subject.active!==shouldBeActive){subject.active=shouldBeActive;subject.updatedAt=now;}
    if(isArabic){subject.name="اللغة العربية (القراءة الجديدة)";subject.gradeIds=[1];subject.icon="📖";}
    else if(isScience){subject.name="العلوم";subject.gradeIds=[4];subject.icon="🔬";}
  }
  for(const cls of state.classes||[]){
    const grade=GRADES.indexOf(cls.grade)+1;
    const preferred=grade===1?arabic.name:grade===4?science.name:"";
    if(cls.primarySubject!==preferred)cls.primarySubject=preferred;
  }
  state.teacherSubjectProfileVersion=1;
  return changed;
}
function subjectKeyFor(id,grade){
  const subject=subjectById(id);if(!subject)return "";
  const legacy=DEFAULT_SUBJECT_DEFINITIONS.find(item=>item.id===id)?.legacyKeys?.[grade];
  return legacy||`SUBJECT_${id}_GRADE_${grade}`;
}
function subjectMetaFromKey(key){
  const legacy=CURRICULUM_SUBJECTS.find(item=>item.key===key);
  if(legacy){const registered=subjectByName(legacy.subject);return {...legacy,subject:registered?.name||legacy.subject,subjectId:registered?.id||"",active:registered?.active===true&&(registered?.gradeIds||[]).includes(Number(legacy.grade))};}
  const match=String(key||"").match(/^SUBJECT_(.+)_GRADE_(\d+)$/);if(!match)return null;
  const subject=subjectById(match[1]),grade=Number(match[2]);if(!subject)return null;
  return {key,subject:subject.name,subjectId:subject.id,grade,gradeName:GRADES[grade-1]||"غير محدد",icon:subject.icon||"📚",active:subject.active!==false};
}
function curriculumSubjectOptions(){
  ensureSubjectRegistry();
  return (state.subjects||[]).filter(item=>item.active!==false).flatMap(subject=>(subject.gradeIds||[]).map(grade=>({key:subjectKeyFor(subject.id,grade),subject:subject.name,subjectId:subject.id,grade,gradeName:GRADES[grade-1]||"غير محدد",icon:subject.icon||"📚"}))).filter(item=>item.key).sort((a,b)=>a.grade-b.grade||a.subject.localeCompare(b.subject,"ar"));
}
function activeSubjectsForGrade(grade){
  ensureSubjectRegistry();
  return (state.subjects||[]).filter(item=>item.active!==false&&(item.gradeIds||[]).includes(Number(grade))).sort((a,b)=>a.name.localeCompare(b.name,"ar"));
}
function ensureSubjectRegistry(){
  if(!Array.isArray(state.subjects))state.subjects=[];
  let changed=false;
  if(!state.subjectsInitialized){
    if(!state.subjects.length)state.subjects=DEFAULT_SUBJECT_DEFINITIONS.map(item=>({id:item.id,name:item.name,gradeIds:[...item.gradeIds],icon:item.icon,active:item.active!==false,aliases:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}));
    state.subjectsInitialized=true;changed=true;
  }
  const addLegacy=(name,grades=[])=>{
    name=normalizeSubjectName(name);if(!name)return;
    let item=subjectByName(name);
    if(!item){item={id:uid("subject"),name,gradeIds:[],icon:"📚",active:false,aliases:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};state.subjects.push(item);changed=true;}
    const discoveredGrades=state.teacherSubjectProfileVersion===1&&item.active!==false?[]:grades.map(Number).filter(n=>n>=1&&n<=6);
    const next=[...new Set([...(item.gradeIds||[]),...discoveredGrades])].sort((a,b)=>a-b);
    if(JSON.stringify(next)!==JSON.stringify(item.gradeIds||[])){item.gradeIds=next;changed=true;}
  };
  for(const cls of state.classes||[]){
    const grade=GRADES.indexOf(cls.grade)+1;
    for(const row of cls.subjectAssignments||[])if(Number(row.weeklyCount)>0||row.teacherId)addLegacy(row.subject,grade?[grade]:[]);
    for(const [name,count] of Object.entries(cls.subjectQuotas||{}))if(Number(count)>0)addLegacy(name,grade?[grade]:[]);
  }
  for(const [key,item] of Object.entries(state.schedule||{})){const parts=key.split("|"),cls=(state.classes||[]).find(c=>c.id===parts[1]),grade=GRADES.indexOf(cls?.grade)+1;addLegacy(item?.subject,grade?[grade]:[]);}
  for(const [key,item] of Object.entries(state.savedFullSchedule?.schedule||{})){const parts=key.split("|"),cls=(state.classes||[]).find(c=>c.id===parts[1]),grade=GRADES.indexOf(cls?.grade)+1;addLegacy(item?.subject,grade?[grade]:[]);}
  for(const row of state.grades||[]){const cls=(state.classes||[]).find(c=>c.id===row.classId);const grade=GRADES.indexOf(cls?.grade)+1;addLegacy(row.subjectName||row.subject,grade?[grade]:[]);}
  for(const key of Object.keys(state.homework||{})){const parts=key.split("|"),cls=(state.classes||[]).find(c=>c.id===parts[1]),grade=GRADES.indexOf(cls?.grade)+1;addLegacy(parts.at(-1),grade?[grade]:[]);}
  for(const [key,item] of Object.entries(state.scheduleHistory||{}))for(const [scheduleKey,slot] of Object.entries(item.schedule||{})){const cls=(state.classes||[]).find(c=>c.id===scheduleKey.split("|")[1]),grade=GRADES.indexOf(cls?.grade)+1;addLegacy(slot?.subject,grade?[grade]:[]);}
  for(const row of state.curriculumDocuments||[]){const meta=CURRICULUM_SUBJECTS.find(x=>x.key===(row.subjectEnum||row.subject)),registered=subjectById(row.subjectId);addLegacy(row.subjectName||meta?.subject||registered?.name||row.subject,Number(row.gradeLevel)?[Number(row.gradeLevel)]:meta?[meta.grade]:[]);}
  for(const row of [...(state.aiPlans||[]),...(state.plans||[]),...(state.questionBank||[]),...(state.assessments||[]),...(state.educationalAids||[])]){const meta=CURRICULUM_SUBJECTS.find(x=>x.key===(row.subjectEnum||row.subject));const registered=subjectById(row.subjectId),grade=Number(row.gradeLevel)||Number(row.grade)|| (typeof row.grade==="string"?GRADES.indexOf(row.grade)+1:0)||meta?.grade||0;if(meta)addLegacy(row.subjectName||meta.subject,[grade||meta.grade]);else addLegacy(row.subjectName||registered?.name||row.subject,grade?[grade]:[]);}
  for(const subject of state.subjects){
    subject.name=normalizeSubjectName(subject.name);subject.gradeIds=[...new Set((subject.gradeIds||[]).map(Number).filter(n=>n>=1&&n<=6))];subject.aliases=Array.isArray(subject.aliases)?subject.aliases:[];
    subject.active=subject.active!==false;subject.icon=subject.icon||"📚";
  }
  const mapId=name=>subjectIdForName(name);
  for(const cls of state.classes||[])for(const row of cls.subjectAssignments||[]){const id=mapId(row.subject);if(id&&row.subjectId!==id){row.subjectId=id;changed=true;}}
  for(const [key,item] of Object.entries(state.schedule||{})){const id=mapId(item?.subject);if(id&&item.subjectId!==id){item.subjectId=id;changed=true;}}
  for(const collection of [state.grades,state.curriculumDocuments,state.aiPlans,state.plans,state.questionBank,state.assessments,state.educationalAids])for(const row of collection||[]){const name=row.subjectName||CURRICULUM_SUBJECTS.find(x=>x.key===(row.subjectEnum||row.subject))?.subject||subjectById(row.subjectId)?.name||row.subject;const id=row.subjectId||mapId(name);if(id&&row.subjectId!==id){row.subjectId=id;changed=true;}}
  if(applyTeacherSubjectProfile())changed=true;
  if(changed)persist();
  return state.subjects;
}
function subjectReferenceCount(subject){
  const matches=name=>subjectNameMatches(subject,name);
  let count=0;
  for(const cls of state.classes||[]){count+=(cls.subjectAssignments||[]).filter(row=>row.subjectId===subject.id||matches(row.subject)).length;for(const name of Object.keys(cls.subjectQuotas||{}))if(matches(name))count++;}
  for(const schedule of [state.schedule,state.savedFullSchedule?.schedule,...(state.scheduleHistory||[]).map(item=>item.schedule)])for(const item of Object.values(schedule||{}))if(item?.subjectId===subject.id||matches(item?.subject))count++;
  for(const list of [state.grades,state.curriculumDocuments,state.aiPlans,state.plans,state.questionBank,state.assessments,state.educationalAids])count+=(list||[]).filter(row=>row.subjectId===subject.id||matches(row.subjectName||row.subject)).length;
  for(const key of Object.keys(state.homework||{}))if(matches(key.split("|").at(-1)))count++;
  for(const row of state.announcements||[])if(matches(row.subject))count++;
  return count;
}
function renameSubjectReferences(subject,oldName,newName){
  for(const cls of state.classes||[]){
    for(const row of cls.subjectAssignments||[])if(row.subjectId===subject.id||normalizeSubjectName(row.subject)===oldName) {row.subjectId=subject.id;row.subject=newName;}
    if(cls.subjectQuotas&&Object.prototype.hasOwnProperty.call(cls.subjectQuotas,oldName)){cls.subjectQuotas[newName]=cls.subjectQuotas[oldName];delete cls.subjectQuotas[oldName];}
    if(cls.primarySubject===oldName)cls.primarySubject=newName;
  }
  for(const item of Object.values(state.schedule||{}))if(item?.subjectId===subject.id||normalizeSubjectName(item?.subject)===oldName){item.subjectId=subject.id;item.subject=newName;}
  const renameSchedule=schedule=>{for(const item of Object.values(schedule||{}))if(item?.subjectId===subject.id||normalizeSubjectName(item?.subject)===oldName){item.subjectId=subject.id;item.subject=newName;}};
  for(const history of state.scheduleHistory||[])renameSchedule(history.schedule);
  renameSchedule(state.savedFullSchedule?.schedule);
  for(const list of [state.grades,state.curriculumDocuments,state.aiPlans,state.plans,state.questionBank,state.assessments,state.educationalAids])for(const row of list||[])if(row.subjectId===subject.id||normalizeSubjectName(row.subjectName||row.subject)===oldName){row.subjectId=subject.id;if(row.subjectName!==undefined)row.subjectName=newName;if(row.subject!==undefined&& !CURRICULUM_SUBJECTS.some(meta=>meta.key===row.subject))row.subject=newName;}
  const homework={};for(const [key,value] of Object.entries(state.homework||{})){const parts=key.split("|");if(normalizeSubjectName(parts.at(-1))===oldName)parts[parts.length-1]=newName;homework[parts.join("|")]=value;}state.homework=homework;
  for(const row of state.announcements||[])if(normalizeSubjectName(row.subject)===oldName)row.subject=newName;
}
function openSubjectEditor(id=""){
  ensureSubjectRegistry();const existing=id?subjectById(id):null;
  const subject=existing||{name:"",gradeIds:[],icon:"📚",active:true};
  openModal(existing?"تعديل المادة":"إضافة مادة جديدة",`<form id="subject-editor-form">
    <div class="field"><label>اسم المادة</label><input name="name" required maxlength="60" value="${escapeHTML(subject.name)}" placeholder="اكتب اسم المادة"></div>
    <div class="field"><label>رمز المادة</label><input name="icon" maxlength="8" value="${escapeHTML(subject.icon||"📚")}" placeholder="📚"></div>
    <fieldset class="card"><legend>الصفوف التي تُدرّس فيها</legend><div class="grid two">${GRADES.map((grade,index)=>`<label class="check-line"><input type="checkbox" name="gradeIds" value="${index+1}" ${(subject.gradeIds||[]).includes(index+1)?"checked":""}> الصف ${grade}</label>`).join("")}</div></fieldset>
    <div class="form-actions"><button class="btn primary" type="submit">حفظ المادة</button><button class="btn secondary" type="button" id="cancel-subject">إلغاء</button></div>
  </form>`,root=>{
    root.querySelector("#cancel-subject").onclick=closeModal;
    root.querySelector("#subject-editor-form").onsubmit=event=>{
      event.preventDefault();const fd=new FormData(event.currentTarget),name=normalizeSubjectName(fd.get("name")),gradeIds=fd.getAll("gradeIds").map(Number),icon=String(fd.get("icon")||"📚").trim()||"📚";
      if(!name||!gradeIds.length){toast("أدخل اسم المادة وحدد صفاً واحداً على الأقل");return;}
      const duplicate=state.subjects.find(item=>item.id!==subject.id&&([item.name,...(item.aliases||[])].some(value=>normalizeSubjectName(value).toLocaleLowerCase("ar")===name.toLocaleLowerCase("ar")) ));
      if(duplicate){toast("هذه المادة موجودة بالفعل");return;}
      const oldName=normalizeSubjectName(subject.name);
      if(existing){subject.aliases=[...new Set([...(subject.aliases||[]),oldName].filter(Boolean))];subject.name=name;subject.gradeIds=gradeIds;subject.icon=icon;subject.updatedAt=new Date().toISOString();renameSubjectReferences(subject,oldName,name);}
      else state.subjects.push({id:uid("subject"),name,gradeIds,icon,active:true,aliases:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
      logOperation(existing?"تعديل مادة دراسية":"إضافة مادة دراسية",name);closeModal();navigate("subjectsManagement");
    };
  });
}
function renderSubjectManagement(){
  ensureSubjectRegistry();const subjects=state.subjects||[];
  el("main-content").innerHTML=`${renderHeader("المواد التي أدرسها","إدارة المواد والصفوف المرتبطة بها دون فرض قائمة ثابتة")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد الدراسية</button><button id="subject-add" class="btn primary">＋ إضافة مادة</button></div>
    <div class="notice">تعطيل المادة يخفيها من الإدخالات الجديدة ويحافظ على الدرجات والواجبات والكتب السابقة. لا يُسمح بالحذف النهائي عند وجود سجلات مرتبطة.</div>
    <section class="list">${subjects.slice().sort((a,b)=>Number(b.active)-Number(a.active)||a.name.localeCompare(b.name,"ar")).map(subject=>{const refs=subjectReferenceCount(subject),grades=(subject.gradeIds||[]).map(n=>GRADES[n-1]).join("، ")||"لم تحدد صفوف";return `<article class="list-item"><div><strong>${escapeHTML(subject.icon)} ${escapeHTML(subject.name)}</strong><small>${escapeHTML(grades)} • ${refs} ارتباط محفوظ</small><span class="pill ${subject.active?"success":"warning"}">${subject.active?"مفعلة":"متوقفة"}</span></div><div class="form-actions"><button class="btn small secondary" data-subject-edit="${subject.id}">تعديل</button><button class="btn small ${subject.active?"warning":"success"}" data-subject-toggle="${subject.id}">${subject.active?"إيقاف":"تفعيل"}</button><button class="btn small danger" data-subject-delete="${subject.id}">حذف</button></div></article>`;}).join("")}</section>`;
  el("subject-add").onclick=()=>openSubjectEditor();
  document.querySelectorAll("[data-subject-edit]").forEach(button=>button.onclick=()=>openSubjectEditor(button.dataset.subjectEdit));
  document.querySelectorAll("[data-subject-toggle]").forEach(button=>button.onclick=()=>{const item=subjectById(button.dataset.subjectToggle);if(!item)return;item.active=!item.active;item.updatedAt=new Date().toISOString();logOperation(item.active?"تفعيل مادة":"إيقاف مادة",item.name);renderSubjectManagement();});
  document.querySelectorAll("[data-subject-delete]").forEach(button=>button.onclick=()=>{const item=subjectById(button.dataset.subjectDelete);if(!item)return;const refs=subjectReferenceCount(item);if(refs){toast(`لا يمكن حذف المادة؛ توجد ${refs} ارتباطات محفوظة. أوقفها بدلاً من ذلك.`);return;}if(!confirm(`حذف مادة «${item.name}» نهائياً؟`))return;state.subjects=state.subjects.filter(row=>row.id!==item.id);logOperation("حذف مادة غير مرتبطة",item.name);renderSubjectManagement();});
}
