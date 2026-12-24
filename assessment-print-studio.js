"use strict";

/* وحدات الأسئلة والوسائل والطباعة المكبرة. تعمل محلياً وتستخدم حالة التطبيق نفسها. */
(function(){
  const PRINTERS=[
    {id:"brother-t420w",name:"Brother DCP-T420W",mono:false,margins:[4,4,4,4]},
    {id:"brother-t520w",name:"Brother DCP-T520W",mono:false,margins:[4,4,4,4]},
    {id:"brother-t436w",name:"Brother DCP-T436W",mono:false,margins:[4,4,4,4]},
    {id:"epson-l8050",name:"Epson EcoTank L8050",mono:false,margins:[3,3,3,3]},
    {id:"canon-mf3010",name:"Canon imageCLASS MF3010",mono:true,margins:[6,6,6,6]},
    {id:"hp-m12w",name:"HP LaserJet Pro M12w",mono:true,margins:[6,6,6,6]},
    {id:"custom",name:"طابعة أخرى / معايرة يدوية",mono:false,margins:[5,5,5,5]}
  ];
  const TOPICS={
    MATHEMATICS_GRADE_1:["الأعداد والعد","ترتيب الأعداد تصاعدياً وتنازلياً","السابق واللاحق","أكبر وأصغر ويساوي","الجمع","الطرح","قصص الجمع والطرح","الجمع والطرح على خط الأعداد","الأنماط","تكوين وتحليل العدد","الأشكال الهندسية والمجسمات"],
    SCIENCE_GRADE_3:["دورة حياة النبات","دورة حياة الحيوان","دورة حياة الفراشة","السلسلة الغذائية","أجزاء النبات","التغذية عند الحيوان","الفطريات","البيئة ومواردها"],
    SCIENCE_GRADE_4:["دورة حياة النبات","دورة حياة الحيوان","دورة حياة الفراشة","دورة حياة الضفدع","السلسلة الغذائية","التصنيف والمقارنة","البيئة والموارد الطبيعية"],
    SUBJECT_subject_science_g4_GRADE_4:["دورة حياة النبات","دورة حياة الحيوان","دورة حياة الفراشة","دورة حياة الضفدع","السلسلة الغذائية","التصنيف والمقارنة","البيئة والموارد الطبيعية"],
    SUBJECT_subject_arabic_reading_g1_GRADE_1:["الحروف الصديقة (ا، و، ي)","التعرّف إلى الحرف وصوته وأشكاله","حروف المد والحركات القصيرة","الفتحة والضمة والكسرة","تنوين الضم والسكون","تركيب المقاطع والتقويم"],
    ISLAMIC_GRADE_2:["القرآن الكريم","الحديث الشريف","العقائد والعبادات","السيرة","الآداب","الحفظ","التلاوة","المعاني"]
  };
  const MATH_OBJECTS=["🍎","🚗","⚽","⭐","✏️","📘","🌸","🐟"];

  function ensureStudioState(){
    state.questionBank ||= [];
    state.assessments ||= [];
    state.educationalAids ||= [];
    state.printProjects ||= [];
    state.printerProfiles ||= {};
    state.settings.printCostPerSheet ??= 0;
  }
  function subjectMeta(key){return curriculumSubjectMeta(key)||curriculumSubjectOptions()[0]||{key,subject:"",subjectId:"",grade:0,gradeName:"غير محدد"};}
  function topicOptions(key,selected=""){const options=TOPICS[key]||["المفهوم الرئيس","المعلومات والمفردات","الفهم والتفسير","التطبيق والمراجعة"];return options.map(x=>`<option ${x===selected?"selected":""}>${escapeHTML(x)}</option>`).join("");}
  function studioBack(){return `<div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد</button></div>`;}
  function saveAndToast(msg){persist();toast(msg);}
  function rand(seed){let x=(seed>>>0)||123456789;return()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296;};}
  function shuffle(arr,r){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

  function mathQuestion(topic,i,r,difficulty){
    const hard=difficulty==="متميز", max=hard?30:10, a=1+Math.floor(r()*max),b=1+Math.floor(r()*Math.max(2,hard?15:8)),icon=MATH_OBJECTS[i%MATH_OBJECTS.length];
    if(topic.includes("تصاعد")) {const nums=shuffle([a,a+2,a+1,a+4],r);return {text:`رتب الأعداد ${nums.join(" ، ")} ${i%2?"تنازلياً":"تصاعدياً"}.`,answer:(i%2?[...nums].sort((x,y)=>y-x):[...nums].sort((x,y)=>x-y)).join(" ، "),type:"ترتيب"};}
    if(topic.includes("السابق"))return {text:`اكتب العدد السابق والعدد اللاحق للعدد ${a}.`,answer:`${a-1} ، ${a+1}`,type:"أعداد"};
    if(topic.includes("أكبر"))return {text:`ضع > أو < أو = : ${a} □ ${b}`,answer:a>b?">":a<b?"<":"=",type:"مقارنة"};
    if(topic.includes("خط الأعداد")){const add=i%2===0,start=Math.min(a,10),step=Math.min(b,5);return {text:`على خط الأعداد: ابدأ من ${start} ثم تحرك ${step} خطوات ${add?"إلى الأمام":"إلى الخلف"}. أين تصل؟`,answer:String(add?start+step:Math.max(0,start-step)),type:"خط أعداد"};}
    if(topic.includes("قصص")){const add=i%2===0,x=Math.min(a,10),y=Math.min(b,8);return add?{text:`لدى علي ${x} ${icon}، أعطاه صديقه ${y} أخرى. كم أصبح لديه؟`,answer:String(x+y),type:"قصة جمع"}:{text:`لدى سارة ${x+y} ${icon}، أعطت ${y}. كم بقي لديها؟`,answer:String(x),type:"قصة طرح"};}
    if(topic.includes("الجمع"))return {text:`${icon.repeat(Math.min(a,8))}  ${a} + ${b} = □`,answer:String(a+b),type:"جمع"};
    if(topic.includes("الطرح")){const x=a+b;return {text:`${x} − ${b} = □`,answer:String(a),type:"طرح"};}
    if(topic.includes("الأنماط"))return {text:`أكمل النمط: ${a} ، ${a+2} ، ${a+4} ، □ ، □`,answer:`${a+6} ، ${a+8}`,type:"نمط"};
    if(topic.includes("تكوين"))return {text:`اكتب طريقتين لتكوين العدد ${Math.max(2,a)} من عددين.`,answer:`إجابات متعددة صحيحة مجموعها ${Math.max(2,a)}`,type:"تكوين عدد"};
    if(topic.includes("الأشكال"))return {text:`ارسم ${i%2?"مثلثاً":"مربعاً"} ثم اكتب عدد أضلاعه.`,answer:i%2?"3":"4",type:"أشكال"};
    return {text:`عد الرموز ثم اكتب العدد: ${icon.repeat(Math.min(a,10))}`,answer:String(Math.min(a,10)),type:"عد"};
  }
  function scienceQuestion(topic,i,r,difficulty){
    const life=topic.includes("دورة حياة"),advanced=difficulty==="متميز";
    if(life){const stages=topic.includes("النبات")?["بذرة","إنبات","بادرة","نبات بالغ","أزهار/ثمار","بذور جديدة"]:topic.includes("الفراشة")?["بيضة","يرقة","عذراء","فراشة بالغة"]:topic.includes("الضفدع")?["بيض","شرغوف","ضفدع صغير","ضفدع بالغ"]:["ولادة/فقس","نمو","بلوغ","تكاثر"];
      if(i%3===0)return {text:`رتب مراحل ${topic}: ${shuffle(stages,r).join(" – ")}.`,answer:stages.join(" ← "),type:"ترتيب"};
      if(i%3===1)return {text:`ما المرحلة التي تأتي بعد «${stages[Math.min(1,stages.length-2)]}» في ${topic}؟`,answer:stages[Math.min(2,stages.length-1)],type:"إجابة قصيرة"};
      return {text:advanced?`فسر كيف تستمر ${topic} ولا تتوقف عند الفرد الواحد.`:`أكمل مخطط ${topic} برسم المراحل ووضع أسهم بينها.`,answer:advanced?"بالتكاثر وبدء جيل جديد.":stages.join(" ← "),type:advanced?"تفكير":"رسم"};}
    const base=[{text:`اكتب مثالين مرتبطين بموضوع «${topic}».`,answer:"تراجع وفق الكتاب",type:"قصير"},{text:`قارن بين عنصرين من «${topic}» بصفة واحدة.`,answer:"تراجع وفق الكتاب",type:"مقارنة"},{text:`ارسم مخططاً بسيطاً يوضح «${topic}».`,answer:"رسم صحيح وفق الدرس",type:"رسم"}];return base[i%base.length];
  }
  function islamicQuestion(topic,i){
    const prompts={
      "القرآن الكريم":[
        {text:"اقرأ الآيات المقررة ثم اكتب اسم السورة.",answer:"يُراجع وفق السورة المقررة في الكتاب.",type:"قرآن"},
        {text:"اكتب آية من النص المقرر تدل على المعنى الذي درسته.",answer:"تُراجع حرفياً من النص المقرر.",type:"استشهاد"},
        {text:"ما الفكرة أو التوجيه الذي تعلمته من الآيات المقررة؟",answer:"إجابة التلميذ وفق شرح الدرس.",type:"فهم"}
      ],
      "الحديث الشريف":[
        {text:"أكمل الحديث الشريف المقرر في الكتاب.",answer:"يُراجع حرفياً من نص الحديث المقرر.",type:"حديث"},
        {text:"اذكر توجيهاً واحداً ورد في الحديث المقرر.",answer:"وفق نص الحديث وشرحه في الكتاب.",type:"فهم"},
        {text:"كيف تطبق ما تعلمته من الحديث في المدرسة؟",answer:"إجابة مناسبة مرتبطة بمعنى الحديث المقرر.",type:"تطبيق"}
      ],
      "العقائد والعبادات":[
        {text:"عرّف المفهوم الذي درسته في هذا الموضوع.",answer:"وفق التعريف الوارد في الكتاب.",type:"تعريف"},
        {text:"اذكر مثالاً صحيحاً من الدرس يوضح الموضوع.",answer:"وفق أمثلة الكتاب.",type:"تذكر"},
        {text:"لماذا نلتزم بما تعلمناه في هذا الموضوع؟",answer:"إجابة مناسبة وفق شرح الدرس.",type:"تعليل"}
      ],
      "السيرة":[
        {text:"اذكر حدثاً من أحداث السيرة الواردة في الدرس.",answer:"وفق تسلسل أحداث الدرس في الكتاب.",type:"تذكر"},
        {text:"ما الصفة التي نتعلمها من الموقف الوارد في الدرس؟",answer:"وفق الموقف المقرر.",type:"قيمة"},
        {text:"رتب حدثين من أحداث الدرس كما وردا في الكتاب.",answer:"وفق ترتيب النص المقرر.",type:"ترتيب"}
      ],
      "الآداب":[
        {text:"اذكر أدباً من الآداب التي تعلمتها في الدرس.",answer:"وفق الآداب الواردة في الكتاب.",type:"تذكر"},
        {text:"اختر موقفاً مدرسياً وبيّن كيف تطبق الأدب الذي درسته.",answer:"تطبيق صحيح لمعنى الدرس.",type:"تطبيق"},
        {text:"ما أثر الالتزام بهذا الأدب في التعامل مع الآخرين؟",answer:"إجابة مناسبة لمعنى الدرس.",type:"فهم"}
      ],
      "الحفظ":[
        {text:"اكتب أو سمّع المقطع المطلوب حفظه من النص المقرر.",answer:"مطابقة النص المقرر دون تغيير.",type:"حفظ"},
        {text:"أكمل موضعاً يحدده المعلم من النص المحفوظ.",answer:"وفق النص المقرر.",type:"إكمال"}
      ],
      "التلاوة":[
        {text:"اقرأ المقطع المحدد من النص المقرر قراءة سليمة.",answer:"تُقيّم سلامة التلاوة وفق النص المقرر.",type:"تلاوة"},
        {text:"اقرأ الكلمات التي يحددها المعلم من النص المقرر.",answer:"وفق ضبط الكلمات في المصحف/الكتاب.",type:"قراءة"}
      ],
      "المعاني":[
        {text:"اشرح معنى مفردة يحددها المعلم من النص المقرر.",answer:"وفق معاني المفردات في الكتاب.",type:"معاني"},
        {text:"صل المفردة بمعناها الصحيح من درس اليوم.",answer:"وفق مفردات الدرس المقرر.",type:"مطابقة"}
      ]
    };
    const list=prompts[topic]||[{text:`أجب عن سؤال من موضوع «${topic}» بالرجوع إلى النص المقرر.`,answer:"وفق الكتاب المقرر.",type:"إجابة قصيرة"}];
    const base=list[i%list.length];
    return {...base,requiresTeacherReview:true,sourceNote:"يلزم مراجعة النص الحرفي في الكتاب قبل اعتماد السؤال."};
  }
  function genericSubjectQuestion(topic,i){const prompts=[{text:`عرّف المفهوم الرئيس في «${topic}» بكلماتك.`,answer:"وفق التعريف في الكتاب المقرر.",type:"تعريف"},{text:`اذكر مثالاً صحيحاً من درس «${topic}».`,answer:"وفق الأمثلة الواردة في الكتاب.",type:"مثال"},{text:`فسّر فكرة أساسية وردت في «${topic}».`,answer:"تُراجع الإجابة وفق محتوى الدرس.",type:"فهم"},{text:`كيف تطبق ما تعلمته في «${topic}» في موقف من حياتك؟`,answer:"تطبيق مناسب لمحتوى الدرس.",type:"تطبيق"}];return {...prompts[i%prompts.length],requiresTeacherReview:true,sourceNote:"راجع الإجابة مع الكتاب المقرر قبل اعتماد الاختبار."};}
  function readingQuestion(topic,i){
    const prompts=topic.includes("الحروف الصديقة")?[
      {text:"اقرأ الحروف الصديقة (ا، و، ي) وميّز صوت كل حرف كما عرضه المعلم.",answer:"تُراجع قراءة الحروف وأصواتها وفق صفحة الدرس.",type:"تمييز الحروف"},
      {text:"أشر إلى الحرف الذي يحدده المعلم من مجموعة الحروف الصديقة.",answer:"الحرف الذي يحدده المعلم وفق بطاقة الدرس.",type:"تمييز بصري"},
      {text:"اقرأ الحروف الصديقة ثم اذكر حرفاً تسمع صوته في المثال الذي يعرضه المعلم.",answer:"وفق المثال المعروض من الكتاب.",type:"تمييز سمعي"}
    ]:topic.includes("أشكاله")?[
      {text:"ميّز شكل الحرف في أول الكلمة ووسطها وآخرها بحسب اتصاله.",answer:"وفق أشكال الحرف في صفحة الدرس.",type:"أشكال الحرف"},
      {text:"صل شكل الحرف بالموضع المناسب الذي يحدده المعلم.",answer:"وفق جدول أشكال الحرف في الكتاب.",type:"مطابقة"},
      {text:"اكتب الحرف بالشكل الذي يناسب الموضع المعروض.",answer:"رسم صحيح وفق نموذج الدرس.",type:"كتابة"}
    ]:topic.includes("المد")||topic.includes("الحركات")||topic.includes("الفتحة")?[
      {text:"اقرأ المقاطع التي يعرضها المعلم، ثم ميّز الحركة القصيرة من صوت المد.",answer:"وفق المقاطع الواردة في الدرس.",type:"قراءة"},
      {text:"حدّد الحركة في المقطع الذي يختاره المعلم من صفحة الدرس.",answer:"وفق ضبط المقطع في الكتاب.",type:"تمييز الحركات"},
      {text:"اقرأ المقطع بعد تغيير الحركة التي يحددها المعلم.",answer:"قراءة صحيحة وفق الحركة المحددة.",type:"تطبيق"}
    ]:topic.includes("تنوين")||topic.includes("السكون")?[
      {text:"ميّز تنوين الضم عن السكون في أمثلة الدرس التي يعرضها المعلم.",answer:"وفق أمثلة تنوين الضم والسكون في الكتاب.",type:"تمييز"},
      {text:"اقرأ الكلمات المحددة التي تحتوي على تنوين الضم أو السكون.",answer:"وفق ضبط الكلمات في صفحة الدرس.",type:"قراءة"},
      {text:"ضع علامة تنوين الضم أو السكون في الموضع الذي يحدده المعلم.",answer:"وفق الكلمة المضبوطة في الكتاب.",type:"تطبيق"}
    ]:[
      {text:"رتّب المقاطع التي يعرضها المعلم لتكوين كلمة من الدرس ثم اقرأها.",answer:"وفق ترتيب المقاطع في مثال الكتاب.",type:"تركيب"},
      {text:"قسّم كلمة يختارها المعلم إلى مقاطع صوتية.",answer:"وفق تحليل الكلمة في الدرس.",type:"تحليل"},
      {text:"اقرأ كلمة مركبة من مقاطع الدرس ثم طابقها مع صورتها إن وجدت.",answer:"وفق كلمات صفحة الدرس.",type:"قراءة"}
    ];
    return {...prompts[i%prompts.length],requiresTeacherReview:true,sourceNote:"لا يتضمن السؤال كلمة أو مثالاً مفترضاً؛ يختار المعلم المثال من صفحة الكتاب ويراجعه قبل الاعتماد."};
  }
  function prepareAssessmentGradeCommit({assessment,pupils,grades,scoreValues,formValues,subject,date,makeId,makeKey}={}){
    if(!assessment||!Array.isArray(assessment.forms)||!Array.isArray(pupils)||!Array.isArray(grades))throw new TypeError("بيانات اعتماد الاختبار غير مكتملة");
    const maxScore=Number(assessment.questionsPerForm);
    if(!Number.isInteger(maxScore)||maxScore<1||maxScore>100)throw new RangeError("عدد أسئلة الاختبار غير صالح");
    const validForms=new Set(assessment.forms.map(form=>String(form.label)));
    const nextGrades=grades.map(record=>({...record}));
    const seen=new Set();let saved=0;
    for(const pupil of pupils){
      if(!pupil?.id||pupil.classId!==assessment.classId)throw new Error("يوجد تلميذ لا ينتمي إلى صف الاختبار");
      if(seen.has(pupil.id))throw new Error("تكرر التلميذ في قائمة الدرجات");
      seen.add(pupil.id);
      const raw=scoreValues?.[pupil.id];
      if(raw===undefined||raw===null||raw==="")continue;
      const rawScore=Number(raw);
      if(!Number.isFinite(rawScore)||rawScore<0||rawScore>maxScore||Math.round(rawScore*2)!==rawScore*2)throw new RangeError("درجة غير صالحة للتلميذ "+String(pupil.fullName||pupil.id));
      const selectedForm=String(formValues?.[pupil.id]||"A");
      if(!validForms.has(selectedForm))throw new Error("نموذج غير صالح للتلميذ "+String(pupil.fullName||pupil.id));
      const assessmentType=({"اختبار أسبوعي":"أسبوعي","اختبار شهري":"شهري","اختبار يومي":"يومي","ورقة عمل":"يومي","مراجعة":"يومي","علاجي":"يومي","إثرائي":"يومي"})[assessment.kind]||"يومي";
      const key=makeKey(pupil.id,subject,assessmentType,date);
      const record={id:"",key,studentId:pupil.id,classId:assessment.classId,subject,assessment:assessmentType,type:assessment.kind,date,score:Math.round((rawScore/maxScore)*10*100)/100,rawScore,maxScore:10,rawMaxScore:maxScore,assessmentId:assessment.id,assessmentForm:selectedForm,topic:assessment.topic,source:"استوديو الاختبارات"};
      const existing=nextGrades.findIndex(item=>item.assessmentId===assessment.id&&item.studentId===pupil.id);
      record.id=existing>=0?nextGrades[existing].id:makeId();
      if(existing>=0)nextGrades[existing]=record;else nextGrades.push(record);
      saved++;
    }
    return {grades:nextGrades,saved};
  }
  function commitAssessmentGradesTransaction({targetState,assessment,prepared,persistState,operationId,at}={}){
    if(!targetState||!assessment||!prepared||!Array.isArray(prepared.grades)||!Number.isInteger(prepared.saved)||prepared.saved<1||typeof persistState!=="function")return false;
    const previousGrades=targetState.grades,previousOperations=targetState.operations,previousGradesStatus=assessment.gradesStatus,previousStatus=assessment.status;
    targetState.grades=prepared.grades;
    assessment.gradesStatus="APPROVED";assessment.status="APPROVED";
    targetState.operations=[{id:operationId,at,action:"اعتماد درجات اختبار",details:`${assessment.kind} • ${assessment.topic} • ${prepared.saved} تلميذ`},...(previousOperations||[])].slice(0,1500);
    let saved=false;try{saved=persistState()===true;}catch(error){saved=false;}
    if(!saved){targetState.grades=previousGrades;targetState.operations=previousOperations;assessment.gradesStatus=previousGradesStatus;assessment.status=previousStatus;return false;}
    return true;
  }
  function generateQuestions(subject,topic,count,difficulty,seed){
    const meta=subjectMeta(subject);
    if(!curriculumSubjectOptions().some(item=>item.subjectId===meta.subjectId&&item.grade===meta.grade)||meta.active===false)throw new Error("لا يمكن توليد أسئلة لمادة غير نشطة");
    const allowedTopics=TOPICS[subject]||["المفهوم الرئيس","المعلومات والمفردات","الفهم والتفسير","التطبيق والمراجعة"];
    if(!allowedTopics.includes(topic))throw new Error("الموضوع لا ينتمي إلى المادة والصف المحددين");
    count=Number(count);
    if(!Number.isInteger(count)||count<1||count>100)throw new RangeError("عدد الأسئلة يجب أن يكون بين 1 و100");
    const r=rand(seed),out=[];
    for(let i=0;i<count;i++){
      const q=meta.subjectId==="subject_arabic_reading_g1"?readingQuestion(topic,i):meta.subjectId==="subject_islamic"?islamicQuestion(topic,i):meta.subjectId==="subject_math"?mathQuestion(topic,i,r,difficulty):meta.subjectId==="subject_science_g4"?scienceQuestion(topic,i,r,difficulty):genericSubjectQuestion(topic,i);
      out.push({...q,id:uid("q"),subject,subjectId:meta.subjectId,grade:meta.grade,topic,difficulty,score:1,createdAt:new Date().toISOString()});
    }
    return out;
  }

  function renderAssessmentStudio(){ensureStudioState();
    el("main-content").innerHTML=`${renderHeader("استوديو الأسئلة والاختبارات","اختر الموضوع وأنشئ حتى 10 نماذج مع ربط الصف والدرجات")}${studioBack()}
    <form id="assessment-maker" class="card"><div class="grid two"><div class="field"><label>المادة والصف</label><select name="subject">${curriculumSubjectOptions().map(x=>`<option value="${x.key}">${x.subject} – الصف ${x.gradeName}</option>`).join("")}</select></div><div class="field"><label>الشعبة</label><select name="classId"></select></div></div><div class="field"><label>الموضوع</label><select name="topic"></select></div>
    <div class="grid two"><div class="field"><label>نوع التقييم</label><select name="kind"><option>ورقة عمل</option><option>اختبار يومي</option><option selected>اختبار أسبوعي</option><option>اختبار شهري</option><option>مراجعة</option><option>علاجي</option><option>إثرائي</option></select></div><div class="field"><label>الصعوبة</label><select name="difficulty"><option>سهل</option><option selected>متوسط</option><option>متميز</option></select></div></div>
    <div class="grid two"><div class="field"><label>عدد الأسئلة</label><input name="count" type="number" min="1" max="100" value="10"></div><div class="field"><label>عدد النماذج</label><input name="forms" type="number" min="1" max="10" value="1"><span class="hint">من A إلى J، كل نموذج ببذرة ثابتة قابلة لإعادة الإنشاء.</span></div></div>
    <div class="field"><label><input name="bank" type="checkbox" checked> حفظ الأسئلة في بنك الأسئلة</label></div><button class="btn primary block">توليد النماذج</button></form>
    <section class="card"><h2>الاختبارات المحفوظة</h2>${state.assessments.length?state.assessments.slice(0,20).map(a=>`<article class="list-row"><div><strong>${escapeHTML(a.kind)} • ${escapeHTML(a.topic)}</strong><small>${a.forms.length} نموذج • ${a.questionsPerForm} سؤال • ${escapeHTML(a.createdAt.slice(0,10))}</small></div><button class="btn small secondary" data-open-assessment="${a.id}">عرض/طباعة</button></article>`).join(""):emptyState("📝","لا توجد اختبارات بعد","أنشئ أول اختبار من الأعلى.")}</section>`;
    const form=el("assessment-maker"),sub=form.subject,topic=form.topic,classSelect=form.classId;const fill=()=>{topic.innerHTML=topicOptions(sub.value);const meta=subjectMeta(sub.value),classes=visibleClasses().filter(c=>c.grade===meta.gradeName);classSelect.innerHTML=classes.map(c=>`<option value="${c.id}">${escapeHTML(classLabel(c))}</option>`).join("")||`<option value="">لا توجد شعبة ظاهرة لهذا الصف</option>`;};fill();sub.onchange=fill;
    form.onsubmit=e=>{e.preventDefault();const fd=new FormData(form),subject=String(fd.get("subject")),meta=subjectMeta(subject),topicName=String(fd.get("topic")),classId=String(fd.get("classId")||""),cls=visibleClasses().find(c=>c.id===classId&&c.grade===meta.gradeName);if(!cls){toast("اختر شعبة ظاهرة تابعة للصف المحدد");return;}const count=Math.min(100,Math.max(1,Number(fd.get("count")))),forms=Math.min(10,Math.max(1,Number(fd.get("forms")))),seed=Date.now()>>>0;const generated=[];for(let f=0;f<forms;f++){generated.push({label:String.fromCharCode(65+f),seed:seed+f*7919,questions:generateQuestions(subject,topicName,count,String(fd.get("difficulty")),seed+f*7919)});}const item={id:uid("exam"),subject,grade:meta.grade,classId:cls.id,topic:topicName,kind:String(fd.get("kind")),difficulty:String(fd.get("difficulty")),questionsPerForm:count,forms:generated,createdAt:new Date().toISOString(),status:"DRAFT",reviewStatus:"PENDING",gradesStatus:"PENDING"};const previousAssessments=state.assessments,previousBank=state.questionBank,previousOperations=state.operations;state.assessments=[item,...previousAssessments];if(fd.get("bank"))state.questionBank=[...generated.flatMap(form=>form.questions.map(question=>({...question,formLabel:form.label}))),...previousBank];state.operations=[{id:uid("op"),at:new Date().toISOString(),action:"إنشاء اختبار",details:`${item.kind} • ${topicName} • ${forms} نموذج`},...(previousOperations||[])].slice(0,1500);if(!persist()){state.assessments=previousAssessments;state.questionBank=previousBank;state.operations=previousOperations;return;}renderAssessmentStudio();openAssessment(item);};
    document.querySelectorAll("[data-open-assessment]").forEach(b=>b.onclick=()=>openAssessment(state.assessments.find(x=>x.id===b.dataset.openAssessment)));
  }
  function openAssessment(a){if(!a)return;const reviewed=a.reviewStatus==="APPROVED"||a.status==="APPROVED";openModal(`${a.kind} – ${a.topic}`,`<div class="no-print"><label>النموذج <select id="exam-form-select">${a.forms.map((f,i)=>`<option value="${i}">${f.label}</option>`).join("")}</select></label> <button id="exam-print" class="btn primary">🖨️ طباعة A4</button> <button id="exam-review" class="btn secondary" ${reviewed?"disabled":""}>${reviewed?"تمت المراجعة":"اعتماد الاختبار بعد المراجعة"}</button> <button id="exam-grades" class="btn secondary" ${reviewed?"":"disabled"}>📚 إدخال الدرجات</button></div><div id="exam-preview"></div>`,root=>{const select=root.querySelector("#exam-form-select"),preview=root.querySelector("#exam-preview");const draw=()=>{const f=a.forms[Number(select.value)];preview.innerHTML=`<article class="exam-sheet"><header><strong>${escapeHTML(state.settings.schoolName)}</strong><span>${escapeHTML(a.kind)} – ${escapeHTML(a.topic)} – نموذج ${f.label}</span><small>الاسم: ____________________ الصف: ${subjectMeta(a.subject).gradeName} التاريخ: __________</small></header><ol>${f.questions.map(q=>`<li>${escapeHTML(q.text)} <span class="answer-space">________________</span></li>`).join("")}</ol><details><summary>مفتاح الإجابة للمعلم</summary><ol>${f.questions.map(q=>`<li>${escapeHTML(q.answer)}</li>`).join("")}</ol></details></article>`;};draw();select.onchange=draw;root.querySelector("#exam-print").onclick=()=>printHtml(preview.innerHTML,`${a.kind} - ${a.topic}`);root.querySelector("#exam-review").onclick=()=>{if(!confirm("هل راجعت جميع الأسئلة والإجابات ومناسبة الاختبار للصف؟"))return;const previousReviewStatus=a.reviewStatus,previousReviewedAt=a.reviewedAt,previousStatus=a.status,previousOperations=state.operations;a.reviewStatus="APPROVED";a.reviewedAt=new Date().toISOString();state.operations=[{id:uid("op"),at:new Date().toISOString(),action:"اعتماد مراجعة اختبار",details:`${a.kind} • ${a.topic}`},...(previousOperations||[])].slice(0,1500);if(!persist()){a.reviewStatus=previousReviewStatus;delete a.reviewedAt;if(previousReviewedAt!==undefined)a.reviewedAt=previousReviewedAt;a.status=previousStatus;state.operations=previousOperations;return;}const review=root.querySelector("#exam-review"),grades=root.querySelector("#exam-grades");review.textContent="تمت المراجعة";review.disabled=true;grades.disabled=false;toast("تم اعتماد مراجعة الاختبار");};root.querySelector("#exam-grades").onclick=()=>openAssessmentGrades(a);});}
  function openAssessmentGrades(a){if(a.reviewStatus!=="APPROVED"&&a.status!=="APPROVED"){toast("راجع الاختبار واعتمده أولاً قبل إدخال الدرجات");return;}const meta=subjectMeta(a.subject),activeSubject=curriculumSubjectOptions().some(item=>item.subjectId===meta.subjectId&&item.grade===meta.grade)&&meta.active!==false,cls=state.classes.find(item=>item.id===a.classId);if(!activeSubject||!cls||cls.grade!==meta.gradeName){toast("تعذر إدخال الدرجات: مادة الاختبار أو صفه لم يعد نشطاً أو لا يتطابق معه.");return;}const pupils=state.students.filter(s=>s.classId===a.classId);openModal("درجات الاختبار",pupils.length?`<form id="assessment-grades-form"><p>${escapeHTML(a.kind)} • ${escapeHTML(a.topic)} — الدرجة من ${a.questionsPerForm}</p>${pupils.map(s=>`<div class="field inline-grade"><label>${escapeHTML(s.fullName)}</label><input type="number" min="0" max="${a.questionsPerForm}" step="0.5" name="${s.id}"><select name="form_${s.id}">${a.forms.map(f=>`<option>${f.label}</option>`).join("")}</select></div>`).join("")}<button class="btn primary block">اعتماد وإضافة لسجل الدرجات</button></form>`:emptyState("👦🏻","لا يوجد تلاميذ في الصف","أضف التلاميذ أولاً."),root=>{root.querySelector("#assessment-grades-form")?.addEventListener("submit",e=>{e.preventDefault();const fd=new FormData(e.currentTarget),scoreValues={},formValues={};for(const pupil of pupils){scoreValues[pupil.id]=fd.get(pupil.id);formValues[pupil.id]=fd.get(`form_${pupil.id}`);}let prepared;try{prepared=prepareAssessmentGradeCommit({assessment:a,pupils,grades:state.grades,scoreValues,formValues,subject:meta.subject,date:todayISO(),makeId:()=>uid("grade"),makeKey:gradeKey});}catch(error){toast(error.message||"تعذر التحقق من الدرجات");return;}if(!prepared.saved){toast("أدخل درجة تلميذ واحد على الأقل قبل الاعتماد");return;}if(!commitAssessmentGradesTransaction({targetState:state,assessment:a,prepared,persistState:persist,operationId:uid("op"),at:new Date().toISOString()}))return;closeModal();toast(`أضيفت درجات ${prepared.saved} تلميذ إلى سجل الدرجات`);});});}

  function aidTemplates(subject,topic){const meta=subjectMeta(subject);if(meta.subjectId==="subject_arabic_reading_g1"&&meta.grade===1){const common="تُراجع الأمثلة والكلمات مع صفحة الحرف في كتاب القراءة قبل اعتمادها؛ ولا تُضاف أرقام صفحات لكتاب النشاط قبل فحص نسخته.";if(topic.includes("الحروف الصديقة"))return [
    {name:"لوحة الحروف الصديقة (ا، و، ي)",kind:"لوحة صفية",materials:"ورق مقوّى، أقلام عريضة، صور",steps:"اعرض الحروف ا، و، ي بحجم كبير، وميّز صوت كل حرف، ثم اربطها بأمثلة صوتية مناسبة من الكتاب.",teacherNote:common},
    {name:"بطاقات أصوات المد",kind:"بطاقات قراءة",materials:"بطاقات منفصلة للحروف ا، و، ي",steps:"اعرض الحرف مع صوت المد المناسب، ودع التلميذ يسمع ويكرر ويميز المد من الحركة القصيرة.",teacherNote:common},
    {name:"مسار التمييز السمعي",kind:"نشاط شفهي",materials:"صور وكلمات مختارة من الدرس",steps:"انطق كلمات من صفحة الحرف واطلب من التلميذ تحديد موضع الصوت أو الحرف الصديق الذي يسمعه.",teacherNote:common}
  ];if(topic.includes("الحركات")||topic.includes("الفتحة"))return [
    {name:"لوحة الحركات القصيرة",kind:"لوحة تفاعلية",materials:"بطاقات الحركات َ ُ ِ، حروف كبيرة",steps:"اعرض الحرف مع الفتحة والضمة والكسرة، واطلب قراءة كل مقطع ومقارنة اختلاف الصوت.",teacherNote:common},
    {name:"بطاقات تركيب المقاطع",kind:"بطاقات قراءة",materials:"بطاقات حروف وحركات قابلة للفصل",steps:"كوّن مقاطع بالحركات الثلاث، ثم بدّل الحركة واطلب من التلميذ قراءة المقطع الجديد.",teacherNote:common},
    {name:"ميزان الحركة والصوت",kind:"نشاط مطابقة",materials:"بطاقات الحرف وبطاقات الحركات",steps:"يطابق التلميذ كل حركة بالمقطع الصحيح ثم يقرأه بصوت واضح.",teacherNote:common}
  ];if(topic.includes("تنوين")||topic.includes("السكون"))return [
    {name:"بطاقات التنوين والسكون",kind:"بطاقات قراءة",materials:"بطاقات  ٌ و ْ وحروف الدرس",steps:"قدّم تنوين الضم والسكون فقط وفق تسلسل المنهج، ودرّب التلميذ على التمييز السمعي والبصري.",teacherNote:common},
    {name:"سلم تحليل المقاطع",kind:"وسيلة تحليل",materials:"شريط ورقي ومشابك",steps:"قسّم الكلمة المختارة من الدرس إلى مقاطع، وحدد موضع السكون أو التنوين دون إدخال حركات مؤجلة.",teacherNote:common},
    {name:"بطاقة أكمل واقرأ",kind:"تقويم قصير",materials:"بطاقات كلمات من صفحة الحرف",steps:"أخفِ علامة الحركة أو السكون في مثال من الكتاب واطلب من التلميذ إكمالها وقراءة الكلمة.",teacherNote:common}
  ];if(topic.includes("تركيب"))return [
    {name:"شرائط تركيب الكلمات",kind:"نشاط عملي",materials:"شرائط مقاطع، صور من الدرس",steps:"يركب التلميذ المقاطع لتكوين كلمات واردة في الدرس ثم يقرأها ويطابقها بالصورة.",teacherNote:common},
    {name:"بطاقات ترتيب المقاطع",kind:"تقويم بصري",materials:"بطاقات مقاطع قابلة للترتيب",steps:"اخلط مقاطع كلمة من الكتاب واطلب ترتيبها ثم قراءتها.",teacherNote:common},
    {name:"سجل إتقان الحرف",kind:"بطاقة متابعة",materials:"بطاقة ملاحظة وقلم",steps:"سجل قدرة التلميذ على تمييز الحرف وصوته وكتابته وقراءة المقاطع، وفق الحصص الست.",teacherNote:common}
  ];return [
    {name:"بطاقة الحرف وصوته",kind:"بطاقة تعليمية",materials:"ورق وصورة وكلمات من الدرس",steps:"اعرض شكل الحرف وصوته وصوره، ثم درّب التلميذ على تمييزه في الكلمات.",teacherNote:common},
    {name:"لوحة أشكال الحرف",kind:"لوحة صفية",materials:"ورق مسطر وأقلام",steps:"اعرض شكل الحرف في أول الكلمة ووسطها وآخرها بحسب اتصاله، ودرب التلميذ على تتبعه وكتابته.",teacherNote:common},
    {name:"محطة قراءة فردية",kind:"تقويم شفهي",materials:"بطاقات مقاطع وكلمات من الكتاب",steps:"يقرأ التلميذ مقاطع وكلمات مختارة من صفحة الحرف، ويسجل المعلم ملاحظات الإتقان.",teacherNote:common}
  ];}const science=meta.subjectId==="subject_science",life=topic.includes("دورة حياة");if(science&&life)return [
    {name:`ملصق ${topic}`,kind:"ملصق جداري",materials:"صور المراحل، ورق A4، لاصق",steps:"اطبع المراحل بحجم كبير، رتبها بأسهم، ثم ناقش انتقال الكائن من مرحلة إلى أخرى."},
    {name:`بطاقات ترتيب ${topic}`,kind:"نشاط تفاعلي",materials:"بطاقات، مقص، لاصق/مغناطيس",steps:"اطبع كل مرحلة كبطاقة منفصلة واطلب من التلاميذ ترتيبها ثم تفسير الترتيب."},
    {name:`عجلة ${topic}`,kind:"وسيلة دوارة",materials:"كرتون، دبوس ورقي، صور",steps:"قسّم دائرة إلى مراحل وثبت سهماً دواراً؛ يشرح التلميذ المرحلة التي يشير إليها السهم."},
    {name:`مرحلة مفقودة – ${topic}`,kind:"تقويم بصري",materials:"مخطط مطبوع وبطاقات",steps:"أخفِ مرحلة من الدورة ويختار التلميذ البطاقة الصحيحة ويضعها في مكانها."}
  ];return [{name:`لوحة بصرية – ${topic}`,kind:"ملصق",materials:"ورق وصور وأقلام",steps:"حوّل الفكرة إلى عنوان وصور قليلة وكلمات كبيرة واضحة."},{name:`بطاقات مطابقة – ${topic}`,kind:"نشاط",materials:"بطاقات ومقص",steps:"اطبع أزواج صورة/كلمة أو سؤال/إجابة واستخدمها فردياً أو في مجموعات."},{name:`محطة تطبيق – ${topic}`,kind:"عملي",materials:"مواد صفية متاحة",steps:"أنشئ مهمة قصيرة: شاهد، طبّق، اشرح، ثم سجل الملاحظة."}];}
  function renderEducationalAidsStudio(){ensureStudioState();el("main-content").innerHTML=`${renderHeader("الوسائل التعليمية","من الموضوع إلى وسيلة صفية وحزمة درس قابلة للطباعة")}${studioBack()}<form id="aid-maker" class="card"><div class="grid two"><div class="field"><label>المادة والصف</label><select name="subject">${curriculumSubjectOptions().map(x=>`<option value="${x.key}">${x.subject} – الصف ${x.gradeName}</option>`).join("")}</select></div><div class="field"><label>الموضوع</label><select name="topic"></select></div></div><div class="field"><label>المتوفر لدي (اختياري)</label><input name="available" placeholder="ورق، كرتون، أقلام، صور، مكعبات..."></div><button class="btn primary block">✨ اقترح الوسائل</button></form><div id="aid-results"></div><section class="card"><h2>مكتبتي للوسائل</h2>${state.educationalAids.length?state.educationalAids.slice(0,20).map(x=>`<article class="list-row"><div><strong>${escapeHTML(x.name)}</strong><small>${escapeHTML(x.topic)} • ${escapeHTML(x.kind)}</small></div><button class="btn small secondary" data-aid-poster="${x.id}">طباعة مكبرة</button></article>`).join(""):emptyState("🧰","لا توجد وسائل محفوظة","أنشئ وسيلة ثم احفظها.")}</section>`;const f=el("aid-maker"),s=f.subject,t=f.topic,fill=()=>t.innerHTML=topicOptions(s.value);fill();s.onchange=fill;f.onsubmit=e=>{e.preventDefault();const fd=new FormData(f),subject=String(fd.get("subject")),topic=String(fd.get("topic")),items=aidTemplates(subject,topic);el("aid-results").innerHTML=items.map((x,i)=>`<article class="card aid-card"><h3>${escapeHTML(x.name)}</h3><span class="pill">${escapeHTML(x.kind)}</span><p><b>المواد:</b> ${escapeHTML(x.materials)}</p><p><b>التنفيذ:</b> ${escapeHTML(x.steps)}</p><button class="btn secondary" data-save-aid="${i}">حفظ في مكتبتي</button></article>`).join("");document.querySelectorAll("[data-save-aid]").forEach(b=>b.onclick=()=>{const x=items[Number(b.dataset.saveAid)];state.educationalAids.unshift({...x,id:uid("aid"),subject,subjectId:subjectMeta(subject).subjectId,topic,available:String(fd.get("available")||""),createdAt:new Date().toISOString()});logOperation("حفظ وسيلة تعليمية",x.name);renderEducationalAidsStudio();});};document.querySelectorAll("[data-aid-poster]").forEach(b=>b.onclick=()=>navigate("posterStudio",{aidId:b.dataset.aidPoster}));}

  function normalizePrinterProfile(margin,mono){const value=Number(margin);if(!Number.isFinite(value)||value<0||value>25)throw new RangeError("هامش الطابعة يجب أن يكون بين 0 و25 مم");return {margin:value,mono:!!mono};}
  function printerOptions(){return PRINTERS.map(p=>`<option value="${p.id}">${p.name}${p.mono?" • أبيض وأسود":""}</option>`).join("");}
  function renderPosterStudio(){ensureStudioState();const aid=routeContext.aidId?state.educationalAids.find(x=>x.id===routeContext.aidId):null;el("main-content").innerHTML=`${renderHeader("استوديو الطباعة المكبرة","قسّم صورة واحدة على عدة أوراق A4 ثم ألصقها كملصق كبير")}${studioBack()}${aid?`<div class="notice">قادمة من الوسيلة: <b>${escapeHTML(aid.name)}</b></div>`:""}<form id="poster-form" class="card"><div class="field"><label>الصورة</label><input name="image" type="file" accept="image/*" required></div><div class="grid two"><div class="field"><label>الأعمدة</label><input name="cols" type="number" min="1" max="10" value="2"></div><div class="field"><label>الصفوف</label><input name="rows" type="number" min="1" max="10" value="2"></div></div><div class="grid two"><div class="field"><label>اتجاه A4</label><select name="orientation"><option value="portrait">طولي</option><option value="landscape">عرضي</option></select></div><div class="field"><label>الطابعة</label><select name="printer">${printerOptions()}</select></div></div><div class="grid two"><div class="field"><label>التداخل للصق (مم)</label><input name="overlap" type="number" min="0" max="20" value="10"></div><div class="field"><label>الهامش الاحتياطي المبدئي (مم)</label><input name="margin" type="number" min="0" max="25" value="5"></div></div><p class="hint">قيم الحواف المعروضة مبدئية وليست معايرة فعلية؛ اضبطها بعد طباعة صفحة اختبار من الطابعة.</p><div class="grid two"><label><input name="marks" type="checkbox" checked> علامات قص ومحاذاة وترقيم</label><label><input name="mono" type="checkbox"> تحسين أبيض وأسود/ليزر</label></div><button class="btn primary block">إنشاء المعاينة</button></form><section id="poster-preview" class="poster-preview"></section><section class="card"><h2>المشاريع المحفوظة</h2><p class="hint">يحفظ التطبيق الإعدادات والمصدر الوصفي دون تعديل الصورة الأصلية.</p>${state.printProjects.slice(0,10).map(x=>`<div class="list-row"><span>${escapeHTML(x.name)} • ${x.cols}×${x.rows}</span><small>${escapeHTML(x.printerName)}</small></div>`).join("")||"لا توجد مشاريع بعد."}</section>`;const f=el("poster-form"),printer=f.printer;const applyPrinterProfile=()=>{const p=PRINTERS.find(x=>x.id===printer.value);if(!p)return;const saved=state.printerProfiles[p.id];f.margin.value=saved?.margin??p.margins[0];f.mono.checked=saved?.mono??p.mono;};const savePrinterProfile=()=>{const p=PRINTERS.find(x=>x.id===printer.value);if(!p)return;try{state.printerProfiles[p.id]=normalizePrinterProfile(f.margin.value,f.mono.checked);persist();}catch(error){toast(error.message);}};applyPrinterProfile();printer.onchange=applyPrinterProfile;f.margin.onchange=savePrinterProfile;f.mono.onchange=savePrinterProfile;f.onsubmit=async e=>{e.preventDefault();const fd=new FormData(f),file=fd.get("image");if(!(file instanceof File)){toast("اختر صورة");return;}const img=await fileToImage(file),opts={cols:Math.min(10,Math.max(1,Number(fd.get("cols")))),rows:Math.min(10,Math.max(1,Number(fd.get("rows")))),orientation:String(fd.get("orientation")),overlap:Math.max(0,Number(fd.get("overlap"))),margin:Math.max(0,Number(fd.get("margin"))),marks:!!fd.get("marks"),mono:!!fd.get("mono"),printer:String(fd.get("printer"))};drawPosterPreview(img,opts,file.name);};}
  function fileToImage(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("تعذر قراءة الصورة"));};img.src=url;});}
  function calculatePosterLayout({imageWidth,imageHeight,cols,rows,orientation="portrait",overlap=10,margin=5}={}) {
    const finitePositive=value=>Number.isFinite(Number(value))&&Number(value)>0;
    if(!finitePositive(imageWidth)||!finitePositive(imageHeight))throw new RangeError("أبعاد الصورة غير صالحة");
    if(!Number.isInteger(Number(cols))||Number(cols)<1||Number(cols)>10||!Number.isInteger(Number(rows))||Number(rows)<1||Number(rows)>10)throw new RangeError("عدد الصفوف والأعمدة يجب أن يكون بين 1 و10");
    if(Number(cols)*Number(rows)>36)throw new RangeError("المشروع يتجاوز الحد الآمن: 36 ورقة A4 كحد أقصى");
    if(orientation!=="portrait"&&orientation!=="landscape")throw new RangeError("اتجاه الورق غير صالح");
    overlap=Number(overlap);margin=Number(margin);
    if(!Number.isFinite(overlap)||overlap<0||overlap>20)throw new RangeError("التداخل يجب أن يكون بين 0 و20 مم");
    if(!Number.isFinite(margin)||margin<0||margin>25)throw new RangeError("الهامش يجب أن يكون بين 0 و25 مم");
    const pageWidth=orientation==="portrait"?210:297,pageHeight=orientation==="portrait"?297:210;
    const usableWidth=pageWidth-2*margin,usableHeight=pageHeight-2*margin;
    if(usableWidth<=0||usableHeight<=0||overlap>=usableWidth||overlap>=usableHeight)throw new RangeError("الهامش أو التداخل يزيل مساحة الطباعة المتاحة");
    const totalWidth=usableWidth*Number(cols)-overlap*(Number(cols)-1);
    const totalHeight=usableHeight*Number(rows)-overlap*(Number(rows)-1);
    if(totalWidth<=0||totalHeight<=0)throw new RangeError("أبعاد الملصق الناتجة غير صالحة");
    const scale=Math.min(totalWidth/Number(imageWidth),totalHeight/Number(imageHeight));
    if(!Number.isFinite(scale)||scale<=0)throw new RangeError("تعذر حساب مقياس الصورة");
    const drawWidth=Number(imageWidth)*scale,drawHeight=Number(imageHeight)*scale;
    return {pageWidth,pageHeight,usableWidth,usableHeight,totalWidth,totalHeight,scale,drawWidth,drawHeight,offsetX:(totalWidth-drawWidth)/2,offsetY:(totalHeight-drawHeight)/2,cols:Number(cols),rows:Number(rows),overlap,margin,orientation};
  }

  function drawPosterPreview(img,o,name){const root=el("poster-preview");let layout;try{layout=calculatePosterLayout({imageWidth:img.width,imageHeight:img.height,...o});}catch(error){toast(error.message);return;}const {pageWidth:pw,pageHeight:ph,usableWidth:usableW,usableHeight:usableH,totalWidth:totalW,totalHeight:totalH,scale,drawWidth:drawW,drawHeight:drawH,offsetX,offsetY}=layout,tiles=[];root.innerHTML=`<div class="card"><b>الحجم النهائي التقريبي:</b> ${totalW.toFixed(1)} × ${totalH.toFixed(1)} مم • ${o.cols*o.rows} أوراق A4 <button id="poster-print" class="btn primary">🖨️ طباعة</button> <button id="poster-save" class="btn secondary">حفظ المشروع</button></div><div id="poster-grid" class="poster-grid" style="grid-template-columns:repeat(${o.cols},minmax(120px,1fr))"></div>`;const grid=el("poster-grid"),pxPerMm=3;for(let row=0;row<o.rows;row++)for(let col=0;col<o.cols;col++){const c=document.createElement("canvas"),cw=Math.round(usableW*pxPerMm),ch=Math.round(usableH*pxPerMm);c.width=cw;c.height=ch;c.className="poster-tile";const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,cw,ch);ctx.save();if(o.mono)ctx.filter="grayscale(1) contrast(1.18)";const tileX=col*(usableW-o.overlap),tileY=row*(usableH-o.overlap),sx=(tileX-offsetX)/scale,sy=(tileY-offsetY)/scale,sw=usableW/scale,sh=usableH/scale;ctx.drawImage(img,sx,sy,sw,sh,0,0,cw,ch);ctx.restore();if(o.marks){ctx.strokeStyle="#111";ctx.setLineDash([8,6]);ctx.strokeRect(1,1,cw-2,ch-2);ctx.setLineDash([]);ctx.fillStyle="#fff";ctx.fillRect(5,5,90,26);ctx.fillStyle="#000";ctx.font="18px sans-serif";ctx.fillText(`${String.fromCharCode(65+row)}${col+1}`,12,25);}grid.appendChild(c);tiles.push(c);}
    el("poster-print").onclick=()=>printPosterTiles(tiles,o,pw,ph);el("poster-save").onclick=()=>{const p=PRINTERS.find(x=>x.id===o.printer);state.printProjects.unshift({id:uid("print"),name,createdAt:new Date().toISOString(),...o,printerName:p?.name||o.printer,totalWidthMm:totalW,totalHeightMm:totalH});state.printProjects=state.printProjects.slice(0,50);logOperation("حفظ مشروع طباعة مكبرة",`${name} • ${o.cols}×${o.rows}`);toast("حُفظ مشروع الطباعة");};}
  function printPosterTiles(tiles,o,pw,ph){const w=window.open("","_blank");if(!w){toast("اسمح بفتح نافذة الطباعة");return;}const pages=tiles.map((c,i)=>`<section class="page"><img src="${c.toDataURL("image/png")}"><span>${i+1}/${tiles.length}</span></section>`).join("");w.document.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>الطباعة المكبرة</title><style>@page{size:A4 ${o.orientation};margin:${o.margin}mm}*{box-sizing:border-box}body{margin:0}.page{width:${pw-2*o.margin}mm;height:${ph-2*o.margin}mm;page-break-after:always;position:relative;overflow:hidden}.page img{width:100%;height:100%;display:block}.page span{position:absolute;bottom:2mm;left:2mm;background:white;padding:1mm;font:9pt sans-serif}@media print{.page:last-child{page-break-after:auto}}</style></head><body>${pages}<script>onload=()=>setTimeout(()=>print(),250)<\/script></body></html>`);w.document.close();}
  function printHtml(body,title){const w=window.open("","_blank");if(!w){toast("اسمح بفتح نافذة الطباعة");return;}w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${escapeHTML(title)}</title><style>@page{size:A4;margin:14mm}body{font-family:Tahoma,Arial;line-height:1.8}header{display:grid;text-align:center;border-bottom:2px solid #222;margin-bottom:8mm}li{margin:5mm 0}.answer-space{display:inline-block;min-width:35mm}details{margin-top:12mm;page-break-before:always}summary{font-weight:bold}</style></head><body>${body}<script>onload=()=>setTimeout(()=>print(),200)<\/script></body></html>`);w.document.close();}

  function injectStudioCards(){const host=el("main-content");if(!host||host.querySelector(".new-studios"))return;const section=document.createElement("section");section.className="card new-studios";section.innerHTML=`<h2>الاستوديوهات الجديدة</h2><div class="quick-grid"><button class="quick-card" data-go="assessmentStudio"><span>📝</span><strong>الأسئلة والاختبارات</strong><small>حتى 10 نماذج + أسبوعي + ربط الدرجات</small></button><button class="quick-card" data-go="educationalAidsStudio"><span>🧰</span><strong>الوسائل التعليمية</strong><small>دورات الحياة وحزم الدرس</small></button><button class="quick-card" data-go="posterStudio"><span>🖨️</span><strong>الطباعة المكبرة</strong><small>Poster على عدة أوراق A4</small></button></div>`;host.appendChild(section);}
  function injectStyles(){const s=document.createElement("style");s.textContent=`.new-studios{margin-top:16px}.quick-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}.quick-card{border:1px solid var(--border,#ccd5df);background:var(--surface,#fff);border-radius:16px;padding:16px;text-align:right;color:inherit}.quick-card span{font-size:28px;display:block}.quick-card strong,.quick-card small{display:block;margin-top:5px}.poster-grid{display:grid;gap:8px;margin:14px 0;direction:ltr}.poster-tile{width:100%;border:1px solid #999;background:#fff}.exam-sheet{background:#fff;color:#111;padding:18px;border-radius:10px}.exam-sheet header{display:grid;text-align:center;gap:5px;border-bottom:2px solid #333;padding-bottom:10px}.exam-sheet li{margin:14px 0}.inline-grade{display:grid;grid-template-columns:1fr 90px 70px;gap:8px;align-items:center}.aid-card{margin-top:10px}@media(max-width:560px){.inline-grade{grid-template-columns:1fr 75px 60px}}`;document.head.appendChild(s);}

  ensureStudioState();injectStyles();
  const baseNavigate=navigate;
  navigate=function(route,context={}){if(["assessmentStudio","educationalAidsStudio","posterStudio"].includes(route)){currentRoute=route;routeContext=context;document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.route==="materials"));({assessmentStudio:renderAssessmentStudio,educationalAidsStudio:renderEducationalAidsStudio,posterStudio:renderPosterStudio}[route])();el("main-content")?.focus({preventScroll:true});window.scrollTo({top:0});return;}return baseNavigate(route,context);};
  const baseMaterials=renderMaterials;
  renderMaterials=function(){baseMaterials();injectStudioCards();};
  window.AssessmentPrintStudio={generateQuestions,aidTemplates,printers:PRINTERS};
})();
