"use strict";

/* سجل المواد الموحد: المعرّف ثابت، والاسم قابل للتعديل، والسجلات التاريخية لا تُحذف عند الإيقاف. */
const DEFAULT_SUBJECT_DEFINITIONS = [];

const DEFAULT_TEACHING_STRATEGIES = [
{id:"strategy_modeling",name:"النمذجة",type:"MODELING",category:"التوضيح والأداء",description:"يعرض المعلم أداءً أو تفكيراً نموذجياً، ثم ينقل التلميذ تدريجياً من المشاهدة إلى الاستقلال.",objectives:["إتقان خطوات أداء محدد","إظهار التفكير المؤدي إلى الحل","تقليل أخطاء البداية"],whenToUse:"عند تعليم مهارة جديدة أو حل مسألة أو تنفيذ تجربة أو سلوك صفي.",executionSteps:["عرض النموذج","التفكير بصوت مسموع","الممارسة الموجهة","الممارسة المستقلة","التقويم والتغذية الراجعة"],teacherRole:"يعرض نموذجاً صحيحاً ويكشف طريقة التفكير ثم يقلل الدعم تدريجياً.",pupilRole:"يراقب ويسأل ويطبق بمساندة ثم يؤدي باستقلال.",materials:["نموذج أداء","سبورة أو شاشة","أدوات المهارة","بطاقة خطوات"],assessment:["قائمة تحقق","ملاحظة الاستقلال","تغذية راجعة محددة"],advantages:["يوضح الأداء المتوقع","يدعم الانتقال للاستقلال"],challenges:["النموذج غير الدقيق يرسخ الخطأ","يحتاج وقتاً للممارسة"],modelingTypes:[{id:"skill",label:"نمذجة مهارة",description:"عرض خطوات مهارة عملية أو لغوية."},{id:"thinking",label:"نمذجة التفكير",description:"إظهار التفكير بصوت مسموع أثناء التحليل."},{id:"problem_solving",label:"نمذجة حل مسألة",description:"فهم المسألة واختيار الحل والتحقق."},{id:"experiment",label:"نمذجة تجربة",description:"عرض تجربة آمنة وتسجيل الملاحظة."},{id:"behavior",label:"نمذجة سلوك أو أداء",description:"عرض السلوك الصفي المتوقع."}],modelingStages:[{id:"demonstration",title:"عرض النموذج",description:"عرض الأداء كاملاً أو على أجزاء."},{id:"think_aloud",title:"التفكير بصوت مسموع",description:"شرح ما يلاحظه المعلم وسبب كل خطوة."},{id:"guided_practice",title:"الممارسة الموجهة",description:"أداء التلميذ بمساندة المعلم."},{id:"independent_practice",title:"الممارسة المستقلة",description:"تنفيذ التلميذ للمهمة بنفسه."},{id:"assessment_feedback",title:"التقويم والتغذية الراجعة",description:"قياس الأداء وتصحيح محدد وفرصة للمحاولة."}],active:true},
{id:"strategy_inquiry",name:"الاستقصاء",type:"INQUIRY",category:"البحث والاكتشاف",description:"سؤال أو ظاهرة يجمع التلاميذ حولها أدلة للوصول إلى تفسير.",objectives:["تنمية السؤال والملاحظة","بناء استنتاج يستند إلى دليل"],whenToUse:"في العلوم والملاحظة والمقارنة واكتشاف الأنماط.",executionSteps:["صياغة سؤال","توقع النتيجة","اختبار آمن","جمع الملاحظات","مناقشة الأدلة والاستنتاج"],teacherRole:"يوجه السؤال ويضمن السلامة.",pupilRole:"يتوقع ويلاحظ ويسجل ويستنتج.",materials:["أدوات آمنة","عينات أو صور","جدول ملاحظات"],assessment:["جودة السؤال","دقة الملاحظات","الاستدلال بالدليل"],advantages:["يعزز الفضول","يبني التفكير بالدليل"],challenges:["يحتاج وقتاً وتنظيماً"],active:true},
{id:"strategy_scaffolded",name:"التدريس المتدرج بالدعم",type:"SCAFFOLDED",category:"الدعم والتمايز",description:"مساعدة مؤقتة تتناقص كلما تحسن أداء التلميذ.",objectives:["تمكين التلميذ من المهمة","نقل المسؤولية تدريجياً"],whenToUse:"عند وجود فجوة تعلم أو مهمة متعددة الخطوات.",executionSteps:["تشخيص الأداء","تقديم مثال أو تلميح","ممارسة بمساندة","تقليل التلميحات","أداء مستقل"],teacherRole:"يشخص الحاجة ويسحب الدعم تدريجياً.",pupilRole:"يستخدم المساندة ثم يحاول مستقلاً.",materials:["بطاقات تلميح","أمثلة محلولة","قائمة خطوات"],assessment:["مقدار الدعم","مستوى الاستقلال"],advantages:["يراعي الفروق الفردية"],challenges:["الدعم الزائد يحد الاستقلال"],active:true},
{id:"strategy_concrete",name:"التعلم المحسوس",type:"CONCRETE",category:"التعلم بالممارسة",description:"تحويل المفهوم المجرد إلى خبرة يلمسها التلميذ أو يجربها.",objectives:["بناء فهم أولي","ربط الخبرة بالتمثيل"],whenToUse:"عند تقديم مفهوم جديد أو صعب التجريد.",executionSteps:["تهيئة الأدوات","استكشاف منضبط","ملاحظة ومقارنة","الانتقال للرسم أو الرمز","التحقق من الفهم"],teacherRole:"يختار أدوات آمنة ويطرح أسئلة موجهة.",pupilRole:"يلمس ويصنف ويجرب ويصف.",materials:["مكعبات","بطاقات","نماذج"],assessment:["ملاحظة الأداء","التصنيف","شرح العلاقة"],advantages:["يقرب المفاهيم المجردة"],challenges:["يحتاج تجهيزاً وتوجيهاً"],active:true},
{id:"strategy_visual",name:"التعلم البصري",type:"VISUAL",category:"التفكير والتمثيل",description:"تنظيم المعلومات بصور ومخططات وعلاقات مرئية.",objectives:["تمييز العلاقات","تنظيم المعلومات"],whenToUse:"للتسلسل والتصنيف والمقارنة والمفردات.",executionSteps:["عرض مخطط","توجيه الملاحظة","بناء الروابط","إكمال جزء محذوف","إنشاء تمثيل"],teacherRole:"ينتقي رسوماً دقيقة ويشرح الرموز.",pupilRole:"يلاحظ ويقارن ويربط ويرسم.",materials:["صور","خرائط مفاهيم","مخططات"],assessment:["قراءة المخطط","إكمال العلاقات"],advantages:["ينظم الأفكار"],challenges:["التصميم المزدحم مشتت"],active:true},
{id:"strategy_gamified",name:"التعلم باللعب",type:"GAMIFIED",category:"التفاعل والتحفيز",description:"توظيف قواعد وتحديات لتحقيق ناتج تعلم محدد.",objectives:["زيادة المشاركة","تثبيت المهارة"],whenToUse:"للمراجعة والتدريب وبناء الدافعية.",executionSteps:["تحديد الناتج","اختيار اللعبة والقواعد","عرض مثال","تنفيذ جولات","مناقشة التعلم"],teacherRole:"يضبط الوقت والقواعد ويضمن مشاركة الجميع.",pupilRole:"يلتزم بالقواعد ويتعاون ويبرر.",materials:["بطاقات أسئلة","مكعبات","لوحة نقاط"],assessment:["دقة الإجابة","المشاركة"],advantages:["يرفع التفاعل"],challenges:["قد تطغى المنافسة على الهدف"],active:true},
{id:"strategy_peer",name:"التعلم بالأقران",type:"PEER",category:"التعاون",description:"تعلم في أزواج يتبادل فيه التلاميذ الشرح والممارسة.",objectives:["تنمية التواصل","تعميق الفهم"],whenToUse:"في التدريب والمراجعة والمهام متعددة الخطوات.",executionSteps:["تحديد الأدوار","تكوين أزواج","عرض نموذج تعاون","تنفيذ المهمة وتبادل الأدوار","عرض النتائج"],teacherRole:"يراقب جودة الشرح وتوازن المشاركة.",pupilRole:"يشرح ويستمع ويسأل ويتحقق.",materials:["بطاقات مهام","أوراق مشتركة"],assessment:["التعاون","صحة الحل","الشرح الفردي"],advantages:["يوفر دعماً قريباً"],challenges:["قد يعتمد أحدهما على الآخر"],active:true},
{id:"strategy_storytelling",name:"السرد القصصي",type:"STORYTELLING",category:"اللغة والخيال",description:"تقديم المفهوم في قصة ذات مشكلة وشخصيات وأحداث.",objectives:["ربط المعرفة بسياق","تنمية التعبير"],whenToUse:"للقراءة والمفردات والقيم والعلوم.",executionSteps:["تقديم موقف","طرح مشكلة","جمع التوقعات","استكمال القصة","استخلاص المفهوم"],teacherRole:"يروي ويطرح أسئلة مفتوحة.",pupilRole:"يتوقع ويتحدث ويرتب الأحداث.",materials:["صور","بطاقات شخصيات","قصة"],assessment:["ترتيب الأحداث","استخراج المفهوم"],advantages:["يدعم اللغة والخيال"],challenges:["يجب ألا يبتعد عن ناتج الدرس"],active:true},
{id:"strategy_spaced",name:"التكرار المتباعد",type:"SPACED_REPETITION",category:"التثبيت والاسترجاع",description:"توزيع الاسترجاع والمراجعة على فترات.",objectives:["تقوية الاستدعاء","كشف مواطن النسيان"],whenToUse:"للحروف والمفردات والحقائق والمهارات الأساسية.",executionSteps:["تحديد العناصر","استرجاع قصير","مراجعة لاحقة","زيادة الفاصل مع الإتقان","إعادة العناصر المتعثرة"],teacherRole:"يخطط مراجعات ويرصد التعثر.",pupilRole:"يسترجع ثم يتحقق ويصحح.",materials:["بطاقات استرجاع","أسئلة قصيرة"],assessment:["نسبة الاسترجاع","الاحتفاظ عبر الأيام"],advantages:["يدعم الاحتفاظ طويل المدى"],challenges:["يتطلب انتظاماً"],active:true},
{id:"strategy_kinesthetic",name:"التعلم الحركي",type:"KINESTHETIC",category:"التعلم بالممارسة",description:"إشراك الحركة المنظمة في بناء المفهوم.",objectives:["ربط الحركة بالمفهوم","تنويع المشاركة"],whenToUse:"للاتجاهات والتسلسل والحروف والأعداد.",executionSteps:["تحديد حركة","شرح السلامة","عرض الحركة","تنفيذها","ربطها بالرمز"],teacherRole:"ينظم المكان ويضبط السلامة.",pupilRole:"ينفذ الحركة ويصف علاقتها.",materials:["بطاقات أرضية","مساحة آمنة"],assessment:["تنفيذ الحركة","تفسير العلاقة"],advantages:["يدعم النشاط والانتباه"],challenges:["يتطلب إدارة مكانية"],active:true}
];

function ensureTeachingStrategyRegistry(){
  if(!Array.isArray(state.teachingStrategies))state.teachingStrategies=[];
  if(!Array.isArray(state.lessonStrategyPlans))state.lessonStrategyPlans=[];
  if(state.teachingStrategiesInitialized!==true){
    if(!state.teachingStrategies.length)state.teachingStrategies=structuredClone(DEFAULT_TEACHING_STRATEGIES);
    state.teachingStrategiesInitialized=true;
  }
  const seen=new Set();
  state.teachingStrategies=state.teachingStrategies.filter(strategy=>{
    if(!strategy||!strategy.id||seen.has(strategy.id))return false;
    seen.add(strategy.id);
    for(const key of ["objectives","executionSteps","materials","assessment","advantages","challenges"])if(!Array.isArray(strategy[key]))strategy[key]=[];
    strategy.active=strategy.active!==false;
    return true;
  });
  const validStrategyIds=new Set(state.teachingStrategies.map(strategy=>strategy.id));
  const validLessonIds=new Set((state.curriculumLessons||[]).map(lesson=>lesson.id));
  const seenLinks=new Set();
  state.lessonStrategyPlans=state.lessonStrategyPlans.filter(link=>{
    if(!link||!validLessonIds.has(link.lessonId)||!validStrategyIds.has(link.strategyId))return false;
    const key=link.lessonId+"::"+link.strategyId;
    if(seenLinks.has(key))return false;
    seenLinks.add(key);
    return true;
  });
  return state.teachingStrategies;
}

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
  for(const list of [state.curriculumUnits,state.curriculumLessons,state.lessonSkillAssessments,state.lessonInterventionPlans])count+=(list||[]).filter(row=>row?.subjectId===subject.id).length;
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

function openSkillInterventionPlan(subject,item,classIds){
  state.lessonInterventionPlans ||= [];
  const latestByStudent=new Map();
  (state.lessonSkillAssessments||[]).filter(row=>row.subjectId===subject.id&&Number(row.gradeId)===Number(item.gradeId)&&classIds.has(row.classId)&&String(row.skillName||row.skillId||"").trim().toLocaleLowerCase("ar")===item.skill.trim().toLocaleLowerCase("ar")).slice().sort((a,b)=>String(a.assessedAt||"").localeCompare(String(b.assessedAt||""))).forEach(row=>latestByStudent.set(row.studentId,row));
  const treatment=[...latestByStudent.values()].filter(row=>["not_yet","developing"].includes(row.level));
  const enrichment=[...latestByStudent.values()].filter(row=>["mastered","advanced"].includes(row.level));
  const targetSummary=(rows)=>rows.map(row=>byId(state.students,row.studentId)?.fullName||"تلميذ").join("، ");
  const existing=state.lessonInterventionPlans.filter(plan=>plan.subjectId===subject.id&&Number(plan.gradeId)===Number(item.gradeId)&&plan.skill.toLocaleLowerCase("ar")===item.skill.toLocaleLowerCase("ar")&&plan.status!=="completed");
  const body='<form id="skill-intervention-form"><p class="muted">المهارة: <strong>'+escapeHTML(item.skill)+'</strong> — '+escapeHTML(gradeLabel(item.gradeId))+'</p><div class="field"><label>نوع الخطة</label><select name="type"><option value="remedial">علاجية — لم يكتسب / في طور الإتقان ('+treatment.length+')</option><option value="enrichment">إثرائية — متقن / متقدم ('+enrichment.length+')</option></select></div><div class="field"><label>الهدف التعليمي</label><textarea name="objective" required maxlength="500" rows="2" placeholder="مثال: أن يقرأ التلميذ الكلمات المستهدفة قراءة صحيحة باستقلال."></textarea></div><div class="field"><label>الإجراءات والأنشطة</label><textarea name="activities" required maxlength="1200" rows="4" placeholder="1. نمذجة المهارة.&#10;2. ممارسة موجهة.&#10;3. نشاط فردي.&#10;4. تقويم قصير وإعادة متابعة."></textarea></div><div class="grid two"><div class="field"><label>مدة التنفيذ (أيام)</label><input name="duration" type="number" min="1" max="30" value="5" required></div><div class="field"><label>تاريخ المراجعة</label><input name="reviewDate" type="date" value="'+new Date(Date.now()+5*86400000).toISOString().slice(0,10)+'" required></div></div><div class="field"><label>الوسائل التعليمية</label><input name="materials" maxlength="300" placeholder="بطاقات، صور، أدوات محسوسة..."></div><div class="field"><label>استراتيجية التدريس</label><select name="strategy"><option value="النمذجة">النمذجة</option><option value="التدريس المتدرج بالدعم">التدريس المتدرج بالدعم</option><option value="التعلم التعاوني">التعلم التعاوني</option><option value="الاستقصاء">الاستقصاء</option><option value="التعلم بالممارسة">التعلم بالممارسة</option></select></div><p id="skill-plan-target-count" class="muted">سيتم تحديد التلاميذ وفق نوع الخطة.</p><button class="btn primary" type="submit">حفظ الخطة ومتابعتها</button></form>';
  openModal("إنشاء خطة علاجية / إثرائية",body,root=>{
    const form=root.querySelector("#skill-intervention-form"),type=form.elements.type,count=root.querySelector("#skill-plan-target-count");
    const update=()=>{const rows=type.value==="remedial"?treatment:enrichment;count.textContent="التلاميذ المستهدفون: "+rows.length+(rows.length?" — "+targetSummary(rows):" — لا توجد سجلات تقييم مؤهلة لهذا النوع بعد.");};
    type.onchange=update;update();
    form.onsubmit=event=>{
      event.preventDefault();const rows=type.value==="remedial"?treatment:enrichment;
      if(!rows.length){toast("لا توجد نتائج تقييم مسجلة تكفي لاختيار تلاميذ هذه الخطة. سجّل متابعة المهارة أولاً.");return;}
      const data=new FormData(form),now=new Date().toISOString(),previous=structuredClone(state.lessonInterventionPlans);
      state.lessonInterventionPlans.push({id:uid("skill_plan"),subjectId:subject.id,gradeId:Number(item.gradeId),skill:item.skill,type:type.value,studentIds:rows.map(row=>row.studentId),classIds:[...new Set(rows.map(row=>row.classId))],objective:String(data.get("objective")||"").trim(),activities:String(data.get("activities")||"").trim(),durationDays:Number(data.get("duration")),reviewDate:String(data.get("reviewDate")||""),materials:String(data.get("materials")||"").trim(),strategy:String(data.get("strategy")||""),status:"active",progress:[],createdAt:now,updatedAt:now});
      if(!persist()){state.lessonInterventionPlans=previous;return;}
      closeModal();toast("تم حفظ الخطة وربطها بالتلاميذ المستهدفين.");renderSubjectDetails();
    };
  });
}
function recordSkillInterventionProgress(planId){
  state.lessonInterventionPlans ||= [];
  const plan=state.lessonInterventionPlans.find(row=>row.id===planId);if(!plan)return;
  const pupils=(plan.studentIds||[]).map(id=>byId(state.students,id)).filter(Boolean);
  if(!pupils.length){toast("لا يوجد تلاميذ حاليون مرتبطون بهذه الخطة.");return;}
  const pupilOptions=pupils.map(student=>'<option value="'+escapeHTML(student.id)+'">'+escapeHTML(student.fullName||"تلميذ دون اسم")+'</option>').join("");
  const body='<form id="skill-plan-progress-form"><div class="field"><label>التلميذ</label><select name="studentId" required>'+pupilOptions+'</select></div><div class="field"><label>مستوى التقدم الحالي</label><select name="level" required><option value="not_yet">لم يكتسب بعد</option><option value="developing">في طور الإتقان</option><option value="mastered">متقن</option><option value="advanced">متقدم</option></select></div><div class="field"><label>الدليل أو ملاحظة المتابعة</label><textarea name="note" rows="3" maxlength="700" required placeholder="ما الذي أنجزه التلميذ؟ وما الدعم الذي ما زال يحتاجه؟"></textarea></div><button class="btn primary" type="submit">حفظ متابعة التلميذ</button></form>';
  openModal("متابعة فردية للخطة — "+escapeHTML(plan.skill),body,root=>{
    root.querySelector("#skill-plan-progress-form").onsubmit=event=>{
      event.preventDefault();const form=event.currentTarget,data=new FormData(form),studentId=String(data.get("studentId")||""),note=String(data.get("note")||"").trim(),level=String(data.get("level")||"");
      if(!plan.studentIds.includes(studentId)||!note||!["not_yet","developing","mastered","advanced"].includes(level)){toast("تحقق من التلميذ ومستوى التقدم والملاحظة.");return;}
      const previous=structuredClone(state.lessonInterventionPlans),now=new Date().toISOString();
      plan.progress||=[];plan.progress.push({id:uid("skill_plan_progress"),studentId,level,note,recordedAt:now});plan.updatedAt=now;
      if(!persist()){state.lessonInterventionPlans=previous;return;}
      closeModal();toast("تم حفظ متابعة التلميذ ضمن الخطة.");renderSubjectDetails();
    };
  });
}
function completeSkillInterventionPlan(planId){
  state.lessonInterventionPlans ||= [];
  const plan=state.lessonInterventionPlans.find(row=>row.id===planId);if(!plan||plan.status==="completed")return;
  if(!confirm("اعتماد إكمال الخطة؟ ستبقى محفوظة في السجل."))return;
  const previous=structuredClone(state.lessonInterventionPlans);plan.status="completed";plan.completedAt=new Date().toISOString();plan.updatedAt=plan.completedAt;
  if(!persist()){state.lessonInterventionPlans=previous;return;}
  toast("تم إكمال الخطة مع الاحتفاظ بسجلها.");renderSubjectDetails();
}

function buildSkillInterventionOutcome(plan){
  const rank={not_yet:0,developing:1,mastered:2,advanced:3};
  const label={not_yet:"لم يكتسب بعد",developing:"في طور الإتقان",mastered:"متقن",advanced:"متقدم"};
  const pupils=(plan.studentIds||[]).map(id=>byId(state.students,id)).filter(Boolean);
  const rows=pupils.map(student=>{
    const assessments=(state.lessonSkillAssessments||[]).filter(row=>row.subjectId===plan.subjectId&&row.studentId===student.id&&(plan.classIds||[]).includes(row.classId)&&String(row.skillName||row.skillId||"").trim().toLocaleLowerCase("ar")===String(plan.skill||"").trim().toLocaleLowerCase("ar")&&String(row.assessedAt||"")<=String(plan.createdAt||""));
    assessments.sort((a,b)=>String(a.assessedAt||"").localeCompare(String(b.assessedAt||"")));
    const baseline=assessments[assessments.length-1]||null;
    const followups=(plan.progress||[]).filter(row=>row.studentId===student.id).slice().sort((a,b)=>String(a.recordedAt||"").localeCompare(String(b.recordedAt||"")));
    const latest=followups[followups.length-1]||null;
    let outcome="pending",outcomeLabel="بانتظار المتابعة";
    if(latest){
      const before=baseline?rank[baseline.level]:null,after=rank[latest.level]??-1;
      if(before!==null&&after>before){outcome="improved";outcomeLabel="تحسن عن المستوى السابق";}
      else if(after>=2){outcome="achieved";outcomeLabel="بلغ مستوى الإتقان";}
      else{outcome="support";outcomeLabel="ما زال يحتاج دعماً";}
    }
    return {student,baseline,latest,outcome,outcomeLabel,beforeLabel:baseline?(label[baseline.level]||"غير محدد"):"لا يوجد تقييم سابق",afterLabel:latest?(label[latest.level]||"غير محدد"):"لم تتم المتابعة"};
  });
  const counts={improved:0,achieved:0,support:0,pending:0};
  rows.forEach(row=>counts[row.outcome]++);
  return {rows,counts,total:rows.length,followed:rows.filter(row=>row.latest).length,rank,label};
}

function buildSkillInterventionPlanReport(plan){
  const result=buildSkillInterventionOutcome(plan),type=plan.type==="remedial"?"علاجية":"إثرائية";
  const school=state.settings.schoolName||"مدرسة القادسية الابتدائية للبنين";
  const classNames=(plan.classIds||[]).map(id=>byId(state.classes,id)).filter(Boolean).map(classLabel);
  const rows=result.rows.map(row=>'<tr><td>'+escapeHTML(row.student.fullName||"تلميذ")+'</td><td>'+escapeHTML(classLabel(byId(state.classes,row.student.classId)))+'</td><td>'+escapeHTML(row.beforeLabel)+'</td><td>'+escapeHTML(row.afterLabel)+'</td><td>'+escapeHTML(row.outcomeLabel)+'</td><td>'+escapeHTML(row.latest?.note||"—")+'</td></tr>').join("");
  const progressRows=(plan.progress||[]).slice().sort((a,b)=>String(a.recordedAt||"").localeCompare(String(b.recordedAt||""))).map(entry=>'<tr><td>'+escapeHTML(byId(state.students,entry.studentId)?.fullName||"تلميذ")+'</td><td>'+escapeHTML(result.label[entry.level]||"غير محدد")+'</td><td>'+escapeHTML(entry.note||"—")+'</td><td>'+escapeHTML(String(entry.recordedAt||"").slice(0,10))+'</td></tr>').join("");
  const status=plan.status==="completed"?"مكتملة":"قيد التنفيذ";
  return '<div class="print-header"><h2>'+escapeHTML(school)+'</h2><p>إدارة • للبنين</p><h3>تقرير '+type+' — '+escapeHTML(plan.skill)+'</h3><p>'+escapeHTML(GRADES[Number(plan.gradeId)-1]||'غير محدد')+' • '+escapeHTML(classNames.join("، ")||"الشعب المرتبطة")+' • '+escapeHTML(state.settings.academicYear||"")+'</p></div>'+
    '<section><h3>بيانات الخطة</h3><table><tbody><tr><th>نوع الخطة</th><td>'+type+'</td><th>الحالة</th><td>'+status+'</td></tr><tr><th>الهدف التعليمي</th><td colspan="3">'+escapeHTML(plan.objective||"—")+'</td></tr><tr><th>الإجراءات والأنشطة</th><td colspan="3">'+escapeHTML(plan.activities||"—")+'</td></tr><tr><th>الاستراتيجية</th><td>'+escapeHTML(plan.strategy||"—")+'</td><th>الوسائل</th><td>'+escapeHTML(plan.materials||"—")+'</td></tr><tr><th>مدة التنفيذ</th><td>'+escapeHTML(String(plan.durationDays||"—"))+' يوم</td><th>تاريخ المراجعة</th><td>'+escapeHTML(plan.reviewDate||"—")+'</td></tr></tbody></table></section>'+
    '<section><h3>ملخص نتائج الخطة</h3><table><thead><tr><th>عدد المستهدفين</th><th>تمت متابعتهم</th><th>تحسنوا</th><th>بلغوا الإتقان</th><th>يحتاجون دعماً</th><th>بانتظار المتابعة</th></tr></thead><tbody><tr><td>'+result.total+'</td><td>'+result.followed+'</td><td>'+result.counts.improved+'</td><td>'+result.counts.achieved+'</td><td>'+result.counts.support+'</td><td>'+result.counts.pending+'</td></tr></tbody></table><p>تُقارن نتيجة المتابعة بآخر تقييم سابق لتاريخ إنشاء الخطة عند توفره. لا تُحوّل مستويات المهارة إلى درجات ولا تدخل في المعدلات.</p></section>'+
    '<section><h3>النتائج الفردية للتلاميذ</h3><table><thead><tr><th>التلميذ</th><th>الشعبة</th><th>قبل الخطة</th><th>آخر متابعة</th><th>النتيجة</th><th>الدليل / الملاحظة</th></tr></thead><tbody>'+rows+'</tbody></table></section>'+
    '<section><h3>سجل المتابعات التفصيلي</h3><table><thead><tr><th>التلميذ</th><th>مستوى التقدم</th><th>الدليل / الملاحظة</th><th>التاريخ</th></tr></thead><tbody>'+progressRows+'</tbody></table></section>'+
    '<footer>المعلم: '+escapeHTML(state.settings.teacherName||"")+' • تاريخ التقرير: '+escapeHTML(todayISO())+'</footer>';
}

function openSkillInterventionPlanReport(planId){
  const plan=(state.lessonInterventionPlans||[]).find(row=>row.id===planId);if(!plan)return;
  const content=buildSkillInterventionPlanReport(plan),title="تقرير خطة "+(plan.type==="remedial"?"علاجية":"إثرائية")+" - "+plan.skill;
  const body='<div class="toolbar no-print"><button class="btn primary" id="skill-plan-report-print">طباعة التقرير</button><button class="btn secondary" data-plan-export="docx">Word</button><button class="btn secondary" data-plan-export="xlsx">Excel</button><button class="btn secondary" data-plan-export="png">صورة PNG</button><button class="btn secondary" data-plan-export="jpeg">صورة JPEG</button></div><div id="skill-plan-report-content">'+content+'</div>';
  openModal(title,body,root=>{
    root.querySelector("#skill-plan-report-print").onclick=()=>window.print();
    root.querySelectorAll("[data-plan-export]").forEach(button=>button.onclick=()=>exportUnifiedReport(button.dataset.planExport,"skill-intervention",content,title));
  });
}

function buildSubjectSkillAnalytics(subjectId,lessons,classIds,gradeId=""){
  const lessonById=new Map(lessons.map(lesson=>[lesson.id,lesson]));
  const classById=new Map((state.classes||[]).map(cls=>[cls.id,cls]));
  const pupils=(state.students||[]).filter(student=>{
    const cls=classById.get(student.classId);
    return cls&&classIds.has(cls.id)&&(!gradeId||GRADES.indexOf(cls.grade)+1===Number(gradeId));
  });
  const pupilById=new Map(pupils.map(student=>[student.id,student]));
  const groups=new Map();
  for(const lesson of lessons){
    if(gradeId&&Number(lesson.gradeId)!==Number(gradeId))continue;
    for(const skill of lesson.learningSkills||[]){
      const key=Number(lesson.gradeId)+"::"+String(skill).trim().toLocaleLowerCase("ar");
      if(!groups.has(key))groups.set(key,{gradeId:Number(lesson.gradeId),skill:String(skill).trim(),lessonIds:new Set(),records:[]});
      groups.get(key).lessonIds.add(lesson.id);
    }
  }
  for(const record of state.lessonSkillAssessments||[]){
    const lesson=lessonById.get(record.lessonId),pupil=pupilById.get(record.studentId);
    if(!lesson||!pupil||record.subjectId!==subjectId||!classIds.has(record.classId))continue;
    if(gradeId&&Number(lesson.gradeId)!==Number(gradeId))continue;
    const key=Number(lesson.gradeId)+"::"+String(record.skillName||record.skillId||"").trim().toLocaleLowerCase("ar");
    const group=groups.get(key);
    if(group)group.records.push(record);
  }
  const rank={not_yet:0,developing:1,mastered:2,advanced:3};
  return [...groups.values()].map(group=>{
    const chronological=group.records.slice().sort((a,b)=>String(a.assessedAt||"").localeCompare(String(b.assessedAt||"")));
    const firstByPupil=new Map(),latestByPupil=new Map();
    chronological.forEach(record=>{if(!firstByPupil.has(record.studentId))firstByPupil.set(record.studentId,record);latestByPupil.set(record.studentId,record);});
    const latest=[...latestByPupil.values()],count=level=>latest.filter(record=>record.level===level).length;
    const gradePupils=pupils.filter(student=>{const cls=classById.get(student.classId);return cls&&GRADES.indexOf(cls.grade)+1===group.gradeId;});
    const growth=latest.filter(record=>(rank[record.level]??-1)>(rank[firstByPupil.get(record.studentId)?.level]??-1)).length;
    const regression=latest.filter(record=>(rank[record.level]??-1)<(rank[firstByPupil.get(record.studentId)?.level]??-1)).length;
    const classStats=[...new Set(gradePupils.map(student=>student.classId))].map(id=>{
      const cls=classById.get(id),classPupils=gradePupils.filter(student=>student.classId===id),classLatest=latest.filter(record=>record.classId===id),classCount=level=>classLatest.filter(record=>record.level===level).length;
      return {label:cls?classLabel(cls):"شعبة",assessed:classLatest.length,total:classPupils.length,not_yet:classCount("not_yet"),developing:classCount("developing"),mastered:classCount("mastered"),advanced:classCount("advanced")};
    });
    const levelCounts={not_yet:count("not_yet"),developing:count("developing"),mastered:count("mastered"),advanced:count("advanced")};
    const rates=Object.fromEntries(Object.entries(levelCounts).map(([level,value])=>[level,gradePupils.length?Math.round(value/gradePupils.length*100):0]));
    return {gradeId:group.gradeId,skill:group.skill,lessons:group.lessonIds.size,sampleSize:gradePupils.length,assessed:latest.length,notAssessed:Math.max(0,gradePupils.length-latest.length),...levelCounts,rates,growth,regression,latestAt:chronological.length?chronological[chronological.length-1].assessedAt||"":"",classStats};
  }).sort((a,b)=>a.gradeId-b.gradeId||a.skill.localeCompare(b.skill,"ar"));
}

function renderSubjectDetails(){
  const subject=subjectById(routeContext.subjectId);
  if(!subject){
    el("main-content").innerHTML=renderHeader("ملف المادة","تعذر العثور على المادة المطلوبة")+emptyState("📚","المادة غير موجودة","ربما أُزيلت أو تغير سجلها.")+'<button class="btn secondary" data-go="subjectsManagement">العودة إلى إدارة المواد</button>';
    return;
  }
  state.curriculumUnits ||= [];
  state.curriculumLessons ||= [];
  state.lessonSkillAssessments ||= [];
  ensureTeachingStrategyRegistry();
  const matches=row=>!!row&&(row.subjectId===subject.id||subjectRowMatches(subject,row));
  const assignments=(state.classes||[]).flatMap(cls=>classSubjectAssignments(cls).filter(row=>row.subjectId===subject.id||subjectNameMatches(subject,row.subject)).map(row=>({cls,row})));
  const books=(state.curriculumDocuments||[]).filter(matches);
  const archivedBooks=(state.curriculumArchive||[]).filter(matches);
  const plans=(state.plans||[]).filter(matches).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
  const smartPlans=(state.aiPlans||[]).filter(matches);
  const lessonsInSchedule=Object.values(state.schedule||{}).filter(matches);
  const grades=(subject.gradeIds||[]).map(Number).filter(n=>n>=1&&n<=6);
  const units=state.curriculumUnits.filter(row=>row.subjectId===subject.id).sort((a,b)=>(Number(a.gradeId)-Number(b.gradeId))||(Number(a.order)-Number(b.order))||(a.title||"").localeCompare(b.title||"","ar"));
  const lessons=state.curriculumLessons.filter(row=>row.subjectId===subject.id).sort((a,b)=>(Number(a.gradeId)-Number(b.gradeId))||(Number(a.lessonNumber||0)-Number(b.lessonNumber||0))||(a.title||"").localeCompare(b.title||"","ar"));

  const activeStrategies=state.teachingStrategies.filter(item=>item.active!==false).slice().sort((a,b)=>(a.name||"").localeCompare(b.name||"","ar"));
  const strategiesById=new Map(activeStrategies.map(item=>[item.id,item]));
  const lessonStrategyLinks=state.lessonStrategyPlans.filter(link=>lessons.some(lesson=>lesson.id===link.lessonId)&&strategiesById.has(link.strategyId));
  const strategyLibraryMarkup=activeStrategies.map(strategy=>{
    const list=items=>items.map(item=>"<li>"+escapeHTML(item)+"</li>").join("");
    const modeling=strategy.type==="MODELING"?"<div class=\"strategy-modeling-types\"><strong>أنواع النمذجة</strong><ul>"+strategy.modelingTypes.map(item=>"<li><strong>"+escapeHTML(item.label)+"</strong> — "+escapeHTML(item.description)+"</li>").join("")+"</ul><strong>مراحل النمذجة الخمس</strong><ol>"+strategy.modelingStages.map(item=>"<li><strong>"+escapeHTML(item.title)+"</strong> — "+escapeHTML(item.description)+"</li>").join("")+"</ol></div>":"";
    return '<details class="list-item teaching-strategy-card"><summary><strong>'+escapeHTML(strategy.name)+'</strong> <span class="pill">'+escapeHTML(strategy.category||strategy.type)+'</span><small>'+escapeHTML(strategy.description||"")+'</small></summary><div class="teaching-strategy-content"><strong>الأهداف</strong><ul>'+list(strategy.objectives||[])+'</ul><strong>متى تستخدم؟</strong><p>'+escapeHTML(strategy.whenToUse||"")+'</p><strong>خطوات التنفيذ</strong><ol>'+list(strategy.executionSteps||[])+'</ol><strong>دور المعلم</strong><p>'+escapeHTML(strategy.teacherRole||"")+'</p><strong>دور التلميذ</strong><p>'+escapeHTML(strategy.pupilRole||"")+'</p><strong>الوسائل</strong><p>'+escapeHTML((strategy.materials||[]).join("، "))+'</p><strong>التقويم</strong><ul>'+list(strategy.assessment||[])+'</ul><strong>المزايا</strong><p>'+escapeHTML((strategy.advantages||[]).join("؛ "))+'</p><strong>التحديات</strong><p>'+escapeHTML((strategy.challenges||[]).join("؛ "))+'</p>'+modeling+'</div></details>';
  }).join("");
  const gradeLabel=grade=>GRADES[Number(grade)-1]||"غير محدد";
  const statusLabel=status=>({planned:"قيد التخطيط",in_progress:"قيد التدريس",completed:"مكتمل",paused:"مؤجل"}[status]||"قيد التخطيط");
  const assignmentMarkup=assignments.length?assignments.map(({cls,row})=>{
    const teacher=byId(state.teachers,row.teacherId);
    return '<article class="list-item"><div><strong>'+escapeHTML(classLabel(cls))+'</strong><small>'+(teacher?escapeHTML(teacher.name):"لم يحدد المعلم")+' • '+(Number(row.weeklyCount)||0)+' حصة أسبوعية</small></div><span class="pill">'+escapeHTML(cls.grade||"")+'</span></article>';
  }).join(""):emptyState("🏫","لا توجد إسنادات صفية","اربط المادة بالصفوف وحدد عدد الحصص من إعدادات الصف.");
  const bookMarkup=books.length?books.map(book=>'<article class="list-item"><div><strong>'+escapeHTML(book.title||"كتاب دون عنوان")+'</strong><small>'+escapeHTML(curriculumRoleLabel(book.role))+' • '+escapeHTML(curriculumStatusLabel(book.status))+'</small></div><button class="btn small secondary" data-subject-book-open="'+escapeHTML(book.id)+'">فتح الكتاب</button></article>').join(""):emptyState("📖","لا توجد كتب مرتبطة","يمكن إضافة كتب المنهج والأنشطة من مكتبة الكتب.");
  const planMarkup=plans.length?plans.slice(0,8).map(plan=>'<article class="list-item"><div><strong>'+escapeHTML(plan.title||"تحضير دون عنوان")+'</strong><small>'+escapeHTML(plan.grade||"")+' • '+fmtDate(plan.date)+'</small></div><button class="btn small secondary" data-subject-plan-open="'+escapeHTML(plan.id)+'">عرض التحضير</button></article>').join(""):emptyState("📝","لا توجد تحاضير محفوظة","ستظهر هنا الخطط المرتبطة بهذه المادة.");
  const gradeOptions=grades.map(grade=>'<option value="'+grade+'">'+escapeHTML(gradeLabel(grade))+'</option>').join("");
  const lessonBookOptions=books.length?books.map(book=>'<label class="lesson-book-option"><input type="checkbox" name="curriculumDocumentIds" value="'+escapeHTML(book.id)+'"><span>'+escapeHTML(book.title||"كتاب دون عنوان")+' • '+escapeHTML(curriculumRoleLabel(book.role))+'</span></label>').join(""):'<small class="muted">لا توجد كتب محفوظة للمادة بعد.</small>';

  const unitOptionsFor=grade=>units.filter(unit=>Number(unit.gradeId)===Number(grade)).map(unit=>'<option value="'+escapeHTML(unit.id)+'">'+escapeHTML(unit.title)+'</option>').join("");
  const lessonCard=lesson=>{
    const assigned=lessonStrategyLinks.filter(link=>link.lessonId===lesson.id);
    const linkedBooks=(lesson.curriculumDocumentIds||[]).map(id=>books.find(book=>book.id===id)).filter(Boolean);
    const linkedBookButtons=linkedBooks.map(book=>'<button class="btn small secondary" data-lesson-book="'+escapeHTML(book.id)+'">📘 '+escapeHTML(book.title||"فتح الكتاب")+'</button>').join("");

    const controls=activeStrategies.map(strategy=>'<label class="lesson-strategy-option"><input type="checkbox" data-lesson-strategy="'+escapeHTML(strategy.id)+'" data-lesson-id="'+escapeHTML(lesson.id)+'" '+(assigned.some(link=>link.strategyId===strategy.id)?"checked":"")+'><span>'+escapeHTML(strategy.name)+'</span></label>').join("");
    const eligibleClasses=(state.classes||[]).filter(cls=>cls.hidden!==true&&GRADES.indexOf(cls.grade)+1===Number(lesson.gradeId));
    const selectedClass=eligibleClasses[0];
    const pupilsForClass=classId=>(state.students||[]).filter(student=>student.classId===classId).sort((a,b)=>String(a.fullName||"").localeCompare(String(b.fullName||""),"ar"));
    const classOptions=eligibleClasses.map(cls=>'<option value="'+escapeHTML(cls.id)+'">'+escapeHTML(classLabel(cls))+'</option>').join("");
    const pupilOptions=selectedClass?pupilsForClass(selectedClass.id).map(student=>'<option value="'+escapeHTML(student.id)+'">'+escapeHTML(student.fullName||"تلميذ دون اسم")+'</option>').join(""):"";
    const skills=(lesson.learningSkills||[]).filter(Boolean);
    const skillOptions=skills.map(skill=>'<option value="'+escapeHTML(skill)+'">'+escapeHTML(skill)+'</option>').join("");
    const levels=[["not_yet","لم يكتسب بعد"],["developing","في طور الإتقان"],["mastered","متقن"],["advanced","متقدم"]];
    const levelLabel=value=>levels.find(item=>item[0]===value)?.[1]||"غير محدد";
    const history=(state.lessonSkillAssessments||[]).filter(row=>row.lessonId===lesson.id).sort((a,b)=>String(b.assessedAt||"").localeCompare(String(a.assessedAt||""))).slice(0,12);
    const historyMarkup=history.length?'<div class="lesson-skill-history"><strong>آخر سجلات المتابعة</strong><div class="lesson-skill-history-list">'+history.map(row=>{
      const pupil=byId(state.students,row.studentId),cls=byId(state.classes,row.classId);
      return '<article><div><strong>'+escapeHTML(pupil?.fullName||"تلميذ غير موجود")+'</strong><small>'+escapeHTML(row.skillName||row.skillId||"مهارة")+' • '+escapeHTML(classLabel(cls))+'</small></div><span class="pill">'+escapeHTML(levelLabel(row.level))+'</span><small>'+escapeHTML(String(row.assessedAt||"").slice(0,10))+'</small>'+(row.evidence?'<p>الدليل: '+escapeHTML(row.evidence)+'</p>':"")+(row.note?'<p>ملاحظة: '+escapeHTML(row.note)+'</p>':"")+'</article>';
    }).join("")+'</div></div>': '<p class="muted">لا توجد متابعة مسجلة لهذا الدرس بعد.</p>';
    const assessmentMarkup=skills.length?'<details class="lesson-skill-assessment no-print"><summary>متابعة إتقان المهارات ('+history.length+')</summary><div class="lesson-skill-assessment-form"><label>الشعبة<select data-skill-class="'+escapeHTML(lesson.id)+'">'+(classOptions||'<option value="">لا توجد شعبة لهذا الصف</option>')+'</select></label><label>التلميذ<select data-skill-student="'+escapeHTML(lesson.id)+'">'+(pupilOptions||'<option value="">لا يوجد تلاميذ في الشعبة</option>')+'</select></label><label>المهارة<select data-skill-name="'+escapeHTML(lesson.id)+'">'+skillOptions+'</select></label><label>مستوى الإتقان<select data-skill-level="'+escapeHTML(lesson.id)+'">'+levels.map(item=>'<option value="'+item[0]+'">'+item[1]+'</option>').join("")+'</select></label><label>دليل الملاحظة (اختياري)<input maxlength="500" data-skill-evidence="'+escapeHTML(lesson.id)+'" placeholder="مثال: قرأ الكلمات دون مساعدة"></label><label>ملاحظة المعلم (اختياري)<textarea rows="2" maxlength="1000" data-skill-note="'+escapeHTML(lesson.id)+'" placeholder="ملاحظة تساعد في المتابعة القادمة"></textarea></label><button type="button" class="btn small primary" data-skill-assessment-save="'+escapeHTML(lesson.id)+'" '+(selectedClass&&pupilsForClass(selectedClass.id).length?"":"disabled")+'>حفظ المتابعة</button></div>'+historyMarkup+'</details>':'<p class="muted">أضف المهارات المستهدفة إلى بيانات الدرس لتفعيل المتابعة.</p>';
    return '<article class="list-item curriculum-lesson-item"><div><strong>'+escapeHTML(lesson.lessonNumber?("الدرس "+lesson.lessonNumber+" — "):"")+escapeHTML(lesson.title)+'</strong><small>'+escapeHTML(gradeLabel(lesson.gradeId))+' • '+(lesson.pageStart?("صفحة "+lesson.pageStart+(lesson.pageEnd&&lesson.pageEnd!==lesson.pageStart?"–"+lesson.pageEnd:"")+" • "):"")+(Number(lesson.durationMinutes)||40)+' دقيقة • '+escapeHTML(statusLabel(lesson.status))+' • '+(lesson.learningObjectives||[]).length+' أهداف تعليمية • '+(lesson.behaviorObjectives||[]).length+' أهداف سلوكية • '+skills.length+' مهارات مستهدفة • '+(lesson.learningActivities||[]).length+' أنشطة • '+(lesson.teachingResources||[]).length+' وسائل • '+linkedBooks.length+' كتب مرتبطة • '+assigned.length+' استراتيجيات</small>'+(linkedBookButtons?'<div class="lesson-linked-books">'+linkedBookButtons+'</div>':"")+'<details class="lesson-strategy-picker no-print"><summary>اختيار استراتيجيات لهذا الدرس ('+assigned.length+')</summary><div class="lesson-strategy-options">'+controls+'</div></details>'+assessmentMarkup+'</div><div class="subject-admin-actions"><button class="btn small primary" data-lesson-plan="'+escapeHTML(lesson.id)+'">تحضير الدرس</button><button class="btn small secondary" data-lesson-edit="'+escapeHTML(lesson.id)+'">تعديل</button><button class="btn small danger" data-lesson-delete="'+escapeHTML(lesson.id)+'">حذف</button></div></article>';
  };
  const unitsMarkup=grades.map(grade=>{
    const gradeUnits=units.filter(unit=>Number(unit.gradeId)===grade);
    const gradeLessons=lessons.filter(lesson=>Number(lesson.gradeId)===grade&&!lesson.unitId);
    const unitCards=gradeUnits.map(unit=>{
      const rows=lessons.filter(lesson=>lesson.unitId===unit.id);
      return '<section class="subject-admin-section"><div class="list-item"><div><strong>'+escapeHTML(unit.title)+'</strong><small>'+escapeHTML(gradeLabel(grade))+' • '+rows.length+' درس'+(unit.description?' • '+escapeHTML(unit.description):"")+'</small></div><div class="subject-admin-actions"><button class="btn small secondary" data-unit-edit="'+escapeHTML(unit.id)+'">تعديل</button><button class="btn small danger" data-unit-delete="'+escapeHTML(unit.id)+'">حذف</button></div></div><div class="list">'+(rows.length?rows.map(lessonCard).join(""):emptyState("📘","لا توجد دروس داخل هذه الوحدة","أضف درساً واختر هذه الوحدة."))+'</div></section>';
    }).join("");
    return '<section class="subject-admin-section"><h4 class="section-title">الصف '+escapeHTML(gradeLabel(grade))+'</h4>'+(unitCards||emptyState("📚","لا توجد وحدات بعد","يمكنك إضافة وحدة، أو إضافة دروس مستقلة دون وحدة."))+(gradeLessons.length?'<h5>دروس مستقلة</h5><div class="list">'+gradeLessons.map(lessonCard).join("")+'</div>':"")+'</section>';
  }).join("");
  let html=renderHeader(subject.name,subject.description||"ملف المادة ومصادرها وسجلاتها التعليمية");
  html+='<div class="toolbar no-print"><button class="btn secondary" id="subject-details-back">→ إدارة المواد</button><button class="btn primary" id="subject-details-plans">＋ تحضير جديد</button><button class="btn secondary" id="subject-details-books">📚 مكتبة الكتب</button></div>';
  html+='<section class="subject-admin-hero"><div><span class="subject-admin-kicker">الملف التعليمي للمادة</span><h2>'+escapeHTML(subject.shortName||subject.name)+'</h2><p>'+escapeHTML(subject.description||"لم يُضف وصف للمادة بعد.")+'</p><small>الصفوف: '+escapeHTML(grades.map(gradeLabel).join("، ")||"غير محددة")+'</small></div><div class="subject-admin-emblem">'+escapeHTML(subject.icon||"📚")+'</div></section>';
  html+='<section class="subject-admin-stats"><article><strong>'+assignments.length+'</strong><span>إسنادات صفية</span></article><article><strong>'+books.length+'</strong><span>كتب نشطة</span></article><article><strong>'+plans.length+'</strong><span>تحاضير محفوظة</span></article><article><strong>'+smartPlans.length+'</strong><span>خطط ذكية</span></article></section>';
  html+='<div class="subject-admin-notice"><strong>سلامة السجلات</strong><span>هذا الملف يعرض الروابط الموجودة في سجلات التطبيق الحالية. لا ينشئ نسخاً موازية للدرجات أو الواجبات أو الحصص، ولا يغيّر البيانات التاريخية.</span></div>';
  html+='<h3 class="section-title">المنهج والوحدات والدروس</h3><div class="toolbar no-print"><button class="btn primary" id="curriculum-unit-toggle">＋ إضافة وحدة</button><button class="btn secondary" id="curriculum-lesson-toggle">＋ إضافة درس مستقل</button></div>';
  html+='<form id="curriculum-unit-form" class="curriculum-editor no-print" hidden><div class="form-group"><label for="curriculum-unit-grade">الصف</label><select id="curriculum-unit-grade" required>'+gradeOptions+'</select></div><div class="form-group"><label for="curriculum-unit-title">اسم الوحدة</label><input id="curriculum-unit-title" maxlength="120" required placeholder="مثال: الكائنات الحية"></div><div class="form-group"><label for="curriculum-unit-description">وصف مختصر (اختياري)</label><input id="curriculum-unit-description" maxlength="240" placeholder="فكرة الوحدة أو محورها"></div><div class="form-actions"><button class="btn primary" type="submit">حفظ الوحدة</button><button class="btn secondary" type="button" id="curriculum-unit-cancel">إلغاء</button></div></form>';
  html+='<form id="curriculum-lesson-form" class="curriculum-editor no-print" hidden><input type="hidden" id="curriculum-lesson-id"><div class="form-group"><label for="curriculum-lesson-grade">الصف</label><select id="curriculum-lesson-grade" required>'+gradeOptions+'</select></div><div class="form-group"><label for="curriculum-lesson-unit">الوحدة (اختياري)</label><select id="curriculum-lesson-unit"><option value="">درس مستقل دون وحدة</option></select></div><div class="form-group"><label for="curriculum-lesson-title">عنوان الدرس</label><input id="curriculum-lesson-title" maxlength="160" required placeholder="عنوان الدرس"></div><div class="form-group"><label for="curriculum-lesson-number">رقم الدرس (اختياري)</label><input id="curriculum-lesson-number" type="number" min="1" max="999" step="1"></div><div class="form-group"><label for="curriculum-lesson-page-start">من صفحة</label><input id="curriculum-lesson-page-start" type="number" min="1" step="1"></div><div class="form-group"><label for="curriculum-lesson-page-end">إلى صفحة</label><input id="curriculum-lesson-page-end" type="number" min="1" step="1"></div><div class="form-group"><label for="curriculum-lesson-duration">المدة بالدقائق</label><input id="curriculum-lesson-duration" type="number" min="1" max="240" value="40" required></div><div class="form-group"><label for="curriculum-lesson-learning-objectives">الأهداف التعليمية (كل هدف في سطر)</label><textarea id="curriculum-lesson-learning-objectives" rows="3" maxlength="3000" placeholder="أن يعرّف التلميذ..."></textarea></div><div class="form-group"><label for="curriculum-lesson-behavior-objectives">الأهداف السلوكية القابلة للملاحظة (كل هدف في سطر)</label><textarea id="curriculum-lesson-behavior-objectives" rows="3" maxlength="3000" placeholder="أن يشارك التلميذ..."></textarea></div><div class="form-group"><label for="curriculum-lesson-skills">المهارات التعليمية المستهدفة (كل مهارة في سطر)</label><textarea id="curriculum-lesson-skills" rows="3" maxlength="3000" placeholder="تمييز الحروف، القراءة بطلاقة، إجراء تجربة..."></textarea></div><div class="form-group"><label for="curriculum-lesson-criteria">معايير ومؤشرات تحقق المهارة (كل معيار في سطر)</label><textarea id="curriculum-lesson-criteria" rows="3" maxlength="3000" placeholder="ينفذ الخطوات بالترتيب، يفسر النتيجة، يقرأ دون مساعدة..."></textarea></div><div class="form-group"><label for="curriculum-lesson-activities">الأنشطة التعليمية (كل نشاط في سطر)</label><textarea id="curriculum-lesson-activities" rows="3" maxlength="4000" placeholder="نشاط تمهيدي، نشاط جماعي، تطبيق فردي..."></textarea></div><div class="form-group"><label for="curriculum-lesson-resources">الوسائل والموارد التعليمية (كل مورد في سطر)</label><textarea id="curriculum-lesson-resources" rows="3" maxlength="4000" placeholder="بطاقات، صور، أدوات تجربة، سبورة..."></textarea></div><div class="form-group"><label>كتب المادة المرتبطة بهذا الدرس</label><div class="lesson-book-options">'+lessonBookOptions+'</div></div><div class="form-group"><label for="curriculum-lesson-status">حالة الدرس</label><select id="curriculum-lesson-status"><option value="planned">قيد التخطيط</option><option value="in_progress">قيد التدريس</option><option value="completed">مكتمل</option><option value="paused">مؤجل</option></select></div><div class="form-actions"><button class="btn primary" type="submit" id="curriculum-lesson-save">حفظ الدرس</button><button class="btn secondary" type="button" id="curriculum-lesson-cancel">إلغاء</button></div></form>';
  html+=units.length||lessons.length?unitsMarkup:emptyState("📚","ابدأ بتنظيم المنهج","أضف وحدات الكتاب ودروسها، أو سجّل درساً مستقلاً إذا لم يكن المنهج مقسماً إلى وحدات.");
  html+='<p class="muted">إجمالي الوحدات: '+units.length+' • إجمالي الدروس: '+lessons.length+' • الدروس المستقلة: '+lessons.filter(lesson=>!lesson.unitId).length+'</p>';
  html+='<h3 class="section-title">استراتيجيات التدريس</h3><p class="muted">مكتبة مركزية قابلة لإعادة الاستخدام. اختر استراتيجية أو أكثر من داخل بطاقة كل درس لربطها به.</p><section class="list teaching-strategy-library">'+(strategyLibraryMarkup||emptyState("🎓","لا توجد استراتيجيات نشطة",""))+'</section>';
  html+='<h3 class="section-title">الصفوف والإسنادات</h3><section class="list">'+assignmentMarkup+'</section>';
  html+='<h3 class="section-title">الكتب والمناهج</h3><section class="list">'+bookMarkup+'</section>';
  html+='<p class="muted">كتب مؤرشفة محفوظة: '+archivedBooks.length+' • حصص في الجدول الحالي: '+lessonsInSchedule.length+'</p>';
  html+='<h3 class="section-title">التحاضير والخطط</h3><section class="list">'+planMarkup+'</section>';
  html+='<div class="toolbar no-print"><button class="btn secondary" id="subject-details-progress">📈 سجل إنجاز المنهج</button><button class="btn secondary" id="subject-details-skill-report">📊 تقارير متابعة المهارات</button><button class="btn secondary" id="subject-details-schedule">🗓️ الجدول اليومي</button></div>';
  el("main-content").innerHTML=html;
  el("subject-details-back").onclick=()=>navigate("subjectsManagement");
  el("subject-details-plans").onclick=()=>navigate("plans",{subject:subject.name});
  el("subject-details-books").onclick=()=>navigate("curriculumDocuments");
  el("subject-details-progress").onclick=()=>navigate("curriculumProgress");
  el("subject-details-skill-report").onclick=()=>{
    const eligible=(state.classes||[]).filter(cls=>cls.hidden!==true&&grades.includes(GRADES.indexOf(cls.grade)+1));
    const reportLessons=lessons.filter(lesson=>(lesson.learningSkills||[]).length);
    if(!reportLessons.length){toast("أضف المهارات المستهدفة إلى الدروس أولاً.");return;}
    const classOptions='<option value="">جميع الشعب</option>'+eligible.map(cls=>'<option value="'+escapeHTML(cls.id)+'">'+escapeHTML(classLabel(cls))+'</option>').join("");
    const lessonOptions='<option value="">جميع دروس المادة</option>'+reportLessons.map(lesson=>'<option value="'+escapeHTML(lesson.id)+'">'+escapeHTML(gradeLabel(lesson.gradeId))+' — '+escapeHTML(lesson.title)+'</option>').join("");
    const gradeOptions='<option value="">جميع الصفوف</option>'+grades.map(grade=>'<option value="'+grade+'">'+escapeHTML(gradeLabel(grade))+'</option>').join("");
    const body='<div class="toolbar no-print"><label>الصف<select id="skill-report-grade">'+gradeOptions+'</select></label><label>الشعبة<select id="skill-report-class">'+classOptions+'</select></label><label>الدرس<select id="skill-report-lesson">'+lessonOptions+'</select></label><button class="btn primary" id="skill-report-print">🖨️ طباعة التقرير</button></div><div id="skill-report-output"></div>';
    openModal("تقرير متابعة المهارات — "+escapeHTML(subject.name),body,root=>{
      const render=()=>{
        const classId=root.querySelector("#skill-report-class")?.value||"",lessonId=root.querySelector("#skill-report-lesson")?.value||"";
        const selectedClass=classId?byId(state.classes,classId):null,gradeId=root.querySelector("#skill-report-grade")?.value||"",selectedClassIds=new Set(eligible.filter(cls=>(!classId||cls.id===classId)&&(!gradeId||GRADES.indexOf(cls.grade)+1===Number(gradeId))).map(cls=>cls.id)),pupils=(state.students||[]).filter(student=>selectedClassIds.has(student.classId)).sort((a,b)=>String(a.fullName||"").localeCompare(String(b.fullName||""),"ar"));
        if(!pupils.length){root.querySelector("#skill-report-output").innerHTML='<p class="muted">لا توجد تلاميذ في الشعب المحددة.</p>';return;}
        const rows=[];
        reportLessons.filter(lesson=>(!lessonId||lesson.id===lessonId)&&(!gradeId||Number(lesson.gradeId)===Number(gradeId))&&(!selectedClass||Number(lesson.gradeId)===GRADES.indexOf(selectedClass.grade)+1)).forEach(lesson=>{
          const lessonPupils=pupils.filter(student=>{const cls=byId(state.classes,student.classId);return cls&&Number(lesson.gradeId)===GRADES.indexOf(cls.grade)+1;});
          (lesson.learningSkills||[]).forEach(skill=>{
            const latestByPupil=new Map();
            (state.lessonSkillAssessments||[]).filter(row=>row.subjectId===subject.id&&row.lessonId===lesson.id&&selectedClassIds.has(row.classId)&&lessonPupils.some(student=>student.id===row.studentId)&&String(row.skillId)===String(skill)).sort((a,b)=>String(a.assessedAt||"").localeCompare(String(b.assessedAt||""))).forEach(row=>latestByPupil.set(row.studentId,row));
            const latest=[...latestByPupil.values()],count=level=>latest.filter(row=>row.level===level).length;
            const assessed=latest.length,notAssessed=Math.max(0,lessonPupils.length-assessed);
            rows.push({lesson:lesson.title,skill,notAssessed,not_yet:count("not_yet"),developing:count("developing"),mastered:count("mastered"),advanced:count("advanced"),assessed,latest:latestByPupil});
          });
        });
        const totals=rows.reduce((sum,row)=>({notAssessed:sum.notAssessed+row.notAssessed,not_yet:sum.not_yet+row.not_yet,developing:sum.developing+row.developing,mastered:sum.mastered+row.mastered,advanced:sum.advanced+row.advanced}),{notAssessed:0,not_yet:0,developing:0,mastered:0,advanced:0});
        const analytics=buildSubjectSkillAnalytics(subject.id,reportLessons,selectedClassIds,gradeId);
        const dashboard=analytics.length?'<section class="skill-analytics-dashboard"><h3>لوحة تحليل المهارات حسب الصف والشعبة</h3><p class="muted">تجمع المهارة المتكررة بين الدروس، وتحتسب أحدث مستوى لكل تلميذ مرة واحدة داخل الصف. حجم العينة وتغطية المتابعة ظاهران لكل مهارة.</p>'+analytics.map(item=>'<article class="skill-analytics-card"><div class="skill-analytics-heading"><strong>'+escapeHTML(gradeLabel(item.gradeId))+' — '+escapeHTML(item.skill)+'</strong><span>'+item.assessed+' / '+item.sampleSize+' تمت متابعتهم</span></div><div class="skill-analytics-metrics"><span>لم يكتسب: '+item.not_yet+' ('+item.rates.not_yet+'%)</span><span>يتقدم: '+item.developing+' ('+item.rates.developing+'%)</span><span>متقن: '+item.mastered+' ('+item.rates.mastered+'%)</span><span>متقدم: '+item.advanced+' ('+item.rates.advanced+'%)</span><span>تحسن عبر الزمن: '+item.growth+'</span><span>تراجع: '+item.regression+'</span></div><div class="skill-analytics-classes">'+item.classStats.map(cls=>'<span>'+escapeHTML(cls.label)+': متابعة '+cls.assessed+'/'+cls.total+' • تعثر '+(cls.not_yet+cls.developing)+'</span>').join("")+'</div><small class="muted">دروس مرتبطة: '+item.lessons+' • غير متابعين: '+item.notAssessed+' • آخر تحديث: '+(item.latestAt?escapeHTML(new Date(item.latestAt).toLocaleString("ar-IQ")):"لا توجد متابعة")+'</small><button type="button" class="btn secondary" data-skill-plan-grade="'+item.gradeId+'" data-skill-plan-name="'+escapeHTML(item.skill)+'">إنشاء خطة علاجية / إثرائية لهذه المهارة</button></article>').join("")+'</section>':'<p class="muted">لا توجد بيانات كافية لبناء لوحة التحليل لهذا الاختيار.</p>';
        const savedPlans=(state.lessonInterventionPlans||[]).filter(plan=>plan.subjectId===subject.id&&selectedClassIds.size&&plan.classIds?.some(id=>selectedClassIds.has(id))&&(!gradeId||Number(plan.gradeId)===Number(gradeId)));
        const plansMarkup=savedPlans.length?'<section class="skill-analytics-dashboard"><h3>الخطط العلاجية والإثرائية المحفوظة</h3>'+savedPlans.map(plan=>{const outcome=buildSkillInterventionOutcome(plan);return '<article class="skill-analytics-card"><div class="skill-analytics-heading"><strong>'+escapeHTML(plan.skill)+' — '+(plan.type==="remedial"?"علاجية":"إثرائية")+'</strong><span>'+(plan.status==="completed"?"مكتملة":"قيد التنفيذ")+'</span></div><p>'+escapeHTML(plan.objective)+'</p><small class="muted">المستهدفون: '+outcome.total+' • تمت متابعتهم: '+outcome.followed+' • تحسنوا: '+outcome.counts.improved+' • بلغوا الإتقان: '+outcome.counts.achieved+' • يحتاجون دعماً: '+outcome.counts.support+' • دون متابعة: '+outcome.counts.pending+' • مراجعة: '+escapeHTML(plan.reviewDate||"غير محدد")+'</small><div class="toolbar no-print"><button type="button" class="btn secondary" data-skill-plan-report="'+escapeHTML(plan.id)+'">التقرير والطباعة والتصدير</button><button type="button" class="btn secondary" data-skill-plan-progress="'+escapeHTML(plan.id)+'">تسجيل متابعة</button>'+(plan.status==="completed"?"":'<button type="button" class="btn secondary" data-skill-plan-complete="'+escapeHTML(plan.id)+'">إكمال الخطة</button>')+'</div>'+(plan.progress||[]).slice(-3).map(entry=>'<small>'+escapeHTML(byId(state.students,entry.studentId)?.fullName||"تلميذ")+' — '+escapeHTML(({not_yet:"لم يكتسب بعد",developing:"في طور الإتقان",mastered:"متقن",advanced:"متقدم"})[entry.level]||"متابعة")+': '+escapeHTML(entry.note)+'</small>').join("")+'</article>';}).join("")+'</section>':'';
        const markup=rows.length?'<div class="print-header"><h2>'+escapeHTML(state.settings.schoolName)+'</h2><p>'+escapeHTML(state.settings.teacherName)+' • '+escapeHTML(state.settings.academicYear)+'</p><h3>تقرير متابعة مهارات '+escapeHTML(subject.name)+'</h3><p>'+(selectedClass?escapeHTML(classLabel(selectedClass)):"جميع الشعب النشطة")+' • '+(lessonId?escapeHTML(reportLessons.find(item=>item.id===lessonId)?.title||""):"جميع الدروس")+'</p></div>'+dashboard+plansMarkup+'<div class="subject-admin-stats"><article><strong>'+pupils.length+'</strong><span>عدد التلاميذ</span></article><article><strong>'+rows.length+'</strong><span>مهارات مستهدفة</span></article><article><strong>'+totals.mastered+totals.advanced+'</strong><span>مستويات إتقان أو تقدم عبر المهارات</span></article><article><strong>'+totals.notAssessed+'</strong><span>فرص متابعة غير مسجلة عبر المهارات</span></article></div><div class="table-wrap"><table><thead><tr><th>الدرس</th><th>المهارة</th><th>لم يكتسب بعد</th><th>في طور الإتقان</th><th>متقن</th><th>متقدم</th><th>لم يُقيّم</th><th>إجمالي المتابعات</th></tr></thead><tbody>'+rows.map(row=>'<tr><td>'+escapeHTML(row.lesson)+'</td><td>'+escapeHTML(row.skill)+'</td><td>'+row.not_yet+'</td><td>'+row.developing+'</td><td>'+row.mastered+'</td><td>'+row.advanced+'</td><td>'+row.notAssessed+'</td><td>'+row.assessed+'</td></tr>').join("")+'</tbody><tfoot><tr><th colspan="2">مجموع سجلات المهارات</th><th>'+totals.not_yet+'</th><th>'+totals.developing+'</th><th>'+totals.mastered+'</th><th>'+totals.advanced+'</th><th>'+totals.notAssessed+'</th><th></th></tr></tfoot></table></div><h3>مجموعات الدعم والإثراء المقترحة</h3><div class="list">'+rows.map(row=>{
          const names=level=>[...row.latest.values()].filter(record=>record.level===level).map(record=>{const pupil=byId(state.students,record.studentId),cls=byId(state.classes,record.classId);return pupil?String(pupil.fullName||"")+(cls?" ("+classLabel(cls)+")":""):"";}).filter(Boolean);
          const support=[...names("not_yet"),...names("developing")],advanced=names("advanced"),mastered=names("mastered");
          return '<details class="list-item"><summary><strong>'+escapeHTML(row.skill)+'</strong> — دعم: '+support.length+' • إثراء: '+advanced.length+'</summary><p><strong>دعم علاجي — لم يكتسب بعد / في طور الإتقان:</strong> '+escapeHTML(support.join("، ")||"لا يوجد")+'</p><p><strong>إثراء — متقدم:</strong> '+escapeHTML(advanced.join("، ")||"لا يوجد")+'</p><p><strong>إتقان مستقر:</strong> '+escapeHTML(mastered.join("، ")||"لا يوجد")+'</p><p><strong>مقترح:</strong> '+(row.not_yet?'إعادة نمذجة المهارة وتقسيمها إلى خطوات مع ممارسة موجهة. ':'' )+(row.developing?'تدريب متدرج وتغذية راجعة ثم إعادة التحقق. ':'')+(row.advanced?'تقديم مهمة إثرائية وتكليف التلميذ بتفسير خطواته أو دعم زميل. ':'')+'</p></details>';
        }).join("")+'</div><p class="muted">الأعداد تمثل أحدث مستوى مسجل لكل تلميذ في كل مهارة. عدم وجود سجل لا يعني أن التلميذ لم يكتسب المهارة.</p>':'<p class="muted">لا توجد مهارات أو سجلات مناسبة لهذه الشعبة والاختيار.</p>';
        root.querySelector("#skill-report-output").innerHTML=markup;
        root.querySelectorAll("[data-skill-plan-grade]").forEach(button=>button.onclick=()=>openSkillInterventionPlan(subject,{gradeId:Number(button.dataset.skillPlanGrade),skill:button.dataset.skillPlanName},selectedClassIds));
        root.querySelectorAll("[data-skill-plan-report]").forEach(button=>button.onclick=()=>openSkillInterventionPlanReport(button.dataset.skillPlanReport));
        root.querySelectorAll("[data-skill-plan-progress]").forEach(button=>button.onclick=()=>recordSkillInterventionProgress(button.dataset.skillPlanProgress));
        root.querySelectorAll("[data-skill-plan-complete]").forEach(button=>button.onclick=()=>completeSkillInterventionPlan(button.dataset.skillPlanComplete));
      };
      root.querySelector("#skill-report-grade").onchange=render;
      root.querySelector("#skill-report-class").onchange=render;
      root.querySelector("#skill-report-lesson").onchange=render;
      root.querySelector("#skill-report-print").onclick=()=>window.print();
      render();
    });
  };

  el("subject-details-schedule").onclick=()=>navigate("todaySchedule");
  document.querySelectorAll("[data-subject-book-open]").forEach(button=>button.onclick=()=>openStoredCurriculum(button.dataset.subjectBookOpen));
  document.querySelectorAll("[data-subject-plan-open]").forEach(button=>button.onclick=()=>openPlanPreview(byId(state.plans,button.dataset.subjectPlanOpen)));
  const unitForm=el("curriculum-unit-form"),lessonForm=el("curriculum-lesson-form");
  const lessonGrade=el("curriculum-lesson-grade"),lessonUnit=el("curriculum-lesson-unit");
  const refreshUnitOptions=(grade,selected="")=>{
    lessonUnit.innerHTML='<option value="">درس مستقل دون وحدة</option>'+unitOptionsFor(grade);
    lessonUnit.value=selected;
  };
  el("curriculum-unit-toggle").onclick=()=>{lessonForm.hidden=true;unitForm.hidden=!unitForm.hidden;};
  el("curriculum-lesson-toggle").onclick=()=>{unitForm.hidden=true;lessonForm.hidden=!lessonForm.hidden;lessonForm.reset();el("curriculum-lesson-id").value="";el("curriculum-lesson-duration").value="40";refreshUnitOptions(lessonGrade.value);el("curriculum-lesson-save").textContent="حفظ الدرس";};
  el("curriculum-unit-cancel").onclick=()=>{unitForm.reset();unitForm.hidden=true;};
  el("curriculum-lesson-cancel").onclick=()=>{lessonForm.reset();lessonForm.hidden=true;el("curriculum-lesson-id").value="";};
  lessonGrade.onchange=()=>refreshUnitOptions(lessonGrade.value);
  unitForm.onsubmit=event=>{
    event.preventDefault();
    const gradeId=Number(el("curriculum-unit-grade").value),title=el("curriculum-unit-title").value.trim(),description=el("curriculum-unit-description").value.trim();
    if(!grades.includes(gradeId)||!title)return;
    if(units.some(unit=>Number(unit.gradeId)===gradeId&&unit.title.trim().toLocaleLowerCase("ar")===title.toLocaleLowerCase("ar"))){toast("توجد وحدة بالاسم نفسه في هذا الصف.");return;}
    const previousUnits=structuredClone(state.curriculumUnits);
    state.curriculumUnits.push({id:uid("unit"),subjectId:subject.id,gradeId,title,description,order:units.filter(unit=>Number(unit.gradeId)===gradeId).length,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
    if(!persist()){state.curriculumUnits=previousUnits;return;}
    toast("تم حفظ الوحدة.");renderSubjectDetails();
  };
  lessonForm.onsubmit=event=>{
    event.preventDefault();
    const id=el("curriculum-lesson-id").value,gradeId=Number(lessonGrade.value),unitId=lessonUnit.value,title=el("curriculum-lesson-title").value.trim();
    const lessonNumber=el("curriculum-lesson-number").value?Number(el("curriculum-lesson-number").value):null;
    const pageStart=el("curriculum-lesson-page-start").value?Number(el("curriculum-lesson-page-start").value):null;
    const pageEnd=el("curriculum-lesson-page-end").value?Number(el("curriculum-lesson-page-end").value):null;
    const durationMinutes=Number(el("curriculum-lesson-duration").value),status=el("curriculum-lesson-status").value;
    if(!grades.includes(gradeId)||!title||!Number.isInteger(durationMinutes)||durationMinutes<1||durationMinutes>240)return;
    if(unitId&&!units.some(unit=>unit.id===unitId&&Number(unit.gradeId)===gradeId)){toast("الوحدة المحددة لا تتبع الصف المختار.");return;}
    if(pageStart!==null&&(!Number.isInteger(pageStart)||pageStart<1)||pageEnd!==null&&(!Number.isInteger(pageEnd)||pageEnd<1)||pageStart!==null&&pageEnd!==null&&pageEnd<pageStart){toast("تحقق من نطاق الصفحات؛ صفحة النهاية يجب ألا تسبق البداية.");return;}
    if(lessonNumber!==null&&(!Number.isInteger(lessonNumber)||lessonNumber<1||lessonNumber>999)){toast("رقم الدرس غير صالح.");return;}
    if(lessonNumber!==null&&lessons.some(row=>row.id!==id&&Number(row.gradeId)===gradeId&&Number(row.lessonNumber)===lessonNumber)){toast("رقم الدرس مستخدم مسبقاً في هذا الصف.");return;}
    const splitObjectives=value=>String(value||"").split(/\r?\n/).map(item=>item.trim()).filter(Boolean);
    const learningObjectives=splitObjectives(el("curriculum-lesson-learning-objectives").value);
    const behaviorObjectives=splitObjectives(el("curriculum-lesson-behavior-objectives").value);
    const learningSkills=[...new Set(splitObjectives(el("curriculum-lesson-skills").value))];
    const assessmentCriteria=splitObjectives(el("curriculum-lesson-criteria").value);
    const learningActivities=splitObjectives(el("curriculum-lesson-activities").value);
    const teachingResources=splitObjectives(el("curriculum-lesson-resources").value);
    const curriculumDocumentIds=[...lessonForm.querySelectorAll('input[name="curriculumDocumentIds"]:checked')].map(input=>input.value);
    const record={subjectId:subject.id,gradeId,unitId,title,lessonNumber,pageStart,pageEnd,durationMinutes,status,learningObjectives,behaviorObjectives,learningSkills,assessmentCriteria,learningActivities,teachingResources,curriculumDocumentIds,updatedAt:new Date().toISOString()};
    const previousLessons=structuredClone(state.curriculumLessons);
    if(id){
      const current=state.curriculumLessons.find(row=>row.id===id&&row.subjectId===subject.id);if(!current){toast("تعذر العثور على الدرس لتعديله.");return;}
      Object.assign(current,record);
    }else state.curriculumLessons.push({id:uid("lesson"),...record,createdAt:new Date().toISOString()});
    if(!persist()){state.curriculumLessons=previousLessons;return;}
    toast(id?"تم تحديث الدرس.":"تم حفظ الدرس.");renderSubjectDetails();
  };
  document.querySelectorAll("[data-unit-edit]").forEach(button=>button.onclick=()=>{
    const unit=units.find(row=>row.id===button.dataset.unitEdit);if(!unit)return;
    const title=prompt("تعديل اسم الوحدة",unit.title);if(title===null)return;
    const next=title.trim();if(!next){toast("اسم الوحدة مطلوب.");return;}
    if(units.some(row=>row.id!==unit.id&&Number(row.gradeId)===Number(unit.gradeId)&&row.title.trim().toLocaleLowerCase("ar")===next.toLocaleLowerCase("ar"))){toast("توجد وحدة بالاسم نفسه في هذا الصف.");return;}
    const previousUnits=structuredClone(state.curriculumUnits);
    unit.title=next;unit.updatedAt=new Date().toISOString();if(persist())renderSubjectDetails();else state.curriculumUnits=previousUnits;
  });
  document.querySelectorAll("[data-unit-delete]").forEach(button=>button.onclick=()=>{
    const unit=units.find(row=>row.id===button.dataset.unitDelete);if(!unit)return;
    if(state.curriculumLessons.some(row=>row.unitId===unit.id)){toast("لا يمكن حذف وحدة تحتوي على دروس. انقل الدروس أو احذفها أولاً.");return;}
    if(!confirm("حذف الوحدة «"+unit.title+"»؟"))return;
    const previousUnits=structuredClone(state.curriculumUnits);
    state.curriculumUnits=state.curriculumUnits.filter(row=>row.id!==unit.id);if(persist())renderSubjectDetails();else state.curriculumUnits=previousUnits;
  });
  document.querySelectorAll("[data-skill-class]").forEach(select=>select.onchange=()=>{
    const lessonId=select.dataset.skillClass,studentSelect=document.querySelector('[data-skill-student="'+lessonId+'"]');
    const pupils=(state.students||[]).filter(student=>student.classId===select.value).sort((a,b)=>String(a.fullName||"").localeCompare(String(b.fullName||""),"ar"));
    studentSelect.innerHTML=pupils.length?pupils.map(student=>'<option value="'+escapeHTML(student.id)+'">'+escapeHTML(student.fullName||"تلميذ دون اسم")+'</option>').join(""):'<option value="">لا يوجد تلاميذ في الشعبة</option>';
    const save=document.querySelector('[data-skill-assessment-save="'+lessonId+'"]');if(save)save.disabled=!pupils.length;
  });
  document.querySelectorAll("[data-skill-assessment-save]").forEach(button=>button.onclick=()=>{
    const lessonId=button.dataset.skillAssessmentSave,lesson=lessons.find(row=>row.id===lessonId);
    const classId=document.querySelector('[data-skill-class="'+lessonId+'"]')?.value||"";
    const studentId=document.querySelector('[data-skill-student="'+lessonId+'"]')?.value||"";
    const skillId=document.querySelector('[data-skill-name="'+lessonId+'"]')?.value||"";
    const level=document.querySelector('[data-skill-level="'+lessonId+'"]')?.value||"";
    const evidence=document.querySelector('[data-skill-evidence="'+lessonId+'"]')?.value.trim()||"";
    const note=document.querySelector('[data-skill-note="'+lessonId+'"]')?.value.trim()||"";
    const cls=byId(state.classes,classId),student=byId(state.students,studentId),skill=(lesson?.learningSkills||[]).find(item=>item===skillId);
    if(!lesson||!cls||!student||student.classId!==classId||GRADES.indexOf(cls.grade)+1!==Number(lesson.gradeId)||!skill||!["not_yet","developing","mastered","advanced"].includes(level)){toast("تحقق من الشعبة والتلميذ والمهارة ومستوى الإتقان.");return;}
    const previous=structuredClone(state.lessonSkillAssessments||[]),assessedAt=new Date().toISOString(),assessmentDate=assessedAt.slice(0,10);
    const existing=state.lessonSkillAssessments.find(row=>row.lessonId===lessonId&&row.classId===classId&&row.studentId===studentId&&String(row.skillId)===String(skillId)&&String(row.assessedAt||"").slice(0,10)===assessmentDate);
    const record={id:existing?.id||uid("skill_assessment"),lessonId,subjectId:subject.id,gradeId:Number(lesson.gradeId),classId,studentId,skillId,skillName:skill,level,evidence,note,assessedAt};
    if(existing)Object.assign(existing,record);else state.lessonSkillAssessments.push(record);
    if(!persist()){state.lessonSkillAssessments=previous;return;}
    toast(existing?"تم تحديث متابعة المهارة لهذا اليوم.":"تم حفظ متابعة المهارة.");
    renderSubjectDetails();
  });
  document.querySelectorAll("[data-lesson-book]").forEach(button=>button.onclick=()=>openStoredCurriculum(button.dataset.lessonBook));
  document.querySelectorAll("[data-lesson-strategy]").forEach(input=>input.onchange=()=>{
    const lessonId=input.dataset.lessonId,strategyId=input.dataset.lessonStrategy;
    if(!lessons.some(lesson=>lesson.id===lessonId)||!activeStrategies.some(strategy=>strategy.id===strategyId)){renderSubjectDetails();return;}
    const previous=structuredClone(state.lessonStrategyPlans);
    const existing=state.lessonStrategyPlans.find(link=>link.lessonId===lessonId&&link.strategyId===strategyId);
    if(input.checked&&!existing)state.lessonStrategyPlans.push({id:uid("lesson_strategy"),lessonId,strategyId,order:state.lessonStrategyPlans.filter(link=>link.lessonId===lessonId).length,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
    if(!input.checked&&existing)state.lessonStrategyPlans=state.lessonStrategyPlans.filter(link=>!(link.lessonId===lessonId&&link.strategyId===strategyId));
    if(!persist()){state.lessonStrategyPlans=previous;renderSubjectDetails();return;}
    renderSubjectDetails();
  });
  document.querySelectorAll("[data-lesson-plan]").forEach(button=>button.onclick=()=>{
    const lesson=lessons.find(row=>row.id===button.dataset.lessonPlan);if(!lesson)return;
    const unit=units.find(row=>row.id===lesson.unitId);
    openPlanForm({date:todayISO(),subject:subject.name,subjectId:subject.id,grade:gradeLabel(lesson.gradeId),title:lesson.title,unit:unit?.title||"",pages:lesson.pageStart?(String(lesson.pageStart)+(lesson.pageEnd&&lesson.pageEnd!==lesson.pageStart?"–"+lesson.pageEnd:"")):"",objectives:(lesson.learningObjectives||[]).join("\n"),stage1:(lesson.learningObjectives||[]).join("\n"),behaviorObjectives:(lesson.behaviorObjectives||[]).join("\n"),activity:(lesson.learningActivities||[]).join("\n"),aids:(lesson.teachingResources||[]).join("\n"),learningSkills:(lesson.learningSkills||[]).join("\n"),assessmentCriteria:(lesson.assessmentCriteria||[]).join("\n"),lessonId:lesson.id,strategyIds:lessonStrategyLinks.filter(link=>link.lessonId===lesson.id).map(link=>link.strategyId),strategyNames:lessonStrategyLinks.filter(link=>link.lessonId===lesson.id).map(link=>strategiesById.get(link.strategyId)?.name).filter(Boolean).join("\n"),type:"standard",status:"مخطط",font:state.settings.planFont});
  });
  document.querySelectorAll("[data-lesson-edit]").forEach(button=>button.onclick=()=>{
    const lesson=lessons.find(row=>row.id===button.dataset.lessonEdit);if(!lesson)return;
    unitForm.hidden=true;lessonForm.hidden=false;el("curriculum-lesson-id").value=lesson.id;lessonGrade.value=String(lesson.gradeId);refreshUnitOptions(lesson.gradeId,lesson.unitId||"");
    el("curriculum-lesson-title").value=lesson.title||"";el("curriculum-lesson-number").value=lesson.lessonNumber??"";
    el("curriculum-lesson-page-start").value=lesson.pageStart??"";el("curriculum-lesson-page-end").value=lesson.pageEnd??"";
    el("curriculum-lesson-duration").value=lesson.durationMinutes||40;el("curriculum-lesson-learning-objectives").value=(lesson.learningObjectives||[]).join("\n");el("curriculum-lesson-behavior-objectives").value=(lesson.behaviorObjectives||[]).join("\n");el("curriculum-lesson-skills").value=(lesson.learningSkills||[]).join("\n");el("curriculum-lesson-criteria").value=(lesson.assessmentCriteria||[]).join("\n");el("curriculum-lesson-activities").value=(lesson.learningActivities||[]).join("\n");el("curriculum-lesson-resources").value=(lesson.teachingResources||[]).join("\n");lessonForm.querySelectorAll('input[name="curriculumDocumentIds"]').forEach(input=>input.checked=(lesson.curriculumDocumentIds||[]).includes(input.value));el("curriculum-lesson-status").value=lesson.status||"planned";
    el("curriculum-lesson-save").textContent="حفظ التعديلات";lessonForm.scrollIntoView({behavior:"smooth",block:"center"});
  });
  document.querySelectorAll("[data-lesson-delete]").forEach(button=>button.onclick=()=>{
    const lesson=lessons.find(row=>row.id===button.dataset.lessonDelete);if(!lesson)return;
    if(!confirm("حذف الدرس «"+lesson.title+"»؟"))return;
    const previousLessons=structuredClone(state.curriculumLessons),previousStrategyLinks=structuredClone(state.lessonStrategyPlans),previousSkillAssessments=structuredClone(state.lessonSkillAssessments||[]);
    state.curriculumLessons=state.curriculumLessons.filter(row=>row.id!==lesson.id);
    state.lessonStrategyPlans=state.lessonStrategyPlans.filter(link=>link.lessonId!==lesson.id);
    state.lessonSkillAssessments=(state.lessonSkillAssessments||[]).filter(row=>row.lessonId!==lesson.id);
    if(persist())renderSubjectDetails();else{state.curriculumLessons=previousLessons;state.lessonStrategyPlans=previousStrategyLinks;state.lessonSkillAssessments=previousSkillAssessments;}
  });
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
