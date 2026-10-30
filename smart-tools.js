"use strict";

/* أدوات تعليمية تعمل محلياً؛ Gemini خيار إضافي وليس متطلباً. */
const AI_METHOD_TYPES=["CONCRETE","VISUAL","GAMIFIED","STORYTELLING","PEER","MODELING","KINESTHETIC","INQUIRY","SCAFFOLDED","SPACED_REPETITION"];

function currentAIProviderLabel(){return state.settings.aiMode==="gemini"&&geminiIsReady()?`Gemini • ${state.settings.geminiModel}`:"المساعد المحلي • بلا خادم";}
function compactSourceText(value,max=12000){const text=String(value||"").replace(/\s+/g," ").trim();return text.length>max?`${text.slice(0,max)}…`:text;}
function officialCurriculumSourceByHash(hash){const normalized=String(hash||"").trim().toLowerCase();return CURRICULUM_BOOK_CATALOG.find(item=>item.sha256===normalized)||null;}
async function curriculumFileSha256(file){const digest=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());return [...new Uint8Array(digest)].map(value=>value.toString(16).padStart(2,"0")).join("");}
function curriculumSourceReference(item,page="—"){
  if(!item)return null;
  return {documentId:item.id||"",officialSourceId:item.officialSourceId||"",title:item.title||item.catalogTitle||item.fileName||"كتاب مرفوع",page:Number(page)||page||"—",authority:item.authority||"ملف أضافه المعلم",verifiedOfficial:item.verifiedOfficial===true,sha256:item.sha256||"",edition:item.edition||"",publishedYear:item.publishedYear||""};
}
function normalizeSourceReference(reference){
  if(!reference||typeof reference!=="object")return null;
  return {documentId:String(reference.documentId||""),officialSourceId:String(reference.officialSourceId||""),title:String(reference.title||"كتاب مرفوع"),page:reference.page||"—",authority:String(reference.authority||"ملف أضافه المعلم"),verifiedOfficial:reference.verifiedOfficial===true,sha256:String(reference.sha256||""),edition:String(reference.edition||""),publishedYear:reference.publishedYear||""};
}
function curriculumSourcePolicy(reference,hasContext){
  const source=normalizeSourceReference(reference),label=source?.verifiedOfficial?"مصدر رسمي متحقق بالبصمة":"مصدر غير متحقق رسمياً";
  return `سياسة المصدر الملزمة: نص الكتاب المرفق هو المرجع الأعلى للحقائق المنهجية. لا تغيّر النصوص والآيات والأحاديث والتعريفات، ولا تضف حقيقة وتنسبها إلى الكتاب. ميّز أي توسع خارجي بعبارة «اقتراح تدريسي». ${hasContext?"استند إلى سياق الصفحة المرسل فقط.":"لا يوجد نص كتاب كافٍ؛ قدّم طرائق وأنشطة مقترحة فقط ولا تنشئ محتوى منهجياً."} حالة المصدر: ${label}${source?`، الكتاب: ${source.title}، الصفحة: ${source.page}`:""}.`;
}
function curriculumSourceMarkup(reference){
  const source=normalizeSourceReference(reference);if(!source)return '<div class="notice warning"><strong>تنبيه المصدر:</strong> هذه خطة مقترحة من عنوان الدرس ولم ترتبط بصفحة من كتاب.</div>';
  return `<div class="notice curriculum-source-reference ${source.verifiedOfficial?"verified":"warning"}"><strong>${source.verifiedOfficial?"✓ مصدر رسمي معتمد":"مصدر مرفوع غير متحقق"}</strong><span>${escapeHTML(source.title)} • صفحة ${escapeHTML(String(source.page||"—"))}${source.edition?` • ${escapeHTML(source.edition)}`:""}</span></div>`;
}
function curriculumPromptFor(subjectEnum){
  if(subjectEnum==="MATHEMATICS_GRADE_1")return "للرياضيات في الصف الأول: استخدم المكعبات وشخصيات الأرقام والحركة على خط أعداد، وراعِ: أتأكد، أحل، أتحدث، أفكر، أتدرب، وكتاب التمرينات.";
  if(subjectEnum==="ISLAMIC_GRADE_2")return "للإسلامية في الصف الثاني: قصة مبسطة وقيم سلوكية وثلاثة أنشطة وأسئلة مواقف وصح أو خطأ مصورة.";
  if(["SCIENCE_GRADE_3","SCIENCE_GRADE_4"].includes(subjectEnum))return "للعلوم: رحلة استكشافية وإنفوجرافيك وتجربة آمنة بأدوات البيئة وخطة 5E كاملة.";
  return "استخدم أنشطة عملية ولعباً تعليمياً وتقويماً متدرجاً.";
}

function buildOfflineMethods(concept,subjectEnum){
  const c=concept||"المفهوم المختار",ideas=[
    ["التعلم بالمحسوس",`يمثل التلاميذ ${c} بأشياء آمنة من البيئة ثم يصفون ما فعلوه.`],
    ["الخريطة البصرية",`خريطة ملونة من ثلاث كلمات وصور توضح ${c}.`],
    ["تحدي النقاط","فرق صغيرة؛ النقطة للتفسير الصحيح لا للسرعة وحدها."],
    ["قصة المفهوم",`قصة طفل لا يحل المشكلة إلا بفهم ${c}.`],
    ["تعليم الأقران","يشرح تلميذ بطاقة مصورة لزميل ثم يتبادلان الأدوار."],
    ["أنا ثم نحن ثم أنت","ينمذج المعلم خطوة، وينفذ الجميع الثانية، ثم يجرب كل تلميذ."],
    ["محطات الحركة","ثلاث محطات: شاهد، طبّق، اشرح؛ تنتقل بينها المجموعات."],
    ["مهمة الاستكشاف",`يتوقع التلاميذ نتيجة مرتبطة بـ ${c} ثم يختبرونها بنشاط بسيط.`],
    ["سلم الدعم","بطاقات قصيرة: صورة، مثال، سؤال؛ يسحب الدعم تدريجياً."],
    ["دقيقة الاسترجاع","استرجاع بصورة أو حركة بعد خمس دقائق ثم بسؤال جديد في الختام."]
  ];
  if(subjectEnum==="MATHEMATICS_GRADE_1"){ideas[0][1]=`تمثيل ${c} بمكعبات وأغطية ثم مطابقة الكمية مع الرقم.`;ideas[6][1]="خط أعداد أرضي يقفز عليه التلاميذ تصاعدياً وتنازلياً.";}
  if(subjectEnum==="ISLAMIC_GRADE_2")ideas[3][1]=`قصة طفل يطبق معنى ${c} في البيت والمدرسة ويختار السلوك الصحيح.`;
  if(["SCIENCE_GRADE_3","SCIENCE_GRADE_4"].includes(subjectEnum))ideas[7][1]=`رحلة استكشاف ${c}: أتوقع، ألاحظ، أجرب، أرسم، أشرح.`;
  return ideas.map((item,index)=>({id:index+1,method_name:item[0],type:AI_METHOD_TYPES[index],execution_steps:[item[1],"ينفذ التلميذ مثالاً قصيراً ويشرحه بكلماته.","سؤال تحقق سريع مع دعم بصري عند الحاجة."]}));
}

function buildOfflineFiveE(concept,date,page="—"){
  const c=concept||"المفهوم العلمي";
  return {
    basic_information:{page,unit:"تُحدد من الكتاب",chapter:"تُحدد من الكتاب",lesson:c,day:new Intl.DateTimeFormat("ar-IQ",{weekday:"long"}).format(new Date(`${date}T12:00:00`)),date,unit_general_idea:`فهم الظواهر المرتبطة بـ ${c} بالملاحظة والتجربة.`,chapter_general_idea:`ربط ${c} ببيئة التلميذ.`,lesson_main_idea:`يستكشف التلميذ ${c} ويصفه بدليل.`,kwl:{what_i_know:[`ماذا شاهدت سابقاً عن ${c}؟`],what_i_want_to_know:[`ماذا أريد اكتشافه عن ${c}؟`],what_i_learned:[`أرسم أو أكتب ما تعلمته عن ${c}.`]}},
    engage:{learning_outcomes:[`أن يصف التلميذ ${c} بلغته.`,`أن يقدم ملاحظة أو توقعاً.`],warmup_questions:[`أين نرى ${c}؟`,`ماذا تتوقع؟ ولماذا؟`],prior_vocabulary_connection:["صورتان وكلمتان من الخبرة السابقة."],interest_observe_question:[`ماذا ألاحظ وأتساءل عن ${c}؟`]},
    explore:{activity_goal:`اختبار فكرة مرتبطة بـ ${c}.`,materials_tools:["صور أو بطاقات","أكواب ورقية","أقلام ملونة","مواد صفية آمنة"],prior_preparation:["تجهيز الأدوات في مجموعات.","اختبار السلامة مسبقاً."],work_steps:["ألاحظ.","أسجل توقعي.","أنفذ مع مجموعتي.","أقارن النتيجة.","أشارك الاكتشاف."],inquiry_type:"GUIDED",activity_book_reference:"صفحة النشاط الموافقة للدرس إن وجدت."},
    explain:{main_idea:`شرح مبسط لـ ${c} اعتماداً على الدليل.`,textbook_page_reference:`صفحة ${page}`,textbook_guiding_questions:["ماذا توضح الصورة؟","ما الدليل؟","كيف تشرح لصديقك؟"],board_vocabulary:[c,"ملاحظة","توقع","نتيجة"],visual_questions:["ما الجزء الأهم؟","ما التغير؟","رتب الصور."],think_and_answer:{cause_and_effect:["ما السبب وما النتيجة؟"],critical_thinking:["ماذا يحدث لو غيّرنا خطوة؟"]}},
    evaluate:{vocabulary_development:[`استخدم ${c} في جملة.`,`طابق الكلمة مع الصورة.`],scientific_background:`يثبت المعلم المعلومة الرئيسة عن ${c} من نص الكتاب.`,kwl_learned:[`تعلمت أن ${c}…`],assessment_items:[{question:"اختر المثال الصحيح وفسر.",expected_answer:"اختيار وسبب صحيحان.",score:3},{question:`اشرح ${c} برسم أو كلمات.`,expected_answer:"يوضح الفكرة الأساسية.",score:4},{question:"طبق التعلم في موقف جديد.",expected_answer:"تطبيق مناسب.",score:3}]},
    elaborate:{lesson_questions:[`مثال جديد على ${c}.`,`رسم تسلسل أو علاقة.`],chapter_questions:["اربط بدرس سابق.","صمم سؤالاً لزميلك."],enrichment_tasks:["إنفوجرافيك من ثلاث صور.","ملاحظة منزلية آمنة."]}
  };
}

function buildOfflineTeachingPlan({subjectEnum="MATHEMATICS_GRADE_1",gradeLevel=1,conceptTitle="",context="",date=todayISO(),lessonNumber=1,page="—",classId="",sourceReference=null}={}){
  const concept=String(conceptTitle||"").trim()||"مفهوم الدرس",isScience=["SCIENCE_GRADE_3","SCIENCE_GRADE_4"].includes(subjectEnum);
  const source=normalizeSourceReference(sourceReference),sourceContext=compactSourceText(context);
  const plan={id:uid("aiplan"),local:true,status:"DRAFT",concept_title:concept,subject:subjectEnum,subjectEnum,gradeLevel:Number(gradeLevel)||1,classId,school_date:date,lesson_number:Number(lessonNumber)||1,source_context:sourceContext,source_reference:source,source_mode:source?.verifiedOfficial&&sourceContext?"OFFICIAL_BOOK_CONTEXT":"TEACHING_SUGGESTION_ONLY",createdAt:new Date().toISOString(),generated_methods_json:{concept_title:concept,external_sources_used:[],pedagogical_methods:buildOfflineMethods(concept,subjectEnum)},differentiated_tracks_json:{weak_intervention:{isolation_concept:`اعرض ${concept} في خطوة واحدة بصورة أو شيء محسوس.`,multisensory_activity:"يشاهد ويلمس أو يحرك ويسمع ثم يرسم.",peer_tutoring_pairing_logic:"قرين هادئ مع تبادل الأدوار دون إعلان المستويات.",time_allocated_minutes:5,cognitive_load_reduction_step:"تعليمة واحدة ومثال واحد ولون ثابت."},core_average:{visual_representation:`خريطة تلخص ${concept} في ثلاث خطوات.`,gamified_check:"ثلاث بطاقات متدرجة مع نجمة للتفسير."},advanced_enrichment:{critical_inquiry_question:`كيف نستخدم ${concept} في موقف جديد؟`,peer_leadership_task:"يصمم مثالاً ويقود نقاشاً قصيراً."}}};
  if(isScience)plan.generated_methods_json.five_e_science_plan=buildOfflineFiveE(concept,date,page);
  return plan;
}

function planGeminiPrompt(input){const context=compactSourceText(input.context);return `${curriculumPromptFor(input.subjectEnum)}\n${curriculumSourcePolicy(input.sourceReference,Boolean(context))}\nأنشئ خطة عربية من سياق الكتاب. المطلوب بالضبط 10 طرائق وثلاثة مسارات. للعلوم أضف five_e_science_plan وفيه basic_information مع kwl ثم engage وexplore وexplain وevaluate وelaborate.\nالمادة ${input.subjectEnum}، الصف ${input.gradeLevel}، الدرس ${input.conceptTitle}، التاريخ ${input.date}.\nالسياق الرسمي/المرفوع: ${context||"لا يوجد نص مستخرج"}\nأعد: {"concept_title":"","external_sources_used":[],"pedagogical_methods":[{"id":1,"method_name":"","type":"CONCRETE","execution_steps":[""]}],"differentiated_tracks":{"weak_intervention":{"isolation_concept":"","multisensory_activity":"","peer_tutoring_pairing_logic":"","time_allocated_minutes":5,"cognitive_load_reduction_step":""},"core_average":{"visual_representation":"","gamified_check":""},"advanced_enrichment":{"critical_inquiry_question":"","peer_leadership_task":""}},"five_e_science_plan":null}`;}

function normalizeGeneratedPlan(result,input){
  const fallback=buildOfflineTeachingPlan(input),generated=result?.generated_methods_json||result||{},methods=Array.isArray(generated.pedagogical_methods)?generated.pedagogical_methods.slice(0,10):[];
  while(methods.length<10)methods.push(fallback.generated_methods_json.pedagogical_methods[methods.length]);
  return {...fallback,provider:"gemini",generated_methods_json:{...fallback.generated_methods_json,...generated,pedagogical_methods:methods.map((m,i)=>({...m,id:i+1}))},differentiated_tracks_json:result?.differentiated_tracks_json||generated.differentiated_tracks||result?.differentiated_tracks||fallback.differentiated_tracks_json};
}

async function generateTeachingPlan(input,images=[]){
  if(state.settings.aiMode!=="gemini"||!geminiIsReady())return buildOfflineTeachingPlan(input);
  return normalizeGeneratedPlan(await requestGeminiJSON({prompt:planGeminiPrompt(input),images}),input);
}

function renderMaterials(){
  ensurePrimaryClasses();const documents=state.curriculumDocuments||[],indexed=documents.filter(item=>item.status==="LOCAL_INDEXED").length;
  el("main-content").innerHTML=`${renderHeader("المواد الدراسية","الكتب الرسمية والقارئ التفاعلي والخطة وأدوات المعلم الذكية")}
    <section class="card materials-hero"><div><span class="pill success">يعمل دون خادم</span><h2>مركز المواد والتخطيط الذكي</h2><p>اقرأ PDF داخل التطبيق وحلل الصفحة وأنشئ خططاً محلياً أو عبر Gemini اختيارياً.</p></div><span class="materials-hero-icon">🧠</span></section>
    <section class="materials-stats"><article><strong>${SUBJECTS.length}</strong><span>مواد لكل صف</span></article><article><strong>${indexed}/${documents.length}</strong><span>كتب مفهرسة</span></article><article><strong>${(state.aiPlans||[]).length}</strong><span>خطط ذكية</span></article></section>
    <section class="materials-actions"><button class="material-action-card" data-go="curriculumDocuments"><span>📚</span><div><strong>الكتب والقارئ</strong><small>PDF، تظليل، ملاحظات وفهرسة</small></div><b>‹</b></button><button class="material-action-card featured" data-go="smartTools"><span>🧰</span><div><strong>أدوات المعلم الذكي</strong><small>10 أدوات مع Gemini اختياري</small></div><b>‹</b></button><button class="material-action-card" data-go="aiPlanner"><span>✨</span><div><strong>مولد الخطة الذكية</strong><small>10 طرائق و3 مستويات وعلوم 5E</small></div><b>‹</b></button><button class="material-action-card" data-go="plans"><span>📝</span><div><strong>الخطط المحفوظة</strong><small>اليومية والخماسية والورقية</small></div><b>‹</b></button><button class="material-action-card" data-go="subjectsPeriods"><span>🔁</span><div><strong>مواد وحصص الصفوف</strong><small>المعلم والحصص لكل مادة</small></div><b>‹</b></button></section>
    <button id="ai-provider-settings" class="card ai-provider-strip"><span>⚙️</span><div><strong>${escapeHTML(currentAIProviderLabel())}</strong><small>اختيار المحلي أو إعداد Gemini المجاني</small></div><b>‹</b></button>
    <h2 class="section-title">المواد حسب الصف</h2><section class="grade-material-grid">${GRADES.map((grade,index)=>`<button class="grade-material-card" data-material-grade="${index+1}"><span>${index+1}</span><div><strong>الصف ${grade}</strong><small>${SUBJECTS.length} مواد • ${documents.filter(item=>Number(item.gradeLevel)===index+1).length} كتاب</small></div><b>‹</b></button>`).join("")}</section>`;
  el("ai-provider-settings").onclick=openAIProviderSettings;document.querySelectorAll("[data-material-grade]").forEach(button=>button.onclick=()=>navigate("gradeMaterials",{gradeLevel:Number(button.dataset.materialGrade)}));
}

function curriculumStatusLabel(status){return ({LOCAL_READY:"محفوظ للقراءة",LOCAL_INDEXING:"جارٍ الفهرسة",LOCAL_INDEXED:"مفهرس محلياً",FAILED:"تعذرت الفهرسة",READY:"جاهز"})[status]||status||"بانتظار الرفع";}
function curriculumBookMarkup(item,catalog,index){
  const meta=curriculumSubjectMeta(item?.subjectEnum||catalog.subjectEnum),status=item?.status||"PENDING",verified=item?.verifiedOfficial===true,registered=Boolean(catalog.sha256);
  const sourceBadge=verified?'<span class="pill source-verified">✓ مصدر رسمي معتمد</span>':item?'<span class="pill source-unverified">غير متحقق رسمياً</span>':registered?'<span class="pill source-registered">مرجع رسمي مسجل</span>':"";
  return `<article class="curriculum-book ${status==="LOCAL_INDEXED"?"ready":""} ${verified?"official":""}"><span class="curriculum-book-icon">${meta.icon}</span><div><strong>${escapeHTML(item?.title||catalog.title)}</strong><small>${curriculumRoleLabel(item?.role||catalog.role)} • الصف ${meta.gradeName}${catalog.edition?` • ${escapeHTML(catalog.edition)} ${catalog.publishedYear}`:""}</small><span class="pill ${status==="LOCAL_INDEXED"?"success":""}">${curriculumStatusLabel(status)}</span>${sourceBadge}${item?.pageCount?`<span class="pill">${item.pageCount} صفحة</span>`:""}${item?.nodeCount?`<span class="pill">${item.nodeCount} مقطع</span>`:""}${item?.error?`<p class="field-error">${escapeHTML(item.error)}</p>`:""}</div><div class="curriculum-book-actions">${item?`<button class="btn small primary" data-book-read="${item.id}">قراءة وتحليل</button><button class="btn small secondary" data-book-index="${item.id}">فهرسة</button><button class="btn small danger" data-book-delete="${item.id}">حذف</button>`:`<button class="btn small primary" data-book-upload="${index}">رفع PDF</button>`}</div></article>`;
}

function renderCurriculumDocuments(){
  const documents=state.curriculumDocuments||[],rows=CURRICULUM_BOOK_CATALOG.map((catalog,index)=>curriculumBookMarkup(documents.find(item=>item.catalogTitle===catalog.title||item.title===catalog.title),catalog,index)).join(""),extras=documents.filter(item=>!CURRICULUM_BOOK_CATALOG.some(book=>book.title===item.catalogTitle||book.title===item.title)).map(item=>curriculumBookMarkup(item,{title:item.title,subjectEnum:item.subjectEnum,role:item.role},-1)).join("");
  el("main-content").innerHTML=`${renderHeader("الكتب والقارئ التفاعلي","الكتب الرسمية وكتب النشاط والتمرينات محفوظة على جهازك")}<div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد</button><button id="upload-curriculum" class="btn primary">＋ رفع PDF</button><button id="index-all-curriculum" class="btn secondary">⚡ فهرسة الكتب محلياً</button></div><div class="notice"><strong>اعتماد آمن:</strong> يتحقق التطبيق من بصمة الملف، ولا يمنح شارة «مصدر رسمي معتمد» بالاسم وحده. يبقى نص الكتاب المرجع الأعلى، وتُعرض أي إضافة من الذكاء الاصطناعي بوصفها اقتراحاً تدريسياً.</div><div class="notice"><strong>لا يحتاج خادماً:</strong> يعرض التطبيق الكتاب ويستخرج نص كل صفحة ويقسمه إلى مقاطع على جهازك. عند استخدام Gemini ترسل الصفحة التي اخترتها فقط.</div><section class="curriculum-book-list">${rows}${typeof extras==="string"?extras:""}</section>`;
  el("upload-curriculum").onclick=()=>openCurriculumUpload();el("index-all-curriculum").onclick=indexAllCurriculumDocuments;
  document.querySelectorAll("[data-book-upload]").forEach(button=>button.onclick=()=>openCurriculumUpload(CURRICULUM_BOOK_CATALOG[Number(button.dataset.bookUpload)]));document.querySelectorAll("[data-book-read]").forEach(button=>button.onclick=()=>navigate("pdfReader",{documentId:button.dataset.bookRead,page:1}));document.querySelectorAll("[data-book-index]").forEach(button=>button.onclick=()=>indexCurriculumDocument(button.dataset.bookIndex,button));document.querySelectorAll("[data-book-delete]").forEach(button=>button.onclick=()=>deleteCurriculumDocument(button.dataset.bookDelete));
}

function openCurriculumUpload(catalog=null){
  const selected=catalog?.subjectEnum||CURRICULUM_SUBJECTS[0].key;
  openModal("رفع كتاب أو نشاط PDF",`<form id="curriculum-upload-form"><div class="grid two"><div class="field"><label>المادة والصف</label><select name="subjectEnum">${CURRICULUM_SUBJECTS.map(item=>`<option value="${item.key}" ${item.key===selected?"selected":""}>${item.subject} – الصف ${item.gradeName}</option>`).join("")}</select></div><div class="field"><label>نوع الكتاب</label><select name="role"><option value="TEXTBOOK" ${catalog?.role==="TEXTBOOK"?"selected":""}>كتاب المنهج</option><option value="ACTIVITY_BOOK" ${catalog?.role==="ACTIVITY_BOOK"?"selected":""}>كتاب النشاط</option><option value="EXERCISE_BOOK" ${catalog?.role==="EXERCISE_BOOK"?"selected":""}>كتاب التمرينات</option></select></div></div><div class="field"><label>عنوان الكتاب</label><input name="title" required value="${escapeHTML(catalog?.title||"")}"></div><div class="field"><label>ملف PDF</label><input name="file" type="file" accept="application/pdf,.pdf" required><span class="hint">يحفظ على هذا الجهاز. يتم التحقق من النسخة الرسمية بالبصمة الرقمية لا باسم الملف.</span></div><button class="btn primary block" type="submit">تحقق ثم احفظ وافتح</button></form>`,root=>{
    root.querySelector("#curriculum-upload-form").onsubmit=async event=>{
      event.preventDefault();
      const button=event.submitter,fd=new FormData(event.currentTarget),file=fd.get("file");
      if(!(file instanceof File)||(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf"))){toast("اختر ملف PDF صحيحاً");return;}
      if(file.size>100*1024*1024){toast("حجم الملف أكبر من 100 ميغابايت");return;}
      button.disabled=true;button.textContent="جارٍ التحقق من بصمة الكتاب…";
      try{
        const sha256=await curriculumFileSha256(file),official=officialCurriculumSourceByHash(sha256);
        if((state.curriculumDocuments||[]).some(item=>item.sha256===sha256)){throw new Error("هذه النسخة محفوظة بالفعل داخل التطبيق");}
        const selectedMeta=curriculumSubjectMeta(String(fd.get("subjectEnum"))),meta=official?curriculumSubjectMeta(official.subjectEnum):selectedMeta,id=uid("book");
        const item={id,title:official?.title||String(fd.get("title")||file.name).trim(),catalogTitle:official?.title||"",subjectEnum:meta.key,gradeLevel:meta.grade,role:official?.role||String(fd.get("role")),fileName:file.name,sizeBytes:file.size,sha256,status:"LOCAL_READY",uploadedAt:new Date().toISOString(),pageCount:0,nodeCount:0,error:"",verifiedOfficial:Boolean(official),officialSourceId:official?.officialSourceId||"",authority:official?.authority||"ملف أضافه المعلم",edition:official?.edition||"",publishedYear:official?.publishedYear||"",expectedPageCount:official?.pageCount||0};
        button.textContent="جارٍ حفظ الكتاب…";await putCurriculumFile(id,file);state.curriculumDocuments.push(item);persist();
        logOperation(official?"اعتماد كتاب رسمي بالبصمة":"حفظ كتاب مرفوع غير متحقق",`${item.title} • ${sha256.slice(0,12)}`);
        closeModal();notify(official?"تم اعتماد المصدر الرسمي":"تم حفظ الكتاب",official?`${item.title} مطابق تماماً للنسخة الرسمية المسجلة.`:"حُفظ الملف، لكنه لا يطابق بصمة أحد المراجع الرسمية المسجلة.");navigate("pdfReader",{documentId:id,page:1});
      }catch(error){toast(error.message);button.disabled=false;button.textContent="تحقق ثم احفظ وافتح";}
    };
  });
}

async function loadPdfDocument(documentId){
  if(pdfReaderSession.documentId===documentId&&pdfReaderSession.pdf)return pdfReaderSession.pdf;const file=await getCurriculumFile(documentId);if(!file)throw new Error("ملف الكتاب غير موجود على هذا الجهاز");const pdfjs=await loadPdfJs(),data=new Uint8Array(await file.arrayBuffer()),pdf=await pdfjs.getDocument({data,cMapUrl:"./vendor/cmaps/",cMapPacked:true,standardFontDataUrl:"./vendor/standard_fonts/",wasmUrl:"./vendor/wasm/"}).promise;pdfReaderSession={documentId,pdf,page:1,pageCount:pdf.numPages,text:"",chunks:[],rendering:false};return pdf;
}

async function extractPdfPage(documentId,pageNumber,{render=true}={}){
  const pdf=await loadPdfDocument(documentId),page=await pdf.getPage(pageNumber),content=await page.getTextContent(),text=content.items.map(item=>item.str).join(" ").replace(/\s+/g," ").trim(),chunks=chunkEducationalText(text);await putCurriculumPageText(documentId,pageNumber,{text,chunks,indexedAt:new Date().toISOString()});
  if(render){const canvas=el("pdf-canvas"),viewport=page.getViewport({scale:1.6}),container=el("pdf-canvas-wrap"),available=Math.max(280,(container?.clientWidth||viewport.width)-16),scale=1.6*Math.min(1,available/viewport.width),sized=page.getViewport({scale});canvas.width=Math.ceil(sized.width);canvas.height=Math.ceil(sized.height);await page.render({canvasContext:canvas.getContext("2d",{alpha:false}),viewport:sized}).promise;}return {text,chunks,page};
}

function pdfAnnotation(documentId,page){state.curriculumAnnotations||={};state.curriculumAnnotations[documentId]||={};state.curriculumAnnotations[documentId][page]||={note:"",highlights:[]};return state.curriculumAnnotations[documentId][page];}

function renderPdfReader(){
  const documentId=routeContext.documentId,item=byId(state.curriculumDocuments,documentId),page=Math.max(1,Number(routeContext.page)||1);if(!item){el("main-content").innerHTML=`${renderHeader("قارئ PDF","")}${emptyState("📄","الكتاب غير موجود","ارجع إلى قائمة الكتب.")}`;return;}
  el("main-content").innerHTML=`${renderHeader(item.title,"قارئ تفاعلي وفهرسة وتحليل الصفحة")}${curriculumSourceMarkup(curriculumSourceReference(item,page))}<div class="pdf-reader-toolbar no-print"><button class="btn secondary" data-go="curriculumDocuments">→ الكتب</button><button id="pdf-prev" class="btn secondary">السابق</button><label>صفحة <input id="pdf-page" type="number" min="1" value="${page}"> من <b id="pdf-pages">…</b></label><button id="pdf-next" class="btn secondary">التالي</button></div><section id="pdf-loading" class="notice">جارٍ فتح الكتاب…</section><section id="pdf-canvas-wrap" class="pdf-canvas-wrap"><canvas id="pdf-canvas"></canvas></section><div class="pdf-actions no-print"><button id="pdf-analyze" class="btn primary">✨ تحليل هذه الصفحة</button><button id="pdf-highlight" class="btn secondary">🖍️ حفظ النص المظلل</button><button id="pdf-index-book" class="btn secondary">⚡ فهرسة الكتاب</button></div><details class="pdf-text-panel" open><summary>النص المستخرج</summary><textarea id="pdf-text" rows="9"></textarea></details><section class="card pdf-note"><label for="pdf-note">ملاحظتي على الصفحة</label><textarea id="pdf-note" rows="4"></textarea><button id="pdf-save-note" class="btn secondary no-print">حفظ الملاحظة</button><div id="pdf-highlights"></div></section>`;
  const go=value=>{const total=pdfReaderSession.pageCount||1;routeContext.page=Math.max(1,Math.min(total,value));renderPdfReader();};el("pdf-prev").onclick=()=>go(page-1);el("pdf-next").onclick=()=>go(page+1);el("pdf-page").onchange=e=>go(Number(e.target.value));el("pdf-index-book").onclick=event=>indexCurriculumDocument(documentId,event.target);initializePdfPage(item,page);
}

async function initializePdfPage(item,page){
  try{const pdf=await loadPdfDocument(item.id),actual=Math.min(page,pdf.numPages);item.pageCount=pdf.numPages;if(item.verifiedOfficial&&item.expectedPageCount&&item.expectedPageCount!==pdf.numPages){item.verifiedOfficial=false;item.error="عدد الصفحات لا يطابق المرجع الرسمي المسجل";}el("pdf-pages").textContent=String(pdf.numPages);el("pdf-page").max=String(pdf.numPages);const extracted=await extractPdfPage(item.id,actual);pdfReaderSession.page=actual;pdfReaderSession.text=extracted.text;pdfReaderSession.chunks=extracted.chunks;el("pdf-loading").classList.add("hidden");el("pdf-text").value=extracted.text||"لم يستخرج نص؛ يمكن لـ Gemini تحليل صورة الصفحة.";const annotation=pdfAnnotation(item.id,actual);el("pdf-note").value=annotation.note||"";renderPdfHighlights(annotation);el("pdf-save-note").onclick=()=>{annotation.note=el("pdf-note").value;logOperation("حفظ ملاحظة على كتاب",`${item.title} • صفحة ${actual}`);toast("حُفظت الملاحظة");};el("pdf-highlight").onclick=()=>{const field=el("pdf-text"),selected=field.value.slice(field.selectionStart,field.selectionEnd).trim();if(!selected){toast("حدد جزءاً من النص أولاً");return;}annotation.highlights.push(selected);logOperation("تظليل نص من كتاب",`${item.title} • صفحة ${actual}`);renderPdfHighlights(annotation);toast("حُفظ النص المظلل");};el("pdf-analyze").onclick=()=>{let image="";try{image=el("pdf-canvas").toDataURL("image/jpeg",.78);}catch{}navigate("smartTools",{tool:"pdf-plan",documentId:item.id,page:actual,subjectEnum:item.subjectEnum,gradeLevel:item.gradeLevel,sourceText:extracted.text,sourceReference:curriculumSourceReference(item,actual),image});};persist();}catch(error){el("pdf-loading").classList.add("warning");el("pdf-loading").textContent=`تعذر فتح الكتاب: ${error.message}`;}
}

function renderPdfHighlights(annotation){const root=el("pdf-highlights");if(!root)return;root.innerHTML=(annotation.highlights||[]).length?`<h3>النصوص المظللة</h3>${annotation.highlights.map((text,index)=>`<article><span>${escapeHTML(text)}</span><button class="btn small danger" data-remove-highlight="${index}">حذف</button></article>`).join("")}`:"";root.querySelectorAll("[data-remove-highlight]").forEach(button=>button.onclick=()=>{annotation.highlights.splice(Number(button.dataset.removeHighlight),1);persist();renderPdfHighlights(annotation);});}

async function indexCurriculumDocument(documentId,button=null){
  const item=byId(state.curriculumDocuments,documentId);if(!item)return false;try{if(button){button.disabled=true;button.textContent="جارٍ الفتح…";}item.status="LOCAL_INDEXING";persist();const pdf=await loadPdfDocument(documentId);let chunks=0;for(let page=1;page<=pdf.numPages;page++){if(button)button.textContent=`فهرسة ${page}/${pdf.numPages}`;chunks+=(await extractPdfPage(documentId,page,{render:false})).chunks.length;}item.status="LOCAL_INDEXED";item.pageCount=pdf.numPages;item.nodeCount=chunks;item.indexedAt=new Date().toISOString();item.error="";logOperation("فهرسة كتاب محلياً",`${item.title}: ${pdf.numPages} صفحة، ${chunks} مقطع`);notify("اكتملت فهرسة الكتاب",`${item.title} جاهز للبحث والتحليل.`);if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();else toast("اكتملت فهرسة الكتاب");return true;}catch(error){item.status="FAILED";item.error=error.message;persist();toast(error.message);if(button){button.disabled=false;button.textContent="إعادة الفهرسة";}return false;}
}

async function indexAllCurriculumDocuments(){const items=(state.curriculumDocuments||[]).filter(item=>item.status!=="LOCAL_INDEXED"),button=el("index-all-curriculum");if(!items.length){toast("جميع الكتب مفهرسة محلياً");return;}let ok=0;for(let i=0;i<items.length;i++){if(button){button.disabled=true;button.textContent=`الكتاب ${i+1}/${items.length}`;}if(await indexCurriculumDocument(items[i].id,button))ok++;}if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();toast(`اكتملت فهرسة ${ok} من ${items.length} كتاب`);}

function renderAIPlanner(){
  const saved=(state.aiPlans||[]).slice().sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||""));
  el("main-content").innerHTML=`${renderHeader("مولد الخطة الذكية","خطة من عنوان الدرس أو نص صفحة PDF دون خادم")}${routeContext.sourceReference?curriculumSourceMarkup(routeContext.sourceReference):""}<div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد</button><button id="planner-provider" class="btn secondary">⚙️ ${escapeHTML(currentAIProviderLabel())}</button></div><section class="card ai-contract"><span>10</span><div><strong>عشر طرائق وثلاثة مسارات</strong><small>محسوسة وبصرية ولعب وقصة وأقران ونمذجة وحركة واستقصاء وسقالات وتكرار متباعد.</small></div></section><form id="ai-generate-form" class="card ai-generate-form"><h2>خطة جديدة</h2><div class="grid two"><div class="field"><label>المادة والصف</label><select name="subjectEnum">${CURRICULUM_SUBJECTS.map(item=>`<option value="${item.key}" ${item.key===(routeContext.subjectEnum||"MATHEMATICS_GRADE_1")?"selected":""}>${item.subject} – الصف ${item.gradeName}</option>`).join("")}</select></div><div class="field"><label>عنوان الدرس</label><input name="conceptTitle" required value="${escapeHTML(routeContext.conceptTitle||"")}" placeholder="مثال: دورة حياة النبات"></div></div><div class="grid two"><div class="field"><label>التاريخ</label><input name="date" type="date" value="${todayISO()}"></div><div class="field"><label>رقم الحصة</label><select name="lessonNumber">${Array.from({length:Number(state.settings.periodsPerDay)},(_,i)=>`<option value="${i+1}">${ordinal(i+1)}</option>`).join("")}</select></div></div><div class="field"><label>نص الكتاب أو ملاحظات المعلم</label><textarea name="context" rows="7">${escapeHTML(routeContext.sourceText||"")}</textarea></div><div class="field"><label>صور مرجعية (اختياري مع Gemini)</label><input name="referenceImages" type="file" accept="image/jpeg,image/png,image/webp" multiple></div><button class="btn primary block" type="submit">✨ توليد الخطة</button></form><h2 class="section-title">الخطط المولدة</h2><div class="ai-plan-list">${saved.length?saved.map(plan=>`<article class="ai-plan-row"><div><strong>${escapeHTML(plan.concept_title||plan.title)}</strong><small>${escapeHTML(subjectNameForEnum(plan.subjectEnum||plan.subject))} • ${escapeHTML(plan.school_date||"")}</small><span class="pill">${formatServerPlanStatus(plan.status)}</span></div><button class="btn small secondary" data-ai-plan="${plan.id}">عرض</button></article>`).join(""):emptyState("✨","لا توجد خطط ذكية","أنشئ خطتك الأولى محلياً أو عبر Gemini.")}</div>`;
  el("planner-provider").onclick=openAIProviderSettings;el("ai-generate-form").onsubmit=generateLocalAIPlanFromForm;document.querySelectorAll("[data-ai-plan]").forEach(button=>button.onclick=()=>openAIPlanPreview(byId(state.aiPlans,button.dataset.aiPlan)));
}

async function generateLocalAIPlanFromForm(event){
  event.preventDefault();const button=event.submitter,fd=new FormData(event.currentTarget),meta=curriculumSubjectMeta(String(fd.get("subjectEnum"))),input={subjectEnum:meta.key,gradeLevel:meta.grade,conceptTitle:String(fd.get("conceptTitle")),context:String(fd.get("context")),date:String(fd.get("date")),lessonNumber:Number(fd.get("lessonNumber")),page:routeContext.page||"—",sourceReference:routeContext.sourceReference||null};
  try{button.disabled=true;button.textContent=state.settings.aiMode==="gemini"?"Gemini يولد الخطة…":"جارٍ إنشاء الخطة محلياً…";const images=await readAIReferenceImages(fd.getAll("referenceImages").filter(file=>file instanceof File&&file.size));if(routeContext.image)images.unshift(routeContext.image);const plan=await generateTeachingPlan(input,images.slice(0,3));state.aiPlans.unshift(plan);logOperation("توليد خطة ذكية",`${plan.concept_title} • ${plan.provider==="gemini"?"Gemini":"محلي"}`);notify("خطة ذكية جديدة",`اكتمل إعداد درس ${plan.concept_title}.`);openAIPlanPreview(plan);}catch(error){toast(error.message);}finally{button.disabled=false;button.textContent="✨ توليد الخطة";}
}

function openAIPlanPreview(plan){
  if(!plan)return;const generated=plan.generated_methods_json||{},tracks=plan.differentiated_tracks_json||{},weak=tracks.weak_intervention||{},average=tracks.core_average||{},advanced=tracks.advanced_enrichment||{},methods=(generated.pedagogical_methods||[]).map(method=>`<article class="ai-method"><span>${method.id}</span><div><strong>${escapeHTML(method.method_name)}</strong><small>${escapeHTML(method.type)}</small><ol>${(method.execution_steps||[]).map(step=>`<li>${escapeHTML(step)}</li>`).join("")}</ol></div></article>`).join("");
  openModal("الخطة التدريسية الذكية",`<article class="ai-plan-preview"><div class="print-header" style="display:block"><h2>${escapeHTML(state.settings.schoolName)}</h2><p>${escapeHTML(state.settings.teacherName)} • ${escapeHTML(state.settings.academicYear)}</p></div>${curriculumSourceMarkup(plan.source_reference)}<span class="pill">${formatServerPlanStatus(plan.status)}</span><h2>${escapeHTML(plan.concept_title||"")}</h2>${renderAI5EPlan(generated.five_e_science_plan)}<h3>طرائق التدريس العشر</h3><div class="ai-method-list">${methods}</div><h3>المسارات المتمايزة</h3><section class="differentiated-tracks"><article><strong>يحتاج دعماً مكثفاً</strong><p>${escapeHTML(weak.isolation_concept||"")}</p><p>${escapeHTML(weak.multisensory_activity||"")}</p><small>${weak.time_allocated_minutes||5} دقائق • ${escapeHTML(weak.cognitive_load_reduction_step||"")}</small></article><article><strong>المستوى المتوسط</strong><p>${escapeHTML(average.visual_representation||"")}</p><p>${escapeHTML(average.gamified_check||"")}</p></article><article><strong>المستوى المتقدم</strong><p>${escapeHTML(advanced.critical_inquiry_question||"")}</p><p>${escapeHTML(advanced.peer_leadership_task||"")}</p></article></section></article><div class="form-actions no-print"><button id="print-ai-plan" class="btn secondary">🖨️ طباعة</button>${plan.status==="DRAFT"?'<button id="approve-ai-plan" class="btn primary">إقرار وحفظ الخطة</button>':""}${plan.status==="APPROVED"?'<button id="execute-ai-plan" class="btn primary">بدء التنفيذ</button>':""}</div>`,root=>{root.querySelector("#print-ai-plan").onclick=printModal;root.querySelector("#approve-ai-plan")?.addEventListener("click",()=>{plan.status="APPROVED";saveAIPlanToManualPlans(plan);logOperation("إقرار خطة ذكية وربطها",plan.concept_title);closeModal();openAIPlanPreview(plan);});root.querySelector("#execute-ai-plan")?.addEventListener("click",()=>{plan.status="EXECUTED";persist();logOperation("بدء تنفيذ خطة ذكية",plan.concept_title);closeModal();openAIPlanPreview(plan);});});
}

function aiFieldText(value){return Array.isArray(value)?value.filter(Boolean).join("\n"):String(value||"");}

function manualFiveEFields(five){
  if(!five)return null;
  const basic=five.basic_information||{},kwl=basic.kwl||{},engage=five.engage||{},explore=five.explore||{},explain=five.explain||{},think=explain.think_and_answer||{},evaluate=five.evaluate||{},elaborate=five.elaborate||{};
  return {
    unitGeneralIdea:aiFieldText(basic.unit_general_idea),chapterGeneralIdea:aiFieldText(basic.chapter_general_idea),lessonMainIdea:aiFieldText(basic.lesson_main_idea),
    kwlKnow:aiFieldText(kwl.what_i_know),kwlWant:aiFieldText(kwl.what_i_want_to_know),kwlLearned:aiFieldText(kwl.what_i_learned||evaluate.kwl_learned),
    engageOutcomes:aiFieldText(engage.learning_outcomes),engageWarmup:aiFieldText(engage.warmup_questions),engagePrior:aiFieldText(engage.prior_vocabulary_connection),engageInterest:aiFieldText(engage.interest_observe_question),
    exploreGoal:aiFieldText(explore.activity_goal),exploreMaterials:aiFieldText(explore.materials_tools),explorePreparation:aiFieldText(explore.prior_preparation),exploreSteps:aiFieldText(explore.work_steps),exploreInquiry:explore.inquiry_type||"GUIDED",activityBookReference:aiFieldText(explore.activity_book_reference),
    explainMain:aiFieldText(explain.main_idea),textbookQuestions:aiFieldText(explain.textbook_guiding_questions),boardVocabulary:aiFieldText(explain.board_vocabulary),visualQuestions:aiFieldText(explain.visual_questions),causeEffect:aiFieldText(think.cause_and_effect),criticalThinking:aiFieldText(think.critical_thinking),
    evaluateVocabulary:aiFieldText(evaluate.vocabulary_development),scientificBackground:aiFieldText(evaluate.scientific_background),
    elaborateLesson:aiFieldText(elaborate.lesson_questions),elaborateChapter:aiFieldText(elaborate.chapter_questions),enrichmentTasks:aiFieldText(elaborate.enrichment_tasks)
  };
}

function saveAIPlanToManualPlans(plan){
  if(state.plans.some(item=>item.aiPlanId===plan.id)){persist();return;}
  const generated=plan.generated_methods_json||{},five=generated.five_e_science_plan,basic=five?.basic_information||{},manualFiveE=manualFiveEFields(five),evaluate=five?.evaluate||{},elaborate=five?.elaborate||{};
  const assessment=Array.isArray(evaluate.assessment_items)?evaluate.assessment_items.map((item,index)=>`${index+1}. ${item.question||""} (${Number(item.score)||0}/10) — ${item.expected_answer||""}`).join("\n"):"تقويم متدرج من 10 للمستويات الثلاثة.";
  const now=new Date().toISOString();
  state.plans.push({
    id:uid("plan"),aiPlanId:plan.id,subject:subjectNameForEnum(plan.subjectEnum||plan.subject),grade:gradeLabelFromNumber(plan.gradeLevel),date:plan.school_date||todayISO(),type:five?"five":"standard",title:plan.concept_title,
    unit:basic.unit||"",chapter:basic.chapter||"",pages:basic.page||"",font:state.settings.planFont,status:"مخطط",
    objectives:manualFiveE?.engageOutcomes||"خطة تعليم متمايز مولدة ومحفوظة في المواد الدراسية.",
    method:(generated.pedagogical_methods||[]).map(item=>item.method_name).join("، "),
    activity:(generated.pedagogical_methods||[]).map(item=>`${item.method_name}: ${(item.execution_steps||[]).join("؛ ")}`).join("\n"),
    evaluation:assessment,
    homework:aiFieldText(elaborate.enrichment_tasks)||"نشاط تطبيقي قصير وفق تقدم التلاميذ.",
    notes:plan.source_reference?`مرتبطة بمحرك الخطة الذكية. المصدر: ${plan.source_reference.title}، صفحة ${plan.source_reference.page||"—"}${plan.source_reference.verifiedOfficial?" (مصدر رسمي متحقق)":" (ملف غير متحقق رسمياً)"}.`:"مرتبطة بمحرك الخطة الذكية؛ لم ترتبط بصفحة كتاب.",sourceReference:normalizeSourceReference(plan.source_reference),fiveE:manualFiveE||undefined,
    stage1:manualFiveE?.engageOutcomes||"",stage2:manualFiveE?.exploreSteps||"",stage3:manualFiveE?.textbookQuestions||"",stage4:assessment,stage5:manualFiveE?.elaborateLesson||"",
    createdAt:now,updatedAt:now
  });
  persist();
}

function offlineToolResult(tool,input){
  const c=input.conceptTitle||"المفهوم",subject=input.subjectEnum,source=normalizeSourceReference(input.sourceReference),common={title:`${SMART_TEACHER_TOOLS.find(item=>item.key===tool)?.title||"أداة ذكية"}: ${c}`,summary:`نتيجة محلية مناسبة للصف ${input.gradeLevel} وتعمل دون خادم.${source?.verifiedOfficial?` اعتمدت كتاب ${source.title}، صفحة ${source.page}.`:" المحتوى التعليمي الإضافي مقترح ولا يُنسب إلى الكتاب."}`,source_reference:source,sections:[],image_prompts:[],assessment_questions:[]};
  if(tool==="visual")return {...common,sections:[{heading:"الوسيلة داخل الصف",items:[`بطاقات ملونة كبيرة تمثل ${c}.`,`لوحة: ألاحظ، أجرب، أشرح.`,`أشياء من البيئة بدلاً من الصور متى أمكن.`]}],image_prompts:[`إنفوجرافيك عربي كرتوني واضح عن ${c}، عناصر كبيرة، تسلسل بصري بسيط، مناسب لطفل بالصف ${input.gradeLevel}.`]};
  if(tool==="worksheet")return {...common,sections:[{heading:"ورقة عمل من 10",items:["مطابقة بصرية: درجتان.","اختيار من متعدد: 3 درجات.","تطبيق أو رسم: 3 درجات.","شرح وموقف حياتي: درجتان."]},{heading:"الفروق الفردية",items:["الدعم: صورة وخياران.","المتوسط: مثال ثم سؤالان.","المتقدم: تطبيق جديد."]}],assessment_questions:[`ما الفكرة الرئيسة في ${c}؟`,`ارسم مثالاً صحيحاً.`,`كيف تستخدمه في حياتك؟`]};
  if(tool==="islamic")return {...common,sections:[{heading:"قصة مبسطة",items:[`طفل يتعلم ${c} ويختار السلوك الصحيح في البيت والمدرسة.`]},{heading:"القيم",items:["الصدق وحسن النية.","النظافة والاحترام.","المساعدة والمسؤولية."]},{heading:"ثلاثة أنشطة",items:["تمثيل موقفين.","بطاقات اختر السلوك.","شجرة القيم."]}],assessment_questions:["صح أم خطأ بصورة؟","ماذا تفعل مكان البطل؟"]};
  if(tool==="strategies")return {...common,sections:buildOfflineMethods(c,subject).map(item=>({heading:`${item.id}. ${item.method_name}`,items:item.execution_steps}))};
  if(tool==="differences")return {...common,sections:[{heading:"دعم مكثف",items:["مهمة وصورة واحدة.","نشاط حسي لخمس دقائق.","تحقق شفهي."]},{heading:"متوسط",items:["خريطة بصرية ولعبة قصيرة.","مثال مستقل."]},{heading:"متقدم",items:["سؤال لماذا وماذا لو؟","قيادة زميل."]}]};
  if(tool==="story")return {...common,sections:[{heading:"سيناريو القصة",items:[`لغز ${c}.`,`محاولة وتجربة وتصحيح.`,`شرح الفكرة بلغة طفل.`,`تحد جديد للصف.`]},{heading:"أسئلة",items:["ماذا تتوقع؟","لماذا؟","هل توجد طريقة أخرى؟"]}]};
  if(tool==="game")return {...common,sections:[{heading:"لعبة خمس دقائق",items:["بطاقات وثلاث علامات أرضية.","فرق صغيرة.",`تمثيل أو مطابقة بطاقة عن ${c}.`,"النقطة للتفسير.","سؤال ختامي للدعم."]}]};
  if(tool==="voice")return {...common,summary:"حُولت الملاحظة إلى تقرير قابل للمراجعة.",sections:[{heading:"الملاحظة المنظمة",items:[input.context||"لم تسجل ملاحظة."]},{heading:"إجراء",items:["حدد المهارة.","أضف دليلاً قصيراً.","حدد متابعة قادمة."]}]};
  if(tool==="abstract")return {...common,sections:[{heading:"من المجرد للمحسوس",items:[`شيء يلمس يمثل ${c}.`,`أشياء ثم صور ثم رمز.`,`العودة من الرمز للشيء.`]},{heading:"الخط البياني",items:["خط كبير على الأرض.","التلاميذ كنقاط تتحرك.","بطاقات ملونة."]}]};
  const plan=buildOfflineTeachingPlan(input);return {...common,plan,sections:[{heading:"الخطة جاهزة",items:["10 طرائق.","3 مسارات.",["SCIENCE_GRADE_3","SCIENCE_GRADE_4"].includes(subject)?"خطة 5E كاملة.":"خطة يومية متدرجة."]}]};
}

function genericToolPrompt(tool,input){const spec=SMART_TEACHER_TOOLS.find(item=>item.key===tool),context=compactSourceText(input.context);return `${curriculumPromptFor(input.subjectEnum)}\n${curriculumSourcePolicy(input.sourceReference,Boolean(context))}\nنفذ أداة ${spec?.title}: ${spec?.description}. المفهوم ${input.conceptTitle}، الصف ${input.gradeLevel}. سياق الكتاب: ${context||"لا يوجد نص مستخرج"}\nأعد {"title":"","summary":"","sections":[{"heading":"","items":[""]}],"image_prompts":[""],"assessment_questions":[""]}. محتوى عملي بلا تلقين.`;}
async function runSmartTool(tool,input,images=[]){if(tool==="pdf-plan")return {result:offlineToolResult(tool,input),plan:await generateTeachingPlan(input,images)};if(state.settings.aiMode==="gemini"&&geminiIsReady())return {result:await requestGeminiJSON({prompt:genericToolPrompt(tool,input),images})};return {result:offlineToolResult(tool,input)};}

function renderSmartTools(){
  const selected=routeContext.tool||"strategies",tool=SMART_TEACHER_TOOLS.find(item=>item.key===selected)||SMART_TEACHER_TOOLS[0],subjectEnum=routeContext.subjectEnum||"MATHEMATICS_GRADE_1";
  el("main-content").innerHTML=`${renderHeader("أدوات المعلم الذكي","عشر خدمات تعليمية تعمل محلياً وGemini اختياري")}${routeContext.sourceReference?curriculumSourceMarkup(routeContext.sourceReference):""}<div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد</button><button id="tools-provider" class="btn secondary">⚙️ ${escapeHTML(currentAIProviderLabel())}</button></div><section class="smart-tool-grid">${SMART_TEACHER_TOOLS.map(item=>`<button class="smart-tool-card ${item.key===selected?"active":""}" data-smart-tool="${item.key}"><span>${item.icon}</span><strong>${item.title}</strong><small>${item.description}</small></button>`).join("")}</section><form id="smart-tool-form" class="card smart-tool-workspace"><header><span>${tool.icon}</span><div><h2>${tool.title}</h2><p>${tool.description}</p></div></header><div class="grid two"><div class="field"><label>المادة والصف</label><select name="subjectEnum">${CURRICULUM_SUBJECTS.map(item=>`<option value="${item.key}" ${item.key===subjectEnum?"selected":""}>${item.subject} – الصف ${item.gradeName}</option>`).join("")}</select></div><div class="field"><label>عنوان الدرس أو المفهوم</label><input name="conceptTitle" value="${escapeHTML(routeContext.conceptTitle||"")}" placeholder="اكتب عنواناً واضحاً" ${selected==="voice"?"":"required"}></div></div><div class="field"><label>${selected==="voice"?"الملاحظة الصوتية بعد تحويلها إلى نص":"نص الصفحة أو تفاصيل المطلوب"}</label><textarea id="tool-context" name="context" rows="7">${escapeHTML(routeContext.sourceText||"")}</textarea></div>${selected==="voice"?'<button id="record-voice" type="button" class="btn secondary block">🎙️ ابدأ الإملاء الصوتي</button>':""}<div class="field"><label>صور مرجعية (اختياري مع Gemini)</label><input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple></div><button class="btn primary block" type="submit">✨ تشغيل الأداة</button></form><section id="smart-tool-output"></section>`;
  document.querySelectorAll("[data-smart-tool]").forEach(button=>button.onclick=()=>navigate("smartTools",{...routeContext,tool:button.dataset.smartTool}));el("tools-provider").onclick=openAIProviderSettings;el("record-voice")?.addEventListener("click",startVoiceCapture);el("smart-tool-form").onsubmit=executeSmartToolForm;
}

async function executeSmartToolForm(event){
  event.preventDefault();const button=event.submitter,fd=new FormData(event.currentTarget),meta=curriculumSubjectMeta(String(fd.get("subjectEnum"))),input={subjectEnum:meta.key,gradeLevel:meta.grade,conceptTitle:String(fd.get("conceptTitle")||"ملاحظة صفية"),context:String(fd.get("context")||""),date:todayISO(),lessonNumber:1,page:routeContext.page||"—",sourceReference:routeContext.sourceReference||null};
  try{button.disabled=true;button.textContent="جارٍ إعداد النتيجة…";const images=await readAIReferenceImages(fd.getAll("images").filter(file=>file instanceof File&&file.size));if(routeContext.image)images.unshift(routeContext.image);const output=await runSmartTool(routeContext.tool||"strategies",input,images.slice(0,3));if(output.plan){state.aiPlans.unshift(output.plan);output.result.plan=output.plan;}const history={id:uid("tool"),tool:routeContext.tool||"strategies",input,result:output.result,createdAt:new Date().toISOString()};state.aiToolHistory.unshift(history);state.aiToolHistory=state.aiToolHistory.slice(0,50);logOperation("تشغيل أداة المعلم الذكي",SMART_TEACHER_TOOLS.find(item=>item.key===history.tool)?.title||history.tool);renderSmartToolOutput(output.result);}catch(error){toast(error.message);}finally{button.disabled=false;button.textContent="✨ تشغيل الأداة";}
}

function renderSmartToolOutput(result){
  const root=el("smart-tool-output");if(!root)return;root.innerHTML=`<article class="card smart-tool-result"><div class="print-header" style="display:block"><h2>${escapeHTML(state.settings.schoolName)}</h2><p>${escapeHTML(state.settings.teacherName)} • ${escapeHTML(state.settings.academicYear)}</p></div>${result.source_reference?curriculumSourceMarkup(result.source_reference):""}<h2>${escapeHTML(result.title||"نتيجة الأداة")}</h2><p>${escapeHTML(result.summary||"")}</p>${(result.sections||[]).map(section=>`<section><h3>${escapeHTML(section.heading)}</h3>${aiPlanList(section.items)}</section>`).join("")}${(result.image_prompts||[]).length?`<section><h3>أوصاف الصور التعليمية</h3>${aiPlanList(result.image_prompts)}</section>`:""}${(result.assessment_questions||[]).length?`<section><h3>أسئلة التقويم</h3>${aiPlanList(result.assessment_questions)}</section>`:""}${result.plan?'<button id="open-tool-plan" class="btn primary no-print">عرض الخطة الكاملة</button>':""}<button id="print-tool-result" class="btn secondary no-print">🖨️ طباعة النتيجة</button></article>`;el("print-tool-result").onclick=()=>window.print();el("open-tool-plan")?.addEventListener("click",()=>openAIPlanPreview(result.plan));root.scrollIntoView({behavior:"smooth",block:"start"});
}

function startVoiceCapture(){
  const button=el("record-voice");if(window.Android?.pickVoiceNote){button.disabled=true;button.textContent="استمع وتحدث الآن…";window.Android.pickVoiceNote();return;}const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Recognition){toast("الإملاء الصوتي غير متاح هنا؛ اكتب الملاحظة في الحقل");return;}const recognition=new Recognition();recognition.lang="ar-IQ";recognition.interimResults=false;recognition.onresult=event=>{el("tool-context").value=[...event.results].map(item=>item[0].transcript).join(" ");};recognition.onerror=()=>toast("تعذر التقاط الصوت");recognition.start();
}

window.__voiceNoteResult=(encoded,error)=>{const button=el("record-voice");if(button){button.disabled=false;button.textContent="🎙️ ابدأ الإملاء الصوتي";}if(error){toast(error);return;}try{const binary=atob(encoded),bytes=Uint8Array.from(binary,char=>char.charCodeAt(0)),text=new TextDecoder().decode(bytes);if(el("tool-context"))el("tool-context").value=text;}catch{toast("تعذر قراءة نتيجة الإملاء");}};

