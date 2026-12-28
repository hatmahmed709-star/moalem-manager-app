"use strict";

/* سجل المواد الموحد: المعرّف ثابت، والاسم قابل للتعديل، والسجلات التاريخية لا تُحذف عند الإيقاف. */
const DEFAULT_SUBJECT_DEFINITIONS = [];

function normalizeSubjectName(value){return String(value||"").replace(/\s+/g," ").trim();}
function subjectNameMatches(subject,name){const target=normalizeSubjectName(name).toLocaleLowerCase("ar");return [subject?.name,...(subject?.aliases||[])].some(value=>normalizeSubjectName(value).toLocaleLowerCase("ar")===target);}
function subjectById(id){return (state.subjects||[]).find(item=>item.id===id)||null;}
function subjectByName(name){return (state.subjects||[]).find(item=>subjectNameMatches(item,name))||null;}
function subjectIdForName(name){return subjectByName(name)?.id||"";}

function subjectKeyFor(id,grade){
  const subject=subjectById(id);if(!subject)return "";
  const legacy=DEFAULT_SUBJECT_DEFINITIONS.find(item=>item.id===id)?.legacyKeys?.[grade];
  return legacy||`SUBJECT_${id}_GRADE_${grade}`;
}
function subjectMetaFromKey(key){
  const legacy=CURRICULUM_SUBJECTS.find(item=>item.key===key);
  if(legacy){const registered=(state.subjects||[]).find(item=>(item.gradeIds||[]).includes(Number(legacy.grade))&&subjectNameMatches(item,legacy.subject));const fallback=registered||subjectByName(legacy.subject);return {...legacy,subject:fallback?.name||legacy.subject,subjectId:fallback?.id||"",active:fallback?.active===true&&(fallback?.gradeIds||[]).includes(Number(legacy.grade))};}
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
  if(state.userManagedSubjectsVersion!==2){
    const now=new Date().toISOString();
    const ensureCanonical=(id,name,gradeIds,icon,aliases,matchLegacyAliases=true)=>{
      let item=subjectById(id);
      if(!item)item=state.subjects.find(row=>normalizeSubjectName(row.name)===name||(matchLegacyAliases&&aliases.some(alias=>subjectNameMatches(row,alias))));
      if(!item){item={id,name,gradeIds:[...gradeIds],icon,active:true,aliases:[...aliases],createdAt:now,updatedAt:now};state.subjects.push(item);}
      else{item.aliases=[...new Set([...(item.aliases||[]),...(item.name!==name?[item.name]:[]),...aliases].filter(Boolean))];item.name=name;item.gradeIds=[...gradeIds];item.icon=icon;item.active=true;item.updatedAt=now;}
      changed=true;return item;
    };
    ensureCanonical("subject_arabic_reading_g1","اللغة العربية للصف الأول الابتدائي (القراءة الجديدة)",[1],"📖",["اللغة العربية (القراءة الجديدة)","اللغة العربية للصف الأول"]);
    ensureCanonical("subject_science_g4","علوم الرابع الابتدائي",[4],"🧪",["العلوم للصف الرابع","العلوم"],false);
    for(const item of state.subjects){
      if(["الرياضيات","التربية الإسلامية"].includes(normalizeSubjectName(item.name))||(["العلوم"].includes(normalizeSubjectName(item.name))&&item.id!=="subject_science_g4")){
        if(item.active!==false){item.active=false;item.updatedAt=now;changed=true;}
        if(normalizeSubjectName(item.name)==="العلوم"&&(item.gradeIds||[]).includes(4)){item.gradeIds=item.gradeIds.filter(grade=>grade!==4);changed=true;}
      }
    }
    state.userManagedSubjectsVersion=2;changed=true;
  }
  const addLegacy=(name,grades=[])=>{
    name=normalizeSubjectName(name);if(!name)return;
    const gradeNumbers=grades.map(Number);
    const preferred=gradeNumbers.length===1&&gradeNumbers[0]===1&&["اللغة العربية (القراءة الجديدة)","اللغة العربية للصف الأول"].includes(name)?state.subjects.find(row=>row.active!==false&&(row.gradeIds||[]).includes(1)&&subjectNameMatches(row,name)):gradeNumbers.length===1&&gradeNumbers[0]===4&&name==="العلوم"?state.subjects.find(row=>row.active!==false&&(row.gradeIds||[]).includes(4)&&subjectNameMatches(row,"علوم الرابع الابتدائي")):gradeNumbers.length===1&&gradeNumbers[0]===3&&name==="العلوم"?state.subjects.find(row=>(row.gradeIds||[]).includes(3)&&subjectNameMatches(row,"العلوم")):null;
    const legacyScienceThird=gradeNumbers.length===1&&gradeNumbers[0]===3&&name==="العلوم";
    let item=preferred||(legacyScienceThird?null:subjectByName(name));
    if(!item){item={id:uid("subject"),name,gradeIds:[],icon:"📚",active:false,aliases:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};state.subjects.push(item);changed=true;}
    const discoveredGrades=state.teacherSubjectProfileVersion===1&&item.active!==false?[]:grades.map(Number).filter(n=>n>=1&&n<=6);
    const next=[...new Set([...(item.gradeIds||[]),...discoveredGrades])].sort((a,b)=>a-b);
    if(JSON.stringify(next)!==JSON.stringify(item.gradeIds||[])){item.gradeIds=next;changed=true;}
  };
  for(const cls of state.classes||[]){
    const grade=GRADES.indexOf(cls.grade)+1;
    if(cls.primarySubject)addLegacy(cls.primarySubject,grade?[grade]:[]);
    for(const row of cls.subjectAssignments||[])if(Number(row.weeklyCount)>0||row.teacherId)addLegacy(row.subject,grade?[grade]:[]);
    for(const [name,count] of Object.entries(cls.subjectQuotas||{}))if(Number(count)>0)addLegacy(name,grade?[grade]:[]);
  }
  for(const [key,item] of Object.entries(state.schedule||{})){const parts=key.split("|"),cls=(state.classes||[]).find(c=>c.id===parts[1]),grade=GRADES.indexOf(cls?.grade)+1;addLegacy(item?.subject,grade?[grade]:[]);}
  for(const [key,item] of Object.entries(state.savedFullSchedule?.schedule||{})){const parts=key.split("|"),cls=(state.classes||[]).find(c=>c.id===parts[1]),grade=GRADES.indexOf(cls?.grade)+1;addLegacy(item?.subject,grade?[grade]:[]);}
  for(const row of state.grades||[]){const cls=(state.classes||[]).find(c=>c.id===row.classId);const grade=GRADES.indexOf(cls?.grade)+1;addLegacy(row.subjectName||row.subject,grade?[grade]:[]);}
  for(const key of Object.keys(state.homework||{})){const parts=key.split("|"),cls=(state.classes||[]).find(c=>c.id===parts[1]),grade=GRADES.indexOf(cls?.grade)+1;addLegacy(parts.at(-1),grade?[grade]:[]);}
  for(const [key,item] of Object.entries(state.scheduleHistory||{}))for(const [scheduleKey,slot] of Object.entries(item.schedule||{})){const cls=(state.classes||[]).find(c=>c.id===scheduleKey.split("|")[1]),grade=GRADES.indexOf(cls?.grade)+1;addLegacy(slot?.subject,grade?[grade]:[]);}
  for(const row of [...(state.curriculumDocuments||[]),...(state.curriculumArchive||[])]){const meta=CURRICULUM_SUBJECTS.find(x=>x.key===(row.subjectEnum||row.subject)),registered=subjectById(row.subjectId);addLegacy(row.subjectName||meta?.subject||registered?.name||row.subject,Number(row.gradeLevel)?[Number(row.gradeLevel)]:meta?[meta.grade]:[]);}
  for(const row of [...(state.aiPlans||[]),...(state.plans||[]),...(state.questionBank||[]),...(state.assessments||[]),...(state.educationalAids||[])]){const meta=CURRICULUM_SUBJECTS.find(x=>x.key===(row.subjectEnum||row.subject));const registered=subjectById(row.subjectId),grade=Number(row.gradeLevel)||Number(row.grade)|| (typeof row.grade==="string"?GRADES.indexOf(row.grade)+1:0)||meta?.grade||0;if(meta)addLegacy(row.subjectName||meta.subject,[grade||meta.grade]);else addLegacy(row.subjectName||registered?.name||row.subject,grade?[grade]:[]);}
  for(const subject of state.subjects){
    subject.name=normalizeSubjectName(subject.name);subject.gradeIds=[...new Set((subject.gradeIds||[]).map(Number).filter(n=>n>=1&&n<=6))];subject.aliases=Array.isArray(subject.aliases)?subject.aliases:[];
    subject.active=subject.active!==false;subject.icon=subject.icon||"📚";
    subject.shortName=normalizeSubjectName(subject.shortName||"");
    subject.description=String(subject.description||"").trim();
    subject.colorToken=String(subject.colorToken||"subject-default").trim()||"subject-default";
    subject.sortOrder=Number.isFinite(Number(subject.sortOrder))?Number(subject.sortOrder):0;
  }
  const mapId=name=>subjectIdForName(name);
  for(const cls of state.classes||[])for(const row of cls.subjectAssignments||[]){const id=mapId(row.subject);if(id&&row.subjectId!==id){row.subjectId=id;changed=true;}}
  for(const [key,item] of Object.entries(state.schedule||{})){const id=mapId(item?.subject);if(id&&item.subjectId!==id){item.subjectId=id;changed=true;}}
  for(const collection of [state.grades,state.curriculumDocuments,state.curriculumArchive,state.aiPlans,state.plans,state.questionBank,state.assessments,state.educationalAids])for(const row of collection||[]){const meta=CURRICULUM_SUBJECTS.find(x=>x.key===(row.subjectEnum||row.subject));const name=row.subjectName||meta?.subject||subjectById(row.subjectId)?.name||row.subject;const grade=Number(row.gradeLevel)||Number(row.grade)||(typeof row.grade==="string"?GRADES.indexOf(row.grade)+1:0)||meta?.grade||0;const preferred=grade===1?state.subjects.find(item=>item.active!==false&&(item.gradeIds||[]).includes(1)&&subjectNameMatches(item,name)):grade===4&&normalizeSubjectName(name)==="العلوم"?state.subjects.find(item=>item.active!==false&&(item.gradeIds||[]).includes(4)&&subjectNameMatches(item,"علوم الرابع الابتدائي")):grade===3&&normalizeSubjectName(name)==="العلوم"?state.subjects.find(item=>(item.gradeIds||[]).includes(3)&&subjectNameMatches(item,"العلوم")):null;const id=row.subjectId||preferred?.id||(grade===3&&normalizeSubjectName(name)==="العلوم"?"":mapId(name));if(id&&row.subjectId!==id){row.subjectId=id;changed=true;}}
  if(changed)persist();
  return state.subjects;
}
function subjectRenameConflict(subject,newName){
  const target=normalizeSubjectName(newName),oldName=normalizeSubjectName(subject?.name);
  if(!target||!oldName||target.toLocaleLowerCase("ar")===oldName.toLocaleLowerCase("ar"))return "";
  const duplicate=(state.subjects||[]).find(item=>item.id!==subject.id&&[item.name,...(item.aliases||[])].some(value=>normalizeSubjectName(value).toLocaleLowerCase("ar")===target.toLocaleLowerCase("ar")));
  if(duplicate)return "يوجد سجل مادة آخر بالاسم الجديد أو بأحد أسمائه السابقة.";
  for(const cls of state.classes||[]){
    const quotas=cls.subjectQuotas||{};
    if(Object.prototype.hasOwnProperty.call(quotas,oldName)&&Object.prototype.hasOwnProperty.call(quotas,target))return "يوجد توزيع حصص بالاسم الجديد داخل أحد الصفوف؛ عالج التعارض قبل إعادة التسمية.";
  }
  for(const key of Object.keys(state.homework||{})){
    const parts=key.split("|");
    if(normalizeSubjectName(parts.at(-1))!==oldName)continue;
    parts[parts.length-1]=target;
    const destination=parts.join("|");
    if(destination!==key&&Object.prototype.hasOwnProperty.call(state.homework,destination))return "يوجد سجل واجب محفوظ بالاسم الجديد لنفس الصف؛ لم تُغيّر أي بيانات.";
  }
  return "";
}
function subjectRowMatches(subject,row){
  if(!row)return false;
  if(row.subjectId===subject.id)return true;
  const meta=CURRICULUM_SUBJECTS.find(item=>item.key===(row.subjectEnum||row.subject));
  const rowGrade=Number(row.gradeLevel)||Number(row.grade)||(typeof row.grade==="string"?GRADES.indexOf(row.grade)+1:0)||meta?.grade||0;
  if(rowGrade&&!(subject.gradeIds||[]).includes(rowGrade))return false;
  if(meta)return (subject.gradeIds||[]).includes(Number(meta.grade))&&subjectNameMatches(subject,meta.subject);
  return subjectNameMatches(subject,row.subjectName||row.subject);
}
function subjectReferenceCount(subject){
  const matches=name=>subjectNameMatches(subject,name);
  let count=0;
  for(const cls of state.classes||[]){count+=(cls.subjectAssignments||[]).filter(row=>row.subjectId===subject.id||matches(row.subject)).length;for(const name of Object.keys(cls.subjectQuotas||{}))if(matches(name))count++;}
  for(const schedule of [state.schedule,state.savedFullSchedule?.schedule,...(state.scheduleHistory||[]).map(item=>item.schedule)])for(const item of Object.values(schedule||{}))if(item?.subjectId===subject.id||matches(item?.subject))count++;
  for(const list of [state.grades,state.curriculumDocuments,state.curriculumArchive,state.aiPlans,state.plans,state.questionBank,state.assessments,state.educationalAids])count+=(list||[]).filter(row=>subjectRowMatches(subject,row)).length;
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
  for(const list of [state.grades,state.curriculumDocuments,state.curriculumArchive,state.aiPlans,state.plans,state.questionBank,state.assessments,state.educationalAids])for(const row of list||[])if(subjectRowMatches(subject,row)){row.subjectId=subject.id;if(row.subjectName!==undefined)row.subjectName=newName;if(row.subject!==undefined&& !CURRICULUM_SUBJECTS.some(meta=>meta.key===row.subject))row.subject=newName;}
  const homework={};for(const [key,value] of Object.entries(state.homework||{})){const parts=key.split("|");if(normalizeSubjectName(parts.at(-1))===oldName)parts[parts.length-1]=newName;homework[parts.join("|")]=value;}state.homework=homework;
  for(const row of state.announcements||[])if(normalizeSubjectName(row.subject)===oldName)row.subject=newName;
}
function openSubjectEditor(id=""){
  ensureSubjectRegistry();const existing=id?subjectById(id):null;
  const subject=existing||{name:"",shortName:"",description:"",gradeIds:[],icon:"📚",colorToken:"subject-default",sortOrder:0,active:true};
  openModal(existing?"تعديل المادة":"إضافة مادة جديدة",`<form id="subject-editor-form">
    <div class="field"><label>اسم المادة</label><input name="name" required maxlength="60" value="${escapeHTML(subject.name)}" placeholder="اكتب اسم المادة"></div>
    <div class="field"><label>الاسم المختصر (اختياري)</label><input name="shortName" maxlength="24" value="${escapeHTML(subject.shortName||"")}" placeholder="مثال: علوم"></div>
    <div class="field"><label>وصف المادة (اختياري)</label><textarea name="description" maxlength="500" rows="3" placeholder="نبذة عن المادة وأهدافها">${escapeHTML(subject.description||"")}</textarea></div>
    <div class="field"><label>رمز المادة</label><input name="icon" maxlength="8" value="${escapeHTML(subject.icon||"📚")}" placeholder="📚"></div>
    <fieldset class="card"><legend>الصفوف التي تُدرّس فيها</legend><div class="grid two">${GRADES.map((grade,index)=>`<label class="check-line"><input type="checkbox" name="gradeIds" value="${index+1}" ${(subject.gradeIds||[]).includes(index+1)?"checked":""}> الصف ${grade}</label>`).join("")}</div></fieldset>
    <div class="form-actions"><button class="btn primary" type="submit">حفظ المادة</button><button class="btn secondary" type="button" id="cancel-subject">إلغاء</button></div>
  </form>`,root=>{
    root.querySelector("#cancel-subject").onclick=closeModal;
    root.querySelector("#subject-editor-form").onsubmit=event=>{
      event.preventDefault();const fd=new FormData(event.currentTarget),name=normalizeSubjectName(fd.get("name")),gradeIds=fd.getAll("gradeIds").map(Number),icon=String(fd.get("icon")||"📚").trim()||"📚",shortName=normalizeSubjectName(fd.get("shortName")),description=String(fd.get("description")||"").trim();
      if(!name||!gradeIds.length){toast("أدخل اسم المادة وحدد صفاً واحداً على الأقل");return;}
      const duplicate=state.subjects.find(item=>item.id!==subject.id&&([item.name,...(item.aliases||[])].some(value=>normalizeSubjectName(value).toLocaleLowerCase("ar")===name.toLocaleLowerCase("ar")) ));
      if(duplicate){toast("هذه المادة موجودة بالفعل");return;}
      const oldName=normalizeSubjectName(subject.name);
      if(existing){const conflict=subjectRenameConflict(subject,name);if(conflict){toast(conflict);return;}subject.aliases=[...new Set([...(subject.aliases||[]),oldName].filter(Boolean))];subject.name=name;subject.shortName=shortName;subject.description=description;subject.gradeIds=gradeIds;subject.icon=icon;subject.colorToken=subject.colorToken||"subject-default";subject.sortOrder=Number.isFinite(Number(subject.sortOrder))?Number(subject.sortOrder):0;subject.updatedAt=new Date().toISOString();renameSubjectReferences(subject,oldName,name);}
      else state.subjects.push({id:uid("subject"),name,shortName,description,gradeIds,icon,colorToken:"subject-default",sortOrder:state.subjects.length,active:true,aliases:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
      logOperation(existing?"تعديل مادة دراسية":"إضافة مادة دراسية",name);closeModal();navigate("subjectsManagement");
    };
  });
}
function openSubjectDeleteConfirmation(item){
  const words=["قلم","كتاب","دفتر","مسطرة","سبورة","مدرسة","ممحاة","حقيبة"];
  const word=words[Math.floor(Math.random()*words.length)];
  const token=`${word} ${Math.floor(100+Math.random()*900)}`;
  openModal("تأكيد حذف المادة",`
    <form id="subject-delete-confirm-form">
      <div class="notice warning">أنت على وشك حذف المادة «${escapeHTML(item.name)}» نهائياً. لا يمكن التراجع عن هذه العملية.</div>
      <p>اكتب رمز التأكيد التالي كما يظهر تماماً:</p>
      <div class="subject-delete-token" dir="ltr"><strong>${token}</strong></div>
      <div class="field"><label for="subject-delete-token-input">رمز التأكيد</label><input id="subject-delete-token-input" name="token" type="text" autocomplete="off" spellcheck="false" placeholder="اكتب الرمز هنا" required></div>
      <div class="form-actions"><button id="subject-delete-confirm-button" class="btn danger" type="submit" disabled>حذف المادة نهائياً</button><button id="subject-delete-cancel" class="btn secondary" type="button">إلغاء</button></div>
    </form>`,root=>{
      const form=root.querySelector("#subject-delete-confirm-form");
      const input=root.querySelector("#subject-delete-token-input");
      const confirmButton=root.querySelector("#subject-delete-confirm-button");
      input.oninput=()=>{confirmButton.disabled=input.value.trim()!==token;};
      root.querySelector("#subject-delete-cancel").onclick=closeModal;
      form.onsubmit=event=>{
        event.preventDefault();
        if(input.value.trim()!==token)return;
        const current=subjectById(item.id);if(!current){closeModal();renderSubjectManagement();return;}
        const refs=subjectReferenceCount(current);
        if(refs){closeModal();toast(`تعذر الحذف؛ أصبحت للمادة ${refs} ارتباطات محفوظة. أوقفها بدلاً من ذلك.`);renderSubjectManagement();return;}
        state.subjects=state.subjects.filter(row=>row.id!==current.id);
        logOperation("حذف مادة غير مرتبطة",current.name);
        closeModal();renderSubjectManagement();
      };
    });
}

function renderSubjectDetails(){
  const subject=subjectById(routeContext.subjectId);
  if(!subject){
    el("main-content").innerHTML=renderHeader("ملف المادة","تعذر العثور على المادة المطلوبة")+emptyState("📚","المادة غير موجودة","ربما أُزيلت أو تغير سجلها.")+'<button class="btn secondary" data-go="subjectsManagement">العودة إلى إدارة المواد</button>';
    return;
  }
  const matches=row=>!!row&&(row.subjectId===subject.id||subjectRowMatches(subject,row));
  const assignments=(state.classes||[]).flatMap(cls=>classSubjectAssignments(cls).filter(row=>row.subjectId===subject.id||subjectNameMatches(subject,row.subject)).map(row=>({cls,row})));
  const books=(state.curriculumDocuments||[]).filter(matches);
  const archivedBooks=(state.curriculumArchive||[]).filter(matches);
  const plans=(state.plans||[]).filter(matches).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
  const smartPlans=(state.aiPlans||[]).filter(matches);
  const lessons=Object.values(state.schedule||{}).filter(matches);
  const grades=(subject.gradeIds||[]).map(n=>GRADES[n-1]).filter(Boolean);
  const assignmentMarkup=assignments.length?assignments.map(({cls,row})=>{
    const teacher=byId(state.teachers,row.teacherId);
    return '<article class="list-item"><div><strong>'+escapeHTML(classLabel(cls))+'</strong><small>'+(teacher?escapeHTML(teacher.name):"لم يحدد المعلم")+' • '+(Number(row.weeklyCount)||0)+' حصة أسبوعية</small></div><span class="pill">'+escapeHTML(cls.grade||"")+'</span></article>';
  }).join(""):emptyState("🏫","لا توجد إسنادات صفية","اربط المادة بالصفوف وحدد عدد الحصص من إعدادات الصف.");
  const bookMarkup=books.length?books.map(book=>'<article class="list-item"><div><strong>'+escapeHTML(book.title||"كتاب دون عنوان")+'</strong><small>'+escapeHTML(curriculumRoleLabel(book.role))+' • '+escapeHTML(curriculumStatusLabel(book.status))+'</small></div><button class="btn small secondary" data-subject-book-open="'+escapeHTML(book.id)+'">فتح الكتاب</button></article>').join(""):emptyState("📖","لا توجد كتب مرتبطة","يمكن إضافة كتب المنهج والأنشطة من مكتبة الكتب.");
  const planMarkup=plans.length?plans.slice(0,8).map(plan=>'<article class="list-item"><div><strong>'+escapeHTML(plan.title||"تحضير دون عنوان")+'</strong><small>'+escapeHTML(plan.grade||"")+' • '+fmtDate(plan.date)+'</small></div><button class="btn small secondary" data-subject-plan-open="'+escapeHTML(plan.id)+'">عرض التحضير</button></article>').join(""):emptyState("📝","لا توجد تحاضير محفوظة","ستظهر هنا الخطط المرتبطة بهذه المادة.");
  let html=renderHeader(subject.name,subject.description||"ملف المادة ومصادرها وسجلاتها التعليمية");
  html+='<div class="toolbar no-print"><button class="btn secondary" id="subject-details-back">→ إدارة المواد</button><button class="btn primary" id="subject-details-plans">＋ تحضير جديد</button><button class="btn secondary" id="subject-details-books">📚 مكتبة الكتب</button></div>';
  html+='<section class="subject-admin-hero"><div><span class="subject-admin-kicker">الملف التعليمي للمادة</span><h2>'+escapeHTML(subject.shortName||subject.name)+'</h2><p>'+escapeHTML(subject.description||"لم يُضف وصف للمادة بعد.")+'</p><small>الصفوف: '+escapeHTML(grades.join("، ")||"غير محددة")+'</small></div><div class="subject-admin-emblem">'+escapeHTML(subject.icon||"📚")+'</div></section>';
  html+='<section class="subject-admin-stats"><article><strong>'+assignments.length+'</strong><span>إسنادات صفية</span></article><article><strong>'+books.length+'</strong><span>كتب نشطة</span></article><article><strong>'+plans.length+'</strong><span>تحاضير محفوظة</span></article><article><strong>'+smartPlans.length+'</strong><span>خطط ذكية</span></article></section>';
  html+='<div class="subject-admin-notice"><strong>سلامة السجلات</strong><span>هذا الملف يعرض الروابط الموجودة في سجلات التطبيق الحالية. لا ينشئ نسخاً موازية للدرجات أو الواجبات أو الحصص، ولا يغيّر البيانات التاريخية.</span></div>';
  html+='<h3 class="section-title">الصفوف والإسنادات</h3><section class="list">'+assignmentMarkup+'</section>';
  html+='<h3 class="section-title">الكتب والمناهج</h3><section class="list">'+bookMarkup+'</section>';
  html+='<p class="muted">كتب مؤرشفة محفوظة: '+archivedBooks.length+' • حصص في الجدول الحالي: '+lessons.length+'</p>';
  html+='<h3 class="section-title">التحاضير والخطط</h3><section class="list">'+planMarkup+'</section>';
  html+='<div class="toolbar no-print"><button class="btn secondary" id="subject-details-progress">📈 سجل إنجاز المنهج</button><button class="btn secondary" id="subject-details-schedule">🗓️ الجدول اليومي</button></div>';
  el("main-content").innerHTML=html;
  el("subject-details-back").onclick=()=>navigate("subjectsManagement");
  el("subject-details-plans").onclick=()=>navigate("plans",{subject:subject.name});
  el("subject-details-books").onclick=()=>navigate("curriculumDocuments");
  el("subject-details-progress").onclick=()=>navigate("curriculumProgress");
  el("subject-details-schedule").onclick=()=>navigate("todaySchedule");
  document.querySelectorAll("[data-subject-book-open]").forEach(button=>button.onclick=()=>openStoredCurriculum(button.dataset.subjectBookOpen));
  document.querySelectorAll("[data-subject-plan-open]").forEach(button=>button.onclick=()=>openPlanPreview(byId(state.plans,button.dataset.subjectPlanOpen)));
}

function renderSubjectManagement(){
  ensureSubjectRegistry();
  const all=state.subjects||[],showArchived=routeContext.showArchived===true;
  const activeCount=all.filter(item=>item.active!==false).length,archivedCount=all.length-activeCount;
  const subjects=all.filter(item=>showArchived?item.active===false:item.active!==false).slice().sort((a,b)=>(Number(a.sortOrder)||0)-(Number(b.sortOrder)||0)||a.name.localeCompare(b.name,"ar"));
  el("main-content").innerHTML=`${renderHeader("إدارة المواد","تنظيم المواد الدراسية وربطها بالصفوف والمناهج")}
    <section class="subject-admin-hero">
      <div><span class="subject-admin-kicker">إدارة المحتوى الدراسي</span><h2>سجل المواد الدراسية</h2><p>أضف المواد التي تدرسها، وحدد صفوفها، واحتفظ بالسجلات التاريخية.</p></div>
      <div class="subject-admin-emblem" aria-hidden="true">📚</div>
    </section>
    <section class="subject-admin-stats">
      <article><strong>${activeCount}</strong><span>مواد مفعلة</span></article>
      <article><strong>${archivedCount}</strong><span>مواد مؤرشفة</span></article>
      <article><strong>${all.length}</strong><span>إجمالي المواد</span></article>
    </section>
    <div class="subject-admin-toolbar">
      <button id="subject-add" class="btn primary">＋ إضافة مادة</button>
      <button id="subject-archive-toggle" class="btn secondary">${showArchived?"عرض المواد المفعلة":"المواد المؤرشفة"} · ${showArchived?activeCount:archivedCount}</button>
      <button class="btn secondary" data-go="materials">العودة إلى المواد ‹</button>
      <div class="field subject-admin-search"><label for="subject-search">البحث عن مادة</label><input id="subject-search" type="search" placeholder="ابحث بالاسم أو الصف..." autocomplete="off"></div>
    </div>
    <div class="subject-admin-notice"><strong>حفظ السجلات</strong><span>إيقاف المادة يخفيها من الاختيارات والعمليات الجديدة، لكنه لا يحذف درجاتها أو حصصها أو كتبها وسجلاتها السابقة. لا يمكن حذف مادة مرتبطة بسجلات محفوظة.</span></div>
    <div class="subject-admin-list-heading"><h3>${showArchived?"المواد المؤرشفة":"المواد المفعلة"}</h3><span>${subjects.length} مادة</span></div>
    ${subjects.length?`<section class="subject-admin-list">${subjects.map(subject=>{const refs=subjectReferenceCount(subject),grades=(subject.gradeIds||[]).map(n=>GRADES[n-1]).join("، ")||"لم تحدد صفوف";return `
      <article class="subject-admin-item">
        <div class="subject-admin-symbol">${escapeHTML(subject.icon||"📚")}</div>
        <div class="subject-admin-info"><strong>${escapeHTML(subject.name)}</strong>${subject.shortName?`<small>الاسم المختصر: ${escapeHTML(subject.shortName)}</small>`:""}${subject.description?`<small>${escapeHTML(subject.description)}</small>`:""}<small>الصفوف: ${escapeHTML(grades)}</small><small>${refs} ارتباط محفوظ</small></div>
        <span class="subject-admin-status ${subject.active?"is-active":"is-archived"}">${subject.active?"مفعلة":"مؤرشفة"}</span>
        <div class="subject-admin-actions">
          <button class="btn small primary" data-subject-open="${subject.id}">فتح الملف</button>
          <button class="btn small secondary" data-subject-edit="${subject.id}">تعديل</button>
          <button class="btn small ${subject.active?"warning":"success"}" data-subject-toggle="${subject.id}">${subject.active?"إيقاف":"استعادة"}</button>
          <button class="btn small danger" data-subject-delete="${subject.id}">حذف</button>
        </div>
      </article>`;}).join("")}</section><div id="subject-search-empty" class="empty-state" hidden>لا توجد نتائج مطابقة لبحثك.</div>`:emptyState("📚",showArchived?"لا توجد مواد مؤرشفة":"لا توجد مواد مفعلة",showArchived?"ستظهر هنا المواد التي أوقفتها ويمكن استعادتها لاحقاً.":"أضف المادة وحدد الصفوف التي تُدرّس فيها.")}`;
  const search=el("subject-search");if(search)search.oninput=()=>{const query=normalizeSubjectName(search.value).toLocaleLowerCase("ar");let visible=0;document.querySelectorAll(".subject-admin-item").forEach(card=>{const matches=!query||card.textContent.toLocaleLowerCase("ar").includes(query);card.hidden=!matches;if(matches)visible++;});const empty=el("subject-search-empty");if(empty)empty.hidden=visible>0;};
  el("subject-add").onclick=()=>openSubjectEditor();
  el("subject-archive-toggle").onclick=()=>navigate("subjectsManagement",{showArchived:!showArchived});
  document.querySelectorAll("[data-subject-open]").forEach(button=>button.onclick=()=>navigate("subjectDetails",{subjectId:button.dataset.subjectOpen}));
  document.querySelectorAll("[data-subject-edit]").forEach(button=>button.onclick=()=>openSubjectEditor(button.dataset.subjectEdit));
  document.querySelectorAll("[data-subject-toggle]").forEach(button=>button.onclick=()=>{const item=subjectById(button.dataset.subjectToggle);if(!item)return;const refs=subjectReferenceCount(item),nextActive=!item.active;const message=nextActive?`استعادة مادة «${item.name}» وإظهارها مجدداً في الاختيارات؟`:`إيقاف مادة «${item.name}»؟\\n\\nلها ${refs} ارتباط محفوظ. سيقتصر الإيقاف على منع استخدامها في العمليات الجديدة، ولن تُحذف درجات أو حصص أو كتب أو سجلات سابقة.`;if(!confirm(message))return;item.active=nextActive;item.updatedAt=new Date().toISOString();logOperation(item.active?"استعادة مادة":"إيقاف مادة",`${item.name} • ${refs} ارتباط محفوظ`);renderSubjectManagement();});
  document.querySelectorAll("[data-subject-delete]").forEach(button=>button.onclick=()=>{
    const item=subjectById(button.dataset.subjectDelete);if(!item)return;
    const refs=subjectReferenceCount(item);
    if(refs){toast(`لا يمكن حذف المادة؛ توجد ${refs} ارتباطات محفوظة. أوقفها أو أزل ارتباطاتها أولاً.`);return;}
    openSubjectDeleteConfirmation(item);
  });
}
