"use strict";

const DB_KEY = "moalem_manager_v1";
const SAFETY_KEY = "moalem_manager_safety_v2";
const LEGACY_OWNER_KEY = "moalem_manager_legacy_owner_v1";
let activeDbKey = DB_KEY;
let activeSafetyKey = SAFETY_KEY;
let activeAccountId = null;
let accountHadLocalData = false;
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"];
const GRADES = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"];
const CURRICULUM_SUBJECTS = Object.freeze([
  {key:"ARABIC_READING_GRADE_1",subject:"اللغة العربية (القراءة الجديدة)",grade:1,gradeName:"الأول",icon:"📖"},
  {key:"MATHEMATICS_GRADE_1",subject:"الرياضيات",grade:1,gradeName:"الأول",icon:"➗"},
  {key:"ISLAMIC_GRADE_2",subject:"التربية الإسلامية",grade:2,gradeName:"الثاني",icon:"📖"},
  {key:"SCIENCE_GRADE_3",subject:"العلوم",grade:3,gradeName:"الثالث",icon:"🔬"},
  {key:"SCIENCE_GRADE_4",subject:"العلوم",grade:4,gradeName:"الرابع",icon:"🧪"}
]);
const CURRICULUM_BOOK_CATALOG = Object.freeze([
  {title:"قراءتي الجديدة – الصف الأول الابتدائي",subjectEnum:"ARABIC_READING_GRADE_1",role:"TEXTBOOK"},
  {title:"النشاط (قراءتي الجديدة) – الصف الأول الابتدائي",subjectEnum:"ARABIC_READING_GRADE_1",role:"ACTIVITY_BOOK"},
  {title:"كتاب الرياضيات – الصف الأول الابتدائي",subjectEnum:"MATHEMATICS_GRADE_1",role:"TEXTBOOK"},
  {title:"كتاب تمرينات الرياضيات – الصف الأول الابتدائي",subjectEnum:"MATHEMATICS_GRADE_1",role:"EXERCISE_BOOK"},
  {title:"كتاب التربية الإسلامية – الصف الثاني الابتدائي",subjectEnum:"ISLAMIC_GRADE_2",role:"TEXTBOOK"},
  {title:"كتاب العلوم – الصف الثالث الابتدائي",subjectEnum:"SCIENCE_GRADE_3",role:"TEXTBOOK"},
  {title:"كتاب نشاط العلوم – الصف الثالث الابتدائي",subjectEnum:"SCIENCE_GRADE_3",role:"ACTIVITY_BOOK"},
  {title:"كتاب العلوم – الصف الرابع الابتدائي",subjectEnum:"SCIENCE_GRADE_4",role:"TEXTBOOK"},
  {title:"كتاب نشاط العلوم – الصف الرابع الابتدائي",subjectEnum:"SCIENCE_GRADE_4",role:"ACTIVITY_BOOK"}
]);
const GEMINI_MODELS = Object.freeze([
  {key:"gemini-3.5-flash-lite",name:"Gemini 3.5 Flash-Lite — مجاني وسريع"},
  {key:"gemini-3.1-flash-lite",name:"Gemini 3.1 Flash-Lite — توافق حديث"},
  {key:"gemini-2.5-flash-lite",name:"Gemini 2.5 Flash-Lite — توافق احتياطي"}
]);
const SMART_TEACHER_TOOLS = Object.freeze([
  {key:"visual",icon:"🖼️",title:"مولد الوسائل البصرية",description:"أوصاف صور وإنفوجرافيك للأرقام ودورات الحياة"},
  {key:"worksheet",icon:"📝",title:"صانع أوراق العمل",description:"تمارين وأسئلة قابلة للطباعة ومتدرجة الصعوبة"},
  {key:"islamic",icon:"📖",title:"مبسّط القرآن والحديث",description:"قصة وقيم وأنشطة ومواقف مناسبة للطفل"},
  {key:"strategies",icon:"🔟",title:"عشر طرائق تدريس",description:"أساليب محسوسة وبصرية وحركية وغير تقليدية"},
  {key:"differences",icon:"👥",title:"محلل الفروق الفردية",description:"مسارات للمتقدم والمتوسط ومن يحتاج دعماً"},
  {key:"pdf-plan",icon:"📄",title:"تحويل PDF إلى خطة",description:"تحليل الصفحة الحالية وإنشاء خطة جاهزة"},
  {key:"story",icon:"📚",title:"صانع القصة التعليمية",description:"تحويل المفهوم إلى رحلة قصصية مشوقة"},
  {key:"game",icon:"🎲",title:"مصمم لعبة صفية",description:"لعبة سريعة من خمس دقائق بأدوات متاحة"},
  {key:"voice",icon:"🎙️",title:"الملاحظات الصوتية",description:"تحويل كلام المعلم إلى تقرير تقييم منظم"},
  {key:"abstract",icon:"📊",title:"مبسّط المفهوم المجرد",description:"تحويل الخط البياني والفكرة المجردة إلى محسوس"}
]);
const MASTER_AI_PROMPT = `أنت خبير تربوي متخصص في مناهج المرحلة الابتدائية العراقية للغة العربية (القراءة الجديدة) للصف الأول والعلوم للصف الرابع. حوّل الدرس إلى تجربة تفاعلية ممتعة، وابتعد عن التلقين والحفظ المباشر. اعتمد التعلم باللعب والقصص والتفكير البصري والأنشطة الحركية، وقسّم الدعم دائماً إلى ثلاثة مستويات: متقدم، متوسط، ويحتاج دعماً مكثفاً. استخدم لغة عربية مبسطة ومشجعة ومناسبة لعمر 6 إلى 10 سنوات، ولا تخترع معلومة غير موجودة في سياق الكتاب.`;
const ATTENDANCE_STATUSES = ["غير مسجل", "حاضر", "غائب", "غائب بعذر", "إجازة", "استئذان", "متأخر", "مريض"];
const THEMES = [
  {key:"default", name:"افتراضي", icon:"☀️", colors:["#123a6d","#1d5d96","#d8a31a","#208678"]},
  {key:"royal-blue", name:"ملكي أزرق", icon:"🌙", colors:["#1937a0","#2563eb","#38bdf8","#0ea5e9"]},
  {key:"imperial-gold", name:"إمبراطوري ذهبي", icon:"👑", colors:["#9a6500","#d99300","#ffd166","#b7791f"]},
  {key:"royal-crimson", name:"قرمزي ملكي", icon:"👑", colors:["#8f1238","#e11d48","#fb7185","#be123c"]},
  {key:"royal-emerald", name:"زمردي ملكي", icon:"💎", colors:["#07664f","#059669","#34d399","#0d9488"]},
  {key:"royal-purple", name:"بنفسجي ملكي", icon:"🔮", colors:["#5b21b6","#9333ea","#c084fc","#7e22ce"]},
  {key:"ocean-depths", name:"أعماق المحيط", icon:"🌊", colors:["#075985","#0891b2","#22d3ee","#0e7490"]},
  {key:"rose-quartz", name:"كوارتز وردي", icon:"🌸", colors:["#be185d","#ec4899","#f9a8d4","#db2777"]},
  {key:"obsidian", name:"حجر السج", icon:"🖤", colors:["#1f2937","#475569","#94a3b8","#334155"]},
  {key:"mint-dawn", name:"شفق نعناعي", icon:"💠", colors:["#0f766e","#14b8a6","#5eead4","#0d9488"]},
  {key:"royal-indigo", name:"نيلي ملكي", icon:"🔷", colors:["#3730a3","#6366f1","#818cf8","#4f46e5"]},
  {key:"copper-sunset", name:"غروب نحاسي", icon:"🔶", colors:["#9a3412","#f97316","#fb923c","#c2410c"]},
  {key:"purple-nebula", name:"سديم بنفسجي", icon:"🌌", colors:["#6b21a8","#a21caf","#d946ef","#7e22ce"]},
  {key:"turquoise-lake", name:"بحيرة فيروزية", icon:"🐬", colors:["#0e7490","#06b6d4","#67e8f9","#0891b2"]},
  {key:"amber-musk", name:"مسك العنبر", icon:"🔥", colors:["#b45309","#f59e0b","#fb7185","#ea580c"]},
  {key:"silver-dawn", name:"شفق فضي", icon:"❄️", colors:["#475569","#94a3b8","#e2e8f0","#64748b"]}
];

const ARABIC_FONT_CATALOG = Object.freeze([{"key":"almarai","name":"المراعي","family":"Moalem-Almarai","file":"almarai-regular.ttf"},{"key":"amiri","name":"أميري","family":"Moalem-Amiri","file":"amiri-regular.ttf"},{"key":"aref-ruqaa","name":"عارف الرقعة","family":"Moalem-Aref-Ruqaa","file":"aref-ruqaa-regular.ttf"},{"key":"cairo","name":"القاهرة","family":"Moalem-Cairo","file":"cairo-variable.ttf"},{"key":"changa","name":"تشانغا","family":"Moalem-Changa","file":"changa-variable.ttf"},{"key":"el-messiri","name":"المسيري","family":"Moalem-El-Messiri","file":"el-messiri-variable.ttf"},{"key":"gulzar","name":"غُلزار","family":"Moalem-Gulzar","file":"gulzar-regular.ttf"},{"key":"ibm-plex-sans-arabic","name":"IBM Plex Sans Arabic","family":"Moalem-IBM-Plex-Sans-Arabic","file":"ibm-plex-sans-arabic-regular.ttf"},{"key":"lateef","name":"لطيف","family":"Moalem-Lateef","file":"lateef-regular.ttf"},{"key":"lemonada","name":"ليمونادة","family":"Moalem-Lemonada","file":"lemonada-variable.ttf"},{"key":"mada","name":"مدى","family":"Moalem-Mada","file":"mada-variable.ttf"},{"key":"markazi-text","name":"مركزي تكست","family":"Moalem-Markazi-Text","file":"markazi-text-variable.ttf"},{"key":"mirza","name":"مرزا","family":"Moalem-Mirza","file":"mirza-regular.ttf"},{"key":"noto-kufi-arabic","name":"Noto Kufi Arabic","family":"Moalem-Noto-Kufi-Arabic","file":"noto-kufi-arabic-variable.ttf"},{"key":"noto-naskh-arabic","name":"Noto Naskh Arabic","family":"Moalem-Noto-Naskh-Arabic","file":"noto-naskh-arabic-variable.ttf"},{"key":"noto-sans-arabic","name":"Noto Sans Arabic","family":"Moalem-Noto-Sans-Arabic","file":"noto-sans-arabic-variable.ttf"},{"key":"tajawal","name":"تجوال","family":"Moalem-Tajawal","file":"tajawal-regular.ttf"},{"key":"reem-kufi","name":"ريم كوفي","family":"Moalem-Reem-Kufi","file":"reem-kufi-variable.ttf"},{"key":"readex-pro","name":"ريديكس برو","family":"Moalem-Readex-Pro","file":"readex-pro-variable.ttf"},{"key":"scheherazade-new","name":"شهرزاد الجديدة","family":"Moalem-Scheherazade-New","file":"scheherazade-new-regular.ttf"}]);

const DEFAULT_STATE = {
  version: 10,
  settings: {
    schoolName: "مدرسة القادسية الابتدائية للبنين",
    teacherName: "الأستاذ أكرم حاتم الغزالي",
    academicYear: "2026–2027",
    schoolGender: "بنين",
    darkMode: false,
    themeKey: "default",
    planFont: "school",
    appFontFamily: "almarai",
    backgroundEnabled: true,
    morningStart: "08:00",
    eveningStart: "13:00",
    periodMinutes: 40,
    periodGapMinutes: 5,
    periodsPerDay: 6,
    morningBreakEnabled: true,
    eveningBreakEnabled: false,
    breakAfter: 2,
    breakMinutes: 10,
    scheduleReversed: false,
    whatsappNumber: "",
    whatsappGroup: "",
    telegramUsername: "",
    telegramGroup: "",
    telegramBotToken: "",
    telegramChatId: "",
    backupFrequency: "أسبوعي",
    absenceAlertDays: 3,
    lowScoreThreshold: 5,
    lowScoreAlertCount: 3,
    homeworkAlertCount: 3,
    behaviorAlertCount: 3,
    bellsEnabled: true,
    calendarDateDisplay: "toggle",
    calendarDigits: "latn",
    hijriCalendar: "islamic-umalqura",
    calendarRemindersEnabled: false,
    calendarEventTypes: ["امتحان", "عطلة", "موعد شخصي"],
    lastFullScheduleSavedAt: "",
    backendUrl: "",
    aiMode: "offline",
    geminiModel: "gemini-3.5-flash-lite",
    geminiRememberKey: true
  },
  classes: [],
  subjects: [],
  subjectsInitialized: false,
  userManagedSubjectsVersion: 0,
  students: [],
  teachers: [],
  attendance: {},
  grades: [],
  behavior: [],
  parentContacts: [],
  homework: {},
  plans: [],
  curriculumDocuments: [],
  curriculumArchive: [],
  curriculumUnits: [],
  curriculumLessons: [],
  lessonSkillAssessments: [],
  lessonInterventionPlans: [],
  teachingStrategies: [],
  teachingStrategiesInitialized: false,
  lessonStrategyPlans: [],
  curriculumAnnotations: {},
  curriculumOcrPages: {},
  curriculumReadingProgress: {},
  curriculumLetterProgress: {},
  aiPlans: [],
  aiToolHistory: [],
  interventionFeedback: [],
  schedule: {},
  scheduleHistory: [],
  savedFullSchedule: null,
  releases: [],
  monitorSchedule: {},
  announcements: [],
  dailySessions: {},
  calendar: [],
  teacherAbsences: [],
  substitutions: [],
  schoolArchives: [],
  trash: [],
  notifications: [],
  operations: []
};

let automaticSnapshotLastError = "";
let state = loadState();
let lastPersistedState = structuredClone(state);
let lastPersistedStateKey = activeDbKey;
let auditWriteFailurePending = false;
let currentRoute = "home";
let routeContext = {};
let nativeSaveResolver = null;
let nativeSaveTimeout = null;
let backendSession = (()=>{try{return JSON.parse(sessionStorage.getItem("moalem_backend_session")||"null");}catch{return null;}})();
let aiPlannerCache = {nodes:[],classes:[],teachers:[],plans:[]};
let pdfReaderSession = {documentId:"",pdf:null,page:1,pageCount:0,text:"",chunks:[],rendering:false};
let pdfJsModule = null;
let geminiSessionKey = sessionStorage.getItem("moalem_gemini_key")||"";

const el = id => document.getElementById(id);
const uid = prefix => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const fmtDate = value => new Intl.DateTimeFormat("ar-IQ", {weekday:"long", year:"numeric", month:"long", day:"numeric"}).format(value ? new Date(`${value}T12:00:00`) : new Date());
const formatCalendarDate = (value, calendar = "gregory") => {
  const date = value instanceof Date ? value : value ? new Date(`${value}T12:00:00`) : new Date();
  const calendarId = calendar === "hijri" ? (state.settings.hijriCalendar || "islamic-umalqura") : "gregory";
  const numberingSystem = state.settings.calendarDigits || "latn";
  const locale = `ar-IQ-u-ca-${calendarId}-nu-${numberingSystem}`;
  return new Intl.DateTimeFormat(locale, {weekday:"long", year:"numeric", month:"long", day:"numeric"}).format(date);
};
const escapeHTML = value => String(value ?? "").replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
const byId = (items, id) => items.find(item => item.id === id);

function loadState(storageKey = activeDbKey) {
  let raw;
  try {
    raw = localStorage.getItem(storageKey);
  } catch (error) {
    window.__moalemStorageRecoveryRequired = true;
    window.__moalemStorageRecoveryKey = storageKey;
    console.error("School storage could not be read; original data was not modified.", error);
    return structuredClone(DEFAULT_STATE);
  }
  if (raw === null) { window.__moalemStorageRecoveryRequired = false; window.__moalemStorageRecoveryKey = null; return structuredClone(DEFAULT_STATE); }
  let parsed;
  try {
    parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid-stored-state");
  } catch (error) {
    window.__moalemStorageRecoveryRequired = true;
    window.__moalemStorageRecoveryKey = storageKey;
    console.error("Stored school data is malformed; original data was preserved for recovery.", error);
    return structuredClone(DEFAULT_STATE);
  }
  if (Object.prototype.hasOwnProperty.call(parsed, "security")) {
    delete parsed.security;
    try { localStorage.setItem(storageKey, JSON.stringify(parsed)); }
    catch (error) { console.warn("Could not sanitize legacy security data in storage.", error); }
  }
  try {
    const snapshots = JSON.parse(localStorage.getItem(activeSafetyKey) || "[]");
    let snapshotsChanged = false;
    for (const snapshot of snapshots) {
      if (snapshot?.data && Object.prototype.hasOwnProperty.call(snapshot.data, "security")) {
        delete snapshot.data.security;
        snapshotsChanged = true;
      }
    }
    if (snapshotsChanged) localStorage.setItem(activeSafetyKey, JSON.stringify(snapshots));
  } catch { /* تجاهل النسخ القديمة التالفة دون المساس ببيانات المدرسة */ }
  window.__moalemStorageRecoveryRequired = false;
  window.__moalemStorageRecoveryKey = null;
  const merged = {
    ...structuredClone(DEFAULT_STATE),
    ...parsed,
    settings: {...DEFAULT_STATE.settings, ...(parsed.settings || {})}
  };
  // ترحيل مفاتيح الجدول مرة واحدة ليتوافق توزيع الأحد/الاثنين صباحي والثلاثاء-الخميس مسائي.
  if (Number(merged.settings.scheduleWeekPatternVersion || 0) < 2) {
    const remappedSchedule = {};
    for (const [key, value] of Object.entries(merged.schedule || {})) {
      const parts = key.split("|");
      if (parts.length === 5 && Number.isInteger(Number(parts[2])) && Number(parts[2]) >= 0 && Number(parts[2]) <= 4) {
        parts[0] = shiftForSchedulePhase(Number(parts[2]), !!merged.settings.scheduleReversed);
        remappedSchedule[parts.join("|")] = value;
      } else remappedSchedule[key] = value;
    }
    merged.schedule = remappedSchedule;
    merged.settings.scheduleWeekPatternVersion = 2;
    try { localStorage.setItem(storageKey, JSON.stringify(merged)); }
    catch (error) { console.warn("تعذر حفظ ترحيل توزيع أيام الدوام؛ سيعاد تطبيقه عند التحميل التالي.", error); }
  }
  return merged;
}

window.getArabicLetterLessonStudents = () => state.students
  .filter(student => byId(state.classes, student.classId)?.grade === "الأول")
  .map(student => ({id:student.id, name:student.fullName, className:classLabel(byId(state.classes, student.classId))}));
window.getArabicLetterLessonProgress = studentId => (state.curriculumLetterProgress || {})[studentId] || {};
window.setArabicLetterLessonSession = (studentId, sessionKey, completed) => {
  if (!state.students.some(student => student.id === studentId)) return false;
  state.curriculumLetterProgress ||= {};
  state.curriculumLetterProgress[studentId] ||= {};
  if (completed) state.curriculumLetterProgress[studentId][sessionKey] = true;
  else delete state.curriculumLetterProgress[studentId][sessionKey];
  persist();
  return true;
};

function persist(options = {}) {
  const recoveryRequiredForActiveStore = window.__moalemStorageRecoveryRequired && (!window.__moalemStorageRecoveryKey || window.__moalemStorageRecoveryKey === activeDbKey);
  if (recoveryRequiredForActiveStore && !options.allowRecovery) {
    toast("حُفظت البيانات الأصلية التالفة دون تعديل. استعد نسخة احتياطية سليمة قبل متابعة الحفظ.");
    return false;
  }
  state.version = 10;
  delete state.security;
  try {
    localStorage.setItem(activeDbKey, JSON.stringify(state));
    lastPersistedState=structuredClone(state);lastPersistedStateKey=activeDbKey;
  } catch (error) {
    console.error("School data could not be saved.", error);
    toast("تعذر حفظ البيانات في التخزين المحلي؛ لم تُعتمد العملية.");
    return false;
  }
  if (options.allowRecovery) { window.__moalemStorageRecoveryRequired = false; window.__moalemStorageRecoveryKey = null; }
  // localStorage.setItem is the durable commit point. UI/cloud refresh failures
  // must never make callers roll memory back after the new state was committed.
  try { applySettings(); } catch (error) { console.warn("Saved state, but settings refresh failed.", error); }
  try { refreshBadge(); } catch (error) { console.warn("Saved state, but badge refresh failed.", error); }
  if (!options.skipCloud) {
    try { window.MoalemCloud?.markPending(); }
    catch (error) { console.warn("Saved state, but cloud sync notification failed.", error); }
  }
  return true;
}

function safetySnapshotEntryIsValid(item) {
  return !!(item&&typeof item==="object"&&!Array.isArray(item)&&typeof item.id==="string"&&item.id.length>0&&typeof item.at==="string"&&Number.isFinite(Date.parse(item.at))&&item.data&&typeof item.data==="object"&&!Array.isArray(item.data)&&(item.schemaVersion===undefined||item.schemaVersion===1)&&(item.ownerId===undefined||item.ownerId===null||typeof item.ownerId==="string")&&(item.checksum===undefined||item.checksum===safetySnapshotChecksum(item.data)));
}

function readSafetySnapshotIndex() {
  try {
    const raw=localStorage.getItem(activeSafetyKey);
    const parsed=raw===null||raw===""?[]:JSON.parse(raw);
    if(!Array.isArray(parsed))return {snapshots:[],corruptCount:1,unreadable:true,rawEntries:[]};
    const validEntries=parsed.filter(safetySnapshotEntryIsValid),idCounts=new Map();
    validEntries.forEach(item=>idCounts.set(item.id,(idCounts.get(item.id)||0)+1));
    // A duplicate ID makes every matching entry ambiguous; keep none of them restorable.
    const snapshots=validEntries.filter(item=>idCounts.get(item.id)===1);
    const quarantinedRaw=localStorage.getItem(activeSafetyKey+"_corrupt");
    let quarantined=[];
    if(quarantinedRaw!==null&&quarantinedRaw!==""){
      quarantined=JSON.parse(quarantinedRaw);
      if(!Array.isArray(quarantined))return {snapshots,corruptCount:parsed.length-snapshots.length,unreadable:true,rawEntries:parsed};
    }
    return {snapshots,corruptCount:parsed.length-snapshots.length+quarantined.length,unreadable:false,rawEntries:parsed,quarantinedCount:quarantined.length};
  } catch(error) {
    console.error("Safety snapshot index is unreadable",error);
    return {snapshots:[],corruptCount:0,unreadable:true};
  }
}

function safetySnapshotChecksum(data) {
  // Deterministic corruption check (not a cryptographic authenticity signature).
  const source=stableStateStringify(data);
  let hash=2166136261;
  for(let i=0;i<source.length;i++){hash^=source.charCodeAt(i);hash=Math.imul(hash,16777619);}
  return (hash>>>0).toString(16).padStart(8,"0");
}

function safetySnapshot(reason = "حفظ تلقائي") {
  // Pin the account, storage keys and state before preparing the snapshot.
  const snapshotAccountId=activeAccountId==null?null:String(activeAccountId);
  const snapshotDbKey=activeDbKey;
  const snapshotSafetyKey=activeSafetyKey;
  const snapshotState=state;
  try {
    if(!snapshotDbKey||!snapshotSafetyKey)throw new Error("missing-snapshot-storage-context");
    const index=readSafetySnapshotIndex();
    if(index.unreadable)throw new Error("unreadable-snapshot-index-preserved");
    const rawEntries=index.rawEntries||[];
    const idCounts=new Map();
    rawEntries.filter(safetySnapshotEntryIsValid).forEach(item=>idCounts.set(item.id,(idCounts.get(item.id)||0)+1));
    const isValid=item=>safetySnapshotEntryIsValid(item)&&idCounts.get(item.id)===1;
    const malformed=rawEntries.filter(item=>!isValid(item));
    const quarantineKey=snapshotSafetyKey+"_corrupt";
    let quarantine=[];
    const oldQuarantine=localStorage.getItem(quarantineKey);
    if(oldQuarantine!==null&&oldQuarantine!==""){
      quarantine=JSON.parse(oldQuarantine);
      if(!Array.isArray(quarantine))throw new Error("unreadable-snapshot-quarantine-preserved");
    }
    // Preserve malformed raw entries separately before rotating the valid five-point index.
    const seenCorrupt=new Set(quarantine.map(item=>stableStateStringify(item)));
    for(const item of malformed){const fingerprint=stableStateStringify(item);if(!seenCorrupt.has(fingerprint)){quarantine.push(item);seenCorrupt.add(fingerprint);}}
    const copy=structuredClone(snapshotState);
    delete copy.security;
    const snapshot={id:uid("safe"),schemaVersion:1,ownerId:snapshotAccountId,at:new Date().toISOString(),reason,data:copy};
    snapshot.checksum=safetySnapshotChecksum(snapshot.data);
    if(activeDbKey!==snapshotDbKey||activeSafetyKey!==snapshotSafetyKey||String(activeAccountId??"")!==String(snapshotAccountId??"")||state!==snapshotState)throw new Error("snapshot-account-context-changed");
    if(quarantine.length!==0)localStorage.setItem(quarantineKey,JSON.stringify(quarantine));
    const validPrevious=rawEntries.filter(isValid);
    const nextValid=[snapshot,...validPrevious].slice(0,5);
    localStorage.setItem(snapshotSafetyKey,JSON.stringify(nextValid));
    return true;
  } catch(error) {
    console.error("Safety snapshot failed",error);
    return false;
  }
}

function ensureAutomaticSafetySnapshot() {
  const frequency=state.settings.backupFrequency||"أسبوعي";
  if(frequency==="معطل")return false;
  const last=Date.parse(state.settings.lastAutoSnapshotAt||"")||0;
  const interval=frequency==="يومي"?86400000:7*86400000;
  if(Date.now()-last<interval)return false;
  if(!safetySnapshot(`نسخة أمان ${frequency}ة`)){
    automaticSnapshotLastError="تعذر إنشاء نسخة الأمان المحلية؛ تحقق من مساحة التخزين أو صلاحية التخزين.";
    return false;
  }
  const previousTimestamp=state.settings.lastAutoSnapshotAt||"";
  state.settings.lastAutoSnapshotAt=new Date().toISOString();
  if(!persist()){
    state.settings.lastAutoSnapshotAt=previousTimestamp;
    automaticSnapshotLastError="أُنشئت نقطة الأمان، لكن تعذر حفظ موعد النسخ القادم.";
    return false;
  }
  automaticSnapshotLastError="";
  return true;
}

function sanitizeAuditText(value) {
  let text=String(value??"");
  // Audit entries are metadata, never a place for credentials or contact details.
  text=text.replace(/https?:\/\/[^\s"'<>]+/gi,"[رابط محجوب]");
  text=text.replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi,"Bearer [محجوب]");
  text=text.replace(/\b(api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|authorization)\s*[:=]\s*[^\s,;]+/gi,"$1=[محجوب]");
  text=text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,"[بريد محجوب]");
  text=text.replace(/(?:\+?964|0)?7[0-9٠-٩]{9,10}/g,"[رقم هاتف محجوب]");
  const knownPupils=[...(state.students||[]),...(state.trash||[]).map(item=>item?.student).filter(Boolean)];
  for(const pupil of knownPupils){for(const privateName of [pupil?.fullName,pupil?.guardianName]){const name=String(privateName||"").trim();if(name.length>=4)text=text.split(name).join("[اسم محجوب]");}}
  return text.slice(0,240);
}

function logOperation(action, details = "") {
  let rollbackState;
  try{const durable=localStorage.getItem(activeDbKey);rollbackState=durable?JSON.parse(durable):(lastPersistedStateKey===activeDbKey?structuredClone(lastPersistedState):structuredClone(state));}catch(error){rollbackState=lastPersistedStateKey===activeDbKey?structuredClone(lastPersistedState):structuredClone(state);}
  const next=Array.isArray(state.operations)?state.operations.slice():[];
  next.unshift({id:uid("op"),at:new Date().toISOString(),action:sanitizeAuditText(action),details:sanitizeAuditText(details)});
  state.operations=next.slice(0,1500);
  if(!persist()){state=rollbackState;auditWriteFailurePending=true;setTimeout(()=>{auditWriteFailurePending=false;},0);return false;}
  return true;
}

function commitAuditedMutation(mutator, action, details = "") {
  const previousState=state;
  let nextState;
  try {
    nextState=structuredClone(previousState);
    state=nextState;
    if(mutator()===false)throw new Error("mutation-rejected");
    nextState.operations=Array.isArray(nextState.operations)?nextState.operations:[];
    nextState.operations.unshift({id:uid("op"),at:new Date().toISOString(),action:sanitizeAuditText(action),details:sanitizeAuditText(details)});
    nextState.operations=nextState.operations.slice(0,1500);
    if(!persist())throw new Error("persistence-failed");
    return true;
  } catch(error) {
    state=previousState;
    return false;
  }
}

function notify(title, message, kind = "info") {
  if(auditWriteFailurePending){toast("تعذر حفظ العملية؛ أُعيدت البيانات إلى آخر حالة محفوظة.");auditWriteFailurePending=false;return false;}
  const normalizedTitle=String(title||"").trim(),normalizedMessage=String(message||"").trim(),normalizedKind=String(kind||"info");
  const previous=Array.isArray(state.notifications)?state.notifications:[];
  const now=Date.now(),dedupeWindowMs=10*60*1000;
  const duplicate=previous.find(item=>item.title===normalizedTitle&&item.message===normalizedMessage&&item.kind===normalizedKind&&now-(Date.parse(item.at)||0)>=0&&now-(Date.parse(item.at)||0)<dedupeWindowMs);
  if(duplicate)return true;
  const previousState=state;
  try{
    state=structuredClone(previousState);
    const next=Array.isArray(state.notifications)?state.notifications.slice():[];
    next.unshift({id:uid("nt"),at:new Date(now).toISOString(),title:normalizedTitle,message:normalizedMessage,kind:normalizedKind,read:false});
    state.notifications=next.slice(0,300);
    if(!persist())throw new Error("notification-persistence-failed");
  }catch(error){state=previousState;refreshBadge();return false;}
  refreshBadge();
  return true;
}

function toast(message) {
  if(auditWriteFailurePending){auditWriteFailurePending=false;message="تعذر حفظ العملية؛ أُعيدت البيانات إلى آخر حالة محفوظة.";} 
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  el("toast-root").appendChild(node);
  setTimeout(() => node.remove(), 2700);
}

function themeContrastColor(hex) {
  const value=String(hex||"").replace(/^#/ ,"");
  if(!/^[0-9a-f]{6}$/i.test(value))return "#ffffff";
  const channels=[0,2,4].map(index=>parseInt(value.slice(index,index+2),16)/255).map(channel=>channel<=0.04045?channel/12.92:Math.pow((channel+0.055)/1.055,2.4));
  const luminance=0.2126*channels[0]+0.7152*channels[1]+0.0722*channels[2];
  return luminance>0.48?"#172332":"#ffffff";
}

function applySettings() {
  document.body.classList.toggle("dark", !!state.settings.darkMode);
  const theme = THEMES.find(item => item.key === state.settings.themeKey) || THEMES[0];
  const [primary, primary2, accent, teal] = theme.colors;
  document.documentElement.style.setProperty("--primary", primary);
  document.documentElement.style.setProperty("--primary-2", primary2);
  document.documentElement.style.setProperty("--accent", accent);
  document.documentElement.style.setProperty("--teal", teal);
  document.documentElement.style.setProperty("--on-primary", themeContrastColor(primary));
  document.documentElement.style.setProperty("--on-accent", themeContrastColor(accent));
  document.documentElement.style.setProperty("--danger", `color-mix(in srgb, ${primary} 18%, #b8324a)`);
  document.documentElement.style.setProperty("--warning", `color-mix(in srgb, ${accent} 68%, #c26a13)`);
  document.documentElement.style.setProperty("--success", `color-mix(in srgb, ${teal} 72%, #21865e)`);
  document.documentElement.style.setProperty("--on-danger", "#ffffff");
  document.documentElement.style.setProperty("--font", arabicFontFamily(state.settings.appFontFamily || "almarai"));
  document.documentElement.style.setProperty("--plan-font", planFontValue(state.settings.planFont));
  const shell = document.querySelector(".app-shell");
  if (shell) shell.classList.toggle("no-watermark", !state.settings.backgroundEnabled);
  if (el("school-name")) el("school-name").textContent = state.settings.schoolName;
  if (el("academic-year")) el("academic-year").textContent = state.settings.academicYear;
  const banner=document.querySelector(".teacher-name-banner");
  if(banner)banner.alt=state.settings.teacherName||"الأستاذ أكرم حاتم الغزالي";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", state.settings.darkMode ? "#0e1723" : primary);
}

function arabicFontFamily(key) {
  const font = ARABIC_FONT_CATALOG.find(item => item.key === key) || ARABIC_FONT_CATALOG[0];
  return `"${font.family}", Tahoma, Arial, sans-serif`;
}

function buildUnifiedPrintFontCss(fontKey, baseUrl = location.href) {
  const font = ARABIC_FONT_CATALOG.find(item => item.key === fontKey) || ARABIC_FONT_CATALOG[0];
  const fontUrl = new URL("assets/fonts/" + font.file, baseUrl).href;
  return '@font-face{font-family:' + JSON.stringify(font.family) + ';src:url(' + JSON.stringify(fontUrl) + ') format("truetype");font-style:normal;font-weight:400;font-display:block}';
}

function planFontValue(key) {
  const legacy = {
    school: state.settings.appFontFamily || "almarai",
    ruqaa: "aref-ruqaa",
    naskh: "noto-naskh-arabic",
    formal: "noto-kufi-arabic"
  };
  return arabicFontFamily(legacy[key] || key || state.settings.appFontFamily || "almarai");
}


function stableStateStringify(value) {
  if (Array.isArray(value)) return "[" + value.map(stableStateStringify).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stableStateStringify(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

function hasMeaningfulLocalData(value = state) {
  const comparable = source => Object.fromEntries(Object.entries(source || {}).filter(([key]) => key !== "version" && key !== "security"));
  return stableStateStringify(comparable(value)) !== stableStateStringify(comparable(DEFAULT_STATE));
}

function activateAccount(user) {
  if (!user?.id) throw new Error("تعذر تحديد حساب المستخدم.");
  const userId=String(user.id);
  // A previous account's transient backup error must not leak into this account's UI.
  automaticSnapshotLastError = "";
  activeAccountId = userId;
  const userKey = DB_KEY + "_user_" + userId;
  if (!localStorage.getItem(userKey)) {
    const legacyData = localStorage.getItem(DB_KEY);
    const legacyOwner = localStorage.getItem(LEGACY_OWNER_KEY);
    if (legacyData && (!legacyOwner || legacyOwner === userId)) {
      localStorage.setItem(userKey, legacyData);
      if (!legacyOwner) localStorage.setItem(LEGACY_OWNER_KEY, userId);
    }
  }
  activeDbKey = userKey;
  activeSafetyKey = SAFETY_KEY + "_user_" + userId;
  window.MoalemCloud?.setActiveUserId(userId);
  state = loadState(activeDbKey);
  lastPersistedState=structuredClone(state);lastPersistedStateKey=activeDbKey;
  accountHadLocalData = hasMeaningfulLocalData(state);
  applySettings();
  return state;
}

function resetSignedOutAccountContext() {
  activeAccountId = null;
  accountEntryPromise = null;
  // Never leave the prior account storage keys active after SIGNED_OUT.
  // Delayed UI/background callbacks may still call persist().
  activeDbKey = DB_KEY + "_signed_out";
  activeSafetyKey = SAFETY_KEY + "_signed_out";
  state = loadState(activeDbKey);
  lastPersistedState=structuredClone(state);lastPersistedStateKey=activeDbKey;
  accountHadLocalData = hasMeaningfulLocalData(state);
  automaticSnapshotLastError = "";
}
let appStarted = false;
let accountEntryPromise = null;
function startApp() {
  const firstStart = !appStarted;
  appStarted = true;
  if (window.__authQuoteTimer) clearInterval(window.__authQuoteTimer);
  el("auth-root")?.replaceChildren();
  el("app").classList.remove("hidden");
  applySettings();
  ensurePrimaryClasses();
  ensureAutomaticSafetySnapshot();
  bindGlobalEvents();
  if (firstStart && "serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./sw.js").catch(() => {});
  generateAbsenceAlerts(false);
  generateSmartAlerts(false);
  ensureDailyAttendanceReminder();
  navigate("home");
  try {
    syncNativeBellSchedule();
  } catch (error) {
    console.error("Native bell schedule sync failed", error);
  }
}
function renderWelcomeIntro(onComplete = () => {}) {
  const root = el("auth-root");
  if (!root) return;
  if (window.__welcomeIntroTimer) clearTimeout(window.__welcomeIntroTimer);
  if (window.__welcomeFocusTimer) clearTimeout(window.__welcomeFocusTimer);
  let completed = false;
  const cancel = () => {
    if (completed) return;
    completed = true;
    clearTimeout(window.__welcomeIntroTimer);
    clearTimeout(window.__welcomeFocusTimer);
    (window.__welcomeCaptionTimers || []).forEach(clearTimeout);
    window.__welcomeCaptionTimers = [];
    window.__welcomeIntroCancel = null;
  };
  const finish = () => {
    if (completed) return;
    cancel();
    onComplete();
  };
  window.__welcomeIntroCancel = cancel;
  root.innerHTML = `
    <section class="welcome-screen" aria-label="الشاشة الترحيبية">
      <button type="button" id="welcome-skip" class="welcome-skip">تخطي المشهد <span aria-hidden="true">←</span></button>
      <header class="welcome-heading">
        <span class="welcome-kicker">مدرسة القادسية الابتدائية للبنين</span>
        <h1>أهلاً بك في مساعد المعلم</h1>
        <p>مساحة منظمة تساعدك على متابعة التعليم وإنجاز مهامك اليومية</p>
      </header>
      <div class="welcome-stage">
        <div class="welcome-window"></div><div class="welcome-clock">◷</div>
        <div class="welcome-board">
          <div class="welcome-board-content">
            <small>بوابتك التعليمية</small><strong>مساعد المعلم</strong>
            <span class="welcome-board-rule"></span><b>تسجيل الدخول</b>
            <div class="welcome-board-fields"><span>البريد الإلكتروني</span><span>الرمز السري</span></div>
            <div class="welcome-board-options"><span>G&nbsp; Google</span><span>✉ البريد الإلكتروني</span></div>
            <em>إنشاء حساب جديد  •  نسيت كلمة المرور؟</em>
          </div>
        </div>
        <div class="welcome-desk"><span></span><i></i></div>
        <div class="welcome-bag"><span></span><i></i></div>
        <div class="welcome-teacher" aria-hidden="true">
          <span class="teacher-head"><i></i></span><span class="teacher-neck"></span>
          <span class="teacher-body"></span><span class="teacher-arm"></span><span class="teacher-pointer"></span>
          <span class="teacher-leg teacher-leg-one"></span><span class="teacher-leg teacher-leg-two"></span>
        </div>
        <div class="welcome-floor"></div>
      </div>
      <div class="welcome-caption"><span class="welcome-caption-dot"></span><span id="welcome-caption-text">يدخل المعلم إلى صفه حاملاً حقيبته...</span></div>
      <div class="welcome-progress"><span></span></div>
      <footer class="welcome-credit">إعداد وتصميم الأستاذ أكرم حاتم الغزالي</footer>
    </section>`;
  root.querySelector("#welcome-skip")?.addEventListener("click", finish);
  const captions = [
    "يدخل المعلم إلى صفه حاملاً حقيبته...",
    "يضع حقيبته على الطاولة استعداداً للدرس...",
    "يتجه إلى السبورة ويشير إلى بداية الرحلة التعليمية...",
    "تقترب الصورة من السبورة لعرض بوابة الدخول..."
  ];
  const caption = root.querySelector("#welcome-caption-text");
  window.__welcomeCaptionTimers = [0, 1700, 3300, 4550].map((delay, index) =>
    setTimeout(() => { if (!completed && caption) caption.textContent = captions[index]; }, delay)
  );
  window.__welcomeFocusTimer = setTimeout(() => root.querySelector(".welcome-stage")?.classList.add("is-focus"), 3900);
  window.__welcomeIntroTimer = setTimeout(finish, 6500);
}

function renderAuthScreen(mode = "home", message = "", success = false, emailToConfirm = "") {
  window.__welcomeIntroCancel?.();
  const root = el("auth-root");
  if (!root) return;
  el("app").classList.add("hidden");
  const quotes = ["نحو تعليم أذكى وأيسر","لأن لكل معلم رسالة، ولكل تلميذ مستقبل","بالأهداف الواضحة والتنظيم نرتقي","خطوة اليوم... إنجاز الغد","وقت أقل في التنظيم، ووقت أكثر للتعليم","كل تلميذ يستحق اهتماماً وتميزاً","تنظيم دقيق... وعطاء مستمر","رسالتك التعليمية تستحق الأفضل","لأن نجاح التلميذ يبدأ باهتمام المعلم","التعليم رسالة، والإبداع طريقها"];
  if (window.__authQuoteTimer) clearInterval(window.__authQuoteTimer);
  const signup = mode === "signup", login = mode === "login", reset = mode === "reset", recovery = mode === "recovery", loading = mode === "loading", form = signup || login || reset || recovery;
  root.innerHTML = `
    <div class="auth-layout">
      <header class="auth-brand"><div class="auth-brand-mark">📘</div><h1>مساعد المعلم</h1><p>مدرسة القادسية الابتدائية للبنين</p><div id="auth-quote" class="auth-quote">${quotes[0]}</div></header>
      <section class="auth-card">
        <h2>${loading ? "جارٍ تجهيز بيانات المدرسة" : signup ? "إنشاء حساب جديد" : login ? "تسجيل الدخول إلى حسابك" : reset ? "استعادة كلمة المرور" : recovery ? "تعيين كلمة مرور جديدة" : "حسابك التعليمي"}</h2>
        <p class="auth-subtitle">${loading ? "نستعيد بيانات حسابك ونتحقق من آخر مزامنة قبل فتح الصفحة الرئيسية." : signup ? "أنشئ حساباً سحابياً لحماية بيانات المدرسة ومزامنتها بين أجهزتك." : login ? "أدخل بريدك الإلكتروني والرمز السري للمتابعة." : reset ? "أدخل بريدك الإلكتروني لنرسل رابط استعادة آمن." : recovery ? "أدخل الرمز السري الجديد ثم أكّده." : "سجّل الدخول للوصول إلى بيانات المدرسة المحفوظة ومزامنتها بأمان."}</p>
        <button id="auth-google" type="button" class="auth-google"><span class="auth-google-mark">G</span><span>المتابعة بواسطة Google</span></button>
        ${window.Android?.getLastCrashDiagnostic ? '<button id="auth-diagnostics" type="button" class="auth-diagnostics">عرض تشخيص التوقف السابق</button>' : ""}
        ${form ? `
          ${signup || login ? '<div class="auth-divider">أو باستخدام البريد الإلكتروني</div>' : ""}
          <form id="auth-form" class="auth-form">
            ${signup ? `
              <label class="auth-field">الاسم الأول<input name="firstName" autocomplete="given-name" required maxlength="60" placeholder="الاسم الأول"></label>
              <label class="auth-field">الاسم الثاني<input name="secondName" autocomplete="family-name" required maxlength="60" placeholder="الاسم الثاني"></label>
              <label class="auth-field">البريد الإلكتروني<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="name@example.com" dir="ltr"></label>
              <label class="auth-field">العمر<input name="age" type="number" inputmode="numeric" min="1" required placeholder="العمر"></label>
            ` : ""}
            ${reset ? '<label class="auth-field">البريد الإلكتروني<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="name@example.com" dir="ltr"></label>' : ""}
            ${login ? '<label class="auth-field">البريد الإلكتروني<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="name@example.com" dir="ltr"></label><label class="auth-field">الرمز السري<input name="password" type="password" autocomplete="current-password" required minlength="6" maxlength="128" placeholder="الرمز السري" dir="ltr"></label>' : ""}
            ${signup || recovery ? '<label class="auth-field">الرمز السري<input name="password" type="password" autocomplete="new-password" required minlength="6" maxlength="128" placeholder="ستة أحرف على الأقل" dir="ltr"></label><label class="auth-field">تأكيد الرمز السري<input name="passwordConfirm" type="password" autocomplete="new-password" required minlength="6" maxlength="128" placeholder="أعد إدخال الرمز السري" dir="ltr"></label>' : ""}
            <button class="auth-submit" type="submit">${signup ? "إنشاء الحساب" : login ? "تسجيل الدخول" : reset ? "إرسال رابط الاستعادة" : "حفظ الرمز السري الجديد"}</button>
          </form>
          ${login ? '<button id="auth-forgot" type="button" class="auth-switch">نسيت كلمة المرور؟</button>' : ""}
          ${login && emailToConfirm ? '<button id="auth-resend" type="button" class="auth-switch">إعادة إرسال رسالة تفعيل البريد</button>' : ""}
          ${reset || recovery ? '<button id="auth-back" type="button" class="auth-switch">العودة إلى تسجيل الدخول</button>' : '<button id="auth-switch" type="button" class="auth-switch">' + (signup ? "دخول بالبريد الإلكتروني" : "إنشاء حساب جديد") + '</button>'}
        ` : `
          <div class="auth-divider">أو</div><button id="auth-create" type="button" class="auth-submit">إنشاء حساب جديد</button><button id="auth-existing" type="button" class="auth-switch">لدي حساب بالفعل — تسجيل الدخول</button>
        `}
        <p id="auth-message" class="auth-message ${success ? "success" : ""}" role="status" aria-live="polite">${escapeHTML(message)}</p>
      </section>
      <footer class="auth-foot">إعداد وتصميم الأستاذ أكرم حاتم الغزالي<br>نحو تعليم أذكى وأيسر</footer>
    </div>`;
  if (reset || recovery) root.querySelector("#auth-google")?.remove();
  if (loading) {
    ["#auth-google","#auth-create","#auth-existing","#auth-form","#auth-switch","#auth-forgot","#auth-back"].forEach(selector => root.querySelector(selector)?.remove());
    const messageNode = el("auth-message");
    if (messageNode) { messageNode.textContent = message || "جارٍ استعادة بيانات حسابك..."; messageNode.classList.remove("success", "error"); }
  }
  let quoteIndex = 0;
  window.__authQuoteTimer = setInterval(() => { const q = el("auth-quote"); if (!q) return; quoteIndex = (quoteIndex + 1) % quotes.length; q.textContent = quotes[quoteIndex]; }, 4000);
  const setMessage = (text, ok = false) => { const node = el("auth-message"); if (node) { node.textContent = text; node.classList.toggle("success", !!ok); } };
  const busy = (value, text = "") => { root.querySelectorAll("button").forEach(button => button.disabled = value); if (text) setMessage(text); };
  root.querySelector("#auth-google")?.addEventListener("click", async () => {
    const progressHandler = event => {
      const message = event.detail?.message;
      if (message) setMessage(message);
    };
    window.addEventListener("moalem-google-auth-progress", progressHandler);
    try {
      busy(true, "جارٍ تجهيز اختيار حساب Google...");
      // Let WebView paint the progress state before entering the native account picker.
      await new Promise(resolve => {
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve());
        else setTimeout(resolve, 0);
      });
      await window.MoalemCloud.signInWithGoogle();
    } catch (error) {
      busy(false);
      setMessage(error.message || "تعذر بدء تسجيل الدخول بواسطة Google.");
    } finally {
      window.removeEventListener("moalem-google-auth-progress", progressHandler);
    }
  });
  root.querySelector("#auth-diagnostics")?.addEventListener("click", () => {
    let diagnostic = "";
    let googleDiagnostic = "";
    try { diagnostic = window.Android.getLastCrashDiagnostic() || ""; }
    catch (error) { diagnostic = "تعذر قراءة تشخيص التوقف: " + (error.message || String(error)); }
    try { googleDiagnostic = window.Android.getGoogleAuthDiagnostic?.() || ""; }
    catch (error) { googleDiagnostic = "تعذر قراءة تشخيص Google: " + (error.message || String(error)); }
    const combined = [diagnostic ? "=== تشخيص توقف التطبيق ===\n" + diagnostic : "", googleDiagnostic ? "=== سجل تسجيل Google ===\n" + googleDiagnostic : ""].filter(Boolean).join("\n\n");
    openModal("تشخيص التطبيق وتسجيل Google", `<p class="hint">يعرض السجل مراحل اختيار الحساب واستلام الرمز والاتصال بـ Supabase. اضغط داخل النص لتحديده ونسخه وإرساله.</p><textarea readonly style="width:100%;min-height:300px;direction:ltr;white-space:pre-wrap;font-family:monospace">${escapeHTML(combined || "لا يوجد سجل محفوظ حتى الآن. اضغط تسجيل Google ثم افتح التشخيص بعد ظهور الخطأ.")}</textarea>`, root => {
      const field = root.querySelector("textarea");
      field?.addEventListener("click", () => field.select());
    });
  });
  root.querySelector("#auth-create")?.addEventListener("click", () => renderAuthScreen("signup"));
  root.querySelector("#auth-existing")?.addEventListener("click", () => renderAuthScreen("login"));
  root.querySelector("#auth-switch")?.addEventListener("click", () => renderAuthScreen(signup ? "login" : "signup"));
  root.querySelector("#auth-forgot")?.addEventListener("click", () => renderAuthScreen("reset"));
  root.querySelector("#auth-back")?.addEventListener("click", () => renderAuthScreen("login"));
  root.querySelector("#auth-resend")?.addEventListener("click", async () => {
    const button = root.querySelector("#auth-resend");
    if (!button || !emailToConfirm || !window.MoalemCloud?.resendSignupConfirmation) return;
    button.disabled = true;
    try {
      await window.MoalemCloud.resendSignupConfirmation(emailToConfirm);
      setMessage("قبلت خدمة المصادقة طلب إعادة الإرسال. افحص الوارد والرسائل غير المرغوب فيها؛ لا يمكن ضمان التسليم قبل ضبط SMTP.", true);
    } catch (error) {
      setMessage(window.MoalemCloud.authErrorMessage?.(error, "تعذر إعادة إرسال رسالة التفعيل.") || error.message || "تعذر إعادة إرسال رسالة التفعيل.");
    } finally { if (button.isConnected) button.disabled = false; }
  });
  root.querySelector("#auth-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const values = { firstName:String(fd.get("firstName")||"").trim(), secondName:String(fd.get("secondName")||"").trim(), age:String(fd.get("age")||"").trim(), email:String(fd.get("email")||"").trim(), password:String(fd.get("password")||""), passwordConfirm:String(fd.get("passwordConfirm")||"") };
    try {
      if ((signup || recovery) && values.password !== values.passwordConfirm) throw new Error("الرمزان السريان غير متطابقين.");
      busy(true, signup ? "جارٍ إنشاء الحساب..." : login ? "جارٍ التحقق من بيانات الحساب..." : reset ? "جارٍ إرسال رابط الاستعادة..." : "جارٍ تحديث الرمز السري...");
      if (signup) {
        const result = await window.MoalemCloud.signUp(values);
        if (!result.session?.user) renderAuthScreen("login", "تم إنشاء سجل الحساب، لكن يلزم تأكيد البريد قبل الدخول. إذا لم تصلك الرسالة فاستخدم إعادة الإرسال أدناه.", true, values.email);
      } else if (login) { await window.MoalemCloud.signInWithPassword(values); }
      else if (reset) { await window.MoalemCloud.sendPasswordReset(values.email); renderAuthScreen("login", "إذا كان البريد مسجلاً، فستصلك رسالة تتضمن رابط استعادة كلمة المرور.", true); }
      else if (recovery) { await window.MoalemCloud.updatePassword(values.password); await window.MoalemCloud.signOut(); renderAuthScreen("login", "تم تحديث الرمز السري. يمكنك تسجيل الدخول الآن.", true); }
    } catch (error) {
      const authMessage = window.MoalemCloud.authErrorMessage?.(error, "تعذر إكمال العملية.") || error.message || "تعذر إكمال العملية.";
      if (login && String(error?.code || "").toLowerCase() === "email_not_confirmed") renderAuthScreen("login", authMessage, false, values.email);
      else { busy(false); setMessage(authMessage); }
    }
  });
}
function enterAccount(user) {
  if (!user?.id) return Promise.reject(new Error("تعذر تحديد حساب المستخدم."));
  const userId = String(user.id);
  if (activeAccountId === userId && appStarted) {
    window.MoalemCloud.syncNow();
    return Promise.resolve();
  }
  if (activeAccountId === userId && accountEntryPromise) return accountEntryPromise;
  activateAccount(user);

  // A returning account with a valid local snapshot should not wait for the
  // network round-trip before seeing its classroom data. Cloud reconciliation
  // continues in the background and remains guarded by the active user ID.
  if (accountHadLocalData) {
    startApp();
    const promise = Promise.resolve().then(() => window.MoalemCloud.syncNow());
    accountEntryPromise = promise;
    return promise.finally(() => {
      if (accountEntryPromise === promise) accountEntryPromise = null;
    });
  }

  // A fresh installation must wait for the first cloud read so remote data is
  // restored before the empty local state can be shown or initialized.
  renderAuthScreen("loading", "تم التحقق من الحساب. جارٍ استعادة بيانات المدرسة...");
  const promise = window.MoalemCloud.syncNow().then(status => {
    if (activeAccountId !== userId) return;
    const stateLabel = String(status?.state || "");
    const restored = /^(تمت المزامنة|تمت مزامنة البيانات|تمت مزامنة البيانات والملفات|تمت مزامنة البيانات — تعذرت مزامنة ملفات PDF|تمت مزامنة بيانات المدرسة — جارٍ نقل ملفات PDF|تغييرات أحدث بانتظار المزامنة|يوجد تعارض يحتاج مراجعة)$/.test(stateLabel);
    if (restored) {
      startApp();
      return;
    }
    const detail = status?.lastError
      ? "تعذر استعادة بيانات الحساب: " + status.lastError
      : (stateLabel === "محفوظ محلياً — بانتظار الإنترنت"
        ? "اتصل بالإنترنت لإكمال استعادة بيانات هذا الحساب. لم نفتح سجلاً فارغاً."
        : "لم تكتمل استعادة بيانات الحساب. بقيت البيانات المحلية كما هي؛ أعد المحاولة عند استقرار الاتصال.");
    renderAuthScreen("home", detail);
  });
  accountEntryPromise = promise;
  return promise.finally(() => {
    if (accountEntryPromise === promise) accountEntryPromise = null;
  });
}

function initializeAuthGate() {
  let introFinished = false;
  let sessionResolved = false;
  let initialSession = null;
  let initializationError = "";
  window.addEventListener("moalem-sync-status", event => {
    if (appStarted) return;
    const messageNode = el("auth-message");
    const status = event.detail || {};
    if (!messageNode || !status.state) return;
    messageNode.textContent = status.state === "جارٍ مزامنة البيانات"
      ? "تم التحقق من الحساب. جارٍ استعادة بيانات المدرسة..."
      : status.state;
    if (status.lastError) messageNode.textContent += " — " + status.lastError;
  });
  renderWelcomeIntro(() => {
    introFinished = true;
    if (sessionResolved && !initialSession?.user) renderAuthScreen("home", initializationError);
  });
  window.addEventListener("moalem-password-recovery", () => renderAuthScreen("recovery"));
  window.addEventListener("moalem-auth-state", event => {
    let recoveryPending = false;
    try { recoveryPending = sessionStorage.getItem("moalem_password_recovery") === "1"; } catch (_) {}
    if (recoveryPending && event.detail?.event === "SIGNED_IN") { renderAuthScreen("recovery"); return; }
    const d = event.detail || {};
    if (d.session?.user && d.event === "SIGNED_IN") {
      enterAccount(d.session.user).catch(error => renderAuthScreen("home", error.message || "تعذر فتح الحساب."));
    } else if (d.event === "SIGNED_OUT") {
      resetSignedOutAccountContext();
      if (introFinished) renderAuthScreen("home");
    }
  });
  window.addEventListener("moalem-auth-error", event => {
    const message = event.detail?.message || "تعذر إكمال تسجيل الدخول.";
    // A canceled account switch must not hide an already authenticated session.
    if (appStarted && activeAccountId) return;
    if (introFinished) renderAuthScreen("home", message);
    else initializationError = message;
  });
  window.MoalemCloud?.consumeNativeCallback();
  window.MoalemCloud?.getSession().then(session => {
    sessionResolved = true;
    initialSession = session;
    if (session?.user) return enterAccount(session.user);
    if (introFinished) renderAuthScreen("home", initializationError);
  }).catch(error => {
    sessionResolved = true;
    initializationError = error.message || "تعذر التحقق من جلسة الحساب.";
    if (introFinished) renderAuthScreen("home", initializationError);
  });
}

window.MoalemApp = {
  getState: () => state,
  getCurriculumFile,
  putCurriculumFile,
  hasLocalData: () => accountHadLocalData,
  markCloudInitialized: () => { accountHadLocalData = hasMeaningfulLocalData(state); },
  replaceState: incoming => {
    const localTelegramToken = state.settings?.telegramBotToken || "";
    const next = { ...structuredClone(DEFAULT_STATE), ...(incoming || {}), settings:{...DEFAULT_STATE.settings,...(incoming?.settings||{})} };
    delete next.security;
    if (next.settings) { if (localTelegramToken) next.settings.telegramBotToken = localTelegramToken; delete next.settings.geminiApiKey; delete next.settings.backendPassword; delete next.settings.serviceRoleKey; }
    state = next;
    persist({ skipCloud:true });
    applySettings();
    navigate("home");
  }
};

function syncNativeBellSchedule() {
  if (!window.Android?.syncBellSchedule) return;
  if (!state.settings.bellsEnabled) { window.Android.syncBellSchedule("[]"); return; }
  const bells=[]; let id=1;
  const holidays=(state.calendar||[]).filter(x=>x.type==="عطلة").map(x=>x.date).join(",");
  for (let day=0;day<DAYS.length;day++) {
      const shift=schoolShiftForDay(day);
      for (const period of buildPeriodTimes(shift)) {
        const start=new Date(period.startMin*60000), end=new Date(period.endMin*60000);
        bells.push({id:id++,weekday:day+1,hour:start.getUTCHours(),minute:start.getUTCMinutes(),title:`بدء الحصة ${ordinal(period.number)}`,message:`الدوام ${shift} • ${period.start}`,skipDates:holidays});
        bells.push({id:id++,weekday:day+1,hour:end.getUTCHours(),minute:end.getUTCMinutes(),title:`انتهاء الحصة ${ordinal(period.number)}`,message:`الدوام ${shift} • ${period.end}`,skipDates:holidays});
      }
  }
  window.Android.syncBellSchedule(JSON.stringify(bells));
}

function ensureDailyAttendanceReminder() {
  const jsDay=new Date().getDay(); if(jsDay<0||jsDay>4)return;
  const date=todayISO();
  if((state.calendar||[]).some(x=>x.date===date&&x.type==="عطلة"))return;
  const incomplete=visibleClasses().filter(c=>{const pupils=state.students.filter(s=>s.classId===c.id);const rec=state.attendance[`${date}|${c.id}`]||{};return pupils.length&&pupils.some(s=>!rec[s.id]||rec[s.id].status==="غير مسجل");});
  if(!incomplete.length)return;
  const marker=`attendance:${date}`;
  if(!state.notifications.some(n=>n.marker===marker)){
    const previousState=state;
    try{
      state=structuredClone(previousState);
      state.notifications=Array.isArray(state.notifications)?state.notifications:[];
      state.notifications.unshift({id:uid("nt"),marker,at:new Date().toISOString(),title:"تسجيل الحضور اليومي",message:`توجد ${incomplete.length} صفوف لم يكتمل تسجيل حضورها اليوم.`,kind:"warning",read:false});
      state.notifications=state.notifications.slice(0,300);
      if(!persist())throw new Error("attendance-reminder-persistence-failed");
      refreshBadge();
    }catch(error){state=previousState;refreshBadge();console.warn("Daily attendance reminder was not saved.",error);}
  }
}

function bindGlobalEvents() {
  if (document.body.dataset.bound) return;
  document.body.dataset.bound = "1";
  window.addEventListener("focus",ensureAutomaticSafetySnapshot);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")ensureAutomaticSafetySnapshot();});
  if(!window.__automaticSafetySnapshotTimer)window.__automaticSafetySnapshotTimer=setInterval(ensureAutomaticSafetySnapshot,60*60*1000);
  document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.route)));
  el("settings-button").addEventListener("click", openSettings);
  el("alerts-button").addEventListener("click", openAlerts);
  document.addEventListener("click", event => {
    const target = event.target.closest("[data-go]");
    if (target) {
      const context = {};
      if (target.dataset.subject) context.subject = target.dataset.subject;
      if (target.dataset.grade) context.classId = visibleClasses().find(c=>c.grade===target.dataset.grade)?.id || "";
      navigate(target.dataset.go, context);
    }
  });
}

function navigate(route, context = {}) {
  const classScopedRoutes=["attendance","dailyCheckin","studentProfile","grades","homework","behavior","gradebook","importStudents","schedule"];
  if(context.classId&&classScopedRoutes.includes(route)&&!isClassVisible(byId(state.classes,context.classId))){route="classes";context={};}
  if(route==="gradeMaterials"&&context.gradeLevel&&!visibleClasses().some(cls=>GRADES.indexOf(cls.grade)+1===Number(context.gradeLevel))){route="materials";context={};}
  if (currentRoute === "pdfReader" && (route !== "pdfReader" || context.documentId !== pdfReaderSession.documentId)) closePdfReaderSession();
  currentRoute = route;
  routeContext = context;
  const rootRoute = ["studentRecordsManagement","attendance","dailyCheckin","studentProfile","grades","homework","behavior","importStudents"].includes(route) ? "classes" : ["schedule","todaySchedule","teacherSchedules","scheduleSettings","scheduleGenerator","releases","monitors","calendar","substitutions"].includes(route) ? "timetable" : ["subjectsPeriods","subjectsManagement","subjectDetails","curriculumDocuments","curriculumArchive","curriculumProgress","pdfReader","gradeMaterials","aiPlanner","smartTools","plans"].includes(route) ? "materials" : ["reports","operations","announcements","schoolYear","dataSafety"].includes(route) ? "" : route;
  document.querySelectorAll(".nav-item").forEach(btn => btn.classList.toggle("active", btn.dataset.route === rootRoute));
  const renders = {home:renderHome, subjectsManagement:renderSubjectManagement, subjectDetails:renderSubjectDetails, materials:renderMaterials, curriculumDocuments:renderCurriculumDocuments, curriculumArchive:renderCurriculumArchive, curriculumProgress:renderCurriculumProgress, pdfReader:renderPdfReader, gradeMaterials:renderGradeMaterials, aiPlanner:renderAIPlanner, smartTools:renderSmartTools, timetable:renderTimetable, todaySchedule:renderTodaySchedule, teacherSchedules:renderTeacherSchedules, scheduleSettings:renderScheduleSettings, subjectsPeriods:renderSubjectsPeriods, scheduleGenerator:renderScheduleGenerator, schedule:renderWeeklySchedule, studentRecordsManagement:renderStudentRecordsManagement, classes:renderClasses, attendance:renderAttendance, dailyCheckin:renderDailyCheckin, studentProfile:renderStudentProfile, importStudents:renderImportStudents, grades:renderGrades, gradebook:renderGradebook, homework:renderHomework, behavior:renderBehavior, plans:renderPlans, releases:renderReleases, monitors:renderMonitors, calendar:renderCalendar, substitutions:renderSubstitutions, schoolYear:renderSchoolYear, dataSafety:renderDataSafety, reports:renderReports, operations:renderOperations, announcements:renderAnnouncements, more:renderMore};
  (renders[route] || renderHome)();
  el("main-content").focus({preventScroll:true});
  window.scrollTo({top:0, behavior:"smooth"});
}

window.openCurriculumDocumentAtPage = (documentId, pageNumber) => {
  const page = Number(pageNumber);
  if (!documentId || !Number.isInteger(page) || page < 1) return false;
  navigate("pdfReader", {documentId, pageNumber:page});
  return true;
};
window.openArabicLetterBookPage = pageNumber => {
  const book = (state.curriculumDocuments || []).find(item => item.subjectEnum === "ARABIC_READING_GRADE_1" && Number(item.gradeLevel) === 1 && item.role === "TEXTBOOK");
  if (!book) return false;
  return window.openCurriculumDocumentAtPage(book.id, pageNumber);
};

function refreshBadge() {
  if (!el("alerts-badge")) return;
  const count = state.notifications.filter(n => !n.read).length;
  el("alerts-badge").textContent = String(count);
  el("alerts-badge").classList.toggle("hidden", !count);
}

function classLabel(c) {
  if(!c)return "غير محدد";
  const section=String(c.section||"").trim();
  return `الصف ${c.grade}${section?` — الشعبة ${section}`:""}`;
}

const MAX_CLASS_SUBJECTS = 30;

function teacherForLegacySubject(classId, subject) {
  const counts = new Map();
  for (const [key,item] of Object.entries(state.schedule || {})) {
    if (key.split("|")[1] !== classId || item.subject !== subject || !item.teacherId) continue;
    counts.set(item.teacherId, (counts.get(item.teacherId) || 0) + 1);
  }
  return [...counts].sort((a,b)=>b[1]-a[1])[0]?.[0] || "";
}

function classSubjectAssignments(cls) {
  if (!cls) return [];
  const rows = Array.isArray(cls.subjectAssignments) ? cls.subjectAssignments : [];
  if (rows.length) return rows.slice(0, MAX_CLASS_SUBJECTS).map(row=>({...row,subjectId:row.subjectId||subjectIdForName(row.subject)}));
  return Object.entries(cls.subjectQuotas || {}).slice(0, MAX_CLASS_SUBJECTS).map(([subject,weeklyCount])=>({
    id:uid("subject"),
    subjectId:subjectIdForName(subject),
    subject,
    teacherId:teacherForLegacySubject(cls.id,subject),
    weeklyCount:Number(weeklyCount)||0
  }));
}

function activeClassSubjectAssignments(cls) {
  const gradeNumber=GRADES.indexOf(cls?.grade)+1;
  return classSubjectAssignments(cls).filter(row=>{
    const subject=subjectById(row.subjectId)||subjectByName(row.subject);
    return !subject||(subject.active!==false&&(!Array.isArray(subject.gradeIds)||!subject.gradeIds.length||subject.gradeIds.includes(gradeNumber)));
  });
}
function isScheduleSubjectVisible(item,cls) {
  if(!item)return false;
  const subject=subjectById(item.subjectId)||subjectByName(item.subject);
  const gradeNumber=GRADES.indexOf(cls?.grade)+1;
  return !subject||(subject.active!==false&&(!gradeNumber||!Array.isArray(subject.gradeIds)||!subject.gradeIds.length||subject.gradeIds.includes(gradeNumber)));
}
function classSubjectOptions(cls) {
  const configured=classSubjectAssignments(cls).filter(row=>{const subject=subjectById(row.subjectId)||subjectByName(row.subject);return subject?subject.active!==false&&(subject.gradeIds||[]).includes(GRADES.indexOf(cls?.grade)+1):Number(row.weeklyCount)>0||!!row.teacherId;}).filter(row=>Number(row.weeklyCount)>0||row.teacherId).map(row=>row.subject).filter(Boolean);
  const active=activeSubjectsForGrade(GRADES.indexOf(cls?.grade)+1).map(item=>item.name);
  return [...new Set([...active,...configured])];
}

function allSubjectOptions() {
  const configured=(state.classes||[]).flatMap(cls=>classSubjectAssignments(cls).filter(row=>{const subject=subjectById(row.subjectId)||subjectByName(row.subject);return subject?subject.active!==false:Number(row.weeklyCount)>0||!!row.teacherId;}).filter(row=>Number(row.weeklyCount)>0||row.teacherId).map(row=>row.subject)).filter(Boolean);
  return [...new Set([...(state.subjects||[]).filter(item=>item.active!==false).map(item=>item.name),...configured])];
}

function classWeeklyTarget(cls) {
  const capacity=Number(state.settings.periodsPerDay)*DAYS.length;
  const stored=Number(cls?.weeklyTarget);
  return stored>0&&stored<=capacity?stored:capacity;
}

function validateClassSubjectConfiguration(sourceRows, requestedTarget, capacity, teachers=state.teachers, gradeNumber=null) {
  const rawTarget=Number(requestedTarget);
  if(!Number.isFinite(rawTarget)||!Number.isInteger(rawTarget)||rawTarget<1)return {error:"عدد حصص الصف يجب أن يكون عدداً صحيحاً موجباً"};
  const target=rawTarget;
  if(target>capacity)return {error:`الحد الأعلى ${capacity} حصة وفق أيام وحصص الأسبوع`};
  const rows=sourceRows.map(row=>({
    id:row.id||uid("subject"),
    subjectId:row.subjectId||subjectIdForName(row.subject),
    subject:String(row.subject||"").replace(/\s+/g," ").trim(),
    teacherId:String(row.teacherId||""),
    weeklyCount:Number(row.weeklyCount)||0
  })).filter(row=>row.subject||row.weeklyCount||row.teacherId);
  if(rows.some(row=>!Number.isFinite(row.weeklyCount)||!Number.isInteger(row.weeklyCount)||row.weeklyCount<0))return {error:"عدد حصص كل مادة يجب أن يكون عدداً صحيحاً غير سالب"};

  if(!rows.length)return {error:"أضف مادة واحدة على الأقل"};
  if(rows.length>MAX_CLASS_SUBJECTS)return {error:`الحد الأعلى ${MAX_CLASS_SUBJECTS} مادة للصف`};
  if(rows.some(row=>!row.subject))return {error:"اكتب اسم المادة في جميع الخانات المستخدمة"};
  const unknownSubject=rows.find(row=>{const subject=subjectById(row.subjectId)||subjectByName(row.subject);return !subject||subject.active===false||(gradeNumber!==null&&!(subject.gradeIds||[]).includes(Number(gradeNumber)));});
  if(unknownSubject)return {error:`المادة «${unknownSubject.subject}» غير مسجلة أو متوقفة أو غير مرتبطة بهذا الصف. راجع قسم «المواد التي أدرسها».`};
  rows.forEach(row=>row.subjectId=subjectIdForName(row.subject));
  if(rows.some(row=>row.weeklyCount>15))return {error:"الحد الأعلى للمادة الواحدة 15 حصة"};
  const names=rows.map(row=>row.subject.toLocaleLowerCase("ar"));
  if(new Set(names).size!==names.length)return {error:"لا يمكن تكرار المادة نفسها مرتين"};
  const activeRows=rows.filter(row=>row.weeklyCount>0);
  const missingTeacher=activeRows.find(row=>!row.teacherId||!byId(teachers,row.teacherId));
  if(missingTeacher)return {error:`اختر معلماً لمادة ${missingTeacher.subject}`};
  const total=activeRows.reduce((sum,row)=>sum+row.weeklyCount,0);
  if(total!==target)return {error:`يجب أن يساوي مجموع الحصص ${target}؛ المجموع الحالي ${total}`};
  return {rows,activeRows,total,target};
}

function ensurePrimaryClasses() {
  ensureSubjectRegistry();
  const source=Array.isArray(state.classes)?state.classes:[];
  const normalized=[];
  const seenIds=new Set();
  let changed=false;

  // Preserve every existing class/section as an independent record.
  // Class IDs are foreign keys used by students, attendance, grades and schedules.
  for(const item of source){
    if(!item||typeof item!=="object"){changed=true;continue;}
    const cls={...item};
    if(!cls.id||seenIds.has(String(cls.id))){
      cls.id=uid("class");
      changed=true;
    }
    cls.id=String(cls.id);
    seenIds.add(cls.id);
    if(!GRADES.includes(cls.grade)){changed=true;continue;}
    if(cls.section===undefined||cls.section===null){cls.section="";changed=true;}
    if(!cls.shift){cls.shift="متناوب";changed=true;}

    const assignmentMap=new Map();
    for(const row of Array.isArray(cls.subjectAssignments)?cls.subjectAssignments:[]){
      const subject=String(row?.subject||"").trim();
      if(!subject||assignmentMap.has(subject))continue;
      assignmentMap.set(subject,{
        id:row.id||uid("subject"),
        subjectId:row.subjectId||subjectIdForName(subject),
        subject,
        teacherId:String(row.teacherId||""),
        weeklyCount:Math.max(0,Number(row.weeklyCount)||0)
      });
    }
    for(const [subject,count] of Object.entries(cls.subjectQuotas||{})){
      if(!assignmentMap.has(subject))assignmentMap.set(subject,{
        id:uid("subject"),subjectId:subjectIdForName(subject),subject,
        teacherId:teacherForLegacySubject(cls.id,subject),
        weeklyCount:Math.max(0,Number(count)||0)
      });
    }
    for(const subject of activeSubjectsForGrade(GRADES.indexOf(cls.grade)+1)){
      if(!assignmentMap.has(subject.name))assignmentMap.set(subject.name,{
        id:uid("subject"),subjectId:subject.id,subject:subject.name,teacherId:"",weeklyCount:0
      });
    }
    const nextAssignments=[...assignmentMap.values()].slice(0,MAX_CLASS_SUBJECTS);
    const nextQuotas=Object.fromEntries(nextAssignments.filter(row=>row.weeklyCount>0).map(row=>[row.subject,row.weeklyCount]));
    if(JSON.stringify(cls.subjectAssignments||[])!==JSON.stringify(nextAssignments)||
       JSON.stringify(cls.subjectQuotas||{})!==JSON.stringify(nextQuotas))changed=true;
    cls.subjectAssignments=nextAssignments;
    cls.subjectQuotas=nextQuotas;
    const target=classWeeklyTarget(cls);
    if(Number(cls.weeklyTarget)!==target){cls.weeklyTarget=target;changed=true;}
    if(!cls.primarySubject||subjectByName(cls.primarySubject)?.active===false){
      cls.primarySubject=defaultSubjectForGrade(cls.grade);changed=true;
    }
    normalized.push(cls);
  }

  // Add missing grade records, but never merge existing sections.
  for(const grade of GRADES){
    if(normalized.some(cls=>cls.grade===grade))continue;
    const cls={id:uid("class"),grade,section:"",shift:"متناوب",subjectQuotas:{},subjectAssignments:[],primarySubject:defaultSubjectForGrade(grade)};
    for(const subject of activeSubjectsForGrade(GRADES.indexOf(grade)+1)){
      cls.subjectAssignments.push({id:uid("subject"),subjectId:subject.id,subject:subject.name,teacherId:"",weeklyCount:0});
    }
    cls.weeklyTarget=classWeeklyTarget(cls);
    normalized.push(cls);
    changed=true;
  }

  if(JSON.stringify(source)!==JSON.stringify(normalized))changed=true;
  state.classes=normalized;
  if(changed)persist();
}

function shiftForSchedulePhase(dayIndex,reversed=false,school="primary") {
  const original = dayIndex <= 1 ? "صباحي" : "مسائي";
  const primary = reversed ? (original === "صباحي" ? "مسائي" : "صباحي") : original;
  return school === "secondary" ? (primary === "صباحي" ? "مسائي" : "صباحي") : primary;
}

function schoolShiftForDay(dayIndex, school="primary") {
  return shiftForSchedulePhase(dayIndex,!!state.settings.scheduleReversed,school);
}

function applySchedulePhase(nextReversed) {
  const next=!!nextReversed;if(next===!!state.settings.scheduleReversed)return false;
  state.settings.scheduleReversed=next;
  const remapped={};
  for(const [key,value] of Object.entries(state.schedule)){
    const parts=key.split("|");
    if(parts.length===5){parts[0]=schoolShiftForDay(Number(parts[2]));remapped[parts.join("|")]=value;}else remapped[key]=value;
  }
  state.schedule=remapped;
  return true;
}

function renderHeader(title, subtitle = "") {
  return `<h1 class="page-title">${escapeHTML(title)}</h1>${subtitle ? `<p class="page-subtitle">${escapeHTML(subtitle)}</p>` : ""}`;
}

function getCurrentPeriod() {
  const now = new Date();
  if((state.calendar||[]).some(x=>x.date===todayISO()&&x.type==="عطلة"))return null;
  const minutes = now.getHours()*60 + now.getMinutes();
  const dayIndex = DAYS.indexOf(new Intl.DateTimeFormat("ar-IQ", {weekday:"long"}).format(now));
  if (dayIndex < 0) return null;
  const shift=schoolShiftForDay(dayIndex),periods=buildPeriodTimes(shift);
  const match = periods.find(p => minutes >= p.startMin && minutes < p.endMin);
  if (match) return {...match, shift};
  return null;
}

function isClassVisible(cls) { return cls?.hidden !== true; }
function visibleClasses() { return state.classes.filter(isClassVisible); }
function hiddenClasses() { return state.classes.filter(cls => !isClassVisible(cls)); }
function setClassVisibility(classId, visible) {
  const cls=byId(state.classes,classId);if(!cls)return false;
  const label=cls.name||cls.grade||classId;
  return commitAuditedMutation(()=>{const target=byId(state.classes,classId);if(!target)return false;target.hidden=!visible;return true;},visible?"إظهار صف":"إخفاء صف",label);
}

function defaultSubjectForGrade(grade) {
  const gradeNumber=GRADES.indexOf(grade)+1,preferred=DEFAULT_SUBJECT_DEFINITIONS.find(item=>item.gradeIds.includes(gradeNumber)),preferredSubject=preferred?subjectById(preferred.id):null;
  if(preferredSubject?.active!==false&&(preferredSubject?.gradeIds||[]).includes(gradeNumber))return preferredSubject.name;
  return activeSubjectsForGrade(gradeNumber)[0]?.name||"";
}

function defaultSubjectForClass(classId) {
  const cls=byId(state.classes,classId),primary=subjectByName(cls?.primarySubject);
  if(primary?.active!==false&&primary)return primary.name;
  return defaultSubjectForGrade(cls?.grade);
}

function curriculumSubjectMeta(subjectEnum) {
  return subjectMetaFromKey(subjectEnum)||{key:subjectEnum,subject:subjectEnum,subjectId:"",grade:0,gradeName:"غير محدد",icon:"📄"};
}

function backendIsConnected() {
  return Boolean(state.settings.backendUrl&&backendSession?.token&&Date.parse(backendSession.expiresAt||0)>Date.now());
}

function normalizedBackendUrl(value=state.settings.backendUrl) {
  return String(value||"").trim().replace(/\/+$/,"");
}

async function backendRequest(path,options={}) {
  const base=normalizedBackendUrl();
  if(!base)throw new Error("أدخل رابط خادم الذكاء الاصطناعي أولاً");
  const headers=new Headers(options.headers||{});
  if(backendSession?.token)headers.set("Authorization",`Bearer ${backendSession.token}`);
  let body=options.body;
  if(body&&!(body instanceof FormData)&&typeof body!=="string"){
    headers.set("Content-Type","application/json");body=JSON.stringify(body);
  }
  const response=await fetch(`${base}${path}`,{...options,headers,body});
  const text=await response.text();
  let data=null;try{data=text?JSON.parse(text):null;}catch{data={message:text};}
  if(!response.ok){
    if(response.status===401){backendSession=null;sessionStorage.removeItem("moalem_backend_session");}
    throw new Error(data?.message||`تعذر الاتصال بالخادم (${response.status})`);
  }
  return data;
}

function saveBackendSession(value) {
  backendSession=value;
  if(value)sessionStorage.setItem("moalem_backend_session",JSON.stringify(value));else sessionStorage.removeItem("moalem_backend_session");
}

function openBackendConnection() {
  openModal("ربط محرك الذكاء الاصطناعي",`<form id="backend-connect-form">
    <div class="notice">يُحفظ رابط الخادم في التطبيق، أما كلمة المرور فلا تُحفظ. يجب نشر مجلد الخادم وتأمينه باتصال HTTPS.</div>
    <div class="field"><label>رابط الخادم الآمن</label><input name="url" type="url" required value="${escapeHTML(state.settings.backendUrl||"")}" placeholder="https://school-api.example.com"></div>
    <div class="grid two"><div class="field"><label>اسم المستخدم</label><input name="username" required value="" autocomplete="username"></div><div class="field"><label>كلمة المرور</label><input name="password" type="password" required autocomplete="current-password"></div></div>
    <div class="form-actions"><button class="btn primary" type="submit">🔐 فحص الاتصال وتسجيل الدخول</button>${backendIsConnected()?'<button id="disconnect-backend" class="btn danger" type="button">قطع الاتصال</button>':""}</div>
  </form>`,root=>{
    root.querySelector("#backend-connect-form").onsubmit=async event=>{
      event.preventDefault();const button=event.submitter,fd=new FormData(event.currentTarget),url=normalizedBackendUrl(fd.get("url"));
      button.disabled=true;button.textContent="جارٍ الاتصال...";
      try{
        const health=await fetch(`${url}/healthz`);if(!health.ok)throw new Error("فشل فحص الخادم");
        const response=await fetch(`${url}/api/v1/auth/login`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:String(fd.get("username")||""),password:String(fd.get("password")||"")})});
        const result=await response.json().catch(()=>null);if(!response.ok)throw new Error(result?.message||"تعذر تسجيل الدخول");
        state.settings.backendUrl=url;saveBackendSession({token:result.token,expiresAt:result.expires_at,user:result.user});
        logOperation("ربط محرك الذكاء الاصطناعي",url);closeModal();toast("تم ربط الخادم بنجاح");navigate(currentRoute,routeContext);
      }catch(error){toast(error.message);button.disabled=false;button.textContent="🔐 فحص الاتصال وتسجيل الدخول";}
    };
    root.querySelector("#disconnect-backend")?.addEventListener("click",()=>{saveBackendSession(null);closeModal();toast("تم قطع اتصال الخادم");navigate(currentRoute,routeContext);});
  });
}

function readGeminiKey() {
  if(geminiSessionKey)return geminiSessionKey;
  try{
    const nativeKey=window.Android?.readSecret?.("gemini_api_key")||"";
    if(nativeKey){geminiSessionKey=String(nativeKey);return geminiSessionKey;}
  }catch{/* المتصفح لا يملك مخزن أسرار Android */}
  return "";
}

function saveGeminiKey(value,remember=true) {
  geminiSessionKey=String(value||"").trim();
  sessionStorage.setItem("moalem_gemini_key",geminiSessionKey);
  if(window.Android?.saveSecret){
    try{if(remember)window.Android.saveSecret("gemini_api_key",geminiSessionKey);else window.Android.removeSecret("gemini_api_key");}catch{/* يبقى المفتاح للجلسة الحالية */}
  }
}

function clearGeminiKey() {
  geminiSessionKey="";sessionStorage.removeItem("moalem_gemini_key");
  try{window.Android?.removeSecret?.("gemini_api_key");}catch{/* لا يوجد جسر Android */}
}

function geminiIsReady() {return Boolean(readGeminiKey());}

function openAIProviderSettings() {
  const ready=geminiIsReady(),model=state.settings.geminiModel||GEMINI_MODELS[0].key;
  openModal("إعداد المساعد الذكي",`<form id="ai-provider-form">
    <div class="ai-mode-choice"><label><input type="radio" name="aiMode" value="offline" ${state.settings.aiMode!=="gemini"?"checked":""}><span><strong>⚡ المساعد المحلي المجاني</strong><small>يعمل فوراً دون إنترنت أو خادم، ويولّد خططاً وقوالب تربوية من عنوان الدرس ونص الصفحة.</small></span></label><label><input type="radio" name="aiMode" value="gemini" ${state.settings.aiMode==="gemini"?"checked":""}><span><strong>✨ Gemini المجاني</strong><small>تحليل أعمق للنص والصور وصفحات الكتب، ويحتاج مفتاحاً مجانياً من Google AI Studio.</small></span></label></div>
    <section id="gemini-settings" class="${state.settings.aiMode==="gemini"?"":"hidden"}">
      <div class="notice"><strong>لا يوجد خادم مطلوب.</strong> يُرسل الطلب مباشرة إلى Gemini. لا يُضمّن المفتاح في التطبيق أو GitHub، وعلى Android يُحفظ مشفراً في مخزن النظام إذا اخترت تذكره.</div>
      <div class="field"><label>نموذج Gemini</label><select name="geminiModel">${GEMINI_MODELS.map(item=>`<option value="${item.key}" ${item.key===model?"selected":""}>${item.name}</option>`).join("")}</select></div>
      <div class="field"><label>مفتاح Gemini API</label><input name="geminiKey" type="password" value="${ready?"••••••••••••":""}" autocomplete="off" placeholder="ألصق المفتاح من Google AI Studio"><span class="hint">احصل عليه مجاناً من aistudio.google.com ثم API Keys. لا تشاركه مع أي شخص.</span></div>
      <label class="check-line"><input name="rememberKey" type="checkbox" ${state.settings.geminiRememberKey!==false?"checked":""}> تذكّر المفتاح بأمان على هذا الهاتف</label>
      <div class="form-actions"><button id="open-ai-studio" class="btn secondary" type="button">فتح Google AI Studio</button><button id="test-gemini" class="btn secondary" type="button">فحص Gemini</button>${ready?'<button id="remove-gemini" class="btn danger" type="button">حذف المفتاح</button>':""}</div>
    </section>
    <button class="btn primary block" type="submit">حفظ إعداد المساعد</button>
  </form>`,root=>{
    const form=root.querySelector("#ai-provider-form"),settings=root.querySelector("#gemini-settings");
    form.querySelectorAll('[name="aiMode"]').forEach(input=>input.onchange=()=>settings.classList.toggle("hidden",form.querySelector('[name="aiMode"]:checked').value!=="gemini"));
    root.querySelector("#open-ai-studio").onclick=()=>openExternal("https://aistudio.google.com/api-keys");
    root.querySelector("#test-gemini").onclick=async event=>{const fd=new FormData(form),typed=String(fd.get("geminiKey")||"").trim(),key=typed&&!typed.startsWith("••")?typed:readGeminiKey();if(!key){toast("ألصق مفتاح Gemini أولاً");return;}event.target.disabled=true;event.target.textContent="جارٍ الفحص...";try{await requestGeminiJSON({prompt:'أعد كائن JSON فقط بالشكل {"ok":true,"message":"جاهز"}',apiKey:key,model:String(fd.get("geminiModel"))});toast("اتصال Gemini يعمل بنجاح");event.target.textContent="✓ Gemini جاهز";}catch(error){toast(error.message);event.target.disabled=false;event.target.textContent="فحص Gemini";}};
    root.querySelector("#remove-gemini")?.addEventListener("click",()=>{if(!commitAuditedMutation(()=>{state.settings.aiMode="offline";return true;},"حذف مفتاح Gemini","العودة إلى المساعد المحلي")){toast("تعذر حفظ تغيير إعداد المساعد؛ لم يُحذف المفتاح");return;}clearGeminiKey();closeModal();toast("حُذف مفتاح Gemini وبقي المساعد المحلي فعالاً");navigate(currentRoute,routeContext);});
    form.onsubmit=event=>{event.preventDefault();const fd=new FormData(form),mode=String(fd.get("aiMode")),typed=String(fd.get("geminiKey")||"").trim(),remember=fd.get("rememberKey")==="on",candidateKey=typed&&!typed.startsWith("••")?typed:readGeminiKey();if(mode==="gemini"&&!candidateKey){toast("أدخل مفتاح Gemini أو اختر المساعد المحلي");return;}const chosenModel=String(fd.get("geminiModel")||model);if(!commitAuditedMutation(()=>{state.settings.aiMode=mode;state.settings.geminiModel=chosenModel;state.settings.geminiRememberKey=remember;return true;},"تغيير محرك المساعد الذكي",mode==="gemini"?chosenModel:"المساعد المحلي")){toast("تعذر حفظ إعداد المساعد؛ أُعيدت الإعدادات السابقة");return;}if(mode==="gemini"&&typed&&!typed.startsWith("••"))saveGeminiKey(typed,remember);closeModal();navigate(currentRoute,routeContext);};
  });
}

function decodeGeminiJson(text) {
  const cleaned=String(text||"").trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
  try{return JSON.parse(cleaned);}catch{
    const start=cleaned.indexOf("{"),end=cleaned.lastIndexOf("}");
    if(start>=0&&end>start)return JSON.parse(cleaned.slice(start,end+1));
    throw new Error("أعاد Gemini نتيجة غير مكتملة؛ حاول مرة أخرى");
  }
}

async function requestGeminiJSON({prompt,images=[],apiKey=readGeminiKey(),model=state.settings.geminiModel||GEMINI_MODELS[0].key}) {
  if(!apiKey)throw new Error("أضف مفتاح Gemini المجاني من إعداد المساعد الذكي");
  const parts=[{text:`${MASTER_AI_PROMPT}\n\n${prompt}\n\nأعد النتيجة بصيغة JSON صحيحة فقط دون Markdown.`}];
  for(const image of images){const match=String(image).match(/^data:([^;]+);base64,(.+)$/);if(match)parts.push({inlineData:{mimeType:match[1],data:match[2]}});}
  const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":apiKey},body:JSON.stringify({contents:[{role:"user",parts}],generationConfig:{temperature:.45,responseMimeType:"application/json",maxOutputTokens:8192}})});
  const data=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(data?.error?.message||`تعذر الاتصال بـ Gemini (${response.status})`);
  const text=(data?.candidates?.[0]?.content?.parts||[]).map(part=>part.text||"").join("");
  if(!text)throw new Error("لم يُرجع Gemini محتوى؛ قد تكون الحصة المجانية انتهت مؤقتاً");
  return decodeGeminiJson(text);
}

function openCurriculumDatabase() {
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error("تخزين الملفات غير مدعوم على هذا الجهاز"));return;}
    const request=indexedDB.open("moalem_curriculum_files",2);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains("pdfs"))request.result.createObjectStore("pdfs");if(!request.result.objectStoreNames.contains("pageText"))request.result.createObjectStore("pageText");};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error("تعذر فتح مخزن الكتب"));
  });
}

function curriculumStorageKey(id, ownerId = activeAccountId) {
  const owner = String(ownerId || "").trim();
  return owner ? owner + "|" + String(id) : String(id);
}

function canReadLegacyCurriculumFile(ownerId = activeAccountId) {
  return !!ownerId && localStorage.getItem(LEGACY_OWNER_KEY) === String(ownerId);
}

async function putCurriculumFile(id,file,ownerId=activeAccountId) {
  const db=await openCurriculumDatabase(),key=curriculumStorageKey(id,ownerId);
  return new Promise((resolve,reject)=>{const tx=db.transaction("pdfs","readwrite");tx.objectStore("pdfs").put(file,key);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};});
}

async function getCurriculumFile(id,ownerId=activeAccountId) {
  const db=await openCurriculumDatabase(),key=curriculumStorageKey(id,ownerId);
  const scoped=await new Promise((resolve,reject)=>{const tx=db.transaction("pdfs","readonly"),request=tx.objectStore("pdfs").get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close();});
  if(scoped||!canReadLegacyCurriculumFile(ownerId))return scoped;
  const legacyDb=await openCurriculumDatabase();
  const legacy=await new Promise((resolve,reject)=>{const tx=legacyDb.transaction("pdfs","readonly"),request=tx.objectStore("pdfs").get(String(id));request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>legacyDb.close();});
  if(legacy)await putCurriculumFile(id,legacy,ownerId);
  return legacy;
}

async function removeCurriculumFile(id,ownerId=activeAccountId) {
  const db=await openCurriculumDatabase();
  const storageIds=[curriculumStorageKey(id,ownerId)];
  if(canReadLegacyCurriculumFile(ownerId))storageIds.push(String(id));
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(["pdfs","pageText"],"readwrite");
    const pageText=tx.objectStore("pageText");
    storageIds.forEach(storageId=>{
      tx.objectStore("pdfs").delete(storageId);
      const prefix=`${storageId}|`,range=IDBKeyRange.bound(prefix,prefix+"\uffff");
      const cursor=pageText.openKeyCursor(range);
      cursor.onsuccess=()=>{const current=cursor.result;if(!current)return;pageText.delete(current.primaryKey);current.continue();};
      cursor.onerror=()=>{try{tx.abort();}catch{}};
    });
    tx.oncomplete=()=>{db.close();resolve();};
    tx.onerror=()=>{db.close();reject(tx.error||new Error("تعذر حذف بيانات الكتاب المفهرسة"));};
    tx.onabort=()=>{db.close();reject(tx.error||new Error("أُلغيت عملية حذف بيانات الكتاب"));};
  });
}

async function putCurriculumPageText(documentId,page,value,ownerId=activeAccountId) {
  const db=await openCurriculumDatabase(),key=curriculumStorageKey(documentId,ownerId)+`|${page}`;
  return new Promise((resolve,reject)=>{const tx=db.transaction("pageText","readwrite");tx.objectStore("pageText").put(value,key);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};});
}

async function getCurriculumPageText(documentId,page,ownerId=activeAccountId) {
  const db=await openCurriculumDatabase(),key=curriculumStorageKey(documentId,ownerId)+`|${page}`;
  const scoped=await new Promise((resolve,reject)=>{const tx=db.transaction("pageText","readonly"),request=tx.objectStore("pageText").get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close();});
  if(scoped||!canReadLegacyCurriculumFile(ownerId))return scoped;
  const legacyDb=await openCurriculumDatabase(),legacyKey=`${documentId}|${page}`;
  return new Promise((resolve,reject)=>{const tx=legacyDb.transaction("pageText","readonly"),request=tx.objectStore("pageText").get(legacyKey);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>legacyDb.close();});
}
function chunkEducationalText(value,maxLength=1800,overlap=180) {
  const text=String(value||"").replace(/\s+/g," ").trim();if(!text)return [];
  const chunks=[];let start=0;
  while(start<text.length){let end=Math.min(text.length,start+maxLength);if(end<text.length){const stop=Math.max(text.lastIndexOf(". ",end),text.lastIndexOf("؟ ",end),text.lastIndexOf("\n",end));if(stop>start+Math.floor(maxLength*.55))end=stop+1;}chunks.push(text.slice(start,end).trim());if(end>=text.length)break;start=Math.max(start+1,end-overlap);}
  return chunks.filter(Boolean);
}

async function loadPdfJs() {
  if(pdfJsModule)return pdfJsModule;
  pdfJsModule=await import("./vendor/pdf.mjs");
  pdfJsModule.GlobalWorkerOptions.workerSrc="./vendor/pdf.worker.mjs";
  return pdfJsModule;
}

function closePdfReaderSession() {
  const session=pdfReaderSession;
  try{session.renderTask?.cancel();}catch{}
  try{session.pdf?.destroy();}catch{}
  pdfReaderSession={documentId:"",pdf:null,page:1,pageCount:0,text:"",chunks:[],rendering:false,renderTask:null,scale:1.15};
}

async function renderPdfReader() {
  const requestedPage = Number(routeContext.pageNumber) || 0;
  const root=el("main-content"),id=String(routeContext.documentId||"");
  const item=byId(state.curriculumDocuments||[],id);
  if(!item){root.innerHTML=`${renderHeader("قارئ الكتب","اختر كتاباً محفوظاً لفتحه داخل التطبيق")}<button class="btn secondary" data-go="curriculumDocuments">العودة إلى الكتب</button>`;return;}
  const companionBooks=(state.curriculumDocuments||[]).filter(book=>book.id!==id&&book.subjectEnum===item.subjectEnum&&Number(book.gradeLevel)===Number(item.gradeLevel)&&["ACTIVITY_BOOK","EXERCISE_BOOK"].includes(book.role));
  root.innerHTML=`${renderHeader(item.title,"قارئ PDF داخلي • يعمل من النسخة المحلية المحفوظة")} 
    <div class="toolbar no-print"><button id="pdf-reader-back" class="btn secondary">→ الكتب والمناهج</button><span class="pill success">قراءة داخل التطبيق</span>${companionBooks.map(book=>`<button type="button" class="btn secondary" data-pdf-companion="${book.id}">📘 فتح ${escapeHTML(curriculumRoleLabel(book.role))}</button>`).join("")}</div>
    <section class="card">
      <div class="pdf-reader-toolbar no-print">
        <button id="pdf-prev" class="btn secondary small" disabled>السابق</button>
        <label>الصفحة <input id="pdf-page-number" type="number" min="1" value="1" inputmode="numeric"> / <strong id="pdf-page-count">—</strong></label>
        <button id="pdf-next" class="btn secondary small" disabled>التالي</button>
        <button id="pdf-zoom-out" class="btn secondary small" title="تصغير">−</button>
        <button id="pdf-zoom-in" class="btn secondary small" title="تكبير">＋</button>
        <button id="pdf-fit" class="btn secondary small">ملاءمة العرض</button>
      </div>
      <div class="pdf-search-toolbar no-print">
        <input id="pdf-search-query" type="search" placeholder="ابحث عن كلمة أو موضوع في الكتاب" aria-label="البحث داخل الكتاب">
        <button id="pdf-search-run" class="btn secondary">بحث في الكتاب</button>
        <button id="pdf-page-ocr" class="btn secondary">استخراج النص من الصورة (OCR)</button>
        <span id="pdf-search-status" class="muted" role="status"></span>
      </div><div id="pdf-ocr-status" class="notice compact-notice" role="status">الصفحات النصية تُفهرس تلقائياً؛ الصفحات المصورة يمكن استخراج نصها محلياً بالعربية.</div>
      <div id="pdf-search-results" class="pdf-search-results no-print" aria-live="polite"></div>
      <div id="pdf-reader-status" class="notice compact-notice" role="status">جارٍ فتح الكتاب...</div>
      <div id="pdf-canvas-wrap" class="pdf-canvas-wrap" aria-label="صفحة الكتاب"><canvas id="pdf-page-canvas"></canvas><div id="pdf-annotation-layer" class="pdf-annotation-layer"></div></div><div class="pdf-annotation-toolbar no-print"><button id="pdf-add-note" class="btn secondary">🗒️ إضافة ملاحظة</button><button id="pdf-toggle-highlight" class="btn secondary">🖍️ تحديد جزء من الصفحة</button><button id="pdf-page-assistant" class="btn primary">✨ حلّل هذه الصفحة</button><span id="pdf-annotation-status" class="hint">الملاحظات والتحديدات تحفظ مع الكتاب والصفحة.</span></div><div id="pdf-page-annotations" class="pdf-page-annotations"></div>
      <div class="pdf-actions no-print">
        <button id="pdf-page-prev-bottom" class="btn secondary" disabled>الصفحة السابقة</button>
        <button id="pdf-page-save-note" class="btn secondary" disabled>حفظ موضع القراءة</button>
        <button id="pdf-page-save-image" class="btn secondary" disabled>حفظ الصفحة صورة</button>
        <button id="pdf-page-next-bottom" class="btn secondary" disabled>الصفحة التالية</button>
      </div>
      <div class="notice compact-notice">يُحفظ آخر موضع قراءة تلقائياً على هذا الجهاز. لا يتم تعديل ملف الكتاب الأصلي.</div>
    </section>`;
  el("pdf-reader-back").onclick=()=>navigate("curriculumDocuments");


  document.querySelectorAll("[data-pdf-companion]").forEach(button=>button.onclick=()=>openStoredCurriculum(button.dataset.pdfCompanion));
  const status=el("pdf-reader-status"),canvas=el("pdf-page-canvas"),wrap=el("pdf-canvas-wrap");
  const setStatus=value=>{if(status)status.textContent=value;};
  const setControls=()=>{
    const page=pdfReaderSession.page,count=pdfReaderSession.pageCount;
    const prev=page<=1,next=page>=count;
    ["pdf-prev","pdf-page-prev-bottom"].forEach(key=>{const node=el(key);if(node)node.disabled=prev;});
    ["pdf-next","pdf-page-next-bottom"].forEach(key=>{const node=el(key);if(node)node.disabled=next;});
    ["pdf-zoom-in","pdf-zoom-out","pdf-fit","pdf-page-save-note","pdf-page-save-image"].forEach(key=>{const node=el(key);if(node)node.disabled=!pdfReaderSession.pdf;});
    if(el("pdf-page-number"))el("pdf-page-number").value=String(page);
    if(el("pdf-page-count"))el("pdf-page-count").textContent=String(count||"—");
  };
  const saveProgress=()=>{
    state.curriculumReadingProgress||={};
    const previous=state.curriculumReadingProgress[id]||{};
    const visitedPages=[...new Set([...(previous.visitedPages||[]),pdfReaderSession.page])].sort((a,b)=>a-b);
    state.curriculumReadingProgress[id]={...previous,lastPage:pdfReaderSession.page,pageCount:pdfReaderSession.pageCount,visitedPages,progressPercent:Math.round((Math.max(previous.highestPage||0,pdfReaderSession.page)/Math.max(1,pdfReaderSession.pageCount))*100),highestPage:Math.max(previous.highestPage||0,pdfReaderSession.page),lastOpenedAt:new Date().toISOString(),title:item.title};
    persist();
  };
  const renderPage=async()=>{
    const session=pdfReaderSession;if(!session.pdf||session.documentId!==id)return;
    try{
      session.renderTask?.cancel();session.renderTask=null;
      const page=await session.pdf.getPage(session.page);
      const base=page.getViewport({scale:1});
      const available=Math.max(220,(wrap.clientWidth||window.innerWidth)-18);
      const scale=Math.max(.55,Math.min(2.6,session.scale||Math.min(1.25,available/base.width)));
      const dpr=Math.min(2,window.devicePixelRatio||1),viewport=page.getViewport({scale:scale*dpr});
      const context=canvas.getContext("2d");
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      canvas.style.width=`${Math.ceil(viewport.width/dpr)}px`;canvas.style.height=`${Math.ceil(viewport.height/dpr)}px`;
      const task=page.render({canvasContext:context,viewport});
      session.renderTask=task;await task.promise;
      if(session.documentId!==id)return;
      session.renderTask=null;session.rendering=false;
      setStatus(`الصفحة ${session.page} من ${session.pageCount} • ${Math.round(scale*100)}٪`);
      setControls();saveProgress();
    }catch(error){
      if(error?.name==="RenderingCancelledException")return;
      setStatus(`تعذر عرض الصفحة: ${error?.message||"خطأ غير معروف"}`);
    }
  };
  const goToPage=async value=>{
    const next=Math.max(1,Math.min(pdfReaderSession.pageCount,Math.floor(Number(value)||1)));
    if(!pdfReaderSession.pdf)return;
    pdfReaderSession.page=next;setControls();await renderPage();renderPageAnnotations();
  };
  el("pdf-prev").onclick=()=>goToPage(pdfReaderSession.page-1);
  el("pdf-page-prev-bottom").onclick=()=>goToPage(pdfReaderSession.page-1);
  el("pdf-next").onclick=()=>goToPage(pdfReaderSession.page+1);
  el("pdf-page-next-bottom").onclick=()=>goToPage(pdfReaderSession.page+1);
  el("pdf-page-number").onchange=event=>goToPage(event.target.value);
  el("pdf-zoom-in").onclick=()=>{pdfReaderSession.scale=Math.min(2.6,(pdfReaderSession.scale||1.15)+.15);renderPage();};
  el("pdf-zoom-out").onclick=()=>{pdfReaderSession.scale=Math.max(.55,(pdfReaderSession.scale||1.15)-.15);renderPage();};
  el("pdf-fit").onclick=()=>{pdfReaderSession.scale=0;renderPage();};
  el("pdf-page-save-note").onclick=()=>{saveProgress();toast("تم حفظ موضع القراءة");};
  let highlightMode=false,dragStart=null;
  canvas.addEventListener("click",()=>{
    if(highlightMode)return;
    openModal("خيارات صفحة "+pdfReaderSession.page,'<div class="list"><button id="page-menu-save" class="feature-card"><span class="emoji">🖼️</span><span><strong>حفظ صورة الصفحة</strong><small>إرسال الصورة إلى الاستديو على Android</small></span></button><button id="page-menu-note" class="feature-card"><span class="emoji">🗒️</span><span><strong>إضافة ملاحظة</strong><small>حفظ شرح مرتبط بهذه الصفحة</small></span></button><button id="page-menu-ocr" class="feature-card"><span class="emoji">🔎</span><span><strong>استخراج النص OCR</strong><small>للصفحات المصورة</small></span></button><button id="page-menu-ai" class="feature-card"><span class="emoji">✨</span><span><strong>تحليل الصفحة</strong><small>إنشاء وسائل وخطة وأنشطة تعليمية</small></span></button></div>',root=>{
      root.querySelector("#page-menu-save").onclick=()=>{closeModal();el("pdf-page-save-image").click();};
      root.querySelector("#page-menu-note").onclick=()=>{closeModal();el("pdf-add-note").click();};
      root.querySelector("#page-menu-ocr").onclick=()=>{closeModal();el("pdf-page-ocr").click();};
      root.querySelector("#page-menu-ai").onclick=()=>{closeModal();el("pdf-page-assistant").click();};
    });
  });
  const pageAnnotations=()=>((state.curriculumAnnotations||{})[id]||{})[pdfReaderSession.page]||[];
  const saveAnnotation=annotation=>{
    state.curriculumAnnotations||={};state.curriculumAnnotations[id]||={};
    const rows=state.curriculumAnnotations[id][pdfReaderSession.page]||[];
    state.curriculumAnnotations[id][pdfReaderSession.page]=[...rows,annotation];
    persist();renderPageAnnotations();toast(annotation.type==="highlight"?"تم حفظ التحديد":"تم حفظ الملاحظة");
  };
  const renderPageAnnotations=()=>{
    const rows=pageAnnotations(),layer=el("pdf-annotation-layer"),list=el("pdf-page-annotations");
    if(layer)layer.innerHTML=rows.filter(x=>x.type==="highlight"&&x.rect).map(x=>'<span class="pdf-highlight-mark" style="left:'+x.rect.x+'%;top:'+x.rect.y+'%;width:'+x.rect.width+'%;height:'+x.rect.height+'%"></span>').join("");
    if(list)list.innerHTML=rows.length?rows.map(x=>'<article class="pdf-annotation-item"><span class="pill">'+(x.type==="highlight"?"تحديد":"ملاحظة")+'</span><span>'+escapeHTML(x.text||"تحديد بصري للصفحة")+'</span><button type="button" class="btn small danger" data-annotation-delete="'+x.id+'">حذف</button></article>').join(""):'<small class="hint">لا توجد ملاحظات أو تحديدات لهذه الصفحة.</small>';
    list?.querySelectorAll("[data-annotation-delete]").forEach(button=>button.onclick=()=>{
      state.curriculumAnnotations[id][pdfReaderSession.page]=pageAnnotations().filter(x=>x.id!==button.dataset.annotationDelete);
      persist();renderPageAnnotations();
    });
  };
  el("pdf-add-note").onclick=()=>{
    openModal("ملاحظة على الصفحة "+pdfReaderSession.page,'<form id="pdf-note-form"><div class="field"><label>نص الملاحظة</label><textarea name="note" rows="4" required maxlength="2000" placeholder="اكتب ملاحظتك أو شرحك لهذه الصفحة"></textarea></div><button class="btn primary" type="submit">حفظ الملاحظة</button></form>',root=>{
      root.querySelector("#pdf-note-form").onsubmit=event=>{
        event.preventDefault();const note=String(new FormData(event.currentTarget).get("note")||"").trim();if(!note)return;
        saveAnnotation({id:uid("annotation"),type:"note",text:note,page:pdfReaderSession.page,createdAt:new Date().toISOString()});closeModal();
      };
    });
  };
  el("pdf-toggle-highlight").onclick=()=>{
    highlightMode=!highlightMode;const layer=el("pdf-annotation-layer");
    layer?.classList.toggle("selecting",highlightMode);
    el("pdf-toggle-highlight").classList.toggle("active",highlightMode);
    el("pdf-annotation-status").textContent=highlightMode?"اسحب بإصبعك أو الفأرة فوق موضع التحديد، ثم اتركه للحفظ.":"الملاحظات والتحديدات تحفظ مع الكتاب والصفحة.";
  };
  const annotationLayer=el("pdf-annotation-layer");
  annotationLayer?.addEventListener("pointerdown",event=>{
    if(!highlightMode)return;const rect=annotationLayer.getBoundingClientRect();
    dragStart={x:event.clientX-rect.left,y:event.clientY-rect.top,rect};annotationLayer.setPointerCapture?.(event.pointerId);
  });
  annotationLayer?.addEventListener("pointerup",event=>{
    if(!highlightMode||!dragStart)return;
    const rect=annotationLayer.getBoundingClientRect(),x2=event.clientX-rect.left,y2=event.clientY-rect.top;
    const left=Math.max(0,Math.min(dragStart.x,x2)),top=Math.max(0,Math.min(dragStart.y,y2));
    const width=Math.min(rect.width-left,Math.abs(x2-dragStart.x)),height=Math.min(rect.height-top,Math.abs(y2-dragStart.y));
    dragStart=null;
    if(width<8||height<5){toast("اسحب فوق مساحة أكبر لتحديدها");return;}
    saveAnnotation({id:uid("annotation"),type:"highlight",page:pdfReaderSession.page,rect:{x:left/rect.width*100,y:top/rect.height*100,width:width/rect.width*100,height:height/rect.height*100},createdAt:new Date().toISOString()});
    highlightMode=false;annotationLayer.classList.remove("selecting");el("pdf-toggle-highlight").classList.remove("active");
    el("pdf-annotation-status").textContent="تم حفظ التحديد.";
  });
  el("pdf-page-assistant").onclick=async()=>{
    try{
      const page=await pdfReaderSession.pdf.getPage(pdfReaderSession.page),content=await page.getTextContent();
      const sourceText=content.items.map(part=>part.str||"").join(" ").replace(/\s+/g," ").trim();
      const imageReady=state.settings.aiMode==="gemini"&&geminiIsReady();
      if(!sourceText&&!imageReady){toast("هذه صفحة مصورة؛ شغّل OCR أولاً أو فعّل Gemini لتحليل الصورة مباشرة.");return;}
      const subjectEnum=item.subjectEnum||curriculumSubjectOptions()[0]?.key||"";
      navigate("smartTools",{tool:"pdf-plan",subjectEnum,conceptTitle:item.title,sourceText:sourceText||"حلّل محتوى الصفحة من الصورة المرفقة واستخرج موضوع الدرس والأنشطة والوسائل المناسبة.",page:pdfReaderSession.page,image:canvas.toDataURL("image/png")});
    }catch(error){toast("تعذر تجهيز نص الصفحة للتحليل: "+(error?.message||""));}
  };
  renderPageAnnotations();
  el("pdf-page-save-image").onclick=()=>{
    try{
      const dataUrl=canvas.toDataURL("image/png");
      const filename=String(item.title||"كتاب").replace(/[\\/:*?"<>|]/g,"-")+"-صفحة-"+pdfReaderSession.page+".png";
      if(window.Android?.saveImageToGallery){window.Android.saveImageToGallery(dataUrl,filename);return;}
      const link=document.createElement("a");link.href=dataUrl;link.download=filename;link.click();toast("تم تجهيز صورة الصفحة للتنزيل");
    }catch(error){toast("تعذر تجهيز صورة الصفحة");}
  };
  const runPdfSearch=async()=>{
    const query=String(el("pdf-search-query")?.value||"").trim();
    const results=el("pdf-search-results"),searchStatus=el("pdf-search-status");
    if(!query){if(searchStatus)searchStatus.textContent="اكتب كلمة أو عبارة للبحث";return;}
    if(!pdfReaderSession.pdf){if(searchStatus)searchStatus.textContent="انتظر حتى يفتح الكتاب";return;}
    if(searchStatus)searchStatus.textContent="جارٍ البحث في صفحات الكتاب...";
    if(results)results.innerHTML="";
    const needle=query.toLocaleLowerCase("ar"),matches=[],needsOcr=[];
    try{
      for(let pageNo=1;pageNo<=pdfReaderSession.pageCount;pageNo++){
        let textValue=await getCurriculumPageText(id,pageNo);
        if(!textValue){
          const page=await pdfReaderSession.pdf.getPage(pageNo);
          const content=await page.getTextContent();
          textValue=content.items.map(part=>part.str||"").join(" ").replace(/\s+/g," ").trim();
          await putCurriculumPageText(id,pageNo,textValue);
        }
        if(textValue.toLocaleLowerCase("ar").includes(needle))matches.push({page:pageNo,text:textValue});
        else if(String(textValue||"").trim().length<3)needsOcr.push(pageNo);
      }
      if(searchStatus)searchStatus.textContent=matches.length?"عُثر على العبارة في "+matches.length+" صفحة":needsOcr.length?"لم يُعثر على العبارة في النص المتاح؛ توجد "+needsOcr.length+" صفحات مصورة أو تحتاج OCR.":"لم يُعثر على العبارة في النص المستخرج.";
      if(results){
        const foundMarkup=matches.slice(0,80).map(match=>{
          const at=match.text.toLocaleLowerCase("ar").indexOf(needle),start=Math.max(0,at-65),snippet=match.text.slice(start,Math.min(match.text.length,at+query.length+100));
          return '<button type="button" class="pdf-search-result" data-pdf-search-page="'+match.page+'"><strong>الصفحة '+match.page+'</strong><span>'+escapeHTML(snippet)+'</span></button>';
        }).join("");
        const ocrMarkup=needsOcr.slice(0,40).map(page=>'<button type="button" class="pdf-search-result needs-ocr" data-pdf-ocr-page="'+page+'"><strong>الصفحة '+page+'</strong><span>لا يوجد نص مستخرج — اضغط لفتح الصفحة وتشغيل OCR</span></button>').join("");
        results.innerHTML=foundMarkup+ocrMarkup;
        results.querySelectorAll("[data-pdf-search-page]").forEach(button=>button.onclick=()=>goToPage(Number(button.dataset.pdfSearchPage)));
        results.querySelectorAll("[data-pdf-ocr-page]").forEach(button=>button.onclick=async()=>{await goToPage(Number(button.dataset.pdfOcrPage));el("pdf-page-ocr").click();});
      }
    }catch(error){if(searchStatus)searchStatus.textContent="تعذر إكمال البحث: "+(error?.message||"خطأ غير معروف");}
  };

  const loadLocalOcrEngine=()=>new Promise((resolve,reject)=>{
    if(window.Tesseract?.createWorker){resolve(window.Tesseract);return;}
    const script=document.createElement("script");script.src="./vendor/tesseract.min.js";script.onload=()=>window.Tesseract?.createWorker?resolve(window.Tesseract):reject(new Error("لم يُحمّل محرك OCR"));
    script.onerror=()=>reject(new Error("ملفات OCR المحلية غير موجودة في هذه النسخة."));document.head.appendChild(script);
  });
  const ocrButton=el("pdf-page-ocr"),ocrStatus=el("pdf-ocr-status");
  ocrButton.onclick=async()=>{
    if(!pdfReaderSession.pdf)return;
    ocrButton.disabled=true;ocrButton.textContent="تحميل محرك OCR…";
    try{await loadLocalOcrEngine();}catch(error){toast(error.message);ocrButton.disabled=false;ocrButton.textContent="استخراج النص من الصورة (OCR)";return;}
    ocrButton.textContent="جارٍ استخراج النص…";
    if(ocrStatus)ocrStatus.textContent="يجري تحويل الصفحة إلى صورة ثم التعرف على النص العربي محلياً على الجهاز.";
    let worker=null;
    try{
      const page=await pdfReaderSession.pdf.getPage(pdfReaderSession.page);
      const viewport=page.getViewport({scale:2}),scratch=document.createElement("canvas");
      scratch.width=Math.ceil(viewport.width);scratch.height=Math.ceil(viewport.height);
      await page.render({canvasContext:scratch.getContext("2d"),viewport}).promise;
      worker=await window.Tesseract.createWorker("ara",1,{
        workerPath:"./vendor/tesseract/worker.min.js",
        langPath:"./vendor/tessdata",
        corePath:"./vendor/tesseract-core",
        gzip:false,
        logger:message=>{if(ocrStatus&&message.status)ocrStatus.textContent=message.status+" "+Math.round((message.progress||0)*100)+"٪";}
      });
      const result=await worker.recognize(scratch),textValue=String(result?.data?.text||"").trim();
      if(textValue.length<3)throw new Error("لم يتم التعرف على نص واضح في الصفحة.");
      await putCurriculumPageText(id,pdfReaderSession.page,textValue);
      state.curriculumOcrPages||={};state.curriculumOcrPages[id]||={};
      state.curriculumOcrPages[id][pdfReaderSession.page]={status:"READY",updatedAt:new Date().toISOString(),characters:textValue.length,language:"ara"};
      persist();
      if(el("pdf-search-query"))el("pdf-search-query").value="";
      if(ocrStatus)ocrStatus.textContent="اكتمل OCR العربي لهذه الصفحة. راجع النص المستخرج قبل الاعتماد عليه.";
      openModal("مراجعة النص المستخرج من الصفحة "+pdfReaderSession.page,'<form id="pdf-ocr-review"><div class="field"><label>النص المستخرج — يمكنك تصحيحه قبل الحفظ</label><textarea name="text" rows="12" required></textarea></div><button class="btn primary" type="submit">اعتماد النص وإعادة فهرسته</button></form>',root=>{
        root.querySelector('[name="text"]').value=textValue;
        root.querySelector("#pdf-ocr-review").onsubmit=async event=>{
          event.preventDefault();const corrected=String(new FormData(event.currentTarget).get("text")||"").trim();if(!corrected)return;
          await putCurriculumPageText(id,pdfReaderSession.page,corrected);
          state.curriculumOcrPages[id][pdfReaderSession.page]={status:"REVIEWED",updatedAt:new Date().toISOString(),characters:corrected.length,language:"ara"};
          persist();closeModal();toast("تم اعتماد النص وفهرسته للبحث.");
        };
      });
    }catch(error){
      state.curriculumOcrPages||={};state.curriculumOcrPages[id]||={};
      state.curriculumOcrPages[id][pdfReaderSession.page]={status:"NEEDS_OCR",error:String(error?.message||error),updatedAt:new Date().toISOString()};
      persist();if(ocrStatus)ocrStatus.textContent="تعذر استخراج النص: "+(error?.message||"خطأ غير معروف");
      toast("لم ينجح OCR لهذه الصفحة؛ بقيت معلّمة بأنها تحتاج مراجعة.");
    }finally{
      try{await worker?.terminate();}catch{}
      ocrButton.disabled=false;ocrButton.textContent="استخراج النص من الصورة (OCR)";
    }
  };

    el("pdf-search-run").onclick=runPdfSearch;
  el("pdf-search-query").onkeydown=event=>{if(event.key==="Enter")runPdfSearch();};
  if(pdfReaderSession.documentId!==id||!pdfReaderSession.pdf){
    closePdfReaderSession();
    pdfReaderSession={documentId:id,pdf:null,page:1,pageCount:0,text:"",chunks:[],rendering:false,renderTask:null,scale:0};
    try{
      let file=await getCurriculumFile(id);
      if(!file&&window.MoalemCloud?.ensureCurriculumFile)file=await window.MoalemCloud.ensureCurriculumFile(id);
      if(!file)throw new Error("لم نعثر على نسخة الكتاب محلياً أو سحابياً. تحقق من الاتصال ثم أعد المزامنة.");
      const pdfjs=await loadPdfJs();
      const bytes=new Uint8Array(await file.arrayBuffer());
      const loadingTask=pdfjs.getDocument({data:bytes});
      const pdf=await loadingTask.promise;
      if(currentRoute!=="pdfReader"||routeContext.documentId!==id){pdf.destroy();return;}
      pdfReaderSession.pdf=pdf;pdfReaderSession.pageCount=pdf.numPages;
      const saved=state.curriculumReadingProgress?.[id];
      pdfReaderSession.page=Math.max(1,Math.min(pdf.numPages,requestedPage||Number(saved?.lastPage)||1));
      item.pageCount=pdf.numPages;persist();
      setControls();await renderPage();
    }catch(error){
      setStatus(`تعذر فتح الكتاب: ${error?.message||"خطأ غير معروف"}`);
      toast("تعذر فتح ملف PDF داخل التطبيق");
    }
  }else{
    if (requestedPage > 0) pdfReaderSession.page=Math.max(1,Math.min(pdfReaderSession.pageCount,requestedPage));
    setControls();await renderPage();
  }
}

function incompleteDailyClass() {
  return visibleClasses().find(c=>{
    const pupils=state.students.filter(s=>s.classId===c.id);
    const session=state.dailySessions?.[`${todayISO()}|${c.id}`];
    return pupils.length&&!session?.completed;
  })||visibleClasses().find(c=>state.students.some(s=>s.classId===c.id));
}

function getNextHomeLesson(now=new Date()) {
  const dayName=new Intl.DateTimeFormat("ar-IQ",{weekday:"long"}).format(now);
  const dayIndex=DAYS.indexOf(dayName);
  if(dayIndex<0||(state.calendar||[]).some(item=>item.date===todayISO()&&item.type==="عطلة"))return null;
  const shift=schoolShiftForDay(dayIndex),nowMinutes=now.getHours()*60+now.getMinutes();
  const periods=buildPeriodTimes(shift).filter(item=>item.startMin>nowMinutes);
  for(const period of periods){
    for(const cls of visibleClasses()){
      const key=`${shift}|${cls.id}|${dayIndex}|${period.number}|slot`;
      const entry=state.schedule[key];
      if(entry&&isScheduleSubjectVisible(entry,cls))return {period,shift,entry,classId:cls.id,className:classLabel(cls)};
    }
  }
  return null;
}

function buildHomeTeacherSpace({period,incompleteClasses,todayEvents}) {
  const now=new Date(),nextLesson=period?null:getNextHomeLesson(now);
  const upcomingEvent=(state.calendar||[]).filter(item=>item.date>=todayISO()&&item.type!=="عطلة").sort((a,b)=>a.date.localeCompare(b.date))[0]||null;
  const pendingPlans=(state.plans||[]).filter(item=>item.date===todayISO()||item.date>todayISO()).sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  const primary=incompleteClasses>0
    ? {icon:"👦🏻",eyebrow:"فرصة إنجاز",title:"أكمل تفقد التلاميذ",description:`لديك ${incompleteClasses} صفوف تحتاج إلى استكمال تسجيل اليوم.`,action:"daily",button:"متابعة التفقد"}
    : nextLesson
      ? {icon:"📚",eyebrow:"الحصة القادمة",title:`${nextLesson.entry.subject||"درس قادم"} • ${nextLesson.className}`,description:`الحصة ${ordinal(nextLesson.period.number)} تبدأ الساعة ${nextLesson.period.start} وتنتهي ${nextLesson.period.end}.`,action:"materials",button:"فتح المواد والتحضير"}
      : upcomingEvent
        ? {icon:"🗓️",eyebrow:"موعد قادم",title:upcomingEvent.title||upcomingEvent.type||"موعد مسجل",description:`التاريخ: ${fmtDate(upcomingEvent.date)}. راجع تفاصيل الموعد واستعد له.`,action:"calendar",button:"عرض التقويم"}
        : {icon:"💡",eyebrow:"فكرة تربوية اليوم",title:"التعلم بالتفكير ثم المشاركة",description:"اطرح سؤالاً قصيراً، امنح التلاميذ دقيقة للتفكير، ثم اطلب منهم مناقشة إجاباتهم مع زميل قبل المشاركة أمام الصف.",action:"materials",button:"استكشف طرائق التدريس"};
  const secondary=[];
  if(upcomingEvent&&primary.action!=="calendar")secondary.push({icon:"📅",title:"موعدك القادم",description:`${upcomingEvent.title||upcomingEvent.type} • ${fmtDate(upcomingEvent.date)}`,route:"calendar"});
  if(nextLesson&&primary.action!=="materials")secondary.push({icon:"⏭️",title:"الحصة التالية",description:`${nextLesson.entry.subject||"درس"} • ${nextLesson.className} • ${nextLesson.period.start}`,route:"materials"});
  if(pendingPlans.length)secondary.push({icon:"📝",title:"خطط قادمة",description:`لديك ${pendingPlans.length} خطة مسجلة لمواعيد قادمة.`,route:"materials"});
  if(!secondary.length)secondary.push({icon:"📖",title:"تطوير الدرس",description:"راجع هدف الدرس وحدد نشاطاً عملياً وسؤال تقويم ختامياً.",route:"materials"});
  if(todayEvents.length)secondary.unshift({icon:"📌",title:"أحداث اليوم",description:todayEvents.map(item=>item.title).filter(Boolean).slice(0,2).join("، ")||"لديك أحداث مسجلة اليوم.",route:"calendar"});
  return {primary,secondary:secondary.slice(0,2),nextLesson};
}

function renderHome() {
  if(window.__homeClockTimer){clearInterval(window.__homeClockTimer);window.__homeClockTimer=null;}
  const period = getCurrentPeriod();
  const todayDay = new Intl.DateTimeFormat("ar-IQ", {weekday:"long"}).format(new Date());
  const dayIndex = DAYS.indexOf(todayDay);
  const scheduleEntry = period && dayIndex >= 0 ? Object.entries(state.schedule).find(([key])=>{const parts=key.split("|");return parts.length===5&&parts[0]===period.shift&&Number(parts[2])===dayIndex&&Number(parts[3])===period.number;})?.[1] : null;
  const incompleteClasses = visibleClasses().filter(c => {
    const key = `${todayISO()}|${c.id}`;
    const pupils = state.students.filter(s => s.classId === c.id);
    return pupils.length && pupils.some(s => !state.attendance[key]?.[s.id] || state.attendance[key][s.id].status === "غير مسجل");
  }).length;
  const features = [
    ["📚","سجل الدرجات","يومي وأسبوعي وشهري ونصف السنة","gradebook"],
    ["🧠","المواد الدراسية","الكتب والخطة والذكاء الاصطناعي","materials"],
    ["🖨️","التقارير والطباعة","PDF وسجل الصف والتلميذ","reports"]
  ];
  const todayEvents=(state.calendar||[]).filter(x=>x.date===todayISO());
  const smartCount=state.notifications.filter(n=>!n.read&&["learning","homework","behavior","improvement"].includes(n.category)).length;
  const availableClasses=visibleClasses().filter(c=>state.students.some(s=>s.classId===c.id));
  const teacherSpace=buildHomeTeacherSpace({period,incompleteClasses,todayEvents});
  const suggestedClass=incompleteDailyClass()||availableClasses[0]||visibleClasses()[0];
  const savedClass=byId(state.classes,state.settings.homeCheckClassId);
  const dailyClass=savedClass&&isClassVisible(savedClass)&&state.students.some(s=>s.classId===savedClass.id)?savedClass:suggestedClass;
  const dailyPupils=state.students.filter(s=>s.classId===dailyClass?.id);
  const dailySession=state.dailySessions?.[`${todayISO()}|${dailyClass?.id}`];
  const checkedCount=dailySession?Object.keys(dailySession.records||{}).filter(id=>dailyPupils.some(s=>s.id===id)).length:0;
  const homeSubjects=visibleClasses().flatMap(cls=>{
    const gradeLevel=GRADES.indexOf(cls.grade)+1;
    return activeSubjectsForGrade(gradeLevel).map(subject=>({grade:cls.grade,cls,subject:subject.name,subjectId:subject.id,emoji:subject.icon||subjectEmoji(subject.name)}));
  });
  el("main-content").innerHTML = `
    <section class="hero">
      <button type="button" id="home-clock" class="today home-clock" aria-label="عرض التاريخ العربي">${new Intl.DateTimeFormat("ar-IQ-u-nu-latn",{hour:"numeric",minute:"2-digit"}).format(new Date())}</button>
      <h1 id="home-current-period">${period ? (scheduleEntry ? `الحصة ${ordinal(period.number)} – ${period.shift}` : "لا يوجد درس مسجل في الوقت الحالي") : "لا توجد حصة جارية"}</h1>
      <p id="home-period-details">${period ? `${scheduleEntry ? `${escapeHTML(scheduleEntry.subject)} • ${escapeHTML(scheduleEntry.className || "")} • ` : "يمكنك استثمار هذا الوقت في متابعة التلاميذ أو التحضير. "}${period.start} – ${period.end}` : teacherSpace.nextLesson ? `الحصة القادمة: ${escapeHTML(teacherSpace.nextLesson.entry.subject||"درس")} • ${escapeHTML(teacherSpace.nextLesson.className)} • تبدأ ${teacherSpace.nextLesson.period.start}` : "لا توجد حصة قادمة مسجلة؛ يمكنك مراجعة التحضير والمواعيد والمهام."}</p>
      <div id="home-period-countdown" class="chip-row">${period ? `<span class="chip">⏳ متبقي ${Math.max(0,Math.ceil(period.endMin-(new Date().getHours()*60+new Date().getMinutes()+new Date().getSeconds()/60)))} دقيقة</span>` : teacherSpace.nextLesson ? `<span class="chip">⏭️ الحصة ${ordinal(teacherSpace.nextLesson.period.number)} • ${teacherSpace.nextLesson.period.start}</span>` : '<span class="chip">💡 وقت مناسب للإنجاز والتخطيط</span>'}</div>
    </section>

    <section class="teacher-space card no-print" aria-labelledby="teacher-space-title">
      <div class="teacher-space-heading"><div><span class="teacher-space-kicker">مساحة المعلم</span><h2 id="teacher-space-title">ماذا يمكنك إنجازه الآن؟</h2></div><span class="teacher-space-mark">✦</span></div>
      <article class="teacher-space-feature">
        <span class="teacher-space-feature-icon">${teacherSpace.primary.icon}</span>
        <div class="teacher-space-feature-copy"><small>${teacherSpace.primary.eyebrow}</small><h3>${escapeHTML(teacherSpace.primary.title)}</h3><p>${escapeHTML(teacherSpace.primary.description)}</p></div>
        <button type="button" id="home-space-primary-action" class="btn primary compact">${teacherSpace.primary.button}</button>
      </article>
      <div class="teacher-space-mini-grid">${teacherSpace.secondary.map(item=>`<button type="button" class="teacher-space-mini" data-home-space-route="${item.route}"><span>${item.icon}</span><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.description)}</small></button>`).join("")}</div>
      <button type="button" id="home-space-more" class="teacher-space-more">عرض المزيد من المعلومات والاقتراحات ←</button>
    </section>

    <section class="card daily-launch home-daily-check no-print">
      <div class="daily-launch-heading"><span class="daily-launch-icon">👦🏻</span><div><span class="pill success">الحضور + التقييم + الواجب + السلوك</span><h2>تفقّد التلاميذ</h2><p>تسجيل يوم كل تلميذ من شاشة واحدة.</p></div></div>
      <div class="home-check-controls">
        <div class="field"><label>الصف</label><select id="home-check-class">${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===dailyClass?.id?"selected":""}>${classLabel(c)} — ${state.students.filter(s=>s.classId===c.id).length} تلميذ</option>`).join("")}</select></div>
        <div class="home-check-progress"><strong>${dailySession?.completed?"مكتمل":`${checkedCount}/${dailyPupils.length}`}</strong><small>${dailySession?.completed?"تم اعتماد اليوم":"تم تفقدهم"}</small></div>
      </div>
      <button id="home-start-daily" class="btn primary block compact-check-button">${!dailyPupils.length?"إضافة تلميذ إلى الصف":dailySession?.completed?"مراجعة تفقد اليوم":checkedCount?"متابعة التفقد":"ابدأ تفقد التلاميذ"}</button>
    </section>

    <h2 class="section-title">موجز اليوم</h2>
    <section class="dashboard-grid">
      <article class="card stat-card"><span class="label">إجمالي التلاميذ</span><span class="value">${state.students.length}</span><span class="hint">ضمن ${visibleClasses().length} صفوف ظاهرة</span></article>
      <article class="card stat-card"><span class="label">حضور غير مكتمل</span><span class="value">${incompleteClasses}</span><span class="hint">صفوف تحتاج تسجيل اليوم</span></article>
      <article class="card stat-card"><span class="label">خطط هذا الشهر</span><span class="value">${state.plans.filter(p => p.date?.slice(0,7) === todayISO().slice(0,7)).length}</span><span class="hint">محفوظة تلقائياً</span></article>
      <article class="card stat-card"><span class="label">تنبيهات جديدة</span><span class="value">${state.notifications.filter(n=>!n.read).length}</span><span class="hint">اضغط الجرس لعرضها</span></article>
    </section>

    ${todayEvents.length||smartCount?`<section class="notice ${smartCount?"warning":""}" style="margin-top:14px"><strong>متابعة اليوم:</strong> ${todayEvents.map(x=>escapeHTML(x.title)).join("، ")||`${smartCount} تنبيهات تعليمية وسلوكية تحتاج مراجعة`}</section>`:""}

    <h2 class="section-title">موادي وتلاميذي</h2>
    <section class="grid two feature-grid">
      ${homeSubjects.map(({grade,subject,emoji}) => `
        <button class="feature-card" data-go="gradebook" data-grade="${grade}" data-subject="${escapeHTML(subject)}">
          <span class="emoji">${emoji}</span><span><strong>${escapeHTML(subject)}</strong><small>الصف ${grade} • مادة مفعّلة • تقييم من 10</small></span><span>‹</span>
        </button>`).join("")}
    </section>

    <h2 class="section-title">الأقسام</h2>
    <section class="grid two feature-grid">${features.map(([emoji,title,sub,go]) => `<button class="feature-card" data-go="${go}"><span class="emoji">${emoji}</span><span><strong>${title}</strong><small>${sub}</small></span><span>‹</span></button>`).join("")}</section>`;
  el("home-check-class")?.addEventListener("change",event=>{state.settings.homeCheckClassId=event.target.value;persist();renderHome();});
  el("home-space-primary-action")?.addEventListener("click",()=>{
    if(teacherSpace.primary.action==="daily"){
      const target=incompleteDailyClass()||dailyClass;
      if(target&&state.students.some(student=>student.classId===target.id))navigate("dailyCheckin",{classId:target.id,date:todayISO(),index:0});
      else navigate("classes");
    }else navigate(teacherSpace.primary.action==="calendar"?"calendar":"materials");
  });
  document.querySelectorAll("[data-home-space-route]").forEach(button=>button.addEventListener("click",()=>navigate(button.dataset.homeSpaceRoute)));
  el("home-space-more")?.addEventListener("click",()=>openModal("مساحة المعلم",`<section class="card"><h3>اقتراحات تساعدك على استثمار وقتك</h3><ul><li>راجع هدف الحصة القادمة وحدد دليلاً واضحاً على تحقق التعلم.</li><li>جهّز سؤالاً للتفكير الناقد ونشاطاً قصيراً بمستويين من الصعوبة.</li><li>تابع التلاميذ الذين لم يكتمل تسجيل حضورهم أو تقييمهم.</li><li>راجع المواعيد والخطط القادمة قبل نهاية الدوام.</li></ul><p class="hint">تُعرض المواعيد والخطط الفعلية المسجلة في التطبيق، أما الأفكار التربوية فهي اقتراحات وليست مهاماً محفوظة.</p></section>`));
  el("home-clock")?.addEventListener("click",()=>openModal("التاريخ",`<section class="card"><div class="row between center"><span class="hint" id="calendar-kind">التقويم الميلادي</span><button type="button" class="btn secondary compact" id="calendar-toggle">عرض التقويم الهجري</button></div><h2 id="calendar-date" style="margin-top:14px">${escapeHTML(formatCalendarDate(new Date(),"gregory"))}</h2><p class="hint" id="calendar-note">التاريخ الميلادي • الأرقام الغربية.</p></section>`,root=>{let hijri=false;const toggle=root.querySelector("#calendar-toggle"),date=root.querySelector("#calendar-date"),kind=root.querySelector("#calendar-kind"),note=root.querySelector("#calendar-note");toggle?.addEventListener("click",()=>{hijri=!hijri;if(hijri){try{date.textContent=formatCalendarDate(new Date(),"hijri");kind.textContent="التقويم الهجري — أم القرى";note.textContent="التاريخ وفق تقويم أم القرى • الأرقام الغربية.";toggle.textContent="عرض التقويم الميلادي";}catch(error){hijri=false;toast("تعذر عرض تقويم أم القرى على هذا الجهاز");}}else{date.textContent=formatCalendarDate(new Date(),"gregory");kind.textContent="التقويم الميلادي";note.textContent="التاريخ الميلادي • الأرقام الغربية.";toggle.textContent="عرض التقويم الهجري";}});}));
  const updateHomeTime=()=>{
    const clockButton=el("home-clock");if(!clockButton){if(window.__homeClockTimer){clearInterval(window.__homeClockTimer);window.__homeClockTimer=null;}return;}
    const now=new Date();
    clockButton.textContent=new Intl.DateTimeFormat("ar-IQ-u-nu-latn",{hour:"numeric",minute:"2-digit"}).format(now);
    const current=getCurrentPeriod();
    const heading=el("home-current-period"),details=el("home-period-details"),countdown=el("home-period-countdown");
    if(!heading||!details||!countdown)return;
    if(!current){heading.textContent="";details.textContent="";countdown.innerHTML="";return;}
    const dayIndex=DAYS.indexOf(new Intl.DateTimeFormat("ar-IQ",{weekday:"long"}).format(now));
    const entry=dayIndex>=0?Object.entries(state.schedule).find(([key])=>{const parts=key.split("|");return parts.length===5&&parts[0]===current.shift&&Number(parts[2])===dayIndex&&Number(parts[3])===current.number;})?.[1]:null;
    const remaining=Math.max(0,Math.ceil(current.endMin-(now.getHours()*60+now.getMinutes()+now.getSeconds()/60)));
    heading.textContent=`الحصة ${ordinal(current.number)} – ${current.shift}`;
    details.textContent=`${entry?`${entry.subject} • ${entry.className||""} • `:""}${current.start} – ${current.end}`;
    countdown.innerHTML=`<span class="chip">⏳ متبقي ${remaining} دقيقة</span>`;
  };
  updateHomeTime();
  window.__homeClockTimer=setInterval(updateHomeTime,1000);
  el("home-start-daily")?.addEventListener("click",()=>{
    if(!dailyClass)return;
    state.settings.homeCheckClassId=dailyClass.id;persist();
    if(!dailyPupils.length){toast("أضف تلاميذ إلى الصف أولاً");navigate("classes",{classId:dailyClass.id});return;}
    if(dailySession?.completed){navigate("dailyCheckin",{classId:dailyClass.id,date:todayISO(),summary:true});return;}
    navigate("dailyCheckin",{classId:dailyClass.id,date:todayISO(),index:Number(dailySession?.cursor||0)});
  });
}

function renderMaterials() {
  ensurePrimaryClasses();
  const localBooks=(state.curriculumDocuments||[]).length,readyBooks=(state.curriculumDocuments||[]).filter(item=>["READY","LOCAL_READY"].includes(item.status)).length;
  const aiPlans=(state.aiPlans||[]).length;
  el("main-content").innerHTML=`${renderHeader("المواد الدراسية", "المناهج والكتب والخطط التدريسية المدعومة بالذكاء الاصطناعي")}
    <section class="card materials-hero"><div><span class="pill success">PDF + RAG + تعليم متمايز</span><h2>مركز المواد والتخطيط الذكي</h2><p>ارفع الكتاب الرسمي، اختر المفهوم، ثم أنشئ عشر طرائق تدريسية وثلاثة مسارات تراعي الفروق الفردية.</p></div><span class="materials-hero-icon">🧠</span></section>
    <section class="materials-stats"><article><strong>${(state.subjects||[]).filter(item=>item.active!==false).length}</strong><span>مواد مفعلة</span></article><article><strong>${readyBooks}/${Math.max(1,localBooks)}</strong><span>كتب جاهزة</span></article><article><strong>${aiPlans}</strong><span>خطط ذكية</span></article></section>
    <section class="materials-actions">
      <button class="material-action-card" data-go="curriculumDocuments"><span>📚</span><div><strong>إدارة الكتب والمناهج</strong><small>رفع ملفات PDF وفهرستها إلى مفاهيم</small></div><b>‹</b></button>
      <button class="material-action-card featured" data-go="aiPlanner"><span>✨</span><div><strong>توليد خطة بالذكاء الاصطناعي</strong><small>10 طرائق و3 مسارات متمايزة</small></div><b>‹</b></button>
      <button class="material-action-card" data-go="plans"><span>📝</span><div><strong>الخطط الدراسية المحفوظة</strong><small>اليومية والخماسية والخطط الورقية</small></div><b>‹</b></button>
      <button class="material-action-card" data-go="subjectsManagement"><span>📚</span><div><strong>المواد التي أدرسها</strong><small>إضافة المواد والصفوف التي تدرسها وإدارتها</small></div><b>‹</b></button>
      <button class="material-action-card" data-go="curriculumProgress"><span>📈</span><div><strong>سجل إنجاز المنهج</strong><small>متابعة الصفحات والكتب والإنجاز</small></div><b>‹</b></button>
      <button class="material-action-card" data-go="curriculumArchive"><span>🗄️</span><div><strong>أرشيف الكتب</strong><small>استعادة الكتب المؤرشفة أو حذفها نهائياً</small></div><b>‹</b></button>
      <button class="material-action-card" data-go="subjectsPeriods"><span>🔁</span><div><strong>مواد وحصص الصفوف</strong><small>توزيع الحصص بعد إضافة المواد</small></div><b>‹</b></button>
    </section>
    <h2 class="section-title">المواد حسب الصف</h2>
    <section class="grade-material-grid">${visibleClasses().map((cls,index)=>{const grade=cls.grade,gradeLevel=GRADES.indexOf(grade)+1,count=(state.curriculumDocuments||[]).filter(item=>Number(item.gradeLevel)===gradeLevel).length;return `<button class="grade-material-card" data-material-grade="${gradeLevel}"><span>${index+1}</span><div><strong>الصف ${grade}</strong><small>${activeSubjectsForGrade(gradeLevel).length} مواد مفعلة • ${count} كتاب مرفوع</small></div><b>‹</b></button>`;}).join("")}</section>
    <section class="card backend-status ${backendIsConnected()?"connected":""}"><div><strong>${backendIsConnected()?"المحرك متصل":"المحرك غير متصل"}</strong><small>${backendIsConnected()?escapeHTML(normalizedBackendUrl()):"يمكن إدارة المواد محلياً؛ التوليد والفهرسة يحتاجان خادماً منشوراً."}</small></div><button id="materials-connect" class="btn ${backendIsConnected()?"secondary":"primary"}">${backendIsConnected()?"إدارة الاتصال":"ربط الخادم"}</button></section>`;
  el("materials-connect").onclick=openBackendConnection;
  document.querySelectorAll("[data-material-grade]").forEach(button=>button.onclick=()=>navigate("gradeMaterials",{gradeLevel:Number(button.dataset.materialGrade)}));
}

function gradeLabelFromNumber(gradeLevel) {return GRADES[Math.max(1,Math.min(6,Number(gradeLevel)||1))-1];}

function renderGradeMaterials() {
  ensurePrimaryClasses();
  const requestedGradeLevel=Math.max(1,Math.min(6,Number(routeContext.gradeLevel)||1));
  const cls=visibleClasses().find(item=>GRADES.indexOf(item.grade)+1===requestedGradeLevel)||visibleClasses()[0];
  if(!cls){el("main-content").innerHTML=`${renderHeader("مواد الصفوف","لا توجد صفوف مفعلة حالياً.")}<button class="btn secondary" data-go="classes">إدارة ظهور الصفوف</button>`;return;}
  const gradeLevel=GRADES.indexOf(cls.grade)+1,grade=cls.grade;
  const assignments=classSubjectAssignments(cls),active=activeSubjectsForGrade(gradeLevel),visibleAssignments=assignments.filter(row=>{const subject=subjectById(row.subjectId)||subjectByName(row.subject);return subject?subject.active!==false&&active.some(item=>item.id===subject.id):Number(row.weeklyCount)>0||!!row.teacherId;}),localDocuments=(state.curriculumDocuments||[]).filter(item=>Number(item.gradeLevel)===gradeLevel);
  const subjectRows=visibleAssignments.map(row=>{const subject=subjectById(row.subjectId)||subjectByName(row.subject),name=subject?.name||row.subject,teacher=byId(state.teachers,row.teacherId);return `<article class="grade-subject-row"><span>${subjectEmoji(name)}</span><div><strong>${escapeHTML(name)}</strong><small>${teacher?escapeHTML(teacher.name):"لم يحدد المعلم"} • ${Number(row.weeklyCount)||0} حصة أسبوعية</small></div><b>${Number(row.weeklyCount)||0}</b></article>`;}).join("");
  el("main-content").innerHTML=`${renderHeader(`مواد الصف ${grade}`, "المناهج والمفاهيم وربط الصف والخطة والجدول")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد الدراسية</button><button id="grade-subject-manager" class="btn secondary">📚 إدارة المواد</button><button id="grade-material-settings" class="btn primary">⚙️ مواد وحصص هذا الصف</button></div>
    <nav class="grade-tabs" aria-label="اختيار الصف">${visibleClasses().map((item,index)=>{const number=GRADES.indexOf(item.grade)+1;return `<button class="${number===gradeLevel?"active":""}" data-grade-tab="${number}">${index+1}<small>${item.grade}</small></button>`;}).join("")}</nav>
    <section class="card grade-material-summary"><div><span class="pill success">الصف ${grade}</span><h2>${visibleAssignments.length} مواد مرتبطة</h2><p>${localDocuments.length} كتاب محفوظ • ترتبط هذه الصفحة بسجل الصف والخطة اليومية والحصة في الجدول.</p></div><span>${gradeLevel}</span></section>
    <section class="grade-integration-actions no-print"><button id="grade-open-class" class="btn secondary">👦🏻 التلاميذ والمتابعة</button><button id="grade-open-plans" class="btn secondary">📝 الخطط الدراسية</button><button id="grade-open-schedule" class="btn secondary">🗓️ الجدول اليومي</button></section>
    <h2 class="section-title">مواد الصف</h2><section class="grade-subject-list">${subjectRows}</section>
    <h2 class="section-title">الكتب والمفاهيم المستخرجة</h2><section id="grade-curriculum-outline">${backendIsConnected()?'<div class="loading-state">جارٍ تحميل فهرس الصف الكامل...</div>':localDocuments.length?localDocuments.map(item=>`<article class="curriculum-book"><span class="curriculum-book-icon">📚</span><div><strong>${escapeHTML(item.title)}</strong><small>${curriculumStatusLabel(item.status)}</small></div></article>`).join(""):emptyState("📖","لا توجد كتب مفهرسة لهذا الصف","أضف المواد المناسبة لهذا الصف من قسم «المواد التي أدرسها»، ثم ارفع كتبها ومصادرها.")}</section>`;
  document.querySelectorAll("[data-grade-tab]").forEach(button=>button.onclick=()=>navigate("gradeMaterials",{gradeLevel:Number(button.dataset.gradeTab)}));
  el("grade-subject-manager").onclick=()=>navigate("subjectsManagement");el("grade-material-settings").onclick=()=>openClassQuota(cls);
  el("grade-open-class").onclick=()=>navigate("classes",{classId:cls.id});
  el("grade-open-plans").onclick=()=>navigate("plans",{subject:cls.primarySubject||defaultSubjectForGrade(grade)});
  el("grade-open-schedule").onclick=()=>navigate("todaySchedule");
  if(backendIsConnected())loadGradeCurriculumOutline(gradeLevel);
}

async function loadGradeCurriculumOutline(gradeLevel) {
  const root=el("grade-curriculum-outline");if(!root)return;
  try{
    const result=await backendRequest(`/api/v1/curriculum/nodes?grade_level=${gradeLevel}&limit=1000`),nodes=result.items||[];
    if(!nodes.length){root.innerHTML=emptyState("📖","لا توجد مفاهيم مفهرسة لهذا الصف","ارفع كتاب PDF من إدارة الكتب ثم شغّل الفهرسة التلقائية.");return;}
    const grouped=nodes.reduce((map,node)=>{const key=node.subject;(map[key]??=[]).push(node);return map;},{});
    root.innerHTML=`<div class="notice compact-notice">اكتمل تحميل ${nodes.length} من ${result.total||nodes.length} مفهوم وربطها بالصف.</div>${Object.entries(grouped).map(([subject,items])=>`<details class="curriculum-outline-group" open><summary>${subjectEmoji(subjectNameForEnum(subject))} ${subjectNameForEnum(subject)} <span>${items.length} مفهوم</span></summary><div>${items.map(node=>`<button class="curriculum-node-row" data-outline-node="${node.node_id}"><span>${escapeHTML(node.concept_title)}</span><small>${escapeHTML(node.chapter_title||"دون فصل")} • الصفحات ${node.page_start||"—"}–${node.page_end||"—"}</small></button>`).join("")}</div></details>`).join("")}`;
    root.querySelectorAll("[data-outline-node]").forEach(button=>button.onclick=()=>navigate("aiPlanner",{nodeId:button.dataset.outlineNode,gradeLevel}));
  }catch(error){root.innerHTML=emptyState("⚠️","تعذر تحميل فهرس الصف",escapeHTML(error.message));}
}

function curriculumStatusLabel(status) {
  return ({UPLOADED:"مرفوع",PROCESSING:"قيد الفهرسة",READY:"جاهز للذكاء الاصطناعي",FAILED:"فشل",LOCAL_READY:"محفوظ على الجهاز",UPLOADING:"جارٍ الرفع"})[status]||status||"بانتظار الرفع";
}

function curriculumRoleLabel(role) {
  return ({TEXTBOOK:"كتاب المنهج",ACTIVITY_BOOK:"كتاب النشاط",EXERCISE_BOOK:"كتاب التمرينات"})[role]||"كتاب المنهج";
}

function curriculumProgressMarkup(document) {
  const progress=state.curriculumReadingProgress?.[document?.id];
  const total=Number(progress?.pageCount||document?.pageCount||0),page=Math.max(0,Math.min(total,Number(progress?.lastPage)||0));
  if(!total||!page)return '<small class="pdf-progress-empty">لم تبدأ القراءة بعد</small>';
  const percent=Math.max(0,Math.min(100,Math.round(page/total*100)));
  return '<div class="pdf-progress"><div><small>آخر موضع: صفحة '+page+' من '+total+'</small><strong>'+percent+'٪</strong></div><progress max="100" value="'+percent+'"></progress></div>';
}

function renderCurriculumDocuments() {
  const documents=state.curriculumDocuments||[];
  const cards=documents.map(item=>{
    const meta=curriculumSubjectMeta(item.subjectEnum),progress=curriculumProgressMarkup(item);
    return `<article class="curriculum-book ${item.status==="READY"?"ready":""}"><span class="curriculum-book-icon">${meta.icon||"📚"}</span><div><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.subjectName||meta.subject||"مادة غير محددة")} • الصف ${escapeHTML(meta.gradeName||item.gradeLevel||"—")} • ${curriculumRoleLabel(item.role)}</small><span class="pill ${item.status==="READY"?"success":item.status==="FAILED"?"warning":""}">${curriculumStatusLabel(item.status)}</span>${item.nodeCount?`<span class="pill">${item.nodeCount} مفهوم</span>`:""}${progress}${item.error?`<p class="field-error">${escapeHTML(item.error)}</p>`:""}</div><div class="curriculum-book-actions"><button class="btn small secondary" data-book-open="${item.id}">فتح</button><button class="btn small secondary" data-book-delete="${item.id}">أرشفة</button></div></article>`;
  }).join("");
  el("main-content").innerHTML=`${renderHeader("الكتب والمناهج", "مكتبة ديناميكية للكتب والأنشطة التي تضيفها بنفسك")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد الدراسية</button><button id="open-arabic-letter-lessons" class="btn secondary">أبجدية الدروس والحصص</button><button id="upload-curriculum" class="btn primary">＋ رفع كتاب PDF</button><button id="index-all-curriculum" class="btn secondary">⚡ فهرسة جميع الكتب</button><button id="sync-curriculum" class="btn secondary">🔄 مزامنة الخادم</button><button class="btn secondary" data-go="curriculumProgress">📈 سجل إنجاز المنهج</button><button class="btn secondary" data-go="curriculumArchive">🗄️ الأرشيف</button></div>
    <div class="notice"><strong>المكتبة غير مقيدة بكتب مثبتة:</strong> أضف المادة والصف أولاً، ثم ارفع كتاب المنهج أو النشاط أو التمرينات واربطه بالمادة المختارة.</div>
    <section class="curriculum-book-list">${cards||emptyState("📚","المكتبة فارغة","أضف مادة من قسم «المواد التي أدرسها»، ثم ارفع كتابها أو نشاطها هنا.")}</section>`;
  el("upload-curriculum").onclick=()=>openCurriculumUpload();
  const letterLessonsButton=el("open-arabic-letter-lessons");
  if(letterLessonsButton)letterLessonsButton.onclick=()=>window.openArabicLetterLessons?.();
  el("index-all-curriculum").onclick=indexAllCurriculumDocuments;
  el("sync-curriculum").onclick=syncCurriculumDocuments;
  document.querySelectorAll("[data-book-open]").forEach(button=>button.onclick=()=>openStoredCurriculum(button.dataset.bookOpen));
  document.querySelectorAll("[data-book-delete]").forEach(button=>button.onclick=()=>archiveCurriculumDocument(button.dataset.bookDelete));
}


function archiveCurriculumDocument(id){
  const item=byId(state.curriculumDocuments||[],id);if(!item)return;
  if(!confirm(`نقل «${item.title}» إلى أرشيف الكتب؟ سيبقى ملف PDF محفوظاً ويمكن استعادته لاحقاً.`))return;
  const title=item.title;
  if(!commitAuditedMutation(()=>{const current=byId(state.curriculumDocuments||[],id);if(!current)return false;current.archivedAt=new Date().toISOString();state.curriculumArchive||=[];state.curriculumArchive.unshift(current);state.curriculumDocuments=state.curriculumDocuments.filter(row=>row.id!==id);return true;},"أرشفة كتاب منهجي",title)){toast("تعذر حفظ أرشفة الكتاب؛ لم يتغير السجل");return;}
  renderCurriculumDocuments();
}
function renderCurriculumArchive(){
  const items=state.curriculumArchive||[];
  el("main-content").innerHTML=`${renderHeader("أرشيف الكتب والمناهج","الكتب المؤرشفة تبقى محفوظة ويمكن استعادتها دون إعادة رفع الملف")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="curriculumDocuments">→ المكتبة</button></div>
    ${items.length?`<section class="list">${items.map(item=>`<article class="list-item"><div><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.subjectName||"")} • الصف ${item.gradeLevel||"—"} • ${new Date(item.archivedAt).toLocaleDateString("ar-IQ")}</small></div><div class="form-actions"><button class="btn small success" data-restore-book="${item.id}">استعادة</button><button class="btn small danger" data-purge-book="${item.id}">حذف نهائي</button></div></article>`).join("")}</section>`:emptyState("🗄️","الأرشيف فارغ","عند أرشفة كتاب من المكتبة سيظهر هنا.")}`;
  document.querySelectorAll("[data-restore-book]").forEach(button=>button.onclick=()=>{const id=button.dataset.restoreBook,item=byId(state.curriculumArchive,id);if(!item)return;const title=item.title;if(!commitAuditedMutation(()=>{const current=byId(state.curriculumArchive,id);if(!current)return false;delete current.archivedAt;state.curriculumDocuments.unshift(current);state.curriculumArchive=state.curriculumArchive.filter(row=>row.id!==id);return true;},"استعادة كتاب من الأرشيف",title)){toast("تعذر حفظ استعادة الكتاب؛ بقي في الأرشيف");return;}renderCurriculumArchive();});
  document.querySelectorAll("[data-purge-book]").forEach(button=>button.onclick=async()=>{const item=byId(state.curriculumArchive,button.dataset.purgeBook);if(!item||!confirm(`حذف «${item.title}» نهائياً مع ملفه المحفوظ؟ لا يمكن التراجع.`))return;await deleteCurriculumDocument(item.id,true);renderCurriculumArchive();});
}
function renderCurriculumProgress(){
  const docs=state.curriculumDocuments||[],archive=state.curriculumArchive||[],progress=state.curriculumReadingProgress||{};
  const rows=docs.map(item=>{const p=progress[item.id]||{},percent=Math.max(0,Math.min(100,Number(p.progressPercent)||0)),done=!!item.completedAt;return {item,p,percent,done};});
  const completed=rows.filter(x=>x.done).length,annotations=Object.values(state.curriculumAnnotations||{}).reduce((sum,pages)=>sum+Object.values(pages||{}).reduce((n,list)=>n+(list||[]).length,0),0),ocrPages=Object.values(state.curriculumOcrPages||{}).reduce((sum,pages)=>sum+Object.values(pages||{}).filter(x=>["READY","REVIEWED"].includes(x.status)).length,0);
  el("main-content").innerHTML=`${renderHeader("سجل إنجاز المنهج","متابعة القراءة والتغطية والأنشطة التعليمية لكل كتاب")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="curriculumDocuments">→ المكتبة</button><button class="btn secondary" data-go="curriculumArchive">🗄️ الأرشيف (${archive.length})</button><button id="print-curriculum-progress" class="btn primary">🖨️ طباعة سجل الإنجاز</button></div>
    <section class="materials-stats"><article><strong>${docs.length}</strong><span>كتب نشطة</span></article><article><strong>${completed}/${docs.length}</strong><span>كتب أُنجزت</span></article><article><strong>${annotations}</strong><span>ملاحظات وتحديدات</span></article><article><strong>${ocrPages}</strong><span>صفحات OCR مراجعة</span></article></section>
    ${rows.length?`<section class="list">${rows.map(({item,p,percent,done})=>`<article class="list-item"><div class="curriculum-completion-row"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.subjectName||"")} • الصف ${item.gradeLevel||"—"}</small><small>آخر صفحة: ${p.lastPage||0} من ${p.pageCount||item.pageCount||"—"} • آخر قراءة: ${p.lastOpenedAt?new Date(p.lastOpenedAt).toLocaleDateString("ar-IQ"):"لم يبدأ"}</small><progress max="100" value="${percent}"></progress><span class="pill ${done?"success":""}">${done?"مكتمل":percent+"٪ قراءة"}</span></div><div class="form-actions"><button class="btn small secondary" data-progress-open="${item.id}">متابعة القراءة</button><button class="btn small ${done?"warning":"success"}" data-progress-toggle="${item.id}">${done?"إلغاء الاكتمال":"اعتماد إكمال المنهج"}</button></div></article>`).join("")}</section>`:emptyState("📈","لا توجد كتب لمتابعتها","أضف كتاباً إلى المكتبة ليظهر تقدم قراءته هنا.")}`;
  el("print-curriculum-progress").onclick=()=>window.print();
  document.querySelectorAll("[data-progress-open]").forEach(button=>button.onclick=()=>openStoredCurriculum(button.dataset.progressOpen));
  document.querySelectorAll("[data-progress-toggle]").forEach(button=>button.onclick=()=>{const id=button.dataset.progressToggle,item=byId(state.curriculumDocuments,id);if(!item)return;const wasComplete=!!item.completedAt,title=item.title;if(!commitAuditedMutation(()=>{const current=byId(state.curriculumDocuments,id);if(!current)return false;if(current.completedAt)delete current.completedAt;else current.completedAt=new Date().toISOString();return true;},wasComplete?"إلغاء اعتماد إكمال منهج":"اعتماد إكمال منهج",title)){toast("تعذر حفظ تقدم المنهج؛ لم يتغير الاعتماد");return;}renderCurriculumProgress();});
}

async function indexAllCurriculumDocuments() {
  if(!backendIsConnected()){openBackendConnection();return;}
  const pending=(state.curriculumDocuments||[]).filter(item=>item.status!=="READY"),button=el("index-all-curriculum");
  if(!pending.length){toast("جميع الكتب المحفوظة مفهرسة بالفعل");return;}
  button.disabled=true;let completed=0,failed=0;
  for(const item of pending){button.textContent=`فهرسة ${completed+failed+1}/${pending.length}: ${item.title}`;const file=await getCurriculumFile(item.id).catch(()=>null);if(!file){item.error="نسخة PDF غير موجودة على هذا الجهاز";failed++;continue;}await uploadCurriculumDocument(item,file);if(item.status==="READY")completed++;else failed++;}
  if(!commitAuditedMutation(()=>true,"فهرسة جميع الكتب المحفوظة",`${completed} ناجح • ${failed} متعذر`)){toast("انتهت محاولة الفهرسة، لكن تعذر حفظ ملخص العملية؛ تحقق من سجل الكتب");if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();return;}notify("اكتملت فهرسة المناهج",`تمت فهرسة ${completed} كتاب${failed?`، وتعذر ${failed}`:""}.`);if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();
}

function openCurriculumUpload(catalog=null) {
  const availableSubjects=curriculumSubjectOptions(),selected=catalog?.subjectEnum||availableSubjects[0]?.key||"";
  if(!availableSubjects.length){toast("أضف مادة وحدد صفها أولاً من قسم المواد التي أدرسها.");navigate("subjectsManagement");return;}
  openModal("رفع كتاب أو نشاط PDF",`<form id="curriculum-upload-form">
    <div class="grid two"><div class="field"><label>المادة والصف</label><select name="subjectEnum">${availableSubjects.map(item=>`<option value="${item.key}" ${item.key===selected?"selected":""}>${item.subject} – الصف ${item.gradeName}</option>`).join("")}</select></div><div class="field"><label>نوع الكتاب</label><select name="role"><option value="TEXTBOOK" ${catalog?.role==="TEXTBOOK"?"selected":""}>كتاب المنهج</option><option value="ACTIVITY_BOOK" ${catalog?.role==="ACTIVITY_BOOK"?"selected":""}>كتاب النشاط</option><option value="EXERCISE_BOOK" ${catalog?.role==="EXERCISE_BOOK"?"selected":""}>كتاب التمرينات</option></select></div></div>
    <div class="field"><label>عنوان الكتاب</label><input name="title" required value="${escapeHTML(catalog?.title||"")}" placeholder="مثال: كتاب العلوم – الصف الثالث"></div>
    <div class="field"><label>ملف PDF</label><input name="file" type="file" accept="application/pdf,.pdf" required><span class="hint">الحد الأعلى 50 ميغابايت. يُحفظ محلياً ويُزامن تلقائياً مع حسابك عند توفر الإنترنت.</span></div>
    <div class="form-actions"><button class="btn primary" type="submit">حفظ${backendIsConnected()?" ورفع وفهرسة":" على الجهاز"}</button></div>
  </form>`,root=>{
    root.querySelector("#curriculum-upload-form").onsubmit=async event=>{
      event.preventDefault();const button=event.submitter,fd=new FormData(event.currentTarget),file=fd.get("file");
      if(!(file instanceof File)||!file.name.toLowerCase().endsWith(".pdf")){toast("اختر ملف PDF صحيحاً");return;}
      if(file.size>50*1024*1024){toast("حجم الملف أكبر من 50 ميغابايت");return;}
      const meta=curriculumSubjectMeta(String(fd.get("subjectEnum"))),id=uid("book");
      const item={id,title:String(fd.get("title")||"").trim(),catalogTitle:catalog?.title||"",subjectId:meta.subjectId,subjectName:meta.subject,subjectEnum:meta.key,gradeLevel:meta.grade,role:String(fd.get("role")),fileName:file.name,sizeBytes:file.size,status:"LOCAL_READY",uploadedAt:new Date().toISOString(),serverDocumentId:"",nodeCount:0,error:""};
      button.disabled=true;button.textContent="جارٍ حفظ الكتاب...";
      try{await putCurriculumFile(id,file);const saved=commitAuditedMutation(()=>{state.curriculumDocuments.push(item);return true;},"حفظ كتاب منهجي",item.title);if(!saved){await removeCurriculumFile(id);throw new Error("تعذر حفظ سجل الكتاب؛ أُزيل الملف المؤقت");}closeModal();if(backendIsConnected())await uploadCurriculumDocument(item,file);else{notify("كتاب محفوظ",`${item.title} محفوظ محلياً وتتم مزامنته تلقائياً مع حسابك. فهرسة الذكاء الاصطناعي تحتاج ربط الخادم بشكل منفصل.`);renderCurriculumDocuments();}}
      catch(error){toast(error.message);button.disabled=false;button.textContent="حفظ الكتاب";}
    };
  });
}

async function uploadCurriculumDocument(item,providedFile=null) {
  let file=providedFile;try{
    if(!backendIsConnected())throw new Error("اربط خادم الذكاء الاصطناعي أولاً");
    file=file||await getCurriculumFile(item.id);if(!file)throw new Error("تعذر العثور على نسخة PDF المحفوظة");
    const oldStatus=item.status,oldError=item.error;item.status="UPLOADING";item.error="";if(!persist()){item.status=oldStatus;item.error=oldError;throw new Error("تعذر حفظ حالة رفع الكتاب محلياً");}if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();
    const query=new URLSearchParams({subject:item.subjectEnum,grade_level:String(item.gradeLevel),title:item.title}),body=new FormData();body.append("file",file,item.fileName||"curriculum.pdf");
    const document=await backendRequest(`/api/v1/curriculum/documents?${query}`,{method:"POST",body});
    const previousServerId=item.serverDocumentId,previousStatus=item.status;item.serverDocumentId=document.document_id;item.status="PROCESSING";if(!persist()){item.serverDocumentId=previousServerId;item.status=previousStatus;throw new Error("رُفع الكتاب لكن تعذر حفظ رقم المستند وحالة المعالجة محلياً");}if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();
    const processed=await backendRequest(`/api/v1/curriculum/documents/${document.document_id}/process`,{method:"POST",body:{ocr_mode:"auto",document_role:item.role}});
    const completedAt=new Date().toISOString();
    if(!commitAuditedMutation(()=>{const current=byId(state.curriculumDocuments,item.id);if(!current)return false;current.status="READY";current.nodeCount=processed.nodeCount;current.ocrUsed=processed.ocrUsed;current.processedAt=completedAt;current.error="";return true;},"فهرسة كتاب منهجي",`${item.title}: ${processed.nodeCount} مفهوم`))throw new Error("اكتملت المعالجة على الخادم لكن تعذر حفظ حالة الكتاب وسجل العملية محلياً");
    notify("اكتملت فهرسة الكتاب",`${item.title} جاهز الآن لتوليد الخطط الذكية.`);if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();
  }catch(error){
    const message=String(error?.message||"تعذر فهرسة الكتاب");
    const saved=commitAuditedMutation(()=>{const current=byId(state.curriculumDocuments,item.id);if(!current)return false;current.status=current.serverDocumentId?"FAILED":"LOCAL_READY";current.error=message;return true;},"تعذر فهرسة كتاب منهجي",item.title);
    if(!saved)console.warn("Could not persist curriculum indexing failure status.",error);
    if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();toast(message);
  }
}

async function syncCurriculumDocuments() {
  if(!backendIsConnected()){openBackendConnection();return;}
  try{
    const result=await backendRequest("/api/v1/curriculum/documents");
    for(const serverItem of result.items||[]){
      let item=state.curriculumDocuments.find(value=>value.serverDocumentId===serverItem.document_id||value.fileName===serverItem.original_filename);
      if(!item){item={id:uid("book"),title:serverItem.title,subjectEnum:serverItem.subject,gradeLevel:serverItem.grade_level,role:serverItem.document_role||"TEXTBOOK",fileName:serverItem.original_filename,uploadedAt:serverItem.created_at};state.curriculumDocuments.push(item);}
      Object.assign(item,{serverDocumentId:serverItem.document_id,status:serverItem.status,sizeBytes:Number(serverItem.size_bytes)||0,pageCount:serverItem.page_count,role:serverItem.document_role||item.role||"TEXTBOOK",ocrUsed:serverItem.ocr_used,error:serverItem.processing_error||"",processedAt:serverItem.processed_at||""});
    }
    persist();toast("تمت مزامنة قائمة الكتب");renderCurriculumDocuments();
  }catch(error){toast(error.message);}
}

async function openStoredCurriculum(id) {
  const item=byId(state.curriculumDocuments,id);if(!item)return;
  if(item.status==="LOCAL_READY"&&backendIsConnected()){await uploadCurriculumDocument(item);return;}
  try{
    let file=await getCurriculumFile(id);
    if(!file)file=await window.MoalemCloud.ensureCurriculumFile(id);
    if(!file){toast("نسخة الكتاب غير موجودة محلياً أو في التخزين السحابي. أعد المزامنة من الإعدادات.");return;}
    navigate("pdfReader",{documentId:id});
  }catch(error){toast(error.message);}
}

async function deleteCurriculumDocument(id,confirmed=false) {
  const item=byId(state.curriculumDocuments,id)||byId(state.curriculumArchive,id);if(!item||(!confirmed&&!confirm(`حذف ${item.title} من قائمة التطبيق؟`)))return false;
  const snapshot=structuredClone(item),wasArchived=!!byId(state.curriculumArchive,id);
  const removed=commitAuditedMutation(()=>{state.curriculumDocuments=(state.curriculumDocuments||[]).filter(value=>value.id!==id);state.curriculumArchive=(state.curriculumArchive||[]).filter(value=>value.id!==id);state.curriculumAnnotations||={};delete state.curriculumAnnotations[id];state.curriculumOcrPages||={};delete state.curriculumOcrPages[id];state.curriculumReadingProgress||={};delete state.curriculumReadingProgress[id];return true;},"حذف كتاب منهجي",snapshot.title);
  if(!removed){toast("تعذر حفظ حذف الكتاب؛ بقي في المكتبة دون تغيير");return false;}
  let remoteDeleted=!snapshot.serverDocumentId;
  try{if(snapshot.serverDocumentId&&backendIsConnected()){await backendRequest(`/api/v1/curriculum/documents/${snapshot.serverDocumentId}`,{method:"DELETE"});remoteDeleted=true;}}catch(error){console.warn("Remote curriculum deletion will be retried.",error);}
  try{await removeCurriculumFile(id);}catch(error){
    const restoreItem={...snapshot,status:remoteDeleted?"LOCAL_READY":snapshot.status,serverDocumentId:remoteDeleted?"":snapshot.serverDocumentId,error:"تعذر حذف الملف المحلي: "+error.message};
    const restored=commitAuditedMutation(()=>{if(wasArchived)state.curriculumArchive.unshift({...restoreItem,archivedAt:snapshot.archivedAt||new Date().toISOString()});else state.curriculumDocuments.unshift(restoreItem);return true;},"استعادة سجل كتاب بعد فشل حذف الملف",snapshot.title);
    toast(restored?"تعذر حذف ملف الكتاب؛ أُعيد سجل الكتاب إلى المكتبة":"تعذر حذف الملف وإعادة سجل الكتاب؛ راجع النسخة الاحتياطية");if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();return false;
  }
  try{await window.MoalemCloud?.queueCurriculumFileDeletion(id);}catch(error){toast("حُذف الكتاب محلياً، لكن تعذر تجهيز حذف النسخة السحابية؛ تحقق من المزامنة.");console.warn("Curriculum cloud deletion queue failed.",error);}
  if(!remoteDeleted)toast("حُذف الكتاب محلياً، وسيبقى حذف النسخة البعيدة بحاجة إلى إعادة المحاولة.");
  if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();if(currentRoute==="curriculumArchive")renderCurriculumArchive();
  return true;
}
function formatServerPlanStatus(status) {
  return ({DRAFT:"مسودة",APPROVED:"مُقرّة",EXECUTED:"منفذة"})[status]||status||"مسودة";
}

function renderAIPlanner() {
  el("main-content").innerHTML=`${renderHeader("التخطيط الذكي", "خطة من الكتاب الرسمي والبحث التربوي والفروق الفردية")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد الدراسية</button><button id="ai-connect" class="btn ${backendIsConnected()?"secondary":"primary"}">${backendIsConnected()?"إدارة الاتصال":"ربط الخادم"}</button></div>
    <section class="card ai-contract"><span>10</span><div><strong>طرائق تدريس مختلفة</strong><small>محسوسة، بصرية، لعبية، قصصية، أقران، نمذجة، حركية، استقصاء، سقالات، وتكرار متباعد.</small></div></section>
    <section class="card five-e-contract"><span>5E</span><div><strong>خطة العلوم الخماسية الرسمية</strong><small>للصفين الثالث والرابع: التهيئة، الاستكشاف، الشرح، التقويم، والتوسع، مع جدول KWL.</small></div></section>
    <section id="ai-planner-workspace">${backendIsConnected()?'<div class="loading-state">جارٍ تحميل المفاهيم والصفوف...</div>':emptyState("🔐","اربط الخادم أولاً","تحتاج الفهرسة والبحث الخارجي والتوليد إلى خادم HTTPS ومفتاح ذكاء اصطناعي محفوظ في الخادم.")}</section>`;
  el("ai-connect").onclick=openBackendConnection;
  if(backendIsConnected())loadAIPlannerWorkspace();
}

function subjectNameForEnum(value) {return curriculumSubjectMeta(value).subject;}
function subjectEmoji(value) {return ({"الرياضيات":"➗","التربية الإسلامية":"📖","العلوم":"🔬","اللغة العربية":"✒️","اللغة الإنجليزية":"🔤","الاجتماعيات":"🌍","الفنية":"🎨","الرياضة":"⚽","الأخلاقية":"🤝","مادة إضافية":"➕"})[value]||"📘";}

function lessonTimeForDate(dateValue,lessonNumber) {
  const date=new Date(`${dateValue}T12:00:00`),jsDay=date.getDay(),dayIndex=jsDay>=0&&jsDay<=4?jsDay:-1;if(dayIndex<0)throw new Error("اختر يوماً دراسياً من الأحد إلى الخميس");
  const shift=schoolShiftForDay(dayIndex),base=shift==="صباحي"?state.settings.morningStart:state.settings.eveningStart,[hour,minute]=String(base).split(":").map(Number);
  const breakEnabled=shift==="صباحي"?state.settings.morningBreakEnabled:state.settings.eveningBreakEnabled;
  let start=hour*60+minute+(lessonNumber-1)*(Number(state.settings.periodMinutes)+Number(state.settings.periodGapMinutes));
  if(breakEnabled&&lessonNumber>Number(state.settings.breakAfter))start+=Number(state.settings.breakMinutes);
  const encode=value=>`${String(Math.floor(value/60)%24).padStart(2,"0")}:${String(value%60).padStart(2,"0")}`;
  return {start:encode(start),end:encode(start+Number(state.settings.periodMinutes))};
}

async function loadAIPlannerWorkspace() {
  const root=el("ai-planner-workspace");if(!root)return;
  try{
    const schoolId=backendSession?.user?.school_id;if(!schoolId)throw new Error("أعد تسجيل الدخول إلى الخادم للحصول على بيانات المدرسة");
    const [nodes,classes,teachers,plans]=await Promise.all([
      backendRequest("/api/v1/curriculum/nodes?limit=1000"),
      backendRequest(`/api/v1/classes?school_id=${encodeURIComponent(schoolId)}`),
      backendRequest(`/api/v1/teachers?school_id=${encodeURIComponent(schoolId)}`),
      backendRequest("/api/v1/plans")
    ]);
    aiPlannerCache={nodes:nodes.items||[],classes:classes.items||[],teachers:teachers.items||[],plans:plans.items||[]};
    const requestedNodeId=routeContext.nodeId||"",nodeOptions=aiPlannerCache.nodes.map(node=>`<option value="${node.node_id}" ${node.node_id===requestedNodeId?"selected":""}>${subjectNameForEnum(node.subject)} • الصف ${node.grade_level} • ${escapeHTML(node.concept_title)}</option>`).join("");
    const planRows=aiPlannerCache.plans.length?aiPlannerCache.plans.map(plan=>`<article class="ai-plan-row"><div><strong>${escapeHTML(plan.concept_title)}</strong><small>${subjectNameForEnum(plan.subject)} • ${escapeHTML(plan.school_date||"")} • الحصة ${plan.lesson_number||"—"}</small><span class="pill ${plan.status==="EXECUTED"?"success":""}">${formatServerPlanStatus(plan.status)}</span></div><button class="btn small secondary" data-ai-plan="${plan.plan_id}">عرض</button></article>`).join(""):emptyState("✨","لا توجد خطط ذكية","اختر مفهوماً من كتاب مفهرس ثم أنشئ الخطة الأولى.");
    root.innerHTML=`<button id="sync-adaptive-roster" class="btn secondary block" type="button">🔄 مزامنة أسماء المعلمين وخصائص التلاميذ مع المحرك</button>${!aiPlannerCache.nodes.length?'<div class="notice warning">لا توجد مفاهيم مفهرسة. ارفع كتاباً من قسم الكتب واضغط فهرسة أولاً.</div>':`<form id="ai-generate-form" class="card ai-generate-form">
      <h2>توليد خطة جديدة</h2>
      <div class="field"><label>المفهوم المستخرج من الكتاب</label><select name="nodeId" required>${nodeOptions}</select></div>
      <div class="grid two"><div class="field"><label>الصف</label><select name="classId" required>${aiPlannerCache.classes.map(item=>`<option value="${item.class_id}" data-grade="${item.grade_level}">${escapeHTML(item.display_name)}</option>`).join("")}</select></div><div class="field"><label>المعلم</label><select name="teacherId" required>${aiPlannerCache.teachers.map(item=>`<option value="${item.teacher_id}">${escapeHTML(item.full_name)}</option>`).join("")}</select></div></div>
      <div class="grid two"><div class="field"><label>تاريخ الحصة</label><input name="date" type="date" value="${todayISO()}" required></div><div class="field"><label>رقم الحصة</label><select name="lessonNumber">${Array.from({length:Number(state.settings.periodsPerDay)},(_,index)=>`<option value="${index+1}">${ordinal(index+1)}</option>`).join("")}</select></div></div>
      <div class="field"><label>صور دفتر التحضير أو مرجع الدرس (اختياري)</label><input name="referenceImages" type="file" accept="image/jpeg,image/png,image/webp" multiple><span class="hint">حتى 3 صور؛ الحد الأعلى 4 ميغابايت للصورة. تُرسل للتوليد فقط ولا تحفظ في الحساب.</span></div>
      <div id="ai-model-note" class="notice compact-notice">يستخدم الخادم مقطع الكتاب المرتبط بالمفهوم، وخمسة مصادر تربوية، وخصائص التلاميذ الضعاف بعد إخفاء أسمائهم.</div>
      <button id="ai-generate-button" class="btn primary block" type="submit">✨ توليد 10 طرائق و3 مسارات</button>
    </form>`}
    <h2 class="section-title">الخطط المولدة</h2><div class="ai-plan-list">${planRows}</div>`;
    root.querySelector("#sync-adaptive-roster").onclick=syncAdaptiveRoster;
    root.querySelector("#ai-generate-form")?.addEventListener("submit",generateAIPlanFromForm);
    const nodeSelect=root.querySelector('#ai-generate-form [name="nodeId"]');
    const updateContract=()=>{const node=aiPlannerCache.nodes.find(item=>item.node_id===nodeSelect?.value),isScience=['SCIENCE_GRADE_3','SCIENCE_GRADE_4'].includes(node?.subject),note=root.querySelector('#ai-model-note'),button=root.querySelector('#ai-generate-button'),classSelect=root.querySelector('#ai-generate-form [name="classId"]'),matchingClass=[...(classSelect?.options||[])].find(option=>Number(option.dataset.grade)===Number(node?.grade_level));if(matchingClass)classSelect.value=matchingClass.value;if(note)note.innerHTML=isScience?'<strong>خطة علوم 5E:</strong> سيولد المحرك البيانات الأساسية وKWL والمراحل الخمس كاملة، إضافة إلى 10 طرائق و3 مسارات، ويربط التقويم والسلوك بالحصة.':'يستخدم الخادم مقطع الكتاب المرتبط بالمفهوم، وخمسة مصادر تربوية، وخصائص التلاميذ الضعاف بعد إخفاء أسمائهم.';if(button)button.textContent=isScience?'✨ توليد خطة العلوم الخماسية الكاملة':'✨ توليد 10 طرائق و3 مسارات';};
    if(nodeSelect){nodeSelect.onchange=updateContract;updateContract();}
    root.querySelectorAll("[data-ai-plan]").forEach(button=>button.onclick=()=>openAIPlanPreview(aiPlannerCache.plans.find(item=>item.plan_id===button.dataset.aiPlan)));
  }catch(error){root.innerHTML=emptyState("⚠️","تعذر تحميل المحرك",escapeHTML(error.message));}
}

async function readAIReferenceImages(fileList) {
  const files=[...fileList];if(files.length>3)throw new Error("اختر ثلاث صور كحد أعلى");
  for(const file of files){if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("تُقبل صور JPG وPNG وWEBP فقط");if(file.size>4*1024*1024)throw new Error(`الصورة ${file.name} أكبر من 4 ميغابايت`);}
  return Promise.all(files.map(file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error(`تعذر قراءة ${file.name}`));reader.onload=()=>resolve(String(reader.result));reader.readAsDataURL(file);}))); 
}

async function syncAdaptiveRoster() {
  if(!backendIsConnected()){openBackendConnection();return;}
  const button=el("sync-adaptive-roster");if(button){button.disabled=true;button.textContent="جارٍ مزامنة البيانات...";}
  try{
    const gradeNumber=grade=>GRADES.indexOf(grade)+1;
    const students=state.students.map(student=>{const cls=byId(state.classes,student.classId);return{full_name:student.fullName,grade_level:gradeNumber(cls?.grade),academic_level:student.academicLevel||"AVERAGE",learning_style_flags:student.learningStyleFlags||[]};}).filter(item=>item.grade_level>0);
    const result=await backendRequest("/api/v1/sync/classroom",{method:"POST",body:{school_id:backendSession.user.school_id,teachers:state.teachers.map(teacher=>({full_name:teacher.name})),students}});
    logOperation("مزامنة بيانات التعلم التكيفي",`${result.students} تلميذ • ${result.teachers} معلم`);toast(`تمت مزامنة ${result.students} تلميذ و${result.teachers} معلم`);await loadAIPlannerWorkspace();
  }catch(error){toast(error.message);if(button){button.disabled=false;button.textContent="🔄 مزامنة أسماء المعلمين وخصائص التلاميذ مع المحرك";}}
}

async function generateAIPlanFromForm(event) {
  event.preventDefault();const button=event.submitter,fd=new FormData(event.currentTarget),node=aiPlannerCache.nodes.find(item=>item.node_id===fd.get("nodeId")),classItem=aiPlannerCache.classes.find(item=>item.class_id===fd.get("classId"));
  if(!node||!classItem){toast("اختر المفهوم والصف");return;}if(Number(node.grade_level)!==Number(classItem.grade_level)){toast("يجب أن يطابق الصف مفهوم الكتاب المختار");return;}
  const date=String(fd.get("date")),lessonNumber=Number(fd.get("lessonNumber"));
  try{
    button.disabled=true;button.textContent="يُراجع الكتاب والصور ويولد الخطة...";const times=lessonTimeForDate(date,lessonNumber),referenceImages=await readAIReferenceImages(fd.getAll("referenceImages").filter(file=>file instanceof File&&file.size));
    const slot=await backendRequest("/api/v1/schedules",{method:"POST",body:{school_id:backendSession.user.school_id,teacher_id:String(fd.get("teacherId")),class_id:classItem.class_id,subject_name:subjectNameForEnum(node.subject),school_date:date,lesson_number:lessonNumber,starts_at:times.start,ends_at:times.end}});
    const plan=await backendRequest("/api/v1/plans/generate",{method:"POST",body:{teacher_id:String(fd.get("teacherId")),class_id:classItem.class_id,node_id:node.node_id,schedule_slot_id:slot.slot_id,reference_images:referenceImages}});
    state.aiPlans.unshift({id:plan.plan_id,title:node.concept_title,subjectEnum:node.subject,gradeLevel:node.grade_level,status:plan.status,createdAt:new Date().toISOString()});logOperation("توليد خطة ذكية",node.concept_title);notify("خطة ذكية جديدة",`تم توليد عشر طرائق تدريسية لدرس ${node.concept_title}.`);aiPlannerCache.plans.unshift({...plan,concept_title:node.concept_title,subject:node.subject,school_date:date,lesson_number:lessonNumber});openAIPlanPreview(aiPlannerCache.plans[0]);
  }catch(error){toast(error.message);}finally{button.disabled=false;const isScience=['SCIENCE_GRADE_3','SCIENCE_GRADE_4'].includes(node?.subject);button.textContent=isScience?"✨ توليد خطة العلوم الخماسية الكاملة":"✨ توليد 10 طرائق و3 مسارات";}
}

function aiPlanList(items) {return `<ul>${(items||[]).map(item=>`<li>${escapeHTML(item)}</li>`).join("")}</ul>`;}

function renderAI5EPlan(fiveE, { showIntegration = true } = {}) {
  if(!fiveE)return "";const basic=fiveE.basic_information||{},kwl=basic.kwl||{},engage=fiveE.engage||{},explore=fiveE.explore||{},explain=fiveE.explain||{},think=explain.think_and_answer||{},evaluate=fiveE.evaluate||{},elaborate=fiveE.elaborate||{};
  return `<section class="five-e-plan">
    <div class="five-e-title"><span>5E</span><div><h2>خطة العلوم الخماسية</h2><p>مرتبطة بالمفهوم الرسمي وكتاب النشاط والحصة اليومية</p></div></div>
    <section class="five-e-basics"><div><strong>الصفحة</strong><span>${escapeHTML(basic.page||"—")}</span></div><div><strong>الوحدة</strong><span>${escapeHTML(basic.unit||"—")}</span></div><div><strong>الفصل</strong><span>${escapeHTML(basic.chapter||"—")}</span></div><div><strong>الدرس</strong><span>${escapeHTML(basic.lesson||"—")}</span></div><div><strong>اليوم</strong><span>${escapeHTML(basic.day||"—")}</span></div><div><strong>التاريخ</strong><span>${escapeHTML(basic.date||"—")}</span></div></section>
    <section class="five-e-ideas"><article><strong>الفكرة العامة للوحدة</strong><p>${escapeHTML(basic.unit_general_idea||"")}</p></article><article><strong>الفكرة العامة للفصل</strong><p>${escapeHTML(basic.chapter_general_idea||"")}</p></article><article><strong>الفكرة الرئيسية للدرس</strong><p>${escapeHTML(basic.lesson_main_idea||"")}</p></article></section>
    <h3>جدول التعلم KWL</h3><section class="kwl-grid"><article><strong>ماذا أعرف؟</strong>${aiPlanList(kwl.what_i_know)}</article><article><strong>ماذا أريد أن أعرف؟</strong>${aiPlanList(kwl.what_i_want_to_know)}</article><article><strong>ماذا تعلمت؟</strong>${aiPlanList(kwl.what_i_learned)}</article></section>
    <article class="five-e-stage engage"><header><span>1</span><div><strong>التهيئة Engage</strong><small>أهلاً • إثارة واهتمام</small></div></header><div class="five-e-stage-grid"><section><b>نتاجات التعلم</b>${aiPlanList(engage.learning_outcomes)}</section><section><b>أسئلة التمهيد</b>${aiPlanList(engage.warmup_questions)}</section><section><b>ربط المفردات السابقة</b>${aiPlanList(engage.prior_vocabulary_connection)}</section><section><b>ألاحظ وأتساءل</b>${aiPlanList(engage.interest_observe_question)}</section></div></article>
    <article class="five-e-stage explore"><header><span>2</span><div><strong>الاستكشاف Explore</strong><small>${explore.inquiry_type==="OPEN"?"استقصاء مفتوح":"استقصاء موجه"}</small></div></header><p><b>هدف النشاط:</b> ${escapeHTML(explore.activity_goal||"")}</p><div class="five-e-stage-grid"><section><b>المواد والأدوات</b>${aiPlanList(explore.materials_tools)}</section><section><b>الإعداد المسبق</b>${aiPlanList(explore.prior_preparation)}</section><section><b>خطوات العمل</b>${aiPlanList(explore.work_steps)}</section><section><b>مرجع كتاب النشاط</b><p>${escapeHTML(explore.activity_book_reference||"")}</p></section></div></article>
    <article class="five-e-stage explain"><header><span>3</span><div><strong>الشرح والتفسير Explain</strong><small>الفكرة والمفردات والصور</small></div></header><p><b>الفكرة الرئيسية:</b> ${escapeHTML(explain.main_idea||"")} • <b>الكتاب:</b> ${escapeHTML(explain.textbook_page_reference||"")}</p><div class="five-e-stage-grid"><section><b>أسئلة توجيه الكتاب</b>${aiPlanList(explain.textbook_guiding_questions)}</section><section><b>مفردات السبورة</b>${aiPlanList(explain.board_vocabulary)}</section><section><b>الصور والأشكال والرسوم</b>${aiPlanList(explain.visual_questions)}</section><section><b>السبب والنتيجة</b>${aiPlanList(think.cause_and_effect)}<b>التفكير الناقد</b>${aiPlanList(think.critical_thinking)}</section></div></article>
    <article class="five-e-stage evaluate"><header><span>4</span><div><strong>التقويم Evaluate</strong><small>من 10 وربط سجل الدرجات</small></div></header><div class="five-e-stage-grid"><section><b>تطوير المفردات</b>${aiPlanList(evaluate.vocabulary_development)}</section><section><b>الخلفية العلمية</b><p>${escapeHTML(evaluate.scientific_background||"")}</p></section><section><b>ماذا تعلمت؟</b>${aiPlanList(evaluate.kwl_learned)}</section></div><div class="table-wrap"><table><thead><tr><th>السؤال</th><th>الإجابة المتوقعة</th><th>الدرجة</th></tr></thead><tbody>${(evaluate.assessment_items||[]).map(item=>`<tr><td>${escapeHTML(item.question)}</td><td>${escapeHTML(item.expected_answer)}</td><td>${item.score}</td></tr>`).join("")}<tr><th colspan="2">المجموع</th><th>${(evaluate.assessment_items||[]).reduce((sum,item)=>sum+Number(item.score||0),0)}/10</th></tr></tbody></table></div></article>
    <article class="five-e-stage elaborate"><header><span>5</span><div><strong>التوسع والإثراء Elaborate</strong><small>أسئلة الدرس والفصل</small></div></header><div class="five-e-stage-grid"><section><b>أسئلة الدرس</b>${aiPlanList(elaborate.lesson_questions)}</section><section><b>أسئلة الفصل</b>${aiPlanList(elaborate.chapter_questions)}</section><section><b>مهام إثرائية</b>${aiPlanList(elaborate.enrichment_tasks)}</section></div></article>
    ${showIntegration?'<div class="notice success"><strong>الربط التلقائي:</strong> عند إقرار الخطة يُنشأ تقويم علوم من 10، ومؤشرات مشاركة واستقصاء في السلوك، وتبقى الخطة مرتبطة بموعد الحصة في الجدول.</div>':""}
  </section>`;
}

function openAIPlanPreview(plan) {
  if(!plan)return;const generated=plan.generated_methods_json||{},tracks=plan.differentiated_tracks_json||{},weak=tracks.weak_intervention||{},average=tracks.core_average||{},advanced=tracks.advanced_enrichment||{};
  const methods=(generated.pedagogical_methods||[]).map(method=>`<article class="ai-method"><span>${method.id}</span><div><strong>${escapeHTML(method.method_name)}</strong><small>${escapeHTML(method.type)}</small><ol>${(method.execution_steps||[]).map(step=>`<li>${escapeHTML(step)}</li>`).join("")}</ol></div></article>`).join("");
  openModal("الخطة التدريسية الذكية",`<article class="ai-plan-preview"><div class="print-header" style="display:block"><h2>${escapeHTML(state.settings.schoolName)}</h2><p>${escapeHTML(state.settings.teacherName)} • ${escapeHTML(state.settings.academicYear)}</p></div><span class="pill">${formatServerPlanStatus(plan.status)}</span><h2>${escapeHTML(plan.concept_title||generated.concept_title||"")}</h2>${renderAI5EPlan(generated.five_e_science_plan)}<h3>طرائق التدريس العشر</h3><div class="ai-method-list">${methods}</div><h3>المسارات المتمايزة</h3><section class="differentiated-tracks"><article><strong>دعم التلميذ الضعيف</strong><p>${escapeHTML(weak.isolation_concept||"")}</p><p>${escapeHTML(weak.multisensory_activity||"")}</p><small>${weak.time_allocated_minutes||5} دقائق • ${escapeHTML(weak.cognitive_load_reduction_step||"")}</small></article><article><strong>المستوى المتوسط</strong><p>${escapeHTML(average.visual_representation||"")}</p><p>${escapeHTML(average.gamified_check||"")}</p></article><article><strong>الإثراء للمتقدم</strong><p>${escapeHTML(advanced.critical_inquiry_question||"")}</p><p>${escapeHTML(advanced.peer_leadership_task||"")}</p></article></section></article><div class="form-actions no-print"><button id="print-ai-plan" class="btn secondary">🖨️ طباعة</button>${plan.status==="DRAFT"?'<button id="approve-ai-plan" class="btn primary">إقرار الخطة وربطها</button>':""}${plan.status==="APPROVED"?'<button id="execute-ai-plan" class="btn primary">بدء تنفيذ الخطة</button>':""}${plan.status==="EXECUTED"?'<button id="feedback-ai-plan" class="btn primary">نتيجة التدخل العلاجي</button>':""}</div>`,root=>{
    root.querySelector("#print-ai-plan").onclick=printModal;
    root.querySelector("#approve-ai-plan")?.addEventListener("click",async event=>{event.target.disabled=true;try{const updated=await backendRequest(`/api/v1/plans/${plan.plan_id}/approve`,{method:"POST"});Object.assign(plan,updated);logOperation("إقرار خطة ذكية وربطها بالدرجات والسلوك والجدول",plan.concept_title);closeModal();openAIPlanPreview(plan);}catch(error){toast(error.message);event.target.disabled=false;}});
    root.querySelector("#execute-ai-plan")?.addEventListener("click",async event=>{event.target.disabled=true;try{const updated=await backendRequest(`/api/v1/plans/${plan.plan_id}/execute`,{method:"POST"});Object.assign(plan,updated);logOperation("تنفيذ خطة ذكية",plan.concept_title);closeModal();openAIPlanPreview(plan);}catch(error){toast(error.message);event.target.disabled=false;}});
    root.querySelector("#feedback-ai-plan")?.addEventListener("click",()=>{closeModal();startInterventionFeedback(plan);});
  });
}

async function startInterventionFeedback(plan) {
  try{const result=await backendRequest(`/api/v1/plans/${plan.plan_id}/interventions/pending`),pending=(result.items||[]).filter(item=>!item.answered);if(!pending.length){toast("لا توجد تدخلات علاجية معلقة");return;}openInterventionFeedbackStep(plan,pending,0);}catch(error){toast(error.message);}
}

function openInterventionFeedbackStep(plan,pupils,index) {
  const pupil=pupils[index];if(!pupil){toast("اكتمل تسجيل نتائج التدخلات");navigate("aiPlanner");return;}
  openModal("التغذية الراجعة",`<section class="intervention-step"><span>${index+1} / ${pupils.length}</span><h2>هل نجح التدخل العلاجي للتلميذ<br>${escapeHTML(pupil.full_name)}؟</h2><div class="field"><label>ملاحظات اختيارية</label><textarea id="intervention-notes"></textarea></div><div class="intervention-actions"><button class="btn success" data-result="yes">نعم، نجح</button><button class="btn danger" data-result="no">لا، يحتاج دعماً أعمق</button></div></section>`,root=>{
    root.querySelectorAll("[data-result]").forEach(button=>button.onclick=async()=>{root.querySelectorAll("button").forEach(value=>value.disabled=true);try{const succeeded=button.dataset.result==="yes",result=await backendRequest(`/api/v1/plans/${plan.plan_id}/interventions/${pupil.student_id}/feedback`,{method:"POST",body:{succeeded,notes:root.querySelector("#intervention-notes").value}});state.interventionFeedback.push({id:uid("feedback"),planId:plan.plan_id,studentId:pupil.student_id,succeeded,counterAfter:result.student?.intervention_counter||0,createdAt:new Date().toISOString()});if(result.notification)notify("ترقية مستوى التلميذ",result.notification,"improvement");else persist();closeModal();openInterventionFeedbackStep(plan,pupils,index+1);}catch(error){toast(error.message);root.querySelectorAll("button").forEach(value=>value.disabled=false);}});
  });
}

function renderTimetable() {
  const reversed=!!state.settings.scheduleReversed;
  const items=[
    ["📊","موجز اليوم","الحصص والتوقيت والمفرغون والمراقبون","todaySchedule"],
    ["🧑‍🏫","جدول المعلمين","اضغط اسم المعلم لعرض توزيع حصصه","teacherSchedules"],
    ["🗓️","الجدول الأسبوعي","الصفوف المفعّلة وحصصها من الأحد إلى الخميس","schedule"],
    ["📚","مواد وحصص","مواد الصفوف المفعّلة ومعلم كل مادة","subjectsPeriods"],
    ["⚙️","توليد الجدول","توزيع المدرسة كاملاً مع مراعاة التفريغ والمراقبة","scheduleGenerator"],
    ["👥","الكادر والقيود","المعلمون والتفريغ والمراقبة والبدائل","scheduleSettings"]
  ];
  el("main-content").innerHTML=`${renderHeader("الجدول المدرسي", "الإدارة الكاملة للدوام والحصص الأسبوعية")}
    <div class="notice"><strong>${reversed?"نظام ما بعد نصف السنة":"نظام ما قبل نصف السنة"}:</strong> الأحد والاثنين ${reversed?"صباحي":"مسائي"}، والثلاثاء إلى الخميس ${reversed?"مسائي":"صباحي"}. <span class="pill">صباحي ومسائي معاً</span></div>
    <section class="grid two feature-grid" style="margin-top:14px">${items.map(([e,t,s,g])=>`<button class="feature-card" data-go="${g}"><span class="emoji">${e}</span><span><strong>${t}</strong><small>${s}</small></span><span>‹</span></button>`).join("")}</section>`;
}

function scheduleItemForDate(key,date) {
  const base=state.schedule[key];if(!base)return null;const parts=key.split("|"),cls=byId(state.classes,parts[1]);if(!isScheduleSubjectVisible(base,cls))return null;const substitution=state.substitutions.find(x=>x.date===date&&x.scheduleKey===key);if(!substitution)return base;const teacher=byId(state.teachers,substitution.substituteTeacherId);return{...base,teacher:`${teacher?.name||"غير محدد"} (بديل)`,teacherId:substitution.substituteTeacherId,isSubstitution:true};
}

function renderTodaySchedule() {
  const todayName=new Intl.DateTimeFormat("ar-IQ",{weekday:"long"}).format(new Date()),dayIndex=DAYS.indexOf(todayName);
  if(dayIndex<0){el("main-content").innerHTML=`${renderHeader("موجز اليوم",fmtDate())}${emptyState("🏫","لا يوجد دوام اليوم","أيام الدوام من الأحد إلى الخميس.")}<button class="btn secondary" data-go="timetable">العودة</button>`;return;}
  const date=todayISO(),holiday=(state.calendar||[]).find(x=>x.date===date&&x.type==="عطلة"),shift=schoolShiftForDay(dayIndex),periods=buildPeriodTimes(shift),nowMin=new Date().getHours()*60+new Date().getMinutes();
  const current=periods.find(p=>nowMin>=p.startMin&&nowMin<p.endMin),next=periods.find(p=>nowMin<p.startMin);
  const focus=holiday?null:current||next,focusLabel=holiday?`عطلة: ${holiday.title}`:current?`الحصة ${ordinal(current.number)} جارية الآن`:next?`الحصة ${ordinal(next.number)} القادمة`:"انتهى الدوام اليوم";
  const rows=periods.map(p=>`<tr><td><strong>${ordinal(p.number)}</strong><small>${p.start}–${p.end}</small></td>${visibleClasses().map(cls=>{const key=`${shift}|${cls?.id||""}|${dayIndex}|${p.number}|slot`,item=scheduleItemForDate(key,date);return `<td>${item?`<strong>${escapeHTML(item.subject)}</strong><small>${escapeHTML(item.teacher||"")}${item.isSubstitution?' • طوارئ':''}</small>`:"—"}</td>`;}).join("")}</tr>`).join("");
  const released=state.releases.filter(r=>r.days.includes(dayIndex)&&(r.shift==="اليوم كاملاً"||r.shift===`${shift} فقط`)).map(r=>byId(state.teachers,r.teacherId)?.name).filter(Boolean);
  const monitors=(state.monitorSchedule?.[dayIndex]||[]).map(id=>byId(state.teachers,id)?.name).filter(Boolean);
  el("main-content").innerHTML=`${renderHeader("موجز اليوم",fmtDate())}
    <section class="hero live-period"><div class="today">دوام المدرسة الأصلية • ${shift}</div><h1>${focusLabel}</h1><div class="big-time">${focus?`${focus.start} – ${focus.end}`:"—"}</div><p>دوام المدرسة الفرعية اليوم: ${schoolShiftForDay(dayIndex,"secondary")}</p></section>
    <section class="dashboard-grid" style="margin-top:14px"><article class="card stat-card"><span class="label">المعلمون المفرغون</span><span class="value">${released.length}</span><span class="hint">${released.join("، ")||"لا يوجد"}</span></article><article class="card stat-card"><span class="label">المعلمون المراقبون</span><span class="value">${monitors.length}</span><span class="hint">${monitors.join("، ")||"لم يُحددوا"}</span></article></section>
    <h2 class="section-title">حصص اليوم</h2><div class="table-wrap"><table><thead><tr><th>الحصة</th>${visibleClasses().map(cls=>`<th>${classLabel(cls)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>
    <div class="toolbar no-print" style="margin-top:14px"><button class="btn secondary" data-go="timetable">العودة</button><button class="btn secondary" onclick="window.print()">🖨️ طباعة اليوم</button></div>`;
}

function renderTeacherSchedules() {
  const teacherId=routeContext.teacherId||"",teacher=byId(state.teachers,teacherId);
  if(!teacher){
    el("main-content").innerHTML=`${renderHeader("جداول المعلمين", "اختر المعلم لعرض توزيع حصصه الأسبوعية")}
      <div class="toolbar no-print"><button class="btn secondary" data-go="timetable">→ الجدول المدرسي</button><button id="add-teacher" class="btn primary">＋ إضافة معلم</button></div>
      ${state.teachers.length?`<div class="list teacher-list">${state.teachers.map((t,i)=>{const summary=teacherScheduleSummary(t.id);return `<button class="feature-card teacher-list-card" data-teacher-schedule="${t.id}"><span class="teacher-order">${i+1}</span><span><strong>${escapeHTML(t.name)}</strong><small>${summary.count} حصة • ${escapeHTML(summary.subjects||"لم تُحدد مادة داخل الجدول")}</small></span><span>‹</span></button>`;}).join("")}</div>`:emptyState("🧑‍🏫","لا يوجد معلمون","أضف أسماء المعلمين أولاً؛ تُحدد المواد والحصص داخل الجدول.")}`;
    el("add-teacher").onclick=()=>openTeacherForm();
    document.querySelectorAll("[data-teacher-schedule]").forEach(b=>b.onclick=()=>navigate("teacherSchedules",{teacherId:b.dataset.teacherSchedule}));
    return;
  }
  const teacherSummary=teacherScheduleSummary(teacherId);
  const rows=DAYS.map((day,dayIndex)=>{const shift=schoolShiftForDay(dayIndex),lessons=[];for(let p=1;p<=Number(state.settings.periodsPerDay);p++){const hit=Object.entries(state.schedule).find(([k,v])=>{const x=k.split("|");return v.teacherId===teacherId&&Number(x[2])===dayIndex&&Number(x[3])===p;});if(hit){const parts=hit[0].split("|"),cls=byId(state.classes,parts[1]),time=buildPeriodTimes(shift)[p-1];if(cls&&isClassVisible(cls))lessons.push(`${ordinal(p)} (${time.start}) — ${classLabel(cls)} — ${hit[1].subject}`);}}return `<tr><td>${day}<small>${shift}</small></td><td>${lessons.length?lessons.map(x=>`<div>${escapeHTML(x)}</div>`).join(""):"مفرغ من الحصص"}</td><td>${lessons.length}</td></tr>`;}).join("");
  el("main-content").innerHTML=`${renderHeader(`جدول ${teacher.name}`, `${teacherSummary.count} حصة • ${teacherSummary.subjects||"لم تُحدد المواد بعد"}`)}<div class="toolbar no-print"><button id="back-teachers" class="btn secondary">→ جميع المعلمين</button><button id="edit-current-teacher" class="btn secondary">تعديل الاسم</button><button class="btn secondary" onclick="window.print()">🖨️ طباعة</button></div><div class="print-header"><h2>${state.settings.schoolName}</h2><p>${teacher.name} • ${state.settings.academicYear}</p></div><div class="table-wrap"><table><thead><tr><th>اليوم</th><th>الحصص</th><th>العدد</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  el("back-teachers").onclick=()=>navigate("teacherSchedules");el("edit-current-teacher").onclick=()=>openTeacherForm(teacher);
}

function teacherScheduleSummary(teacherId) {
  const lessons=Object.values(state.schedule).filter(item=>item.teacherId===teacherId);
  const subjects=[...new Set(lessons.map(item=>item.subject).filter(Boolean))];
  return {count:lessons.length,subjects:subjects.join("، ")};
}

function renderScheduleSettings() {
  el("main-content").innerHTML=`${renderHeader("الكادر والقيود", "إعداد المعلمين والتفريغ والمراقبة والبدائل")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="timetable">→ الجدول المدرسي</button></div>
    <div class="notice">نظام الدوام وأوقات الحصص والاستراحة نُقلت إلى <strong>الإعدادات ← معلومات المدرسة ← الدوام والتوقيت</strong>.</div>
    <h2 class="section-title">إعدادات التوزيع</h2><section class="grid two feature-grid"><button class="feature-card" data-go="teacherSchedules"><span class="emoji">🧑‍🏫</span><span><strong>الكادر التدريسي</strong><small>${state.teachers.length} معلم</small></span><span>‹</span></button><button class="feature-card" data-go="releases"><span class="emoji">🚫</span><span><strong>المعلمون المفرغون</strong><small>يوم واحد أو عدة أيام</small></span><span>‹</span></button><button class="feature-card" data-go="monitors"><span class="emoji">👮</span><span><strong>جدول المراقبين</strong><small>يخفف التوليد حصصهم في يوم المراقبة</small></span><span>‹</span></button><button class="feature-card" data-go="substitutions"><span class="emoji">🔄</span><span><strong>غياب المعلمين والبدائل</strong><small>جدول طوارئ دون تغيير الجدول الأصلي</small></span><span>‹</span></button><button class="feature-card" data-go="calendar"><span class="emoji">📅</span><span><strong>التقويم المدرسي</strong><small>العطل والامتحانات والاجتماعات</small></span><span>‹</span></button><button class="feature-card" data-go="subjectsPeriods"><span class="emoji">📚</span><span><strong>مواد وحصص</strong><small>إعداد الصفوف الستة من صفحة واحدة</small></span><span>‹</span></button></section>`;
}

function renderSubjectsPeriods() {
  ensurePrimaryClasses();
  const cards=visibleClasses().map((cls,index)=>{
    const grade=cls.grade,rows=activeClassSubjectAssignments(cls).filter(row=>Number(row.weeklyCount)>0);
    const total=rows.reduce((sum,row)=>sum+Number(row.weeklyCount),0),target=classWeeklyTarget(cls),complete=rows.length&&total===target&&rows.every(row=>byId(state.teachers,row.teacherId));
    const details=rows.length?rows.map(row=>{const teacher=byId(state.teachers,row.teacherId);return `<span class="subject-period-pill"><strong>${escapeHTML(row.subject)}</strong><small>${escapeHTML(teacher?.name||"لم يُحدد المعلم")} • ${row.weeklyCount} حصة</small></span>`;}).join(""):'<span class="hint">لم تُضف المواد بعد.</span>';
    return `<article class="card subjects-overview-card ${complete?"complete":""}">
      <div class="subjects-overview-heading"><span class="class-number">${index+1}</span><div><h2>${classLabel(cls)}</h2><p>${total} من ${target} حصة • ${rows.length} من ${MAX_CLASS_SUBJECTS} مواد</p></div><span class="pill ${complete?"success":"warning"}">${complete?"مكتمل":"يحتاج إكمالاً"}</span></div>
      <div class="subject-period-list">${details}</div>
      <button class="btn ${complete?"secondary":"primary"} block" data-quota-class="${cls?.id||""}">${complete?"تعديل المواد والحصص":"إعداد المواد والحصص"}</button>
    </article>`;
  }).join("");
  el("main-content").innerHTML=`${renderHeader("مواد وحصص", "مواد الصفوف الستة ومعلم كل مادة وعدد حصصها في مكان واحد")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="timetable">→ الجدول المدرسي</button><button class="btn primary" data-go="scheduleGenerator">⚙️ الانتقال إلى توليد الجدول</button></div>
    <div class="notice">أكمل مجموع حصص كل صف واختر معلم كل مادة. يعتمد مولد الجدول هذه البيانات مباشرةً.</div>
    <section class="subjects-overview-grid">${cards}</section>`;
  document.querySelectorAll("[data-quota-class]").forEach(button=>button.onclick=()=>openQuotaForm(button.dataset.quotaClass));
}

function releaseAppliesToSlot(teacherId,day,shift) {
  return state.releases.some(item=>item.teacherId===teacherId&&item.days.includes(day)&&(item.shift==="اليوم كاملاً"||item.shift===`${shift} فقط`));
}

function teacherMonitorDays(teacherId) {
  const teacher=byId(state.teachers,teacherId),days=new Set(teacher?.monitorDays||[]);
  DAYS.forEach((_,day)=>{if((state.monitorSchedule?.[day]||[]).includes(teacherId))days.add(day);});
  return [...days];
}

function teacherAvailableSlotCount(teacherId) {
  let total=0;
  DAYS.forEach((_,day)=>{const shift=schoolShiftForDay(day);if(!releaseAppliesToSlot(teacherId,day,shift))total+=Number(state.settings.periodsPerDay);});
  return total;
}

function wholeScheduleReadiness() {
  const classRows=[],issues=[],teacherLoads=new Map();
  for(const cls of visibleClasses()){
    const assignments=activeClassSubjectAssignments(cls).filter(row=>Number(row.weeklyCount)>0),total=assignments.reduce((sum,row)=>sum+Number(row.weeklyCount),0),target=classWeeklyTarget(cls);
    const missingTeachers=assignments.filter(row=>!row.teacherId||!byId(state.teachers,row.teacherId));
    const problems=[];
    if(!assignments.length)problems.push("لم تُضف المواد");
    if(total!==target)problems.push(`المجموع ${total} من ${target}`);
    if(missingTeachers.length)problems.push(`معلم غير محدد لـ ${missingTeachers.map(row=>row.subject).join("، ")}`);
    assignments.forEach(row=>teacherLoads.set(row.teacherId,(teacherLoads.get(row.teacherId)||0)+Number(row.weeklyCount)));
    classRows.push({cls,assignments,total,target,problems,ready:!problems.length});
    problems.forEach(problem=>issues.push(`${classLabel(cls)}: ${problem}`));
  }
  const teacherLoadDetails=[];
  for(const [teacherId,load] of teacherLoads){
    if(!teacherId)continue;
    const available=teacherAvailableSlotCount(teacherId),teacher=byId(state.teachers,teacherId),monitorDays=teacherMonitorDays(teacherId);
    if(load>available)issues.push(`${teacher?.name||"معلم غير محدد"}: نصابه ${load} ويتاح له ${available} فقط بسبب التفريغ`);
    teacherLoadDetails.push({teacherId,teacherName:teacher?.name||"معلم غير محدد",assigned:load,available,remaining:available-load,monitorDays,releasedDays:DAYS.map((_,day)=>day).filter(day=>releaseAppliesToSlot(teacherId,day,schoolShiftForDay(day)))});
  }
  return {ready:issues.length===0,issues,classRows,teacherLoads,teacherLoadDetails,totalLessons:classRows.reduce((sum,row)=>sum+row.total,0)};
}

function seededScheduleNoise(attempt,taskIndex,day,period) {
  const raw=Math.sin((attempt+1)*92821+(taskIndex+1)*68917+(day+1)*193+(period+1)*389)*43758.5453;
  return raw-Math.floor(raw);
}

function hasAdjacentMathLesson(schedule,{shift,classId,day,period,exceptKey=""}) {
  return Object.entries(schedule||{}).some(([otherKey,item])=>{
    if(otherKey===exceptKey||item?.classId!==classId||item?.subject!=="الرياضيات")return false;
    const parts=otherKey.split("|");
    return parts.length===5&&parts[0]===shift&&Number(parts[2])===Number(day)&&Math.abs(Number(parts[3])-Number(period))===1;
  });
}

function buildWholeSchoolSchedule(maxAttempts=90) {
  const readiness=wholeScheduleReadiness();
  if(!readiness.ready)return {schedule:null,unresolved:[],readiness};
  const teacherLoads=readiness.teacherLoads,tasks=[];
  readiness.classRows.forEach(({cls,assignments})=>assignments.forEach(row=>{for(let index=0;index<Number(row.weeklyCount);index++)tasks.push({id:`${cls.id}|${row.id}|${index}`,classId:cls.id,grade:cls.grade,subject:row.subject,teacherId:row.teacherId,index});}));
  let best=null;
  for(let attempt=0;attempt<Math.max(1,maxAttempts);attempt++){
    const draft={},teacherBusy=new Set(),sportBusy=new Set();let preferenceScore=0;
    const ordered=tasks.slice().sort((a,b)=>{
      const aPressure=(teacherLoads.get(a.teacherId)||0)/Math.max(1,teacherAvailableSlotCount(a.teacherId)),bPressure=(teacherLoads.get(b.teacherId)||0)/Math.max(1,teacherAvailableSlotCount(b.teacherId));
      return bPressure-aPressure||scheduleTaskPriority(byId(state.classes,b.classId),b.subject)-scheduleTaskPriority(byId(state.classes,a.classId),a.subject)||seededScheduleNoise(attempt,tasks.indexOf(a),0,0)-seededScheduleNoise(attempt,tasks.indexOf(b),0,0);
    });
    const unresolved=[];
    ordered.forEach((task,taskIndex)=>{
      const cls=byId(state.classes,task.classId),monitorDays=teacherMonitorDays(task.teacherId),candidates=[];
      for(let day=0;day<DAYS.length;day++)for(let period=1;period<=Number(state.settings.periodsPerDay);period++){
        const shift=schoolShiftForDay(day),key=`${shift}|${task.classId}|${day}|${period}|slot`,busyKey=`${task.teacherId}|${day}|${period}`,sportKey=`${day}|${period}`;
        if(draft[key]||teacherBusy.has(busyKey)||releaseAppliesToSlot(task.teacherId,day,shift)||(task.subject==="الرياضة"&&sportBusy.has(sportKey))||(cls?.grade==="الأول"&&task.subject==="اللغة العربية"&&![1,2].includes(period)))continue;
        if(task.subject==="الرياضيات"&&hasAdjacentMathLesson(draft,{shift,classId:task.classId,day,period}))continue;
        const sameSubjectDay=Object.entries(draft).filter(([otherKey,value])=>value.classId===task.classId&&value.subject===task.subject&&Number(otherKey.split("|")[2])===day).length;
        const classDay=Object.entries(draft).filter(([otherKey,value])=>value.classId===task.classId&&Number(otherKey.split("|")[2])===day).length;
        const teacherDay=Object.entries(draft).filter(([otherKey,value])=>value.teacherId===task.teacherId&&Number(otherKey.split("|")[2])===day).length;
        let score=sameSubjectDay*18+classDay*3+teacherDay*4+period*.12+seededScheduleNoise(attempt,taskIndex,day,period)*3;
        if(monitorDays.includes(day))score+=58+teacherDay*14;
        if(cls?.grade==="الأول"&&task.subject==="اللغة العربية"){
          const companion=draft[`${shift}|${task.classId}|${day}|${period===1?2:1}|slot`];
          score += [1,2].includes(period)?-28:24;
          if([1,2].includes(period)&&companion?.subject==="اللغة العربية")score-=72;
        }
        if(task.subject==="اللغة الإنجليزية"&&shift==="مسائي"){
          const sixthCount=Object.entries(draft).filter(([otherKey,value])=>value.teacherId===task.teacherId&&value.subject==="اللغة الإنجليزية"&&otherKey.split("|")[0]==="مسائي"&&Number(otherKey.split("|")[3])===6).length;
          if(period===6&&sixthCount<3)score-=30;else if(period===6)score+=12;
        }
        candidates.push({key,busyKey,sportKey,day,period,score});
      }
      candidates.sort((a,b)=>a.score-b.score||a.day-b.day||a.period-b.period);
      const chosen=candidates[0];
      if(!chosen){unresolved.push(task);return;}
      const teacher=byId(state.teachers,task.teacherId);
      draft[chosen.key]={subject:task.subject,classId:task.classId,className:classLabel(cls),teacherId:task.teacherId,teacher:teacher?.name||"",generated:true,updatedAt:new Date().toISOString()};
      teacherBusy.add(chosen.busyKey);if(task.subject==="الرياضة")sportBusy.add(chosen.sportKey);preferenceScore+=chosen.score;
    });
    const candidate={schedule:draft,unresolved,score:unresolved.length*1000000+preferenceScore,readiness};
    if(!best||candidate.score<best.score)best=candidate;
    if(!unresolved.length&&attempt>=24)break;
  }
  return best;
}

function storeFullSchedule(reason="حفظ يدوي") {
  if(!Object.keys(state.schedule).length){toast("لا يوجد جدول لحفظه");return false;}
  const at=new Date().toISOString();
  state.savedFullSchedule={id:uid("full_schedule"),at,academicYear:state.settings.academicYear,phase:state.settings.scheduleReversed?"بعد نصف السنة":"قبل نصف السنة",schedule:structuredClone(state.schedule)};
  state.settings.lastFullScheduleSavedAt=at;
  logOperation("حفظ الجدول المدرسي كاملاً",`${reason} • ${Object.keys(state.schedule).length} حصة`);
  return true;
}

function fullSchedulePrintMarkup() {
  const phase=state.settings.scheduleReversed?"بعد نصف السنة":"قبل نصف السنة";
  const header=`<tr><th rowspan="2" class="lesson-column">الدرس</th>${visibleClasses().map(cls=>`<th colspan="2">${classLabel(cls)}</th>`).join("")}</tr><tr>${visibleClasses().map(()=>"<th>المادة</th><th>المعلم</th>").join("")}</tr>`;
  const body=DAYS.map((day,dayIndex)=>{
    const shift=schoolShiftForDay(dayIndex),times=buildPeriodTimes(shift);
    const lessons=times.map(period=>`<tr><th class="lesson-column"><strong>${ordinal(period.number)}</strong><small>${period.start}–${period.end}</small></th>${visibleClasses().map(cls=>{const storedItem=state.schedule[`${shift}|${cls.id}|${dayIndex}|${period.number}|slot`],item=isScheduleSubjectVisible(storedItem,cls)?storedItem:null;return `<td class="print-subject">${item?escapeHTML(item.subject):"—"}</td><td class="print-teacher">${item?escapeHTML(item.teacher||"—"):"—"}</td>`;}).join("")}</tr>`).join("");
    return `<tr class="print-day-title"><th colspan="${1+visibleClasses().length*2}">جدول يوم ${day} — الدوام ${shift}</th></tr>${lessons}`;
  }).join("");
  return `<section class="full-schedule-print print-only"><header><h1>${escapeHTML(state.settings.schoolName)}</h1><h2>جدول توزيع حصص الدروس — ${escapeHTML(state.settings.academicYear)}</h2><p>${phase} • المدرسة الأصلية • ${escapeHTML(state.settings.teacherName)}</p></header><table class="full-schedule-table"><thead>${header}</thead><tbody>${body}</tbody></table><footer>طُبع من تطبيق مساعد المعلم • ${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium"}).format(new Date())}</footer></section>`;
}

function printFullSchedulePDF() {
  if(!Object.keys(state.schedule).length){toast("ولّد الجدول أو أدخل الحصص أولاً");return;}
  document.body.classList.add("printing-full-schedule");
  window.print();
  setTimeout(()=>document.body.classList.remove("printing-full-schedule"),1500);
}

function renderScheduleGenerator() {
  ensurePrimaryClasses();
  const readiness=wholeScheduleReadiness(),saved=state.savedFullSchedule,lessonCount=Object.keys(state.schedule).length;
  const rows=readiness.classRows.map(({cls,total,target,assignments,ready,problems})=>`<article class="generator-class-row ${ready?"ready":""}"><span class="class-number">${GRADES.indexOf(cls.grade)+1}</span><div><strong>${classLabel(cls)}</strong><small>${assignments.length} مواد • ${total} من ${target} حصة${problems.length?` • ${escapeHTML(problems.join("، "))}`:""}</small></div><button class="btn small ${ready?"secondary":"warning"}" data-generator-quota="${cls.id}">${ready?"تعديل":"إكمال"}</button></article>`).join("");
  const savedLabel=saved?.at?new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(saved.at)):"لم يُحفظ جدول كامل بعد";
  el("main-content").innerHTML=`${renderHeader("توليد الجدول", "توزيع جدول المدرسة كاملاً بصورة تلقائية")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="timetable">→ الجدول المدرسي</button><button class="btn secondary" data-go="subjectsPeriods">📚 مواد وحصص</button></div>
    <section class="card generator-hero"><div><span class="pill ${readiness.ready?"success":"warning"}">${readiness.ready?"جاهز للتوليد":"توجد بيانات ناقصة"}</span><h2>${readiness.totalLessons} حصة مطلوبة للصفوف المفعّلة</h2><p>التفريغ يمنع إسناد الحصص، ويُخفّض النظام حصص المعلم في يوم مراقبته قدر الإمكان.</p></div><span class="generator-icon">⚙️</span></section>
    ${readiness.issues.length?`<div class="notice warning" style="margin-top:12px"><strong>أكمل ما يأتي:</strong><ul>${readiness.issues.map(issue=>`<li>${escapeHTML(issue)}</li>`).join("")}</ul></div>`:""}
    <h2 class="section-title">جاهزية الصفوف</h2><div class="generator-class-list">${rows}</div>
    <section class="card generator-actions no-print"><button id="generate-full-schedule" class="btn primary block" ${readiness.ready?"":"disabled"}>⚙️ توليد الجدول الكامل وحفظه</button><div class="grid two"><button id="save-full-schedule" class="btn secondary" ${lessonCount?"":"disabled"}>💾 حفظ الجدول الحالي كاملاً</button><button id="print-full-schedule" class="btn secondary" ${lessonCount?"":"disabled"}>📄 حفظ PDF / طباعة</button></div><button class="btn secondary block" data-go="schedule">عرض الجدول الأسبوعي الكامل</button><p class="hint">آخر حفظ: ${escapeHTML(savedLabel)} • الجدول الحالي: ${lessonCount} حصة</p></section>
    ${fullSchedulePrintMarkup()}`;
  document.querySelectorAll("[data-generator-quota]").forEach(button=>button.onclick=()=>openQuotaForm(button.dataset.generatorQuota));
  el("save-full-schedule")?.addEventListener("click",()=>{if(storeFullSchedule("حفظ من صفحة التوليد")){toast("تم حفظ الجدول كاملاً");renderScheduleGenerator();}});
  el("print-full-schedule")?.addEventListener("click",printFullSchedulePDF);
  el("generate-full-schedule")?.addEventListener("click",event=>{
    const button=event.currentTarget;if(!confirm("سيُعاد إنشاء جدول المدرسة كاملاً مع الاحتفاظ بنسخة للتراجع. هل تتابع؟"))return;
    button.disabled=true;button.textContent="جارٍ توزيع الحصص…";
    setTimeout(()=>{
      const result=buildWholeSchoolSchedule();
      if(!result?.schedule||result.unresolved.length){button.disabled=false;button.textContent="⚙️ توليد الجدول الكامل وحفظه";toast(`تعذر توزيع ${result?.unresolved?.length||readiness.totalLessons} حصة؛ راجع أنصبة المعلمين والتفريغ`);return;}
      rememberSchedule("قبل توليد الجدول الكامل");state.schedule=Object.fromEntries(Object.entries(result.schedule).map(([key,item])=>[key,{...item,subjectId:item.subjectId||subjectIdForName(item.subject)}]));storeFullSchedule("توليد آلي كامل");
      notify("اكتمل توليد الجدول",`تم توزيع وحفظ ${Object.keys(state.schedule).length} حصة لجميع الصفوف.`,"info");toast("تم توليد الجدول الكامل وحفظه بنجاح");renderScheduleGenerator();
    },60);
  });
}

function reverseSchoolShifts() {
  const next=!state.settings.scheduleReversed;
  if(!confirm(next?"اعتماد نظام ما بعد نصف السنة: الأحد والاثنين صباحي والثلاثاء إلى الخميس مسائي؟":"العودة إلى نظام ما قبل نصف السنة؟"))return;
  state.settings.scheduleReversed=next;
  const remapped={};for(const [key,value] of Object.entries(state.schedule)){const p=key.split("|");if(p.length===5){p[0]=schoolShiftForDay(Number(p[2]));remapped[p.join("|")]=value;}else remapped[key]=value;}state.schedule=remapped;
  logOperation("تغيير مرحلة الدوام",next?"ما بعد نصف السنة: الأحد والاثنين مسائي، والثلاثاء إلى الخميس صباحي":"ما قبل نصف السنة: الأحد والاثنين صباحي، والثلاثاء إلى الخميس مسائي");syncNativeBellSchedule();notify("تم تغيير نظام الدوام","تم تحديث الجدول والتوقيتات والتنبيهات وفق مرحلة السنة الدراسية.","warning");renderScheduleSettings();
}

function validateMonitorAssignments(next,teachers=state.teachers) {
  for(let day=0;day<DAYS.length;day++){
    const ids=Array.isArray(next?.[day])?next[day].filter(Boolean):[];
    if(ids.length>4)return {error:`لا يمكن تعيين أكثر من أربعة مراقبين يوم ${DAYS[day]}.`};
    if(new Set(ids).size!==ids.length)return {error:`يوجد معلم مكرر يوم ${DAYS[day]}.`};
    if(ids.some(id=>!teachers.some(teacher=>teacher.id===id)))return {error:`يوجد معلم غير معروف في مراقبة يوم ${DAYS[day]}.`};
  }
  return {valid:true};
}

function renderMonitors() {
  const rows=DAYS.map((day,i)=>`<tr><td><strong>${day}</strong><small>${schoolShiftForDay(i)}</small></td>${[0,1,2,3].map(slot=>`<td><select class="table-select monitor-select" data-day="${i}" data-slot="${slot}"><option value="">اختياري</option>${state.teachers.map(t=>`<option value="${t.id}" ${(state.monitorSchedule?.[i]||[])[slot]===t.id?"selected":""}>${escapeHTML(t.name)}</option>`).join("")}</select></td>`).join("")}</tr>`).join("");
  el("main-content").innerHTML=`${renderHeader("جدول المراقبين", "حتى أربعة مراقبين اختياريين لكل يوم")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="scheduleSettings">→ إعدادات الجدول</button><button id="save-monitors" class="btn primary">حفظ الجدول</button><button class="btn secondary" onclick="window.print()">🖨️ طباعة</button></div><div class="print-header"><h2>${state.settings.schoolName}</h2><p>جدول المراقبين • ${state.settings.academicYear}</p></div><div class="table-wrap"><table><thead><tr><th>اليوم</th><th>المراقب الأول</th><th>المراقب الثاني</th><th>المراقب الثالث</th><th>المراقب الرابع</th></tr></thead><tbody>${rows}</tbody></table></div><p class="hint">يمكن ترك أي خانة فارغة. يخفف التوزيع حصص المعلم في يوم مراقبته قدر الإمكان.</p>`;
  el("save-monitors").onclick=()=>{const next={};for(let day=0;day<DAYS.length;day++)next[day]=[...document.querySelectorAll(`.monitor-select[data-day="${day}"]`)].map(x=>x.value).filter(Boolean);const validation=validateMonitorAssignments(next);if(validation.error){toast(validation.error);return;}const previous=state;state=structuredClone(previous);state.monitorSchedule=next;state.teachers.forEach(t=>t.monitorDays=DAYS.map((_,i)=>i).filter(i=>(next[i]||[]).includes(t.id)));if(!logOperation("تعديل جدول المراقبين","تم حفظ المراقبين من الأحد إلى الخميس")){state=previous;toast("تعذر حفظ جدول المراقبين؛ أُعيدت البيانات إلى آخر حالة محفوظة.");return;}toast("تم حفظ جدول المراقبين");renderMonitors();};
}

function ordinal(n) {
  return ["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة"][n] || String(n);
}

function parseClock(value) {
  const [h,m] = String(value).split(":").map(Number);
  return h*60+m;
}

function clock(min) {
  const h24 = Math.floor(min/60)%24;
  const m = min%60;
  const suffix = h24 < 12 ? "ص" : "م";
  const h = h24%12 || 12;
  return `${h}:${String(m).padStart(2,"0")} ${suffix}`;
}

function buildPeriodTimes(shift) {
  let cursor = parseClock(shift === "صباحي" ? state.settings.morningStart : state.settings.eveningStart);
  const breakEnabled = shift === "صباحي" ? state.settings.morningBreakEnabled : state.settings.eveningBreakEnabled;
  const rows = [];
  for (let i=1; i<=Number(state.settings.periodsPerDay); i++) {
    const startMin = cursor;
    const endMin = cursor + Number(state.settings.periodMinutes);
    rows.push({number:i,startMin,endMin,start:clock(startMin),end:clock(endMin)});
    cursor = endMin;
    if (i < Number(state.settings.periodsPerDay)) {
      cursor += breakEnabled && i === Number(state.settings.breakAfter)
        ? Number(state.settings.breakMinutes)
        : Number(state.settings.periodGapMinutes || 0);
    }
  }
  return rows;
}

function renderWeeklySchedule() {
  ensurePrimaryClasses();
  if(routeContext.classId){renderSchedule();return;}
  const dayCards=DAYS.map((day,dayIndex)=>{
    const shift=schoolShiftForDay(dayIndex),times=buildPeriodTimes(shift);
    const rows=times.map(p=>`<tr><td><strong>${ordinal(p.number)}</strong><small>${p.start}–${p.end}</small></td>${visibleClasses().map(cls=>{
      const key=`${shift}|${cls?.id||""}|${dayIndex}|${p.number}|slot`,storedItem=state.schedule[key],item=isScheduleSubjectVisible(storedItem,cls)?storedItem:null;
      return `<td class="schedule-cell" data-schedule-key="${key}">${item?`<strong>${escapeHTML(item.subject)}</strong><small>${escapeHTML(item.teacher||"")}</small>`:'<span class="hint">＋</span>'}</td>`;
    }).join("")}</tr>`).join("");
    return `<section class="card day-schedule"><div class="day-heading"><h2>${day}</h2><span class="pill ${shift==="صباحي"?"success":"warning"}">${shift}</span></div><div class="table-wrap"><table><thead><tr><th>الحصة</th>${visibleClasses().map(cls=>`<th>${classLabel(cls)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }).join("");
  el("main-content").innerHTML=`<div class="schedule-screen no-print">${renderHeader("الجدول الأسبوعي", "حصص الأسبوع للصفوف المفعّلة مع توقيتها")}
    <div class="toolbar"><button id="back-timetable" class="btn secondary">→ الجدول المدرسي</button><div class="field"><label>تعديل جدول صف</label><select id="edit-class-schedule"><option value="">اختر الصف</option>${visibleClasses().map(c=>`<option value="${c.id}">${classLabel(c)}</option>`).join("")}</select></div><button id="teacher-releases" class="btn warning">🚫 تفريغ المعلمين</button><button id="open-generator" class="btn primary">⚙️ توليد الجدول</button><button id="print-all-schedule" class="btn secondary">📄 حفظ PDF / طباعة</button></div>
    ${dayCards}</div>${fullSchedulePrintMarkup()}`;
  el("back-timetable").onclick=()=>navigate("timetable");
  el("edit-class-schedule").onchange=e=>{if(e.target.value)navigate("schedule",{classId:e.target.value});};
  el("teacher-releases").onclick=()=>navigate("releases");
  el("open-generator").onclick=()=>navigate("scheduleGenerator");
  el("print-all-schedule").onclick=printFullSchedulePDF;
  document.querySelectorAll("[data-schedule-key]").forEach(cell=>cell.onclick=()=>openScheduleEditor(cell.dataset.scheduleKey));
}

function renderSchedule() {
  ensurePrimaryClasses();
  const classId = routeContext.classId || visibleClasses()[0]?.id || "";
  const selectedClass = byId(state.classes,classId);
  let cells = `<div class="head">الحصة</div>${DAYS.map((d,i)=>`<div class="head">${d}<br><small>${schoolShiftForDay(i)}</small></div>`).join("")}`;
  for (let period=1;period<=Number(state.settings.periodsPerDay);period++) {
    cells += `<div class="head">${ordinal(period)}</div>`;
    for (let day=0; day<5; day++) {
      const shift=schoolShiftForDay(day),time=buildPeriodTimes(shift)[period-1],key = `${shift}|${classId}|${day}|${period}|slot`,storedItem = state.schedule[key],item = isScheduleSubjectVisible(storedItem,selectedClass)?storedItem:null;
      cells += `<div class="schedule-cell" data-schedule-key="${key}"><small>${time.start}–${time.end}</small>${item ? `<div class="subject">${escapeHTML(item.subject)}</div><div class="meta">${escapeHTML(item.teacher || "")}</div>` : '<span class="hint">+ إضافة</span>'}</div>`;
    }
  }
  el("main-content").innerHTML = `${renderHeader(`تعديل ${classLabel(selectedClass)}`, "تعديل يدوي أو توزيع آلي مع كشف التعارضات")}
    <div class="toolbar no-print"><button id="back-weekly" class="btn secondary">→ الجدول الأسبوعي</button><div class="field"><label>الصف</label><select id="schedule-class">${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><button id="configure-quotas" class="btn secondary">مواد وحصص</button><button id="generate-class-schedule" class="btn primary">⚙️ توليد جدول الصف</button><button id="undo-schedule" class="btn secondary" ${state.scheduleHistory.length?"":"disabled"}>↶ تراجع (${state.scheduleHistory.length})</button></div>
    ${selectedClass?`<div class="notice">${classLabel(selectedClass)} • مجموع الحصص المطلوبة: ${Object.values(selectedClass.subjectQuotas||{}).reduce((a,b)=>a+Number(b||0),0)} من ${classWeeklyTarget(selectedClass)}</div>`:""}
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${state.settings.teacherName} • ${state.settings.academicYear}</p></div>
    <div class="table-wrap"><div class="schedule-grid">${cells}</div></div>
    <div class="toolbar no-print" style="margin-top:14px"><button class="btn secondary" id="print-schedule">🖨️ طباعة</button><button class="btn danger" id="clear-schedule">مسح جدول الصف</button></div>`;
  el("back-weekly").onclick=()=>navigate("schedule");
  el("schedule-class").onchange=e=>navigate("schedule",{classId:e.target.value});
  document.querySelectorAll("[data-schedule-key]").forEach(cell => cell.onclick=()=>openScheduleEditor(cell.dataset.scheduleKey));
  el("print-schedule").onclick = () => window.print();
  el("configure-quotas").onclick=()=>navigate("subjectsPeriods",{classId});
  el("generate-class-schedule").onclick=()=>generateClassSchedule(classId);
  el("undo-schedule").onclick=undoSchedule;
  el("clear-schedule").onclick=() => {
    if (!confirm(`هل تريد مسح جدول ${classLabel(selectedClass)}؟`)) return;
    rememberSchedule("مسح جدول صف");
    Object.keys(state.schedule).filter(k => k.split("|")[1]===classId).forEach(k => delete state.schedule[k]);
    logOperation("مسح جدول صف", classLabel(selectedClass)); notify("تغيير الجدول",`تم مسح جدول ${classLabel(selectedClass)}.`,"warning");
    renderSchedule();
  };
}

function openScheduleEditor(key) {
  const current = state.schedule[key] || {};
  const [shift,classId,day,period] = key.split("|");
  const cls=byId(state.classes,classId);
  const subjectOptions=classSubjectOptions(cls);
  if(current.subject&&!subjectOptions.includes(current.subject))subjectOptions.unshift(current.subject);
  const configuredTeacher=current.teacherId||classSubjectAssignments(cls).find(row=>row.subject===current.subject)?.teacherId||"";
  const body = `
    <form id="schedule-form">
      <div class="notice">${classLabel(cls)} • ${DAYS[Number(day)]} • الحصة ${ordinal(Number(period))}</div>
      <div class="field"><label>المادة</label><select name="subject"><option value="">اختر المادة</option>${subjectOptions.map(s=>`<option ${current.subject===s?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div>
      <div class="field"><label>المعلم</label><select name="teacherId"><option value="">دون تحديد</option>${state.teachers.map(t=>`<option value="${t.id}" ${configuredTeacher===t.id?"selected":""}>${escapeHTML(t.name)}</option>`).join("")}</select></div>
      <p class="hint">تُسجَّل المادة وعدد حصص المعلم من الخانات المحفوظة في الجدول تلقائياً.</p>
      <div class="form-actions"><button class="btn primary" type="submit">حفظ الحصة</button>${current.subject?'<button class="btn danger" type="button" id="delete-cell">حذف</button>':""}</div>
    </form>`;
  openModal("تعديل الحصة", body, root => {
    const subjectSelect=root.querySelector('[name="subject"]'),teacherSelect=root.querySelector('[name="teacherId"]');
    subjectSelect.onchange=()=>{const preferred=classSubjectAssignments(cls).find(row=>row.subject===subjectSelect.value)?.teacherId;if(preferred)teacherSelect.value=preferred;};
    root.querySelector("#schedule-form").onsubmit = event => {
      event.preventDefault();
      const fd = new FormData(event.currentTarget);
      const subject = String(fd.get("subject")||"");
      if (!subject) { toast("اختر المادة أولاً"); return; }
      const teacherId=String(fd.get("teacherId")||""); const teacher=byId(state.teachers,teacherId);
      const problem=validateScheduleAssignment({key,shift,classId,day:Number(day),period:Number(period),subject,teacherId});
      if(problem.hard){toast(problem.hard);return;} if(problem.warning&&!confirm(`${problem.warning}\nهل تريد الحفظ رغم ذلك؟`))return;
      rememberSchedule(current.subject ? "تعديل حصة" : "إضافة حصة");
      state.schedule[key] = {subject,subjectId:subjectIdForName(subject),classId,teacherId,teacher:teacher?.name||"",updatedAt:new Date().toISOString()};
      logOperation(current.subject ? "تعديل حصة" : "إضافة حصة", `${DAYS[Number(day)]}، ${ordinal(Number(period))}: ${subject}`);
      notify("تغيير الجدول",`${classLabel(cls)} • ${DAYS[Number(day)]} • الحصة ${ordinal(Number(period))}: ${subject}`);
      closeModal(); routeContext.classId?renderSchedule():renderWeeklySchedule();
    };
    const del = root.querySelector("#delete-cell");
    if (del) del.onclick = () => { rememberSchedule("حذف حصة"); delete state.schedule[key]; logOperation("حذف حصة", `${DAYS[Number(day)]}، ${ordinal(Number(period))}`); notify("تغيير الجدول",`${classLabel(cls)} • حُذفت حصة ${DAYS[Number(day)]} ${ordinal(Number(period))}.`,"warning"); closeModal(); routeContext.classId?renderSchedule():renderWeeklySchedule(); };
  });
}

function validateScheduleAssignment({key,shift,classId,day,period,subject,teacherId}) {
  const cls=byId(state.classes,classId); const teacher=byId(state.teachers,teacherId);
  if(teacherId){
    const conflict=Object.entries(state.schedule).find(([k,v])=>k!==key&&v.teacherId===teacherId&&(()=>{const p=k.split("|");return p.length===5&&p[0]===shift&&Number(p[2])===day&&Number(p[3])===period;})());
    if(conflict)return {hard:`المعلم ${teacher?.name||""} لديه حصة أخرى في الوقت نفسه.`};
    if(releaseAppliesToSlot(teacherId,day,shift))return {hard:`المعلم ${teacher?.name||""} مفرغ في هذا اليوم والدوام.`};
  }
  if(subject==="الرياضة"){
    const pe=Object.entries(state.schedule).find(([k,v])=>k!==key&&v.subject==="الرياضة"&&(()=>{const p=k.split("|");return p.length===5&&p[0]===shift&&Number(p[2])===day&&Number(p[3])===period;})());
    if(pe)return {hard:"ملعب الرياضة مستخدم لصف آخر في الوقت نفسه."};
  }
  if(cls?.grade==="الأول"&&subject==="اللغة العربية"&&![1,2].includes(period))return {hard:"اللغة العربية للصف الأول مخصصة للحصتين الأولى والثانية فقط."};
  if(subject==="الرياضيات"&&hasAdjacentMathLesson(state.schedule,{shift,classId,day,period,exceptKey:key}))return {hard:"لا يجوز وضع حصتي رياضيات متتاليتين للشعبة نفسها."};
  if(teacherMonitorDays(teacherId).includes(day))return {warning:"هذا يوم مراقبة المعلم؛ يُفضّل تخفيف حصصه."};
  return {};
}

function openQuotaForm(classId) {
  ensurePrimaryClasses();
  const cls=byId(state.classes,classId); if(!cls)return;
  const returnRoute=currentRoute,returnContext={...routeContext};
  const activeForClass=activeSubjectsForGrade(GRADES.indexOf(cls.grade)+1),existing=classSubjectAssignments(cls).filter(row=>{const subject=subjectById(row.subjectId)||subjectByName(row.subject);return subject?subject.active!==false&&activeForClass.some(item=>item.id===subject.id):Number(row.weeklyCount)>0||!!row.teacherId;});
  const starterSubjects=activeForClass.map(subject=>({id:uid("subject"),subjectId:subject.id,subject:subject.name,teacherId:"",weeklyCount:0}));
  const draft=(existing.length?existing:starterSubjects).map(row=>({...row}));
  const capacity=Number(state.settings.periodsPerDay)*DAYS.length;
  openModal(`مواد وحصص ${classLabel(cls)}`,`<form id="quota-form" class="quota-form">
    <button id="copy-quota-to-all" class="btn copy-all-subjects" type="button"><span>🔁</span><strong>نسخ هذه المواد والمعلمين والحصص إلى جميع الصفوف</strong></button>
    <section class="quota-summary-card">
      <div class="field"><label for="quota-target">عدد حصص الصف في الأسبوع</label><input id="quota-target" name="weeklyTarget" type="number" min="1" max="${capacity}" value="${classWeeklyTarget(cls)}" inputmode="numeric"></div>
      <div class="quota-total"><span>مجموع المواد</span><strong id="quota-total-value">0</strong><small id="quota-total-status">من ${classWeeklyTarget(cls)} حصة</small></div>
    </section>
    <div class="notice compact-notice">تظهر المواد المفعلة لهذا الصف فقط. أضف المادة من قسم «المواد التي أدرسها» أولاً، ثم حدد المعلم وعدد الحصص.</div>
    <div class="quota-columns" aria-hidden="true"><span>اسم المادة</span><span>اسم المعلم</span><span>الحصص</span><span></span></div>
    <div id="quota-rows" class="quota-rows"></div>
    <datalist id="subject-suggestions">${allSubjectOptions().map(subject=>`<option value="${escapeHTML(subject)}"></option>`).join("")}</datalist>
    <div class="quota-footer"><button id="add-quota-row" class="btn secondary" type="button">＋ إضافة مادة</button><small id="quota-row-count" class="hint"></small></div>
    <div class="form-actions"><button class="btn primary" type="submit">حفظ مواد وحصص الصف</button><button class="btn secondary" type="button" id="cancel-quota">إلغاء</button></div>
  </form>`,root=>{
    const rowsRoot=root.querySelector("#quota-rows"),targetInput=root.querySelector("#quota-target"),addButton=root.querySelector("#add-quota-row");
    const updateSummary=()=>{
      const total=draft.reduce((sum,row)=>sum+Math.max(0,Number(row.weeklyCount)||0),0),target=Math.max(1,Number(targetInput.value)||capacity);
      root.querySelector("#quota-total-value").textContent=String(total);
      root.querySelector("#quota-total-status").textContent=total===target?"مكتمل":total<target?`متبقي ${target-total} حصة`:`زائد ${total-target} حصة`;
      root.querySelector(".quota-total").classList.toggle("complete",total===target);
      root.querySelector(".quota-total").classList.toggle("over",total>target);
      root.querySelector("#quota-row-count").textContent=`${draft.length} من ${MAX_CLASS_SUBJECTS} مواد`;
      addButton.disabled=draft.length>=MAX_CLASS_SUBJECTS;
    };
    const renderRows=()=>{
      rowsRoot.innerHTML=draft.map((row,index)=>`<div class="quota-row" data-quota-index="${index}">
        <label><span>المادة</span><input class="quota-subject" list="subject-suggestions" value="${escapeHTML(row.subject)}" placeholder="اكتب اسم المادة" maxlength="60"></label>
        <label><span>المعلم</span><select class="quota-teacher"><option value="">اختر المعلم</option>${state.teachers.map(teacher=>`<option value="${teacher.id}" ${teacher.id===row.teacherId?"selected":""}>${escapeHTML(teacher.name)}</option>`).join("")}</select></label>
        <label><span>الحصص</span><input class="quota-count" type="number" min="0" max="15" value="${Math.max(0,Number(row.weeklyCount)||0)}" inputmode="numeric"></label>
        <button class="quota-remove" type="button" aria-label="حذف المادة" title="حذف المادة">✕</button>
      </div>`).join("");
      rowsRoot.querySelectorAll(".quota-row").forEach(rowNode=>{
        const index=Number(rowNode.dataset.quotaIndex);
        rowNode.querySelector(".quota-subject").oninput=event=>draft[index].subject=event.target.value;
        rowNode.querySelector(".quota-teacher").onchange=event=>draft[index].teacherId=event.target.value;
        rowNode.querySelector(".quota-count").oninput=event=>{draft[index].weeklyCount=Math.max(0,Number(event.target.value)||0);updateSummary();};
        rowNode.querySelector(".quota-remove").onclick=()=>{draft.splice(index,1);renderRows();};
      });
      updateSummary();
    };
    addButton.onclick=()=>{if(draft.length>=MAX_CLASS_SUBJECTS){toast("الحد الأعلى 30 مادة");return;}draft.push({id:uid("subject"),subject:"",teacherId:"",weeklyCount:0});renderRows();rowsRoot.lastElementChild?.querySelector(".quota-subject")?.focus();};
    root.querySelector("#copy-quota-to-all").onclick=()=>{
      const result=validateClassSubjectConfiguration(draft,targetInput.value,capacity,state.teachers,GRADES.indexOf(cls.grade)+1);
      if(result.error){toast(`أكمل بيانات الصف الحالي أولاً: ${result.error}`);return;}
      const eligible=visibleClasses().filter(targetClass=>result.rows.every(row=>(subjectById(row.subjectId)||subjectByName(row.subject))?.gradeIds?.includes(GRADES.indexOf(targetClass.grade)+1)));
      if(!eligible.length){toast("لا يوجد صف آخر يدرس مجموعة المواد نفسها.");return;}
      if(!confirm(`نسخ مواد ومعلمي وحصص ${classLabel(cls)} إلى ${eligible.length} صفوف متوافقة فقط؟\nلن تتغير الصفوف التي لا تدرس هذه المواد.`))return;
      for(const targetClass of eligible){
        targetClass.weeklyTarget=result.target;
        targetClass.subjectAssignments=result.rows.map(row=>({...row,id:uid("subject")}));
        targetClass.subjectQuotas=Object.fromEntries(result.activeRows.map(row=>[row.subject,row.weeklyCount]));
      }
      logOperation("نسخ مواد وحصص إلى الصفوف المتوافقة",`${classLabel(cls)} ← ${eligible.length} صفوف`);closeModal();navigate(returnRoute,returnContext);toast(`تم النسخ إلى ${eligible.length} صفوف متوافقة`);
    };
    targetInput.oninput=updateSummary;
    root.querySelector("#cancel-quota").onclick=closeModal;
    root.querySelector("#quota-form").onsubmit=e=>{
      e.preventDefault();
      const result=validateClassSubjectConfiguration(draft,targetInput.value,capacity,state.teachers,GRADES.indexOf(cls.grade)+1);
      if(result.error){toast(result.error);return;}
      cls.weeklyTarget=result.target;
      cls.subjectAssignments=result.rows;
      cls.subjectQuotas=Object.fromEntries(result.activeRows.map(row=>[row.subject,row.weeklyCount]));
      logOperation("تعديل مواد وحصص صف",`${classLabel(cls)}: ${result.rows.length} مواد، ${result.total} حصة`);
      closeModal();navigate(returnRoute,returnContext);
    };
    renderRows();
  });
}

function generateClassSchedule(classId) {
  const cls=byId(state.classes,classId); if(!cls)return;
  const assignments=classSubjectAssignments(cls).filter(row=>Number(row.weeklyCount)>0);
  const total=assignments.reduce((sum,row)=>sum+Number(row.weeklyCount),0),target=classWeeklyTarget(cls);
  if(!total){toast("حدد مواد وحصص الصف أولاً");openQuotaForm(classId);return;}
  if(total!==target){toast(`أكمل توزيع ${target} حصة أولاً؛ المجموع الحالي ${total}`);openQuotaForm(classId);return;}
  if(!state.teachers.length){toast("أضف أسماء المعلمين أولاً");return;}
  const missingTeacher=assignments.find(row=>!row.teacherId||!byId(state.teachers,row.teacherId));
  if(missingTeacher){toast(`اختر معلماً لمادة ${missingTeacher.subject}`);openQuotaForm(classId);return;}
  if(!confirm(`سيُعاد إنشاء جدول ${classLabel(cls)} مع الحفاظ على جداول الصفوف الأخرى. هل تتابع؟`))return;
  rememberSchedule("توليد جدول صف");
  Object.keys(state.schedule).filter(k=>k.split("|")[1]===classId).forEach(k=>delete state.schedule[k]);
  const tasks=[];assignments.forEach(({subject,weeklyCount,teacherId})=>{for(let i=0;i<Number(weeklyCount);i++)tasks.push({subject,teacherId,index:i});});
  tasks.sort((a,b)=>scheduleTaskPriority(cls,b.subject)-scheduleTaskPriority(cls,a.subject));
  const unresolved=[];
  for(const task of tasks){
    const assignedTeacher=byId(state.teachers,task.teacherId);
    const teacherCandidates=assignedTeacher?[assignedTeacher]:state.teachers;
    const candidates=[];
    for(let day=0;day<5;day++)for(let period=1;period<=Number(state.settings.periodsPerDay);period++)for(const teacher of teacherCandidates){
      const shift=schoolShiftForDay(day),key=`${shift}|${classId}|${day}|${period}|slot`; if(state.schedule[key])continue;
      const validation=validateScheduleAssignment({key,shift,classId,day,period,subject:task.subject,teacherId:teacher.id});if(validation.hard)continue;
      const teacherUsed=Object.values(state.schedule).filter(v=>v.teacherId===teacher.id).length;
      const sameSubjectDay=Object.entries(state.schedule).filter(([k,v])=>v.subject===task.subject&&k.split("|")[1]===classId&&Number(k.split("|")[2])===day).length;
      const classDay=Object.keys(state.schedule).filter(k=>{const p=k.split("|");return p.length===5&&p[1]===classId&&Number(p[2])===day;}).length;
      const teacherDay=Object.entries(state.schedule).filter(([k,v])=>v.teacherId===teacher.id&&Number(k.split("|")[2])===day).length;
      let score=sameSubjectDay*18+classDay*3+teacherDay*2+teacherUsed*.12+period*.15;
      if(cls.grade==="الأول"&&task.subject==="اللغة العربية"){
        const firstKey=`${shift}|${classId}|${day}|1|slot`;
        if(period===2&&state.schedule[firstKey]?.subject==="اللغة العربية")score-=55;
        else score += [1,2].includes(period)?-24:20;
      }
      if(task.subject==="اللغة الإنجليزية"&&shift==="مسائي"){
        const sixthCount=Object.entries(state.schedule).filter(([k,v])=>v.teacherId===teacher.id&&v.subject==="اللغة الإنجليزية"&&k.split("|")[0]==="مسائي"&&Number(k.split("|")[3])===6).length;
        if(period===6&&sixthCount<3)score-=13; else if(period===6)score+=6;
      }
      if(teacher.monitorDays?.includes(day))score+=12;
      candidates.push({key,teacher,day,period,score});
    }
    candidates.sort((a,b)=>a.score-b.score||a.day-b.day||a.period-b.period);
    const pick=candidates[0];if(!pick){unresolved.push(task.subject);continue;}
    state.schedule[pick.key]={subject:task.subject,subjectId:subjectIdForName(task.subject),classId,teacherId:pick.teacher.id,teacher:pick.teacher.name,generated:true,updatedAt:new Date().toISOString()};
  }
  const message=unresolved.length?`تعذر توزيع ${unresolved.length} حصة: ${unresolved.join("، ")}`:`تم توزيع ${total} حصة بنجاح.`;
  if(unresolved.length)notify("حصص غير موزعة",`${classLabel(cls)}: ${message}`,"danger");
  logOperation("توليد جدول صف",`${classLabel(cls)} – ${message}`);notify("توليد الجدول",`${classLabel(cls)} • ${message}`,unresolved.length?"warning":"info");toast(message);renderSchedule();
}

function rememberSchedule(reason) {
  state.scheduleHistory.push({at:new Date().toISOString(),reason,schedule:structuredClone(state.schedule)});
  state.scheduleHistory=state.scheduleHistory.slice(-40);
}

function undoSchedule() {
  const previous=state.scheduleHistory.pop(); if(!previous)return;
  state.schedule=previous.schedule;
  logOperation("تراجع عن تعديل الجدول",previous.reason);
  toast("تمت استعادة حالة الجدول السابقة"); renderSchedule();
}

function scheduleTaskPriority(cls,subject){if(cls.grade==="الأول"&&subject==="اللغة العربية")return 50;if(subject==="الرياضة")return 30;if(subject==="اللغة الإنجليزية")return 20;return 10;}

function renderStudentRecordsManagement() {
  ensurePrimaryClasses();
  const classes=visibleClasses();
  const selectedClass=classes.some(cls=>cls.id===routeContext.classId)?routeContext.classId:"all";
  const query=String(routeContext.query||"").trim();
  const sort=routeContext.sort||"alpha";
  const visibleClassIds=new Set(classes.map(cls=>cls.id));
  const allPupils=(state.students||[]).filter(student=>visibleClassIds.has(student.classId));
  const normalizedQuery=normalizeStudentName(query),phoneQuery=normalizeIraqiPhone(query);
  let pupils=allPupils.filter(student=>{
    if(selectedClass!=="all"&&student.classId!==selectedClass)return false;
    if(!normalizedQuery)return true;
    return [student.fullName,student.guardianName,student.studentNumber]
      .some(value=>normalizeStudentName(value).includes(normalizedQuery))||String(student.phone||"").includes(query)||(phoneQuery&&normalizeIraqiPhone(student.phone).includes(phoneQuery));
  });
  pupils.sort((a,b)=>{
    if(sort==="modified")return String(b.updatedAt||"").localeCompare(String(a.updatedAt||""));
    if(sort==="created")return String(b.createdAt||"").localeCompare(String(a.createdAt||""));
    return String(a.fullName||"").localeCompare(String(b.fullName||""),"ar");
  });
  const pageSize=60,pageCount=Math.max(1,Math.ceil(pupils.length/pageSize)),page=Math.min(pageCount,Math.max(1,Number(routeContext.page)||1)),pagePupils=pupils.slice((page-1)*pageSize,page*pageSize);
  const hiddenClassIds=new Set(hiddenClasses().map(cls=>cls.id));
  const hiddenPupilCount=(state.students||[]).filter(student=>hiddenClassIds.has(student.classId)).length;
  const incompleteCount=allPupils.filter(student=>!String(student.guardianName||"").trim()||!isValidIraqiMobile(student.phone)).length;
  const selectedClassLabel=selectedClass==="all"?"جميع الصفوف":classLabel(byId(state.classes,selectedClass));
  const firstVisibleClass=classes[0]?.id||"";
  el("main-content").innerHTML=`${renderHeader("إدارة سجلات التلاميذ","مراجعة الملفات والبحث في سجلات التلاميذ النشطة") }
    <section class="student-records-hero">
      <div><span class="student-records-kicker">إدارة البيانات المدرسية</span><h2>سجل التلاميذ الموحد</h2><p>اعرض الملفات النشطة وابحث عنها وعدّل بياناتها من مكان واحد، مع الاحتفاظ بسجلات الصفوف المخفية دون إظهارها في قوائم العمل.</p></div>
      <div class="student-records-emblem" aria-hidden="true">👥</div>
    </section>
    <section class="student-records-stats">
      <article><strong>${allPupils.length}</strong><span>التلاميذ في الصفوف الظاهرة</span></article>
      <article><strong>${classes.length}</strong><span>الصفوف الظاهرة</span></article>
      <article><strong>${incompleteCount}</strong><span>ملفات تحتاج استكمالاً</span></article>
    </section>
    <div class="student-records-toolbar">
      <button id="student-record-add" class="btn primary" ${firstVisibleClass?"":"disabled"}>＋ إضافة تلميذ</button>
      <button id="student-record-classes" class="btn secondary">إدارة الصفوف والشعب</button>
      <button id="student-record-import" class="btn secondary" ${firstVisibleClass?"":"disabled"}>استيراد أسماء</button>
    </div>
    ${hiddenPupilCount?'<div class="student-records-hidden-note"><strong>السجلات المحفوظة في الصفوف المخفية</strong><span>'+hiddenPupilCount+' تلميذ محفوظون دون حذف. أعد إظهار صفوفهم من إدارة الصفوف للوصول إلى ملفاتهم في قوائم العمل.</span></div>':""}
    <div class="student-records-filters">
      <div class="field"><label for="student-record-query">بحث في السجلات</label><input id="student-record-query" value="${escapeHTML(query)}" placeholder="اسم التلميذ أو ولي الأمر أو الهاتف"></div>
      <div class="field"><label for="student-record-class">تصفية حسب الصف</label><select id="student-record-class"><option value="all" ${selectedClass==="all"?"selected":""}>جميع الصفوف</option>${classes.map(cls=>`<option value="${cls.id}" ${selectedClass===cls.id?"selected":""}>${escapeHTML(classLabel(cls))}</option>`).join("")}</select></div>
      <div class="field"><label for="student-record-sort">ترتيب السجلات</label><select id="student-record-sort"><option value="alpha" ${sort==="alpha"?"selected":""}>أبجدياً</option><option value="modified" ${sort==="modified"?"selected":""}>آخر تعديل</option><option value="created" ${sort==="created"?"selected":""}>تاريخ الإضافة</option></select></div>
    </div>
    <div class="student-records-list-heading"><h3>${escapeHTML(selectedClassLabel)}</h3><span>${pupils.length} تلميذ • الصفحة ${page} من ${pageCount}</span></div>
    ${pupils.length?`<section class="student-records-list">${pagePupils.map(student=>{
      const cls=byId(state.classes,student.classId);
      const missing=!String(student.guardianName||"").trim()||!isValidIraqiMobile(student.phone);
      return `<article class="student-record-item">
        <div class="student-record-avatar">${escapeHTML(String(student.fullName||"ت").trim().charAt(0)||"ت")}</div>
        <div class="student-record-copy"><strong>${escapeHTML(student.fullName||"اسم غير محدد")}</strong><small>${escapeHTML(classLabel(cls))} • ولي الأمر: ${escapeHTML(student.guardianName||"غير مسجل")}</small><small>${escapeHTML(student.phone||"لا يوجد رقم هاتف")}</small></div>
        <span class="student-record-status ${missing?"needs-review":"complete"}">${missing?"يحتاج استكمالاً":"مكتمل"}</span>
        <div class="student-record-actions"><button class="btn small secondary" data-record-profile="${student.id}">الملف</button><button class="btn small primary" data-record-edit="${student.id}">تعديل البيانات</button></div>
      </article>`;
    }).join("")}</section>${pageCount>1?`<div class="toolbar" style="justify-content:center;align-items:center;margin-top:12px"><button id="student-record-prev" class="btn secondary" ${page<=1?"disabled":""}>السابق</button><span class="hint">عرض ${(page-1)*pageSize+1}–${Math.min(page*pageSize,pupils.length)} من ${pupils.length}</span><button id="student-record-next" class="btn secondary" ${page>=pageCount?"disabled":""}>التالي</button></div>`:""}`:emptyState("👦🏻",query?"لا توجد نتائج مطابقة":"لا توجد سجلات تلاميذ","أضف تلميذاً إلى أحد الصفوف الظاهرة أو غيّر خيارات البحث والتصفية.")}`;
  el("student-record-add").onclick=()=>openStudentForm(null,selectedClass==="all"?firstVisibleClass:selectedClass);
  el("student-record-classes").onclick=()=>navigate("classes");
  el("student-record-import").onclick=()=>navigate("importStudents",{classId:firstVisibleClass});
  el("student-record-query").onkeydown=event=>{if(event.key==="Enter"){routeContext.query=event.currentTarget.value;routeContext.page=1;renderStudentRecordsManagement();}};
  el("student-record-class").onchange=event=>{routeContext.classId=event.target.value;routeContext.page=1;renderStudentRecordsManagement();};
  el("student-record-sort").onchange=event=>{routeContext.sort=event.target.value;routeContext.page=1;renderStudentRecordsManagement();};
  document.querySelectorAll("[data-record-profile]").forEach(button=>button.onclick=()=>navigate("studentProfile",{studentId:button.dataset.recordProfile}));
  document.querySelectorAll("[data-record-edit]").forEach(button=>button.onclick=()=>openStudentForm(byId(state.students,button.dataset.recordEdit),byId(state.students,button.dataset.recordEdit)?.classId||firstVisibleClass));
  el("student-record-prev")?.addEventListener("click",()=>{routeContext.page=page-1;renderStudentRecordsManagement();});
  el("student-record-next")?.addEventListener("click",()=>{routeContext.page=page+1;renderStudentRecordsManagement();});
}

function renderClasses() {
  ensurePrimaryClasses();
  const selectedClass = routeContext.classId || "";
  const sort = routeContext.sort || "alpha";
  const query = routeContext.query || "";
  if (!selectedClass) {
    const cards=visibleClasses().map((cls,index)=>{
      const count=state.students.filter(s=>s.classId===cls.id).length;
      const subject=defaultSubjectForClass(cls.id);
      return `<button type="button" class="class-card" data-open-class="${cls.id}">
        <span class="class-number">${index+1}</span>
        <span class="class-card-copy"><strong>${escapeHTML(classLabel(cls))}</strong><small>المادة المثبتة: ${escapeHTML(subject)} • السجل والمتابعة اليومية</small></span>
        <span class="class-card-tail"><span class="class-count">${count}</span><small>تلميذ</small><i aria-hidden="true">‹</i></span>
      </button>`;
    }).join("");
    el("main-content").innerHTML=`${renderHeader("الصفوف", "اختر الصف لإدارة التلاميذ والمتابعة اليومية")}
      <section class="class-grid">${cards||emptyState("🏫","لا توجد صفوف ظاهرة","أضف صفاً من الإعدادات.")}</section>
    `;
    document.querySelectorAll("[data-open-class]").forEach(b=>b.onclick=()=>navigate("classes",{classId:b.dataset.openClass}));
    return;
  }
  let pupils = state.students.filter(s => s.classId === selectedClass);
  if (query) pupils = pupils.filter(s => s.fullName.includes(query) || s.phone.includes(query) || String(s.guardianName||"").includes(query));
  pupils.sort((a,b) => {
    if (sort === "modified") return (b.updatedAt||"").localeCompare(a.updatedAt||"");
    if (sort === "age") return (a.birthDate||"9999").localeCompare(b.birthDate||"9999");
    if (sort === "created") return (b.createdAt||"").localeCompare(a.createdAt||"");
    return a.fullName.localeCompare(b.fullName, "ar");
  });
  const cls = byId(state.classes, selectedClass);
  if(!isClassVisible(cls)){el("main-content").innerHTML=`${renderHeader("الصفوف","هذا الصف مخفي حالياً")}${emptyState("🙈","الصف مخفي","أعد إظهاره من قائمة الصفوف.")}<button class="btn secondary" data-go="classes">إدارة الصفوف</button>`;return;}
  const defaultSubject=defaultSubjectForClass(selectedClass);
  el("main-content").innerHTML = `${renderHeader(classLabel(cls), "إدارة التلاميذ والمتابعة اليومية")}
    <div class="toolbar no-print"><button id="back-classes" class="btn secondary">→ جميع الصفوف</button><button class="btn primary" data-add-student>＋ إضافة تلميذ</button><button class="btn secondary" id="import-students">⬆️ استيراد أسماء</button><button class="btn secondary" id="print-pupils">🖨️ طباعة الأسماء</button></div>
    <section class="card class-subject-setting no-print">
      <div><span class="pill">المادة المثبتة لهذا الصف</span><h2>${escapeHTML(defaultSubject)}</h2><p>تُستخدم تلقائياً في التفقد اليومي والتقييم والواجب وسجل الدرجات.</p></div>
      <div class="subject-setting-controls">
        <label class="check-line"><input id="allow-subject-change" type="checkbox"> تعليم صح لتغيير المادة</label>
        <select id="class-primary-subject" disabled>${classSubjectOptions(cls).map(subject=>`<option ${subject===defaultSubject?"selected":""}>${escapeHTML(subject)}</option>`).join("")}</select>
        <button id="save-class-subject" class="btn primary" disabled>تثبيت المادة الجديدة</button>
      </div>
    </section>
    <section class="grid two feature-grid class-sections">
      <button class="feature-card" data-class-section="attendance"><span class="emoji">✅</span><span><strong>الحضور</strong><small>الحضور والغياب والإجازة والاستئذان</small></span><span>‹</span></button>
      <button class="feature-card" data-class-section="grades"><span class="emoji">⭐</span><span><strong>التقييم اليومي</strong><small>درجة من 10 لجميع التلاميذ</small></span><span>‹</span></button>
      <button class="feature-card" data-class-section="homework"><span class="emoji">✍️</span><span><strong>متابعة الواجب</strong><small>الدفتر وكتاب التمرينات</small></span><span>‹</span></button>
      <button class="feature-card" data-class-section="behavior"><span class="emoji">🌟</span><span><strong>السلوك</strong><small>الإشادات والحالات التي تحتاج متابعة</small></span><span>‹</span></button>
    </section>
    <h2 class="section-title">أسماء التلاميذ</h2>
    <div class="toolbar no-print">
      <div class="field"><label>الترتيب</label><select id="sort-filter"><option value="alpha">أبجدياً</option><option value="modified" ${sort==="modified"?"selected":""}>آخر تعديل</option><option value="age" ${sort==="age"?"selected":""}>العمر</option><option value="created" ${sort==="created"?"selected":""}>تاريخ الإضافة</option></select></div>
      <div class="field"><label>بحث</label><input id="student-search" value="${escapeHTML(query)}" placeholder="التلميذ أو ولي الأمر أو الهاتف"></div>
    </div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${cls?classLabel(cls):"قائمة التلاميذ"} • ${state.settings.academicYear}</p></div>
    ${pupils.length ? `<div class="table-wrap"><table><thead><tr><th>#</th><th>اسم التلميذ</th><th>ولي الأمر</th><th>الهاتف</th><th>المواليد</th><th class="no-print">إجراءات</th></tr></thead><tbody>${pupils.map((s,i)=>`<tr><td>${i+1}</td><td><button type="button" class="student-profile-name" data-profile-student="${s.id}" aria-label="فتح ملف التلميذ ${escapeHTML(s.fullName)}">${escapeHTML(s.fullName)}</button>${s.notes?`<small class="hint"> • توجد ملاحظة</small>`:""}</td><td>${escapeHTML(s.guardianName)}</td><td>${escapeHTML(s.phone)}</td><td>${escapeHTML(s.birthDate||"—")}</td><td class="no-print"><button class="btn small primary" data-profile-student="${s.id}">الملف</button> <button class="btn small secondary" data-edit-student="${s.id}">تعديل</button> <button class="btn small secondary" data-whatsapp-student="${s.id}">إرسال WhatsApp</button> <button class="btn small secondary" data-message-student="${s.id}">إرسال Telegram</button></td></tr>`).join("")}</tbody></table></div>` : emptyState("👦🏻","لا يوجد تلاميذ","اضغط «إضافة تلميذ» لبدء سجل هذا الصف.")}
    <div class="bottom-add-student no-print"><button class="btn primary block" data-add-student>＋ إضافة تلميذ جديد إلى ${escapeHTML(classLabel(cls))}</button></div>`;
  el("back-classes").onclick=()=>navigate("classes");
  el("allow-subject-change").onchange=event=>{el("class-primary-subject").disabled=!event.target.checked;el("save-class-subject").disabled=!event.target.checked;};
  el("save-class-subject").onclick=()=>{const next=el("class-primary-subject").value;if(next===defaultSubject){toast("المادة مثبتة بالفعل");return;}if(!commitAuditedMutation(()=>{const current=byId(state.classes,selectedClass);if(!current)return false;current.primarySubject=next;return true;},"تغيير المادة المثبتة للصف",`${classLabel(cls)}: ${next}`)){toast("تعذر حفظ المادة المثبتة؛ بقي الاختيار السابق");return;}toast(`تم تثبيت ${next} للصف`);renderClasses();};
  document.querySelectorAll("[data-class-section]").forEach(b=>b.onclick=()=>navigate(b.dataset.classSection,{classId:selectedClass,subject:defaultSubject,assessment:"يومي"}));
  el("sort-filter").onchange = e => {routeContext.sort=e.target.value; renderClasses();};
  el("student-search").oninput = e => {routeContext.query=e.target.value; renderClasses();};
  document.querySelectorAll("[data-add-student]").forEach(button=>button.onclick=()=>openStudentForm(null,selectedClass));
  el("import-students").onclick = () => navigate("importStudents",{classId:selectedClass});
  el("print-pupils").onclick = () => window.print();
  document.querySelectorAll("[data-profile-student]").forEach(b=>b.onclick=()=>navigate("studentProfile",{studentId:b.dataset.profileStudent}));
  document.querySelectorAll("[data-edit-student]").forEach(b=>b.onclick=()=>openStudentForm(byId(state.students,b.dataset.editStudent),selectedClass));
  document.querySelectorAll("[data-message-student]").forEach(b=>b.onclick=()=>shareTelegram(byId(state.students,b.dataset.messageStudent)));
  document.querySelectorAll("[data-whatsapp-student]").forEach(b=>b.onclick=()=>shareWhatsApp(byId(state.students,b.dataset.whatsappStudent)));
}

function emptyState(emoji,title,text) {
  return `<div class="card empty-state"><div class="emoji">${emoji}</div><strong>${title}</strong><p>${text}</p></div>`;
}

function guardianFromName(name) {
  const parts = String(name).trim().split(/\s+/);
  return parts.length >= 3 ? `${parts[1]} ${parts[2]}` : parts.slice(1).join(" ");
}


function normalizeStudentName(value) {
  return String(value||"").normalize("NFKC").replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/\s+/g," ").trim().toLocaleLowerCase("ar");
}
function normalizeIraqiPhone(value) {
  const arabicDigits="٠١٢٣٤٥٦٧٨٩",persianDigits="۰۱۲۳۴۵۶۷۸۹";
  let digits=String(value||"").replace(/[٠-٩]/g,d=>String(arabicDigits.indexOf(d))).replace(/[۰-۹]/g,d=>String(persianDigits.indexOf(d))).replace(/[^0-9]/g,"");
  if(digits.startsWith("00964"))digits=digits.slice(5);else if(digits.startsWith("964"))digits=digits.slice(3);
  if(/^7[0-9]{9}$/.test(digits))digits="0"+digits;
  return digits;
}
function isValidIraqiMobile(value){return /^07[3-9][0-9]{8}$/.test(normalizeIraqiPhone(value));}
function isValidStudentBirthDate(value){if(!value)return true;if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value)))return false;const date=new Date(String(value)+"T00:00:00Z");return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;}
function isAllowedStudentBirthDate(value,classId){if(!isValidStudentBirthDate(value))return false;const cls=byId(state.classes,classId);return !(cls?.grade==="الأول"&&String(value||"").startsWith("2021-")&&String(value).slice(5,7)!=="01");}
function findStudentDuplicate(candidate,excludeId=""){
  const name=normalizeStudentName(candidate.fullName),phone=normalizeIraqiPhone(candidate.phone);
  return (state.students||[]).find(item=>item.id!==excludeId&&item.classId===candidate.classId&&((name&&normalizeStudentName(item.fullName)===name)||(phone&&normalizeIraqiPhone(item.phone)===phone)))||null;
}
const STUDENT_LINKED_ARRAYS=["grades","behavior","parentContacts","interventionFeedback","plans","aiPlans","aiToolHistory","notifications","announcements","lessonSkillAssessments","lessonInterventionPlans"];
const STUDENT_LINKED_MAPS=["attendance","homework","curriculumLetterProgress","dailySessions"];
function captureStudentLinkedRecords(source,studentId){
  const records={arrays:{},maps:{}};
  for(const key of STUDENT_LINKED_ARRAYS){const rows=Array.isArray(source[key])?source[key].filter(item=>item?.studentId===studentId||(key==="lessonInterventionPlans"&&item?.studentIds?.includes(studentId))):[];if(rows.length)records.arrays[key]=structuredClone(rows);}
  for(const key of STUDENT_LINKED_MAPS){const collection=source[key];if(!collection||typeof collection!=="object"||Array.isArray(collection))continue;
    if(key==="dailySessions"){const nested={};for(const [recordKey,value] of Object.entries(collection))if(value?.records&&Object.prototype.hasOwnProperty.call(value.records,studentId))nested[recordKey]={records:{[studentId]:structuredClone(value.records[studentId])}};if(Object.keys(nested).length)records.maps[key]=nested;continue;}
    if(Object.prototype.hasOwnProperty.call(collection,studentId))records.maps[key]={[studentId]:structuredClone(collection[studentId])};
    else{const nested={};for(const [recordKey,value] of Object.entries(collection))if(value&&typeof value==="object"&&Object.prototype.hasOwnProperty.call(value,studentId))nested[recordKey]=structuredClone(value[studentId]);if(Object.keys(nested).length)records.maps[key]=nested;}
  }return records;
}
function removeStudentLinkedRecords(target,studentId){
  for(const key of STUDENT_LINKED_ARRAYS)if(Array.isArray(target[key])){if(key==="lessonInterventionPlans"){target[key]=target[key].map(item=>item?.studentIds?.includes(studentId)?{...item,studentIds:item.studentIds.filter(id=>id!==studentId)}:item).filter(item=>item?.studentId!==studentId&&(item?.studentIds?.length!==0));}else target[key]=target[key].filter(item=>item?.studentId!==studentId);}
  for(const key of STUDENT_LINKED_MAPS){const collection=target[key];if(!collection||typeof collection!=="object"||Array.isArray(collection))continue;
    if(key==="dailySessions"){for(const value of Object.values(collection))if(value?.records)delete value.records[studentId];continue;}
    delete collection[studentId];for(const value of Object.values(collection))if(value&&typeof value==="object")delete value[studentId];
  }
}
function appendUniqueStudentRows(targetRows,rows){
  const result=Array.isArray(targetRows)?targetRows:[];
  const identities=new Set(result.map(row=>row?.id?("id:"+String(row.id)):("row:"+JSON.stringify(row))));
  for(const row of Array.isArray(rows)?rows:[]){
    const identity=row?.id?("id:"+String(row.id)):("row:"+JSON.stringify(row));
    if(identities.has(identity))continue;
    identities.add(identity);result.push(structuredClone(row));
  }
  return result;
}
function restoreStudentLinkedRecords(target,item){
  const studentId=item.student.id,records=item.linkedRecords||{arrays:{},maps:{}};
  for(const [key,rows] of Object.entries(records.arrays||{})){if(key==="lessonInterventionPlans"){target[key]||=[];for(const row of rows){const existing=target[key].find(item=>item.id===row.id);if(existing)existing.studentIds=[...new Set([...(existing.studentIds||[]),...(row.studentIds||[])])];else target[key].push(structuredClone(row));}}else target[key]=appendUniqueStudentRows(target[key],rows);}
  for(const [key,entries] of Object.entries(records.maps||{})){target[key]||={};for(const [recordKey,value] of Object.entries(entries||{})){
    if(key==="dailySessions"){target[key][recordKey]||={};target[key][recordKey].records||={};target[key][recordKey].records[studentId]=structuredClone(value.records[studentId]);}
    else if(recordKey===studentId)target[key][studentId]=structuredClone(value);
    else{target[key][recordKey]||={};target[key][recordKey][studentId]=structuredClone(value);}
  }}
  for(const key of ["grades","behavior","parentContacts"])if(Array.isArray(item[key]))target[key]=appendUniqueStudentRows(target[key],item[key]);
  for(const [key,value] of Object.entries(item.attendance||{})){target.attendance[key]||={};target.attendance[key][studentId]=structuredClone(value);}
  for(const [key,value] of Object.entries(item.homework||{})){target.homework[key]||={};target.homework[key][studentId]=structuredClone(value);}
}
function commitStudentState(nextState,reason){
  const previous=state;
  if(reason){nextState.operations||=[];nextState.operations.unshift({id:uid("op"),at:new Date().toISOString(),action:"إدارة سجلات التلاميذ",details:sanitizeAuditText(reason)});nextState.operations=nextState.operations.slice(0,1500);}
  state=nextState;if(!persist()){state=previous;return false;}return true;
}

function openStudentForm(student, defaultClassId="") {
  ensurePrimaryClasses();
  const returnRoute=currentRoute;
  const initialClassId=defaultClassId||visibleClasses()[0]?.id||"";
  const s = student || {classId:initialClassId, fullName:"", phone:"", guardianName:"", birthDate:byId(state.classes,initialClassId)?.grade==="الأول"?"2020-01-01":"", orphan:"غير محدد", fatherJob:"", fatherIlliterate:false, studentNumber:"", repeated:false, previousGrade:"", previousYear:"", livesWithParents:"نعم", livesWith:"", notes:"",academicLevel:"AVERAGE",learningStyleFlags:[],interventionCounter:0,needsDeeperMultisensory:false};
  const body = `<form id="student-form">
    <div class="field"><label>اسم التلميذ الثلاثي *</label><input id="full-name" name="fullName" required value="${escapeHTML(s.fullName)}" placeholder="الاسم واسم الأب واسم الجد"></div>
    <div class="student-photo-editor"><div class="student-photo-preview" id="student-photo-preview">${s.photoDataUrl||s.photoUrl?'<img src="'+escapeHTML(s.photoDataUrl||s.photoUrl)+'" alt="صورة التلميذ">':'<span>👤</span>'}</div><div class="student-photo-actions"><strong>الصورة الشخصية</strong><small class="hint">صورة اختيارية، تُحفظ مع ملف التلميذ.</small><label class="btn secondary small" for="student-photo-input">اختيار من المعرض</label><input id="student-photo-input" type="file" accept="image/jpeg,image/png,image/webp" hidden><label class="btn secondary small" for="student-photo-camera">التقاط صورة</label><input id="student-photo-camera" type="file" accept="image/*" capture="environment" hidden><button id="remove-student-photo" class="btn small secondary" type="button" ${s.photoDataUrl||s.photoUrl?'':'disabled'}>إزالة الصورة</button></div></div>
    <div class="field"><label>الصف *</label><select id="student-class" name="classId">${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===s.classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div>
    <div class="grid two"><div class="field"><label>رقم هاتف ولي الأمر *</label><input name="phone" required inputmode="tel" value="${escapeHTML(s.phone)}"></div><div class="field"><label>اسم ولي الأمر</label><input id="guardian-name" name="guardianName" value="${escapeHTML(s.guardianName)}"></div></div>
    <details class="optional-student-fields"><summary>＋ المعلومات الاختيارية</summary>
    <div class="field"><label>رقم التلميذ</label><input name="studentNumber" value="${escapeHTML(s.studentNumber||"")}"></div>
    <div class="field"><label>تاريخ الميلاد (مقترح للصف الأول: 2020 أو كانون الثاني 2021)</label><input id="student-birth" name="birthDate" type="date" value="${escapeHTML(s.birthDate)}"></div>
    <div class="grid two"><div class="field"><label>حالة اليُتم (اختياري)</label><select name="orphan">${["غير محدد","غير يتيم","يتيم الأب","يتيم الأم","يتيم الأب والأم"].map(v=>`<option ${v===s.orphan?"selected":""}>${v}</option>`).join("")}</select></div><div class="field"><label>مهنة الأب (اختياري)</label><input name="fatherJob" value="${escapeHTML(s.fatherJob)}"></div></div>
    <label class="check-line"><input name="fatherIlliterate" type="checkbox" ${s.fatherIlliterate?"checked":""}> الأب أميّ/غير متعلم</label>
    <label class="check-line"><input id="repeated-check" name="repeated" type="checkbox" ${s.repeated?"checked":""}> راسب من العام الماضي</label>
    <div id="repeat-fields" class="grid two ${s.repeated?"":"hidden"}"><div class="field"><label>الصف السابق</label><input name="previousGrade" value="${escapeHTML(s.previousGrade)}"></div><div class="field"><label>العام السابق</label><input name="previousYear" value="${escapeHTML(s.previousYear)}"></div></div>
    <div class="field"><label>هل يعيش مع والديه؟</label><select id="lives-select" name="livesWithParents"><option ${s.livesWithParents==="نعم"?"selected":""}>نعم</option><option ${s.livesWithParents==="لا"?"selected":""}>لا</option></select></div>
    <div id="lives-field" class="field ${s.livesWithParents==="لا"?"":"hidden"}"><label>مع من يعيش؟ (اختياري)</label><input name="livesWith" value="${escapeHTML(s.livesWith)}"></div>
    <details class="adaptive-student-fields"><summary>خصائص التعلم التكيفي</summary><div class="field"><label>المستوى الأكاديمي الحالي</label><select name="academicLevel"><option value="WEAK" ${s.academicLevel==="WEAK"?"selected":""}>يحتاج دعماً</option><option value="AVERAGE" ${s.academicLevel==="AVERAGE"?"selected":""}>متوسط</option><option value="ADVANCED" ${s.academicLevel==="ADVANCED"?"selected":""}>متقدم</option></select></div><div class="field"><label>أنماط التعلم الملحوظة</label><div class="chip-row">${[["VISUAL","بصري"],["KINESTHETIC","حركي"],["AUDITORY","سمعي"],["TACTILE","لمسي"]].map(([value,label])=>`<label class="chip"><input type="checkbox" name="learningStyleFlags" value="${value}" ${(s.learningStyleFlags||[]).includes(value)?"checked":""}> ${label}</label>`).join("")}</div></div><p class="hint">يحدث المستوى تلقائياً من التقييمات، ويرتقي التلميذ بعد نجاح ثلاثة تدخلات علاجية متتالية.</p></details>
    </details>
    <div class="field"><label>الملاحظات</label><textarea name="notes">${escapeHTML(s.notes)}</textarea></div>
    <div class="form-actions"><button class="btn primary" type="submit">${student?"حفظ التعديلات":"إضافة التلميذ"}</button>${student?'<button id="delete-student" class="btn danger" type="button">حذف</button>':""}</div>
  </form>`;
  openModal(student?"تعديل معلومات التلميذ":"إضافة تلميذ",body,root=>{
    const full=root.querySelector("#full-name"), guardian=root.querySelector("#guardian-name");
    let selectedPhotoDataUrl=s.photoDataUrl||s.photoUrl||"";
    const photoInput=root.querySelector("#student-photo-input"),cameraInput=root.querySelector("#student-photo-camera"),photoPreview=root.querySelector("#student-photo-preview"),removePhoto=root.querySelector("#remove-student-photo");
    const showStudentPhoto=()=>{photoPreview.innerHTML=selectedPhotoDataUrl?'<img src="'+escapeHTML(selectedPhotoDataUrl)+'" alt="صورة التلميذ">':'<span>👤</span>';removePhoto.disabled=!selectedPhotoDataUrl;};
    const handleStudentPhotoSelection=event=>{const file=event.target.files?.[0];if(!file)return;if(!/^image\/(jpeg|png|webp)$/i.test(file.type)){toast("اختر صورة JPG أو PNG أو WebP");event.target.value="";return;}if(file.size>8*1024*1024){toast("حجم الصورة كبير؛ الحد الأقصى 8 ميغابايت");event.target.value="";return;}const reader=new FileReader();reader.onload=()=>{const image=new Image();image.onload=()=>{const max=480,scale=Math.min(1,max/Math.max(image.width,image.height)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const ctx=canvas.getContext("2d");if(!ctx){toast("تعذر تجهيز الصورة");return;}ctx.drawImage(image,0,0,canvas.width,canvas.height);selectedPhotoDataUrl=canvas.toDataURL("image/jpeg",.76);showStudentPhoto();};image.onerror=()=>toast("تعذر قراءة الصورة المختارة");image.src=String(reader.result||"");};reader.onerror=()=>toast("تعذر قراءة ملف الصورة");reader.readAsDataURL(file);};photoInput.onchange=handleStudentPhotoSelection;cameraInput.onchange=handleStudentPhotoSelection;
    removePhoto.onclick=()=>{selectedPhotoDataUrl="";photoInput.value="";showStudentPhoto();};
    full.oninput=()=>{if(!guardian.dataset.manual){guardian.value=guardianFromName(full.value);}};
    guardian.oninput=()=>guardian.dataset.manual="1";
    if(!student)root.querySelector("#student-class").onchange=e=>{const birth=root.querySelector("#student-birth");if(!birth.value&&byId(state.classes,e.target.value)?.grade==="الأول")birth.value="2020-01-01";};
    root.querySelector("#repeated-check").onchange=e=>root.querySelector("#repeat-fields").classList.toggle("hidden",!e.target.checked);
    root.querySelector("#lives-select").onchange=e=>root.querySelector("#lives-field").classList.toggle("hidden",e.target.value!=="لا");
    root.querySelector("#student-form").onsubmit=event=>{
      event.preventDefault(); const fd=new FormData(event.currentTarget); const name=String(fd.get("fullName")||"").trim();
      if(name.split(/\s+/).filter(Boolean).length<3){toast("اكتب اسم التلميذ الثلاثي");return;}
      const phone=String(fd.get("phone")||"").trim(),birthDate=String(fd.get("birthDate")||"");
      if(!isValidIraqiMobile(phone)){toast("رقم الهاتف غير صحيح. أدخل رقماً عراقياً مثل 07XXXXXXXXX أو +9647XXXXXXXXX");return;}
      if(!isAllowedStudentBirthDate(birthDate,String(fd.get("classId")))){toast("تاريخ الميلاد غير صحيح؛ مواليد الصف الأول لعام 2021 تكون في شهر كانون الثاني فقط");return;}
      const candidate={fullName:name,classId:String(fd.get("classId")),phone},duplicate=findStudentDuplicate(candidate,s.id||"");
      if(duplicate&&!confirm("يوجد تلميذ في الصف نفسه بالاسم أو رقم الهاتف ذاته. هل تريد المتابعة؟"))return;
      const now=new Date().toISOString(),classChanged=!!student&&s.classId!==candidate.classId,item={...s,id:s.id||uid("student"),fullName:name,classId:candidate.classId,photoDataUrl:selectedPhotoDataUrl,classHistory:classChanged?[...(Array.isArray(s.classHistory)?s.classHistory:[]),{fromClassId:s.classId,toClassId:candidate.classId,at:now}]:Array.isArray(s.classHistory)?s.classHistory:[],studentNumber:String(fd.get("studentNumber")||""),phone,guardianName:String(fd.get("guardianName")||guardianFromName(name)),birthDate,orphan:String(fd.get("orphan")||"غير محدد"),fatherJob:String(fd.get("fatherJob")||""),fatherIlliterate:fd.get("fatherIlliterate")==="on",repeated:fd.get("repeated")==="on",previousGrade:String(fd.get("previousGrade")||""),previousYear:String(fd.get("previousYear")||""),livesWithParents:String(fd.get("livesWithParents")||"نعم"),livesWith:String(fd.get("livesWith")||""),academicLevel:String(fd.get("academicLevel")||"AVERAGE"),learningStyleFlags:fd.getAll("learningStyleFlags"),interventionCounter:Number(s.interventionCounter)||0,needsDeeperMultisensory:Boolean(s.needsDeeperMultisensory),notes:String(fd.get("notes")||""),createdAt:s.createdAt||now,updatedAt:now};
      const next=structuredClone(state);
      if(student){const index=next.students.findIndex(x=>x.id===s.id);if(index<0){toast("لم يعد سجل التلميذ موجوداً؛ أُلغيت العملية");return;}next.students[index]=item;}else next.students.push(item);
      if(!commitStudentState(next,student?"تعديل بيانات تلميذ":"إضافة تلميذ")){toast("تعذر حفظ بيانات التلميذ؛ لم تُعتمد العملية");return;}
      routeContext.classId=item.classId;closeModal();if(returnRoute==="studentRecordsManagement")renderStudentRecordsManagement();else renderClasses();
    };
    const del=root.querySelector("#delete-student"); if(del)del.onclick=()=>{
      if(!confirm(`نقل ملف ${s.fullName} إلى سلة المحذوفات؟ يمكن استعادته لاحقاً.`))return;
      if(!safetySnapshot(`قبل حذف ${s.fullName}`)){toast("تعذر إنشاء نسخة أمان؛ أُلغي الحذف لحماية بيانات التلميذ");return;}
      const next=structuredClone(state),studentRecord=next.students.find(x=>x.id===s.id);
      if(!studentRecord){toast("سجل التلميذ غير موجود؛ أُلغي الحذف");return;}
      next.trash||=[];next.trash.unshift({id:uid("trash"),deletedAt:new Date().toISOString(),student:structuredClone(studentRecord),linkedRecords:captureStudentLinkedRecords(next,s.id)});
      removeStudentLinkedRecords(next,s.id);next.students=next.students.filter(x=>x.id!==s.id);
      if(!commitStudentState(next,"نقل تلميذ إلى سلة المحذوفات")){toast("تعذر حفظ الحذف؛ بقيت بيانات التلميذ دون تغيير");return;}
      closeModal();if(returnRoute==="studentRecordsManagement")renderStudentRecordsManagement();else renderClasses();
    };
  });
}

function studentRecordBelongsToCurrentClass(student,record) {
  if(!student||!record)return false;
  if(record.classId)return record.classId===student.classId;
  return !(Array.isArray(student.classHistory)&&student.classHistory.length>0);
}

function studentInspectionRecords(studentId,classId,month,subject) {
  return Object.entries(state.dailySessions||{}).filter(([key,session])=>{
    const date=String(session.date||key.split("|")[0]),sessionClass=session.classId||key.split("|")[1],sessionSubject=session.subject||defaultSubjectForClass(sessionClass);
    return sessionClass===classId&&date.startsWith(month)&&(!subject||sessionSubject===subject)&&session.records?.[studentId];
  }).map(([key,session])=>({date:session.date||key.split("|")[0],subject:session.subject||defaultSubjectForClass(session.classId||key.split("|")[1]),record:session.records[studentId]})).sort((a,b)=>b.date.localeCompare(a.date));
}

function buildStudentProgressMessage(student,subject=defaultSubjectForClass(student?.classId),month=todayISO().slice(0,7)) {
  if(!student)return "";
  const cls=byId(state.classes,student.classId),summary=summaryForStudent(student.id,subject,month);
  const attendance=Object.entries(state.attendance||{}).filter(([key,value])=>key.split("|")[1]===student.classId&&key.split("|")[0].startsWith(month)&&value?.[student.id]).map(([key,value])=>({date:key.split("|")[0],...value[student.id]}));
  const present=attendance.filter(row=>["حاضر","متأخر"].includes(row.status)).length,absent=attendance.filter(row=>["غائب","غائب بعذر","مريض"].includes(row.status)).length,leave=attendance.filter(row=>["إجازة","استئذان"].includes(row.status)).length;
  const homework=Object.entries(state.homework||{}).filter(([key,value])=>{const [date,classId,recordSubject]=key.split("|");return classId===student.classId&&recordSubject===subject&&date.startsWith(month)&&value?.[student.id];}).map(([key,value])=>({date:key.split("|")[0],...value[student.id]})).sort((a,b)=>b.date.localeCompare(a.date));
  const inspections=studentInspectionRecords(student.id,student.classId,month,subject);
  const behavior=(state.behavior||[]).filter(row=>row.studentId===student.id&&studentRecordBelongsToCurrentClass(student,row)&&String(row.date||"").startsWith(month));
  const lines=[
    `تقرير متابعة التلميذ: ${student.fullName}`,
    `الصف: ${classLabel(cls)} | المادة: ${subject}`,
    `الشهر: ${month} | العام الدراسي: ${state.settings.academicYear||"—"}`,
    "",
    "النتائج:",
    `التقييم اليومي: ${displayGrade(summary.daily)} / 10`,
    `المعدل الأسبوعي: ${displayGrade(summary.weekly)} / 10`,
    `التقييم الشهري: ${displayGrade(summary.monthly)} / 10`,
    `نصف السنة: ${displayGrade(summary.half)} | نهاية السنة: ${displayGrade(summary.end)}`,
    "",
    `الحضور خلال الشهر: ${present} حضور، ${absent} غياب، ${leave} إجازة/استئذان.`,
    `متابعة الواجبات: ${homework.length} سجلاً؛ دفتر مكتمل ${homework.filter(row=>row.notebook).length}، نشاط كامل ${homework.filter(row=>row.activityCompletion==="full"||row.workbook).length}، نشاط نصف ${homework.filter(row=>row.activityRequired&&row.activityCompletion==="half").length}، نشاط لم يكتب ${homework.filter(row=>row.activityRequired&&row.activityCompletion==="none").length}.`,
    `ملاحظات السلوك المسجلة: ${behavior.length}.`
  ];
  if(inspections.length){
    lines.push("تفاصيل التفقد اليومي:");
    inspections.slice(0,8).reverse().forEach(item=>{
      const r=item.record,notebook=r.notebookRequired?(r.notebookCompleted?"الدفتر كامل":"الدفتر غير مكتمل"):"لا يوجد واجب دفتر",activity=r.activityRequired?(`النشاط ${r.activityStatus||({full:"كامل",half:"نصف",none:"لم يكتب"}[r.activityCompletion]||"لم يكتب")}`):"لا يوجد واجب نشاط";
      lines.push(`• ${item.date}: ${r.status||"—"} | الدرجة ${r.dailyTotal??r.score??"غير مقيم"}/9 | ${notebook} | ${activity} | المهارة: ${r.skill||"—"}${r.behavior&&r.behavior!=="طبيعي"?" | السلوك: "+r.behavior:""}${r.note?" | ملاحظة: "+r.note:""}`);
    });
  }
  lines.push("",`مع التقدير، ${state.settings.teacherName||"المعلم"}`,state.settings.schoolName||"");
  return lines.join("\n");
}

function shareTelegram(student,subject,month) {
  if(!student)return;
  const text=buildStudentProgressMessage(student,subject,month);
  openExternal(`https://t.me/share/url?url=&text=${encodeURIComponent(text)}`);
  logOperation("إرسال تقرير تلميذ عبر Telegram","فتح مشاركة تقرير ولي الأمر");
}

function shareWhatsApp(student,subject,month) {
  if(!student)return;
  const phone=String(student.phone||"").replace(/[^0-9]/g,"").replace(/^0/,"964");
  if(!phone){toast("أضف رقم هاتف ولي الأمر في ملف التلميذ أولاً");return;}
  const text=buildStudentProgressMessage(student,subject,month);
  openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`);
  logOperation("إرسال تقرير تلميذ عبر WhatsApp","فتح مشاركة تقرير ولي الأمر");
}

function openExternal(url) {
  if (window.Android?.openExternal) window.Android.openExternal(url);
  else window.open(url, "_blank", "noopener");
}

function renderAttendance() {
  const classId = routeContext.classId || visibleClasses()[0]?.id || "";
  const date = routeContext.date || todayISO();
  const pupils = state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const key = `${date}|${classId}`;
  state.attendance[key] ||= {};
  state.dailySessions ||= {};
  const session=state.dailySessions[key];
  const counts = Object.values(state.attendance[key]).reduce((acc,x)=>(acc[x.status]=(acc[x.status]||0)+1,acc),{});
  el("main-content").innerHTML = `${renderHeader("الحضور والغياب", "سجل يومي تلقائي مع تنبيه الغياب المتكرر")}
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="attendance-class"><option value="">اختر الصف</option>${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>اليوم والتاريخ</label><input id="attendance-date" type="date" value="${date}"></div></div>
    <div class="chip-row"><span class="chip">حاضر: ${counts["حاضر"]||0}</span><span class="chip">غائب: ${(counts["غائب"]||0)+(counts["غائب بعذر"]||0)}</span><span class="chip">متأخر: ${counts["متأخر"]||0}</span><span class="chip">إجازة: ${counts["إجازة"]||0}</span></div>
    ${classId&&pupils.length?`<section class="card daily-launch no-print" style="margin:14px 0"><div><span class="pill success">الحضور + التقييم + الواجب + السلوك</span><h2>${session&&!session.completed?"متابعة تفقّد التلاميذ":"ابدأ تفقّد التلاميذ"}</h2><p>تسجيل جميع المعلومات اليومية لكل تلميذ مرة واحدة.</p></div><button id="start-daily-check" class="btn primary block">${session&&!session.completed?`متابعة من ${Number(session.cursor||0)+1} من ${pupils.length}`:"ابدأ تفقّد التلاميذ"}</button></section>`:""}
    <div class="toolbar no-print" style="margin-top:14px"><button id="all-present" class="btn success">✓ حضور الكل</button><button id="save-attendance" class="btn primary">حفظ سجل اليوم</button><button id="print-attendance" class="btn secondary">🖨️ طباعة</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>سجل الحضور • ${fmtDate(date)} • ${classLabel(byId(state.classes,classId))}</p></div>
    ${!classId?emptyState("✅","اختر الصف","اختر الصف لبدء تسجيل الحضور."):!pupils.length?emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ إلى هذا الصف أولاً."):`<div class="table-wrap"><table><thead><tr><th>#</th><th>اسم التلميذ</th><th>الحالة</th><th>الوقت/السبب</th></tr></thead><tbody>${pupils.map((s,i)=>{const rec=state.attendance[key][s.id]||{status:"غير مسجل",note:""};return`<tr><td>${i+1}</td><td>${escapeHTML(s.fullName)}</td><td><select class="table-select attendance-status" data-student="${s.id}">${ATTENDANCE_STATUSES.map(v=>`<option ${v===rec.status?"selected":""}>${v}</option>`).join("")}</select></td><td><input class="table-input attendance-note" data-student="${s.id}" value="${escapeHTML(rec.note||"")}" placeholder="اختياري"></td></tr>`}).join("")}</tbody></table></div>`}`;
  el("attendance-class").onchange=e=>{routeContext.classId=e.target.value;renderAttendance();};
  el("attendance-date").onchange=e=>{routeContext.date=e.target.value;renderAttendance();};
  el("start-daily-check")?.addEventListener("click",()=>navigate("dailyCheckin",{classId,date,index:Number(session?.cursor||0)}));
  el("all-present").onclick=()=>{const now=new Date().toISOString();if(!commitAuditedMutation(()=>{state.attendance[key]||={};pupils.forEach(student=>{const record={status:"حاضر",note:"",updatedAt:now};state.attendance[key][student.id]=record;syncAttendanceWithDailyInspection(state,key,student.id,record);});return true;},"حضور الكل",`${classLabel(byId(state.classes,classId))} – ${date}`)){toast("تعذر حفظ حضور الكل؛ لم تتغير السجلات");return;}renderAttendance();};
  document.querySelectorAll(".attendance-status").forEach(x=>x.onchange=()=>saveAttendanceRow(key,x.dataset.student));
  document.querySelectorAll(".attendance-note").forEach(x=>x.onchange=()=>saveAttendanceRow(key,x.dataset.student));
  el("save-attendance").onclick=()=>{const rows=[...document.querySelectorAll(".attendance-status")].map(input=>({studentId:input.dataset.student,status:input.value,note:document.querySelector(`.attendance-note[data-student="${input.dataset.student}"]`)?.value||""})),now=new Date().toISOString();if(!commitAuditedMutation(()=>{state.attendance[key]||={};rows.forEach(row=>{const record={status:row.status,note:row.note,updatedAt:now};state.attendance[key][row.studentId]=record;syncAttendanceWithDailyInspection(state,key,row.studentId,record);});appendAbsenceAlertsToState(state,now);return true;},"حفظ الحضور اليومي",`${classLabel(byId(state.classes,classId))} – ${date} • ${rows.length} تلميذاً`)){toast("تعذر حفظ الحضور؛ بقيت السجلات السابقة كما هي");return;}toast("تم حفظ سجل الحضور");renderAttendance();};
  el("print-attendance").onclick=()=>window.print();
}

function saveAttendanceRow(key, studentId) {
  const status=document.querySelector(`.attendance-status[data-student="${studentId}"]`)?.value||"غير مسجل";
  const note=document.querySelector(`.attendance-note[data-student="${studentId}"]`)?.value||"";
  const now=new Date().toISOString();
  if(!commitAuditedMutation(()=>{state.attendance[key]||={};const record={status,note,updatedAt:now};state.attendance[key][studentId]=record;syncAttendanceWithDailyInspection(state,key,studentId,record);return true;},"تعديل حضور تلميذ",`تحديث حالة حضور • ${key.split("|")[0]}`)){toast("تعذر حفظ تعديل الحضور؛ أُعيدت الحالة السابقة");renderAttendance();return false;}
  return true;
}

function appendAbsenceAlertsToState(targetState,now=new Date().toISOString()) {
  const threshold=Number(targetState.settings?.absenceAlertDays)||3;
  targetState.notifications=Array.isArray(targetState.notifications)?targetState.notifications:[];
  let added=0;
  for(const student of targetState.students||[]){
    const records=Object.entries(targetState.attendance||{}).filter(([key,val])=>val?.[student.id]).map(([key,val])=>({date:key.split("|")[0],status:val[student.id].status})).sort((a,b)=>b.date.localeCompare(a.date));
    let consecutive=0;for(const record of records){if(record.status==="غائب")consecutive++;else break;}
    if(consecutive>=threshold){const marker=`absence:${student.id}:${records[0]?.date}`;if(!targetState.notifications.some(item=>item.marker===marker)){targetState.notifications.unshift({id:uid("nt"),marker,studentId:student.id,category:"attendance",at:now,title:"غياب متكرر",message:`التلميذ ${student.fullName} غائب ${consecutive} أيام متتالية.`,kind:"danger",read:false});added++;}}
  }
  targetState.notifications=targetState.notifications.slice(0,300);
  return added;
}

function generateAbsenceAlerts(showToast) {
  let added=0;
  const saved=commitAuditedMutation(()=>{added=appendAbsenceAlertsToState(state);return added>0;},"إنشاء تنبيهات الغياب", "عدد التنبيهات الجديدة: "+added);
  if(saved){refreshBadge();if(showToast&&added)toast(`تم إنشاء ${added} تنبيه غياب متكرر`);}
  return saved?added:0;
}

function dailySessionKey(date,classId){return `${date}|${classId}`;}

function syncAttendanceWithDailyInspection(targetState,key,studentId,attendanceRecord){
  const session=targetState.dailySessions?.[key];
  const dailyRecord=session?.records?.[studentId];
  if(!dailyRecord||!attendanceRecord||typeof attendanceRecord.status!=="string")return false;
  const previousStatus=dailyRecord.status;
  const statusChanged=previousStatus!==attendanceRecord.status;
  const isAvailable=["حاضر","متأخر"].includes(attendanceRecord.status);
  const wasAvailable=["حاضر","متأخر"].includes(previousStatus);
  const attendanceScore=isAvailable?1:0;
  const updatedAt=attendanceRecord.updatedAt||new Date().toISOString();
  dailyRecord.status=attendanceRecord.status;
  dailyRecord.attendanceScore=attendanceScore;
  dailyRecord.attendanceUpdatedAt=updatedAt;
  const subject=session.subject||defaultSubjectForClass(session.classId);
  const gradeIndex=(targetState.grades||[]).findIndex(item=>item.studentId===studentId&&item.classId===session.classId&&item.subject===subject&&item.date===session.date&&item.assessment==="يومي"&&item.source==="التفقد اليومي");
  if(gradeIndex>=0){
    if(!isAvailable)targetState.grades.splice(gradeIndex,1);
    else targetState.grades[gradeIndex].attendanceScore=attendanceScore;
  }
  if(statusChanged){
    targetState.notifications=Array.isArray(targetState.notifications)?targetState.notifications:[];
    const absenceMarker="daily-absence:"+studentId+":"+session.date;
    if(["غائب","غائب بعذر"].includes(attendanceRecord.status)){
      if(!targetState.notifications.some(item=>item.marker===absenceMarker)){
        const student=(targetState.students||[]).find(item=>item.id===studentId);
        targetState.notifications.unshift({id:uid("nt"),marker:absenceMarker,studentId,category:"attendance",at:updatedAt,title:"غياب مسجل",message:"تم تسجيل غياب "+(student?.fullName||"التلميذ")+". يمكن إبلاغ ولي الأمر من ملخص الجولة.",kind:"warning",read:false});
        targetState.notifications=targetState.notifications.slice(0,300);
      }
    }else{
      targetState.notifications=targetState.notifications.map(item=>item.marker===absenceMarker?{...item,read:true,resolvedAt:updatedAt}:item);
    }
    const homeworkKey=session.date+"|"+session.classId+"|"+subject;
    const homework=targetState.homework?.[homeworkKey]?.[studentId];
    if(homework){
      homework.notebook=false;
      homework.workbook=false;
      homework.activityCompletion="none";
      homework.activityStatus=homework.activityRequired?(isAvailable?"بانتظار التفقد":"غير مطلوب"):"غير مطلوب";
      homework.status=!isAvailable?"غائب":(homework.notebookRequired||homework.activityRequired)?"بانتظار التفقد":"لا يوجد واجب";
      homework.updatedAt=updatedAt;
    }
    if(!isAvailable){
      const sourceKey=key+"|"+studentId;
      targetState.behavior=(targetState.behavior||[]).filter(item=>item.sourceKey!==sourceKey);
      dailyRecord.score=null;dailyRecord.dailyTotal=null;dailyRecord.dailyBaseScore=null;
      dailyRecord.notebookCompleted=false;dailyRecord.activityCompleted=false;
      dailyRecord.activityCompletion="none";dailyRecord.activityStatus="غير مطلوب";
      dailyRecord.notebookScore=0;dailyRecord.activityScore=0;dailyRecord.homeworkScore=0;
      dailyRecord.skill="غير مُقيّم";dailyRecord.behavior="غير مُقيّم";
    }else if(!wasAvailable){
      dailyRecord.score=null;dailyRecord.dailyTotal=null;dailyRecord.dailyBaseScore=null;
      dailyRecord.notebookCompleted=false;dailyRecord.activityCompleted=false;
      dailyRecord.activityCompletion="none";dailyRecord.activityStatus="غير مطلوب";
      dailyRecord.notebookScore=0;dailyRecord.activityScore=0;dailyRecord.homeworkScore=0;
      dailyRecord.skill="غير مُقيّم";dailyRecord.behavior="غير مُقيّم";
    }
  }
  session.updatedAt=updatedAt;
  return true;
}

function dailyInspectionCounters(records,currentPupilIds){
  const pupilIds=Array.isArray(currentPupilIds)?currentPupilIds:[];
  const values=pupilIds.map(id=>records?.[id]).filter(record=>record&&typeof record.status==="string"&&record.status!=="غير مسجل");
  const counts=values.reduce((acc,record)=>(acc[record.status]=(acc[record.status]||0)+1,acc),{});
  return {
    total:pupilIds.length,
    inspected:values.length,
    present:(counts["حاضر"]||0)+(counts["متأخر"]||0),
    absent:(counts["غائب"]||0)+(counts["غائب بعذر"]||0)+(counts["مريض"]||0),
    leave:(counts["إجازة"]||0)+(counts["استئذان"]||0),
    remaining:Math.max(0,pupilIds.length-values.length)
  };
}

function calculateDailyInspectionScore({
  dailyScore = 0,
  notebookRequired = false,
  activityRequired = false,
  notebookCompleted = false,
  notebookCompletion = "",
  activityCompleted = false,
  activityCompletion = "",
  attendanceStatus = "غير مسجل"
} = {}) {
  const availableDailyScore = 9
    - (notebookRequired ? 2 : 0)
    - (activityRequired ? 2 : 0);
  const rawScore = Number(dailyScore);
  const normalizedDailyScore = Number.isFinite(rawScore)
    ? Math.min(availableDailyScore, Math.max(0, rawScore))
    : 0;
  const normalizedNotebookCompletion = ["full","half","none"].includes(notebookCompletion)
    ? notebookCompletion
    : (notebookCompleted ? "full" : "none");
  const notebookScore = !notebookRequired ? 0
    : normalizedNotebookCompletion === "full" ? 2
    : normalizedNotebookCompletion === "half" ? 1 : 0;
  const normalizedActivityCompletion = ["full","half","none"].includes(activityCompletion)
    ? activityCompletion
    : (activityCompleted ? "full" : "none");
  const activityScore = !activityRequired ? 0
    : normalizedActivityCompletion === "full" ? 2
    : normalizedActivityCompletion === "half" ? 1 : 0;
  const totalDaily = normalizedDailyScore + notebookScore + activityScore;
  const attendanceScore = attendanceStatus === "حاضر" || attendanceStatus === "متأخر" ? 1 : 0;

  return {
    availableDailyScore,
    dailyScore: normalizedDailyScore,
    notebookScore,
    notebookCompletion: normalizedNotebookCompletion,
    activityScore,
    homeworkScore: notebookScore + activityScore,
    totalDaily,
    attendanceScore,
    totalWithAttendance: totalDaily + attendanceScore
  };
}


function renderDailyCheckin() {
  const classId=routeContext.classId||visibleClasses()[0]?.id||"",date=routeContext.date||todayISO();
  const cls=byId(state.classes,classId),pupils=state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  if(!classId||!pupils.length){el("main-content").innerHTML=`${renderHeader("التفقد اليومي",fmtDate(date))}${emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ إلى الصف أولاً.")}<button class="btn secondary" data-go="classes">العودة إلى الصفوف</button>`;return;}
  state.dailySessions ||= {};
  state.homeworkDefaults ||= {};
  const key=dailySessionKey(date,classId),session=state.dailySessions[key]||{id:uid("daily"),date,classId,subject:defaultSubjectForClass(classId),cursor:0,completed:false,records:{},startedAt:new Date().toISOString()};
  state.dailySessions[key]=session;
  if(!session.setupCompleted){
    session.setupDraft ||= {notebookRequired:false,activityRequired:false,behaviorEnabled:false};
    const draft=session.setupDraft;
    const question=(field,title,yes,no="لا")=>`<div class="inspection-section"><h3>${title}</h3><div class="quick-picker"><button type="button" class="quick-button ${draft[field]?"selected":""}" data-setup-choice="${field}" data-value="yes">نعم</button><button type="button" class="quick-button ${!draft[field]?"selected":""}" data-setup-choice="${field}" data-value="no">${no}</button></div></div>`;
    el("main-content").innerHTML=`${renderHeader("قبل بدء التفقد",`${classLabel(cls)} • ${fmtDate(date)}`)}
      <section class="daily-inspection card"><h2>إعداد تقييم اليوم</h2><p>حدد المطلوب لهذا اليوم. ستُستخدم إجاباتك لحساب الدرجة تلقائياً.</p>
      ${question("notebookRequired","هل أعطيت واجباً في الدفتر؟")}
      ${question("activityRequired","هل أعطيت واجباً في كتاب النشاط؟")}
      ${question("behaviorEnabled","هل تريد تقييم السلوك اليوم؟")}
      <div class="card" style="margin-top:12px"><strong>طريقة احتساب التقييم اليومي</strong><p>من دون واجبات: 9 درجات. واجب واحد: 7 درجات للتقييم الأساسي + درجتان للإنجاز. الواجبان: 5 درجات للتقييم الأساسي + درجتان لكل واجب.</p><small>درجة الحضور مستقلة، والسلوك لا يخصم أي درجة.</small></div>
      <div class="form-actions"><button id="start-daily-inspection" class="btn primary">بدء التفقد</button><button class="btn secondary" data-go="home">إلغاء</button></div></section>`;
    document.querySelectorAll("[data-setup-choice]").forEach(button=>button.onclick=()=>{const field=button.dataset.setupChoice;draft[field]=button.dataset.value==="yes";document.querySelectorAll(`[data-setup-choice="${field}"]`).forEach(item=>item.classList.toggle("selected",item===button));});
    el("start-daily-inspection").onclick=()=>{const now=new Date().toISOString();if(!commitAuditedMutation(()=>{const current=state.dailySessions?.[key];if(!current)return false;current.notebookRequired=!!draft.notebookRequired;current.activityRequired=!!draft.activityRequired;current.behaviorEnabled=!!draft.behaviorEnabled;current.subject=current.subject||defaultSubjectForClass(classId);current.setupCompleted=true;current.updatedAt=now;return true;},"إعداد التفقد اليومي",classLabel(cls)+" • "+date)){toast("تعذر حفظ إعداد التفقد؛ لم يبدأ التسجيل");return;}navigate("dailyCheckin",{classId,date,index:session.cursor||0});};
    return;
  }
  const liveCounters=dailyInspectionCounters(session.records,pupils.map(student=>student.id));
  const livePresent=liveCounters.present;
  const liveAbsent=liveCounters.absent;
  const liveLeave=liveCounters.leave;
  const liveRemaining=liveCounters.remaining;
  const liveStatsMarkup=`<section class="inspection-stats" aria-label="إحصائيات التفقد"><article class="inspection-stat"><span>إجمالي التلاميذ</span><strong>${liveCounters.total}</strong></article><article class="inspection-stat present"><span>الحاضرون</span><strong>${livePresent}</strong></article><article class="inspection-stat absent"><span>الغائبون</span><strong>${liveAbsent}</strong></article><article class="inspection-stat leave"><span>إجازة / استئذان</span><strong>${liveLeave}</strong></article><article class="inspection-stat remaining"><span>لم يُسجلوا بعد</span><strong>${liveRemaining}</strong></article></section>`;
  if(routeContext.summary||Number(routeContext.index)>=pupils.length){renderDailySummary(session,pupils,cls);return;}
  const index=Math.max(0,Math.min(Number(routeContext.index??session.cursor??0),pupils.length-1)),student=pupils[index],subject=session.subject||defaultSubjectForClass(classId);
  const attendance=state.attendance?.[`${date}|${classId}`]?.[student.id]||{};
  const grade=gradeRecord(student.id,subject,"يومي",date);
  const homework=state.homework?.[`${date}|${classId}|${subject}`]?.[student.id]||{};
  const homeworkDefaults=state.homeworkDefaults?.[`${classId}|${student.id}`]||{};
  const behavior=state.behavior.find(x=>x.sourceKey===`${key}|${student.id}`);
  const existing=session.records?.[student.id]||{};
  const availableDailyScore=9-(session.notebookRequired?2:0)-(session.activityRequired?2:0);
  const savedBase=existing.dailyBaseScore??grade?.baseScore??(existing.score!==undefined&&existing.score!==null?existing.score:grade?.score);
  const score=savedBase===undefined||savedBase===null?"":Math.max(0,Math.min(availableDailyScore,Number(savedBase)||0));
  const skillOptions=cls?.grade==="الأول"?["عام","قراءة الحروف","قراءة الكلمات","الطلاقة","الفهم","المشاركة"]:["عام","فهم المفهوم","الملاحظة","التجربة","التفسير","المشاركة"];
  const skill=grade?.skill||existing.skill||"عام";
  const existingAttendanceAvailable=["حاضر","متأخر"].includes(existing.status);
  const homeworkAttendanceAvailable=homework.status!=="غائب";
  const notebookCompletion=(existingAttendanceAvailable?existing.notebookCompletion:"")||(homeworkAttendanceAvailable?homework.notebookCompletion:"")||homeworkDefaults.notebookCompletion||"full";
  const notebookCompleted=notebookCompletion==="full";
  const activityCompletion=(existingAttendanceAvailable?existing.activityCompletion:"")||(homeworkAttendanceAvailable?homework.activityCompletion:"")||homeworkDefaults.activityCompletion||"full";
  const activityCompleted=activityCompletion==="full";
  const behaviorChoice=existing.behavior||behavior?.kind||"طبيعي";
  const progress=Math.round((index/pupils.length)*100);
  const scoreButtons=Array.from({length:availableDailyScore+1},(_,n)=>`<button type="button" class="score-button ${Number(score)===n&&score!==""?"selected":""}" data-daily-score="${n}">${n}</button>`).join("");
  const notebookLabels={full:"حل الواجب",half:"حل نصفه",none:"لم يحل"};
  const activityLabels={full:"حل الواجب",half:"حل نصفه",none:"لم يحل"};
  const homeworkControls=`<div class="homework-controls">${session.notebookRequired?`<div class="activity-completion-control"><span>واجب الدفتر</span><div class="quick-picker">${Object.entries(notebookLabels).map(([value,label])=>`<button type="button" class="quick-button ${notebookCompletion===value?"selected":""}" data-notebook-completion="${value}">${label}</button>`).join("")}</div></div>`:""}${session.activityRequired?`<div class="activity-completion-control"><span>واجب النشاط</span><div class="quick-picker">${Object.entries(activityLabels).map(([value,label])=>`<button type="button" class="quick-button ${activityCompletion===value?"selected":""}" data-activity-completion="${value}">${label}</button>`).join("")}</div></div>`:""}${!session.notebookRequired&&!session.activityRequired?"<span>لا توجد واجبات مطلوبة اليوم.</span>":""}</div>`;
  el("main-content").innerHTML=`${renderHeader("التفقد اليومي",`${classLabel(cls)} • ${fmtDate(date)}`)}
    <section class="daily-inspection card">
      <div class="inspection-top"><span>التلميذ ${index+1} من ${pupils.length}</span><strong>${progress}%</strong></div><div class="progress"><span style="width:${progress}%"></span></div>
      <div class="attendance-actions" style="margin:12px 0"><button id="mark-present" class="btn success">✓ حاضر • درجة</button><button id="mark-absent" class="btn danger">✕ غائب</button></div>
      <div class="student-focus">
        <div class="student-avatar" aria-label="صورة التلميذ">${student.photoDataUrl||student.photoUrl?'<img src="'+escapeHTML(student.photoDataUrl||student.photoUrl)+'" alt="صورة '+escapeHTML(student.fullName)+'">':escapeHTML(student.fullName.trim().charAt(0)||"ت")}</div>
        <h2>${escapeHTML(student.fullName)}</h2>
        <p class="next-student-hint">${index+1<pupils.length? "التالي: "+escapeHTML(pupils[index+1].fullName):"آخر تلميذ في القائمة"}</p>
      </div>
      <section class="inspection-details is-open"><h3>⭐ التقييم اليومي <span>من ${availableDailyScore} درجات</span></h3><div class="inspection-section"><div class="score-picker">${scoreButtons}</div><button id="not-assessed" class="btn small secondary ${score===""?"active":""}" type="button">غير مُقيّم</button><p id="daily-score-preview">الدرجة اليومية: — / 9</p></div></section>
      <section class="inspection-details is-open"><h3>✍️ متابعة الواجبات <span>${(session.notebookRequired?1:0)+(session.activityRequired?1:0)} مطلوب</span></h3><div class="inspection-section">${homeworkControls}</div></section>
      ${session.behaviorEnabled?`<section class="inspection-details is-open"><h3>🌟 تقييم السلوك</h3><div class="inspection-section"><div class="quick-picker">${["طبيعي","إيجابي","يحتاج متابعة"].map(v=>`<button type="button" class="quick-button ${behaviorChoice===v?"selected":""}" data-behavior-choice="${v}">${v}</button>`).join("")}</div><small>السلوك سجل مستقل ولا يضيف أو يخصم من درجات التقييم.</small></div></section>`:""}
      <details class="inspection-details inspection-collapsible"><summary>📝 الملاحظات اليومية <span>اختياري</span></summary><div class="inspection-section"><div class="field"><label>ملاحظة اختيارية</label><textarea id="daily-note" placeholder="ملاحظة مختصرة عن التلميذ">${escapeHTML(existing.note??attendance.note??"")}</textarea></div></div></details>
      <div class="other-status"><select id="daily-other-status"><option value="" disabled ${!["غائب بعذر","إجازة","استئذان","متأخر","مريض"].includes(attendance.status)?"selected":""}>اختر حالة أخرى</option>${["غائب بعذر","إجازة","استئذان","متأخر","مريض"].map(v=>`<option value="${v}" ${attendance.status===v?"selected":""}>${v}</option>`).join("")}</select><button id="save-other-status" class="btn secondary">حفظ الحالة والانتقال</button></div>
      <details class="inspection-details inspection-collapsible inspection-skills"><summary>🎯 المهارات المقيمة <span>اختياري</span></summary><div class="inspection-section"><div class="quick-picker">${skillOptions.map(v=>`<button type="button" class="quick-button ${skill===v?"selected":""}" data-skill-choice="${v}">${v}</button>`).join("")}</div></div></details>
      <div class="inspection-nav"><button id="daily-previous" class="btn secondary" ${index===0?"disabled":""}>السابق</button><button id="daily-summary" class="btn secondary">ملخص الجولة</button></div>
    </section>
    ${liveStatsMarkup}`;
  let selectedScore=score===""?null:Number(score),selectedSkill=skill,selectedNotebookCompletion=notebookCompletion,selectedActivityCompletion=activityCompletion,selectedBehavior=behaviorChoice;
  const updatePreview=()=>{const result=calculateDailyInspectionScore({dailyScore:selectedScore??0,notebookRequired:session.notebookRequired,activityRequired:session.activityRequired,notebookCompleted:selectedNotebookCompletion==="full",notebookCompletion:selectedNotebookCompletion,activityCompletion:selectedActivityCompletion,attendanceStatus:attendance.status||"غير مسجل"});el("daily-score-preview").textContent=selectedScore===null?"لم يُسجل تقييم يومي":`التقييم اليومي: ${result.totalDaily} / 9 • الحضور: ${result.attendanceScore} / 1`;};
  document.querySelectorAll("[data-daily-score]").forEach(button=>button.onclick=()=>{selectedScore=Number(button.dataset.dailyScore);document.querySelectorAll("[data-daily-score]").forEach(item=>item.classList.toggle("selected",item===button));el("not-assessed").classList.remove("active");updatePreview();});
  el("not-assessed").onclick=()=>{selectedScore=null;document.querySelectorAll("[data-daily-score]").forEach(item=>item.classList.remove("selected"));el("not-assessed").classList.add("active");updatePreview();};
  document.querySelectorAll("[data-notebook-completion]").forEach(button=>button.onclick=()=>{selectedNotebookCompletion=button.dataset.notebookCompletion;document.querySelectorAll("[data-notebook-completion]").forEach(item=>item.classList.toggle("selected",item===button));updatePreview();});
  document.querySelectorAll("[data-activity-completion]").forEach(button=>button.onclick=()=>{selectedActivityCompletion=button.dataset.activityCompletion;document.querySelectorAll("[data-activity-completion]").forEach(item=>item.classList.toggle("selected",item===button));updatePreview();});
  document.querySelectorAll("[data-skill-choice]").forEach(button=>button.onclick=()=>{selectedSkill=button.dataset.skillChoice;document.querySelectorAll("[data-skill-choice]").forEach(item=>item.classList.toggle("selected",item===button));});
  document.querySelectorAll("[data-behavior-choice]").forEach(button=>button.onclick=()=>{selectedBehavior=button.dataset.behaviorChoice;document.querySelectorAll("[data-behavior-choice]").forEach(item=>item.classList.toggle("selected",item===button));});
  updatePreview();
  const save=status=>saveDailyInspection({session,pupils,index,student,cls,subject,status,score:selectedScore,skill:selectedSkill,notebookCompleted:selectedNotebookCompletion==="full",notebookCompletion:selectedNotebookCompletion,activityCompletion:selectedActivityCompletion,behavior:selectedBehavior,note:el("daily-note")?.value||""});
  el("mark-present").onclick=()=>save("حاضر");el("mark-absent").onclick=()=>save("غائب");el("save-other-status").onclick=()=>{const status=el("daily-other-status").value;if(!status){toast("اختر حالة أخرى قبل الحفظ");return;}save(status);};
  el("daily-previous").onclick=()=>navigate("dailyCheckin",{classId,date,index:index-1});el("daily-summary").onclick=()=>navigate("dailyCheckin",{classId,date,summary:true});
}

function saveDailyInspection({session,pupils,index,student,cls,subject,status,score,skill,notebookCompleted,notebookCompletion="",activityCompletion="",activityCompleted=false,behavior,note}) {
  const date=session.date,classId=session.classId,key=dailySessionKey(date,classId),now=new Date().toISOString();
  const allowedStatuses=["حاضر","غائب","غائب بعذر","إجازة","استئذان","متأخر","مريض"];
  if(!allowedStatuses.includes(status)){toast("حالة الحضور غير معروفة؛ لم يتم الحفظ");return false;}
  const saved=commitAuditedMutation(()=>{
    const currentSession=state.dailySessions?.[key];if(!currentSession)return false;currentSession.subject=subject;
    state.attendance||={};state.attendance[date+"|"+classId]||={};
    state.attendance[date+"|"+classId][student.id]={status,note,updatedAt:now,source:"التفقد اليومي"};
    const isAvailable=["حاضر","متأخر"].includes(status);
    const savedNotebookCompletion=isAvailable&&["full","half","none"].includes(notebookCompletion)?notebookCompletion:(isAvailable&&notebookCompleted?"full":"none");
    const savedActivityCompletion=isAvailable&&["full","half","none"].includes(activityCompletion)?activityCompletion:(isAvailable&&activityCompleted?"full":"none");
    state.homeworkDefaults||={};
    const homeworkDefaultsKey=classId+"|"+student.id;
    state.homeworkDefaults[homeworkDefaultsKey]||={notebookCompletion:"full",activityCompletion:"full"};
    if(isAvailable&&currentSession.notebookRequired)state.homeworkDefaults[homeworkDefaultsKey].notebookCompletion=savedNotebookCompletion;
    if(isAvailable&&currentSession.activityRequired)state.homeworkDefaults[homeworkDefaultsKey].activityCompletion=savedActivityCompletion;
    const gradeKeyValue=gradeKey(student.id,subject,"يومي",date),gradeIndex=state.grades.findIndex(item=>item.key===gradeKeyValue);
    const result=calculateDailyInspectionScore({dailyScore:score??0,notebookRequired:currentSession.notebookRequired,activityRequired:currentSession.activityRequired,notebookCompleted:isAvailable&&savedNotebookCompletion==="full",notebookCompletion:savedNotebookCompletion,activityCompletion:savedActivityCompletion,attendanceStatus:status});
    const assessed=isAvailable&&score!==null&&score!==undefined&&Number.isFinite(Number(score));
    if(assessed){if(Number(score)<0||Number(score)>result.availableDailyScore)return false;const item={key:gradeKeyValue,studentId:student.id,classId,subject,assessment:"يومي",date,score:result.totalDaily,maxScore:9,baseScore:result.dailyScore,availableDailyScore:result.availableDailyScore,notebookScore:result.notebookScore,activityScore:result.activityScore,attendanceScore:result.attendanceScore,skill,updatedAt:now,source:"التفقد اليومي"};if(gradeIndex>=0)state.grades[gradeIndex]=item;else state.grades.push(item);}
    else if(gradeIndex>=0)state.grades.splice(gradeIndex,1);
    const homeworkKey=date+"|"+classId+"|"+subject;state.homework||={};state.homework[homeworkKey]||={};
    state.homework[homeworkKey][student.id]={notebook:!!(isAvailable&&currentSession.notebookRequired&&savedNotebookCompletion==="full"),notebookCompletion:isAvailable&&currentSession.notebookRequired?savedNotebookCompletion:"none",workbook:!!(isAvailable&&currentSession.activityRequired&&savedActivityCompletion==="full"),activityCompletion:isAvailable&&currentSession.activityRequired?savedActivityCompletion:"none",activityStatus:isAvailable&&currentSession.activityRequired?({full:"كامل",half:"نصف",none:"لم يكتب"}[savedActivityCompletion]||"لم يكتب"):"غير مطلوب",notebookRequired:!!currentSession.notebookRequired,activityRequired:!!currentSession.activityRequired,status:!isAvailable?"غائب":(currentSession.notebookRequired||currentSession.activityRequired)?(savedNotebookCompletion!=="none"||savedActivityCompletion!=="none"?"تمت المتابعة":"لم ينجز"):"لا يوجد واجب",note,updatedAt:now,source:"التفقد اليومي"};
    const sourceKey=key+"|"+student.id;state.behavior=state.behavior.filter(item=>item.sourceKey!==sourceKey);
    if(isAvailable&&currentSession.behaviorEnabled&&behavior&&behavior!=="طبيعي")state.behavior.push({id:uid("behavior"),sourceKey,classId,studentId:student.id,date,kind:behavior,category:behavior==="إيجابي"?"التعاون والمشاركة":"يحتاج متابعة يومية",severity:"بسيط",points:0,description:note||behavior,action:"",parentFollowup:"",resolved:false,updatedAt:now});
    currentSession.records||={};
    currentSession.records[student.id]={status,score:assessed?result.totalDaily:null,dailyTotal:assessed?result.totalDaily:null,dailyBaseScore:assessed?result.dailyScore:null,availableDailyScore:result.availableDailyScore,notebookRequired:!!currentSession.notebookRequired,activityRequired:!!currentSession.activityRequired,notebookCompleted:!!(isAvailable&&savedNotebookCompletion==="full"),notebookCompletion:isAvailable&&currentSession.notebookRequired?savedNotebookCompletion:"none",activityCompleted:!!(isAvailable&&currentSession.activityRequired&&savedActivityCompletion==="full"),activityCompletion:isAvailable&&currentSession.activityRequired?savedActivityCompletion:"none",activityStatus:isAvailable&&currentSession.activityRequired?({full:"كامل",half:"نصف",none:"لم يكتب"}[savedActivityCompletion]||"لم يكتب"):"غير مطلوب",notebookScore:result.notebookScore,activityScore:result.activityScore,homeworkScore:result.homeworkScore,attendanceScore:result.attendanceScore,skill:isAvailable?skill:"غير مُقيّم",behavior:isAvailable&&currentSession.behaviorEnabled?behavior:"غير مُقيّم",note,updatedAt:now};
    syncAttendanceWithDailyInspection(state,key,student.id,state.attendance[key][student.id]);
    currentSession.cursor=index+1;currentSession.completed=false;currentSession.updatedAt=now;
    if(status==="غائب"||status==="غائب بعذر"){state.notifications||=[];const marker="daily-absence:"+student.id+":"+date;if(!state.notifications.some(item=>item.marker===marker)){state.notifications.unshift({id:uid("nt"),marker,studentId:student.id,at:now,title:"غياب مسجل",message:"تم تسجيل غياب "+student.fullName+". يمكن إبلاغ ولي الأمر من ملخص الجولة.",kind:"warning",read:false});state.notifications=state.notifications.slice(0,300);}}
    return true;
  },"تفقد تلميذ",classLabel(cls)+" • "+date+" • "+status+(score===null?" • غير مُقيّم":" • تقييم مسجل"));
  if(!saved){toast("تعذر حفظ التفقد؛ لم تُعتمد أي من التغييرات");return false;}
  refreshBadge();navigator.vibrate?.(35);
  if(index+1>=pupils.length)navigate("dailyCheckin",{classId,date,summary:true});else navigate("dailyCheckin",{classId,date,index:index+1});
  return true;
}
function renderDailySummary(session,pupils,cls) {
  const key=dailySessionKey(session.date,session.classId),date=session.date;
  const allRecords=session.records||{},records=Object.fromEntries(pupils.filter(student=>allRecords[student.id]).map(student=>[student.id,allRecords[student.id]])),values=Object.values(records),counts=values.reduce((acc,record)=>(acc[record.status]=(acc[record.status]||0)+1,acc),{}),missing=pupils.filter(student=>!records[student.id]);
  const scored=values.map(record=>record.dailyTotal??record.score).filter(Number.isFinite),averageScore=average(scored);
  const attendanceTotal=values.reduce((sum,record)=>sum+(Number(record.attendanceScore)||0),0);
  const completedHomework=values.reduce((sum,record)=>sum+(Number(record.homeworkScore)||0),0);
  const requiredHomework=values.reduce((sum,record)=>(sum+(record.notebookRequired?2:0)+(record.activityRequired?2:0)),0);
  const absentCount=(counts["غائب"]||0)+(counts["غائب بعذر"]||0)+(counts["مريض"]||0);
  const levelOrder=["ممتاز","جيد جداً","جيد","متوسط","ضعيف"];
  const dailyLevelMembers=Object.fromEntries(levelOrder.map(level=>[level,[]]));
  pupils.forEach(student=>{const record=records[student.id],value=record?.dailyTotal??record?.score;if(value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=9)dailyLevelMembers[dailyGradeLabel(Number(value))].push(student);});
  const dailyLevelsMarkup=`<section class="level-distribution card"><h3>توزيع مستويات التقييم اليومي</h3><p>اضغط على المستوى لعرض أسماء التلاميذ.</p><div class="level-chips">${levelOrder.map(level=>`<button type="button" class="level-chip" data-daily-level="${level}"><span>${level}</span><strong>${dailyLevelMembers[level].length}</strong></button>`).join("")}</div><div id="daily-level-members" class="level-members" hidden></div></section>`;
  el("main-content").innerHTML=
`${renderHeader("ملخص التفقد اليومي",`${classLabel(cls)} • ${fmtDate(session.date)}`)}
    <section class="dashboard-grid"><article class="card stat-card"><span class="label">تم التفقد</span><span class="value">${values.length}/${pupils.length}</span><span class="hint">${missing.length?`${missing.length} لم يسجلوا بعد`:"اكتمل جميع التلاميذ"}</span></article><article class="card stat-card"><span class="label">الحاضرون</span><span class="value">${(counts["حاضر"]||0)+(counts["متأخر"]||0)}</span><span class="hint">درجة الحضور ${attendanceTotal}</span></article><article class="card stat-card"><span class="label">الغائبون</span><span class="value">${absentCount}</span><span class="hint">إجازة/استئذان ${(counts["إجازة"]||0)+(counts["استئذان"]||0)}</span></article><article class="card stat-card"><span class="label">متوسط التقييم اليومي</span><span class="value">${displayGrade(averageScore)}</span><span class="hint">من 9 • الواجبات المنجزة ${completedHomework} درجة</span></article></section>
    ${dailyLevelsMarkup}
    <div class="list" style="margin-top:14px">${pupils.map((student,i)=>{const record=records[student.id];const scoreText=record&&Number.isFinite(record.dailyTotal??record.score)?`التقييم ${record.dailyTotal??record.score}/9 (أساس ${record.dailyBaseScore??"—"}/${record.availableDailyScore??9}) • واجبات ${record.homeworkScore??0}/4 • حضور ${record.attendanceScore??0}/1`:"غير مُقيّم";return`<article class="list-item"><div><strong>${i+1}. ${escapeHTML(student.fullName)}</strong><small>${record?`${escapeHTML(record.status)} • ${scoreText} • ${escapeHTML(record.behavior||"السلوك غير مقيم")}`:"لم يتم التفقد"}</small></div><div class="form-actions"><button class="btn small secondary" data-recheck-index="${i}">تعديل</button>${record&&["غائب","غائب بعذر"].includes(record.status)?`<button class="btn small secondary" data-absence-whatsapp="${student.id}">إبلاغ ولي الأمر</button>`:""}</div></article>`;}).join("")}</div>
    <div class="form-actions no-print"><button id="continue-daily" class="btn secondary">${missing.length?"متابعة الحالات الناقصة":"مراجعة من البداية"}</button><button id="complete-daily" class="btn primary" ${missing.length?"disabled":""}>✓ اعتماد تفقد اليوم</button><button id="print-daily" class="btn secondary">🖨️ طباعة الملخص</button></div>`;
  const reopen=index=>{if(session.completed&&!confirm("سجل اليوم معتمد. هل تريد فتحه للتعديل؟ سيُسجل ذلك في سجل العمليات."))return;if(session.completed&&!commitAuditedMutation(()=>{const current=state.dailySessions?.[key];if(!current)return false;current.completed=false;current.reopenedAt=new Date().toISOString();return true;},"إعادة فتح تفقد يوم معتمد",`${classLabel(cls)} • ${session.date}`)){toast("تعذر إعادة فتح الجولة؛ بقيت معتمدة");return;}navigate("dailyCheckin",{classId:session.classId,date:session.date,index});};
  document.querySelectorAll("[data-daily-level]").forEach(button=>button.onclick=()=>{
    const level=button.dataset.dailyLevel,members=dailyLevelMembers[level]||[],container=el("daily-level-members");
    container.hidden=false;
    container.innerHTML=`<h4>${level} (${members.length})</h4>${members.length?members.map((student,index)=>`<div class="level-member"><span>${index+1}. ${escapeHTML(student.fullName)}</span><small>${records[student.id]?.dailyTotal??records[student.id]?.score}/9</small></div>`).join(""):"<p>لا يوجد تلاميذ في هذا المستوى.</p>"}`;
    document.querySelectorAll("[data-daily-level]").forEach(item=>item.classList.toggle("active",item===button));
  });
  document.querySelectorAll("[data-recheck-index]").forEach(button=>button.onclick=()=>reopen(Number(button.dataset.recheckIndex)));
  document.querySelectorAll("[data-absence-whatsapp]").forEach(button=>button.onclick=()=>sendAbsenceNotice(byId(state.students,button.dataset.absenceWhatsapp),session.date));
  el("continue-daily").onclick=()=>{const first=missing.length?pupils.findIndex(student=>student.id===missing[0].id):0;reopen(first);};
  el("complete-daily").onclick=()=>{const now=new Date().toISOString();const saved=commitAuditedMutation(()=>{const current=state.dailySessions?.[key];if(!current)return false;current.completed=true;current.completedAt=now;current.cursor=pupils.length;appendAbsenceAlertsToState(state,now);generateSmartAlerts(false,state,false);return true;},"اعتماد التفقد اليومي",classLabel(cls)+" • "+date+" • حاضر "+((counts["حاضر"]||0)+(counts["متأخر"]||0))+"، غائب "+absentCount);if(!saved){toast("تعذر اعتماد التفقد؛ بقيت الجولة غير معتمدة");return;}refreshBadge();toast("تم اعتماد سجل اليوم وربطه بجميع الأقسام");navigate("attendance",{classId:session.classId,date:session.date});};
  el("print-daily").onclick=()=>window.print();
}

function sendAbsenceNotice(student,date) {
  if(!student)return;const message=`السلام عليكم، ولي أمر التلميذ ${student.fullName}. نعلمكم بتسجيل غيابه يوم ${fmtDate(date)}. يرجى التواصل مع ${state.settings.schoolName}.`;
  const phone=String(student.phone||"").replace(/[^0-9]/g,"").replace(/^0/,"964");openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`);logOperation("فتح إشعار غياب لولي الأمر","فتح وسيلة تواصل بشأن الغياب");
}

function generateSmartAlerts(showToast=false,targetState=state,save=true) {
  if(save&&targetState===state){let generated=0;const committed=commitAuditedMutation(()=>{generated=generateSmartAlerts(false,state,false);return generated>0;},"إنشاء التنبيهات الذكية","عدد التنبيهات الجديدة: "+generated);if(!committed)return 0;refreshBadge();if(showToast&&generated)toast("تم إنشاء "+generated+" تنبيهات ذكية");return generated;}
  targetState.notifications=Array.isArray(targetState.notifications)?targetState.notifications:[];let added=0;
  const add=(marker,title,message,category,studentId)=>{if(targetState.notifications.some(item=>item.marker===marker))return;targetState.notifications.unshift({id:uid("nt"),marker,at:new Date().toISOString(),title,message,category,studentId,kind:category==="improvement"?"info":"warning",read:false});added++;};
  for(const student of targetState.students||[]){
    const scores=targetState.grades.filter(g=>g.studentId===student.id&&g.assessment==="يومي").sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const normalizedScores=scores.map(g=>({...g,score:Number(g.maxScore)===9?Number(g.score)*10/9:Number(g.score)}));const lowCount=Number(targetState.settings.lowScoreAlertCount)||3,low=normalizedScores.slice(0,lowCount);
    if(low.length===lowCount&&low.every(g=>Number(g.score)<=Number(targetState.settings.lowScoreThreshold||5)))add("low:"+student.id+":"+low[0].date,"انخفاض مستوى التلميذ",student.fullName+": "+lowCount+" تقييمات متتالية عند "+targetState.settings.lowScoreThreshold+"/10 أو أقل.","learning",student.id);
    if(normalizedScores.length>=6){const latest=average(normalizedScores.slice(0,3).map(g=>g.score)),before=average(normalizedScores.slice(3,6).map(g=>g.score));if(latest!==null&&before!==null&&latest-before>=2)add("improve:"+student.id+":"+scores[0].date,"تحسن ملحوظ","تحسن متوسط "+student.fullName+" من "+displayGrade(before)+" إلى "+displayGrade(latest)+".","improvement",student.id);}
    const homework=Object.entries(targetState.homework||{}).filter(([,value])=>value[student.id]).map(([key,value])=>({date:key.split("|")[0],...value[student.id]})).sort((a,b)=>b.date.localeCompare(a.date)),hwCount=Number(targetState.settings.homeworkAlertCount)||3;
    if(homework.length>=hwCount&&homework.slice(0,hwCount).every(row=>["يحتاج متابعة","غير مكتمل"].includes(row.status)))add("homework:"+student.id+":"+homework[0].date,"تكرار عدم إنجاز الواجب",student.fullName+": لم يكتمل الواجب "+hwCount+" مرات متتالية.","homework",student.id);
    const behavior=targetState.behavior.filter(row=>row.studentId===student.id&&row.kind==="يحتاج متابعة").sort((a,b)=>b.date.localeCompare(a.date)),behaviorCount=Number(targetState.settings.behaviorAlertCount)||3;
    if(behavior.length>=behaviorCount)add("behavior:"+student.id+":"+behavior[0].date,"متابعة سلوكية",student.fullName+": تكررت ملاحظات السلوك "+behaviorCount+" مرات أو أكثر.","behavior",student.id);
  }
  targetState.notifications=targetState.notifications.slice(0,300);
  if(showToast&&added)toast("تم إنشاء "+added+" تنبيهات ذكية");return added;
}
function homeworkRates(studentId,classId,subject,date) {
  const chosen=new Date(`${date}T12:00:00`),start=new Date(chosen);start.setDate(chosen.getDate()-chosen.getDay());
  const end=new Date(start);end.setDate(start.getDate()+6);
  const records=Object.entries(state.homework).filter(([key,value])=>{const [d,c,s]=key.split("|");const at=new Date(`${d}T12:00:00`);return c===classId&&s===subject&&value[studentId]&&d.slice(0,7)===date.slice(0,7)&&at>=start&&at<=end;}).map(([,value])=>value[studentId]);
  const monthRecords=Object.entries(state.homework).filter(([key,value])=>{const [d,c,s]=key.split("|");return c===classId&&s===subject&&d.slice(0,7)===date.slice(0,7)&&value[studentId];}).map(([,value])=>value[studentId]);
  const rate=list=>list.length?Math.round(list.reduce((sum,r)=>sum+(r.notebook?1:0)+(r.activityCompletion==="half"?0.5:(r.workbook?1:0)),0)/(list.length*2)*100):null;
  return {week:rate(records),month:rate(monthRecords)};
}

function renderHomework() {
  const classId=routeContext.classId||visibleClasses().find(c=>c.grade==="الأول")?.id||visibleClasses()[0]?.id||"";
  const subject=routeContext.subject||defaultSubjectForClass(classId),date=routeContext.date||todayISO();
  const pupils=state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const key=`${date}|${classId}|${subject}`;state.homework[key]||={};
  el("main-content").innerHTML=`${renderHeader("متابعة الواجب البيتي", "تسجيل الكتابة في الدفتر وكتاب التمرينات باليوم والتاريخ")}
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="homework-class"><option value="">اختر الصف</option>${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>المادة</label><select id="homework-subject">${classSubjectOptions(byId(state.classes,classId)).map(s=>`<option ${s===subject?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div><div class="field"><label>اليوم والتاريخ</label><input id="homework-date" type="date" value="${date}"></div></div>
    <div class="toolbar no-print"><button id="homework-all" class="btn success">✓ إنجاز الكل</button><button id="save-homework" class="btn primary">حفظ المتابعة</button><button id="print-homework" class="btn secondary">🖨️ طباعة</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>متابعة الواجب • ${subject} • ${fmtDate(date)} • ${classLabel(byId(state.classes,classId))}</p></div>
    ${!classId?emptyState("✍️","اختر الصف","اختر الصف لبدء متابعة الواجب."):!pupils.length?emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ أولاً."):`<div class="table-wrap"><table><thead><tr><th>#</th><th>اسم التلميذ</th><th>الدفتر</th><th>كتاب التمرينات</th><th>التقييم</th><th>الأسبوع</th><th>الشهر</th><th>ملاحظة</th></tr></thead><tbody>${pupils.map((s,i)=>{const r=state.homework[key][s.id]||{};const rates=homeworkRates(s.id,classId,subject,date);return`<tr data-homework-row="${s.id}"><td>${i+1}</td><td>${escapeHTML(s.fullName)}</td><td><input class="homework-notebook" type="checkbox" ${r.notebook?"checked":""}></td><td><select class="table-select homework-workbook" aria-label="حالة واجب النشاط"><option value="full" ${(r.activityCompletion||(r.workbook?"full":"none"))==="full"?"selected":""}>كامل</option><option value="half" ${r.activityCompletion==="half"?"selected":""}>نصف</option><option value="none" ${!r.workbook&&r.activityCompletion!=="half"?"selected":""}>لم يكتب</option></select></td><td><select class="table-select homework-status">${["غير مسجل","ممتاز","جيد جداً","جيد","يحتاج متابعة","غائب"].map(v=>`<option ${v===(r.status||"غير مسجل")?"selected":""}>${v}</option>`).join("")}</select></td><td>${rates.week===null?"—":rates.week+"%"}</td><td>${rates.month===null?"—":rates.month+"%"}</td><td><input class="table-input homework-note" value="${escapeHTML(r.note||"")}"></td></tr>`}).join("")}</tbody></table></div>`}`;
  el("homework-class").onchange=e=>{routeContext.classId=e.target.value;routeContext.subject=defaultSubjectForClass(e.target.value);renderHomework();};el("homework-subject").onchange=e=>{routeContext.subject=e.target.value;renderHomework();};el("homework-date").onchange=e=>{routeContext.date=e.target.value;renderHomework();};
  el("homework-all").onclick=()=>{document.querySelectorAll("[data-homework-row]").forEach(row=>{row.querySelector(".homework-notebook").checked=true;row.querySelector(".homework-workbook").value="full";row.querySelector(".homework-status").value="ممتاز";});if(saveHomeworkRows(key,pupils))renderHomework();};
  el("save-homework").onclick=()=>{if(!saveHomeworkRows(key,pupils))return;toast("تم حفظ متابعة الواجب");renderHomework();};el("print-homework").onclick=()=>window.print();
}

function saveHomeworkRows(key,pupils) {
  const rows=[...document.querySelectorAll("[data-homework-row]")].map(row=>({studentId:row.dataset.homeworkRow,notebook:row.querySelector(".homework-notebook").checked,workbook:row.querySelector(".homework-workbook").value==="full",activityCompletion:row.querySelector(".homework-workbook").value,status:row.querySelector(".homework-status").value,note:row.querySelector(".homework-note").value}));
  const now=new Date().toISOString();
  const saved=commitAuditedMutation(()=>{state.homework||={};state.homework[key]||={};rows.forEach(row=>{const previous=state.homework[key][row.studentId]||{};state.homework[key][row.studentId]={...previous,notebook:row.notebook,workbook:row.workbook,activityCompletion:row.activityCompletion,activityStatus:({full:"كامل",half:"نصف",none:"لم يكتب"}[row.activityCompletion]||"لم يكتب"),status:row.status,note:row.note,updatedAt:now};});return true;},"حفظ متابعة الواجب",`${classLabel(byId(state.classes,pupils[0]?.classId))} – ${key.split("|")[0]} • ${rows.length} تلميذاً`);
  if(!saved)toast("تعذر حفظ متابعة الواجب؛ بقيت البيانات السابقة كما هي");
  return saved;
}

function renderStudentInspectionTable(records) {
  if(!records.length)return "";
  const rows=records.map(item=>{
    const r=item.record,notebook=r.notebookRequired?(r.notebookCompleted?"كامل":"لم يكتب"):"غير مطلوب",activity=r.activityRequired?(r.activityStatus||({full:"كامل",half:"نصف",none:"لم يكتب"}[r.activityCompletion]||"لم يكتب")):"غير مطلوب";
    return "<tr><td>"+escapeHTML(item.date)+"</td><td>"+escapeHTML(r.status||"—")+"</td><td>"+displayGrade(r.dailyTotal??r.score)+"</td><td>"+escapeHTML(r.skill||"—")+"</td><td>"+notebook+"</td><td>"+escapeHTML(activity)+"</td><td>"+escapeHTML([r.behavior,r.note].filter(Boolean).join(" • ")||"—")+"</td></tr>";
  }).join("");
  return '<section class="card" style="margin-top:14px"><h2 class="section-title">تفاصيل التفقد اليومي</h2><div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الحضور</th><th>الدرجة /9</th><th>المهارة</th><th>واجب الدفتر</th><th>واجب النشاط</th><th>السلوك والملاحظة</th></tr></thead><tbody>'+rows+'</tbody></table></div></section>';
}

function renderStudentProfile() {
  const student=byId(state.students,routeContext.studentId);if(!student){navigate("classes");return;}
  const cls=byId(state.classes,student.classId),subject=defaultSubjectForClass(student.classId),month=routeContext.month||todayISO().slice(0,7);
  const attendance=Object.entries(state.attendance).filter(([k,v])=>k.split("|")[1]===student.classId&&v[student.id]).map(([k,v])=>({date:k.split("|")[0],...v[student.id]})).sort((a,b)=>b.date.localeCompare(a.date));
  const present=attendance.filter(x=>["حاضر","متأخر"].includes(x.status)).length,absent=attendance.filter(x=>["غائب","غائب بعذر","مريض"].includes(x.status)).length,attendanceRate=attendance.length?Math.round(present/attendance.length*100):null;
  const grades=state.grades.filter(g=>g.studentId===student.id).sort((a,b)=>String(b.date).localeCompare(String(a.date))),summary=summaryForStudent(student.id,subject,month);
  const homework=Object.entries(state.homework).filter(([,v])=>v[student.id]).map(([k,v])=>({date:k.split("|")[0],classId:k.split("|")[1],subject:k.split("|")[2],...v[student.id]})).sort((a,b)=>b.date.localeCompare(a.date)),currentHomework=homework.filter(row=>row.classId===student.classId),inspectionRecords=studentInspectionRecords(student.id,student.classId,month,subject);
  const behaviors=state.behavior.filter(r=>r.studentId===student.id&&studentRecordBelongsToCurrentClass(student,r)).sort((a,b)=>b.date.localeCompare(a.date));
  const messages=(state.announcements||[]).filter(a=>a.studentId===student.id).sort((a,b)=>b.at.localeCompare(a.at));
  const timeline=[...(student.classHistory||[]).map(x=>({date:String(x.at||"").slice(0,10),type:"انتقال صف",text:`${classLabel(byId(state.classes,x.fromClassId))} ← ${classLabel(byId(state.classes,x.toClassId))}`})),...attendance.slice(0,20).map(x=>({date:x.date,type:"الحضور",text:x.status})),...grades.slice(0,20).map(x=>({date:x.date,type:"التقييم",text:`${x.subject}: ${displayGrade(Number(x.maxScore)===9?Number(x.score)*10/9:x.score)}/10 • ${classLabel(byId(state.classes,x.classId))}`})),...homework.slice(0,20).map(x=>({date:x.date,type:"الواجب",text:`${x.subject}: ${x.status} • ${classLabel(byId(state.classes,x.classId))}`})),...behaviors.slice(0,20).map(x=>({date:x.date,type:"السلوك",text:x.kind}))].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30);
  const recentScores=grades.filter(g=>g.assessment==="يومي").slice(0,8).reverse();
  const letterProgress=state.curriculumLetterProgress?.[student.id]||{},letterDone=Object.keys(letterProgress).filter(key=>/^AR1_LETTER_/.test(key)&&letterProgress[key]).length,letterTotal=29*6;
  const studentInterventionPlans=(state.lessonInterventionPlans||[]).filter(plan=>plan.studentIds?.includes(student.id)).map(plan=>({...plan,studentProgress:(plan.progress||[]).filter(entry=>entry.studentId===student.id)}));
  const interventionFeedback=(state.interventionFeedback||[]).filter(item=>item.studentId===student.id).sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||"")));
  const isGradeOne=cls?.grade==="الأول";
  el("main-content").innerHTML=`${renderHeader("ملف التلميذ الشامل",`${classLabel(cls)} • ${student.fullName}`)}
    <div class="toolbar no-print"><button id="back-student-profile" class="btn secondary">→ الصف</button><button id="edit-profile-student" class="btn secondary">تعديل المعلومات</button><button id="profile-whatsapp" class="btn success">إرسال التقرير WhatsApp</button><button id="profile-telegram" class="btn secondary">إرسال التقرير Telegram</button><button id="print-profile" class="btn primary">🖨️ طباعة الملف</button><button id="print-student-id" class="btn secondary">🪪 بطاقة الهوية</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${state.settings.teacherName} • ${state.settings.academicYear}</p></div>
    <section class="card profile-card"><div class="student-avatar">${student.photoDataUrl||student.photoUrl?`<img src="${escapeHTML(student.photoDataUrl||student.photoUrl)}" alt="صورة ${escapeHTML(student.fullName)}">`:escapeHTML(student.fullName.charAt(0))}</div><div><h2>${escapeHTML(student.fullName)}</h2><p>${escapeHTML(classLabel(cls))} • الشعبة: ${escapeHTML(cls?.section||student.section||"—")} • التسلسل: ${escapeHTML(student.studentNumber||"—")}</p><p>ولي الأمر: ${escapeHTML(student.guardianName||"—")} • الهاتف: ${escapeHTML(student.phone||"—")}</p><p class="hint">المواليد: ${escapeHTML(student.birthDate||"—")} • المستوى: ${escapeHTML(student.academicLevel||"—")}</p></div></section>
    <section class="dashboard-grid" style="margin-top:14px"><article class="card stat-card"><span class="label">نسبة الحضور</span><span class="value">${attendanceRate===null?"—":attendanceRate+"%"}</span><span class="hint">غياب ${absent} يوم</span></article><article class="card stat-card"><span class="label">التقييم الشهري</span><span class="value">${displayGrade(summary.monthly)}</span><span class="hint">${escapeHTML(subject)}</span></article><article class="card stat-card"><span class="label">الواجبات</span><span class="value">${currentHomework.length}</span><span class="hint">${currentHomework.filter(x=>x.status==="يحتاج متابعة").length} تحتاج متابعة في الصف الحالي</span></article><article class="card stat-card"><span class="label">السلوك</span><span class="value">${behaviors.length}</span><span class="hint">${behaviors.filter(x=>x.kind==="إيجابي").length} إيجابي</span></article></section>
    ${isGradeOne?`<section class="card student-curriculum-progress"><h2>تقدم القراءة والحروف</h2><strong>${letterDone} من ${letterTotal} حصة منجزة</strong><progress max="${letterTotal}" value="${Math.min(letterDone,letterTotal)}"></progress><button id="profile-letter-lessons" class="btn secondary">فتح دروس الحروف لهذا التلميذ</button></section>`:""}
    ${studentInterventionPlans.length?'<section class="card student-intervention-section" style="margin-top:14px"><h2 class="section-title">الخطط العلاجية والإثرائية الخاصة بالتلميذ</h2>'+studentInterventionPlans.map(plan=>{const latest=plan.studentProgress.at(-1);return '<article class="list-item"><div><strong>'+escapeHTML(plan.skill)+' — '+(plan.type==="remedial"?"خطة علاجية":"خطة إثرائية")+'</strong><small>'+(plan.status==="completed"?"مكتملة":"قيد التنفيذ")+' • مراجعة: '+escapeHTML(plan.reviewDate||"غير محدد")+'</small><p>'+escapeHTML(plan.objective)+'</p><small>الاستراتيجية: '+escapeHTML(plan.strategy||"—")+' • المتابعات الفردية: '+plan.studentProgress.length+'</small>'+(latest?'<p>آخر مستوى: '+escapeHTML(({not_yet:"لم يكتسب بعد",developing:"في طور الإتقان",mastered:"متقن",advanced:"متقدم"})[latest.level]||"—")+' • '+escapeHTML(latest.recordedAt?.slice(0,10)||"")+'</p><small>'+escapeHTML(latest.note)+'</small>':'<p class="hint">لم تُسجل متابعة فردية لهذا التلميذ بعد.</p>')+'</div></article>';}).join("")+'</section>':''}
    <section class="card" style="margin-top:14px"><h2 class="section-title" style="margin-top:0">اتجاه التقييم اليومي</h2>${recentScores.length?`<div class="score-trend">${recentScores.map(x=>`<div><span style="height:${Math.max(8,(Number(x.maxScore)===9?Number(x.score)*10/9:Number(x.score))*9)}%"></span><small>${displayGrade(Number(x.maxScore)===9?Number(x.score)*10/9:x.score)}</small></div>`).join("")}</div>`:'<p class="hint">لا توجد تقييمات يومية بعد.</p>'}</section>
    <h2 class="section-title">السجل الزمني</h2>${timeline.length?`<div class="list">${timeline.map(x=>`<article class="list-item"><div><strong>${escapeHTML(x.type)}</strong><small>${escapeHTML(x.date)}</small><div>${escapeHTML(x.text)}</div></div></article>`).join("")}</div>`:emptyState("🗂️","لا توجد سجلات","ستظهر المتابعات اليومية هنا تلقائياً.")}
    ${renderStudentInspectionTable(inspectionRecords)}
    <section class="card student-record-section"><h2 class="section-title">سجل الحضور والغياب بالتاريخ</h2>${attendance.length?`<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الحالة</th><th>التفاصيل</th></tr></thead><tbody>${attendance.map(row=>`<tr><td>${escapeHTML(row.date)}</td><td>${escapeHTML(row.status||"—")}</td><td>${escapeHTML(row.note||row.reason||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="hint">لا توجد سجلات حضور أو غياب مسجلة.</p>'}</section>
    <section class="card student-record-section"><h2 class="section-title">سجل الدرجات والتقييمات</h2>${grades.length?`<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>المادة</th><th>نوع التقييم</th><th>الدرجة</th><th>الصف</th></tr></thead><tbody>${grades.map(row=>`<tr><td>${escapeHTML(row.date||"—")}</td><td>${escapeHTML(row.subject||"—")}</td><td>${escapeHTML(row.assessment||"—")}</td><td>${displayGrade(row.score)} / ${escapeHTML(row.maxScore??10)}</td><td>${escapeHTML(classLabel(byId(state.classes,row.classId)))}</td></tr>`).join("")}</tbody></table></div>`:'<p class="hint">لا توجد درجات مسجلة.</p>'}</section>
    <section class="card student-record-section"><h2 class="section-title">سجل الواجبات</h2>${homework.length?`<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>المادة</th><th>الصف</th><th>الحالة</th><th>ملاحظات</th></tr></thead><tbody>${homework.map(row=>`<tr><td>${escapeHTML(row.date)}</td><td>${escapeHTML(row.subject||"—")}</td><td>${escapeHTML(classLabel(byId(state.classes,row.classId)))}</td><td>${escapeHTML(row.status||row.activityStatus||"—")}</td><td>${escapeHTML(row.note||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="hint">لا توجد سجلات واجبات.</p>'}</section>
    <section class="card student-record-section"><h2 class="section-title">سجل السلوك والملاحظات</h2>${behaviors.length?`<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>التصنيف</th><th>الملاحظة</th></tr></thead><tbody>${behaviors.map(row=>`<tr><td>${escapeHTML(row.date||"—")}</td><td>${escapeHTML(row.kind||row.type||"—")}</td><td>${escapeHTML(row.note||row.description||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="hint">لا توجد ملاحظات سلوكية مسجلة.</p>'}</section>
    <section class="card student-record-section"><h2 class="section-title">متابعة التدخلات العلاجية</h2>${interventionFeedback.length?`<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>النتيجة</th><th>عدد المتابعات</th><th>ملاحظات</th></tr></thead><tbody>${interventionFeedback.map(row=>`<tr><td>${escapeHTML(String(row.createdAt||"").slice(0,10)||"—")}</td><td>${row.succeeded?"نجح التدخل":"يحتاج دعماً أعمق"}</td><td>${escapeHTML(row.counterAfter??"—")}</td><td>${escapeHTML(row.notes||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="hint">لا توجد نتائج تدخلات علاجية مسجلة.</p>'}</section>
    <p class="hint">الرسائل المجهزة لولي الأمر: ${messages.length}</p>`;
  el("back-student-profile").onclick=()=>navigate("classes",{classId:student.classId});
  el("profile-letter-lessons")?.addEventListener("click",()=>window.openArabicLetterLessons?.(student.id));
  el("edit-profile-student").onclick=()=>openStudentForm(student,student.classId);el("profile-whatsapp").onclick=()=>shareWhatsApp(student,subject,month);el("profile-telegram").onclick=()=>shareTelegram(student,subject,month);el("print-profile").onclick=()=>window.print();el("print-student-id").onclick=()=>openUnifiedPrint("student-card",student.classId,student.id,subject,month,state.settings.printTerm||"الأول");
}

function renderImportStudents() {
  const classId=routeContext.classId||visibleClasses()[0]?.id||"",cls=byId(state.classes,classId),rows=routeContext.importRows||[];
  el("main-content").innerHTML=`${renderHeader("استيراد التلاميذ",`${classLabel(cls)} • إدخال جماعي مع كشف التكرار`)}
    <div class="toolbar"><button class="btn secondary" id="back-import">→ العودة إلى الصف</button></div>
    <section class="card"><div class="field"><label>الصق الأسماء — كل تلميذ في سطر</label><textarea id="import-text" placeholder="الاسم الثلاثي، رقم الهاتف، اسم ولي الأمر، تاريخ الميلاد، ملاحظات"></textarea></div><div class="form-actions"><button id="parse-import" class="btn primary">معاينة الأسماء</button><button id="native-spreadsheet" class="btn secondary ${window.Android?.pickStudentSpreadsheet?"":"hidden"}">اختيار Excel أو CSV</button><label class="btn secondary ${window.Android?.pickStudentSpreadsheet?"hidden":""}">اختيار CSV<input id="import-file" type="file" accept=".csv,.txt,text/csv" class="hidden"></label></div><p class="hint">على الهاتف يقرأ التطبيق ملف Excel بصيغة XLSX أو CSV مباشرة. ترتيب الأعمدة: الاسم، الهاتف، ولي الأمر، الميلاد، الملاحظات.</p></section>
    ${rows.length?`<section class="card" style="margin-top:14px"><h2>المعاينة (${rows.length})</h2><div class="table-wrap"><table><thead><tr><th>#</th><th>الاسم</th><th>الهاتف</th><th>ولي الأمر</th><th>الحالة</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${escapeHTML(r.fullName)}</td><td>${escapeHTML(r.phone)}</td><td>${escapeHTML(r.guardianName)}</td><td><span class="pill ${r.valid&&!r.duplicate?"success":"danger"}">${r.errors?.length?escapeHTML(r.errors.join("، ")):"جاهز"}</span></td></tr>`).join("")}</tbody></table></div><p class="hint">${rows.some(r=>!r.valid||r.duplicate)?"لن تتم إضافة أي تلميذ قبل تصحيح جميع الصفوف غير الصالحة أو المكررة.":"جميع الصفوف اجتازت التحقق ويمكن إضافتها دفعة واحدة."}</p><button id="confirm-import" class="btn success" style="margin-top:12px" ${rows.some(r=>!r.valid||r.duplicate)?"disabled":""}>إضافة جميع الأسماء</button></section>`:""}`;
  el("back-import").onclick=()=>navigate("classes",{classId});
  const process=text=>{routeContext.importRows=parseStudentImport(text,classId);renderImportStudents();};
  el("parse-import").onclick=()=>process(el("import-text").value);el("import-file").onchange=e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>process(String(reader.result||""));reader.readAsText(file,"UTF-8");};
  el("native-spreadsheet").onclick=()=>window.Android.pickStudentSpreadsheet();
  el("confirm-import")?.addEventListener("click",()=>{if(rows.some(r=>!r.valid||r.duplicate)){toast("الاستيراد متوقف: عالج جميع الأخطاء والتكرارات أولاً");return;}if(!rows.length){toast("لا توجد أسماء صالحة للإضافة");return;}const now=new Date().toISOString(),next=structuredClone(state);for(const row of rows)next.students.push({id:uid("student"),classId,fullName:row.fullName,phone:row.phone,guardianName:row.guardianName,birthDate:row.birthDate,notes:row.notes,studentNumber:"",orphan:"غير محدد",fatherJob:"",fatherIlliterate:false,repeated:false,livesWithParents:"نعم",createdAt:now,updatedAt:now});if(!commitStudentState(next,`استيراد تلاميذ: ${rows.length} إلى ${classLabel(cls)}`)){toast("تعذر حفظ الاستيراد؛ لم تتم إضافة أي تلميذ");return;}toast(`تمت إضافة ${rows.length} تلميذاً`);navigate("classes",{classId});});
}

window.__spreadsheetImportResult=(encoded,error)=>{if(error){toast(error);return;}try{routeContext.importRows=parseStudentImport(new TextDecoder().decode(base64ToBytes(encoded)),routeContext.classId);renderImportStudents();}catch{toast("تعذر تحليل الملف");}};

function parseStudentImport(text,classId) {
  const lines=String(text||"").replace(/^\uFEFF/,"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const rows=lines.filter((line,i)=>!(i===0&&/الاسم|اسم التلميذ/.test(line))).map(line=>{
    const delimiter=line.includes("\t")?"\t":line.includes(";")?";":",",parts=splitDelimitedLine(line,delimiter).map(value=>String(value||"").trim().replace(/\s+/g," "));
    const fullName=parts[0]||"",phone=normalizeImportedPhone(parts[1]||""),guardianName=parts[2]||guardianFromName(fullName),birthDate=normalizeImportedDate(parts[3]||""),notes=parts.slice(4).join("، "),errors=[];
    if(normalizeStudentName(fullName).split(" ").filter(Boolean).length<3)errors.push("الاسم ليس ثلاثياً");
    if(!isValidIraqiMobile(phone))errors.push("رقم الهاتف غير صحيح");
    if(!isAllowedStudentBirthDate(birthDate,classId))errors.push("تاريخ الميلاد غير صحيح أو خارج ضابط مواليد الصف الأول");
    return{fullName,phone,guardianName,birthDate,notes,studentNumber:"",valid:errors.length===0,errors,duplicate:false};
  });
  const seenNames=new Set(),seenPhones=new Set();
  for(const row of rows){const nameKey=normalizeStudentName(row.fullName),phoneKey=normalizeIraqiPhone(row.phone);
    const exists=(state.students||[]).some(student=>student.classId===classId&&((nameKey&&normalizeStudentName(student.fullName)===nameKey)||(phoneKey&&normalizeIraqiPhone(student.phone)===phoneKey)));
    row.duplicate=!!(exists||(nameKey&&seenNames.has(nameKey))||(phoneKey&&seenPhones.has(phoneKey)));
    if(row.duplicate)row.errors.push("مكرر بالاسم أو الهاتف");if(nameKey)seenNames.add(nameKey);if(phoneKey)seenPhones.add(phoneKey);
  }
  return rows;
}
function normalizeImportedDate(value){if(!/^\d{4,5}$/.test(value))return value;const date=new Date(Date.UTC(1899,11,30)+Number(value)*86400000);return `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,"0")}-${String(date.getUTCDate()).padStart(2,"0")}`;}
function normalizeImportedPhone(value){let phone=String(value||"").trim();if(/[eE][+-]?\d+/.test(phone))phone=String(Math.round(Number(phone)));phone=phone.replace(/\.0+$/,"");return normalizeIraqiPhone(phone);}

function splitDelimitedLine(line,delimiter){const out=[];let value="",quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(ch===delimiter&&!quoted){out.push(value);value="";}else value+=ch;}out.push(value);return out;}

function numberToArabicWords(score) {
  const n=Number(score); if(Number.isNaN(n))return "—";
  const whole=Math.floor(n), half=Math.abs(n-whole)>=.49;
  const words=["صفر","درجة واحدة","درجتان","ثلاث درجات","أربع درجات","خمس درجات","ست درجات","سبع درجات","ثماني درجات","تسع درجات","عشر درجات"];
  if(half)return `${words[whole]||whole} ونصف`;
  return words[whole]||String(n);
}

function gradeKey(studentId,subject,assessment,date){return `${studentId}|${subject}|${assessment}|${date}`;}
function gradeRecord(studentId,subject,assessment,date){return state.grades.find(g=>g.key===gradeKey(studentId,subject,assessment,date));}

function normalizeDailyInspectionGradeEdit(displayScore,previous) {
  const score=Math.round(Number(displayScore)*0.9*100)/100;
  const homeworkScore=Number(previous?.homeworkScore)||0;
  const availableDailyScore=Number(previous?.availableDailyScore)||9;
  return {score,baseScore:Math.max(0,Math.min(availableDailyScore,score-homeworkScore)),maxScore:9,source:"التفقد اليومي"};
}

function halfYearArabicRosterValue(value){const n=Number(value);return Number.isFinite(n)?String(n).replace(/\.0$/,""):"";}
function halfYearArabicRosterMarkup({classId,subject,date,pupils}){
  const cls=byId(state.classes,classId),records=pupils.map(student=>gradeRecord(student.id,subject,"نصف السنة",date)||{});
  const parts=[["listening","الاستماع"],["conversation","المحادثة"],["reading","القراءة والتلفظ"],["writing","الكتابة والخط"],["memorization","المحفوظات"],["dictation","إملاء منقول"]];
  const rows=pupils.map((student,index)=>{
    const record=records[index],values=parts.map(([key])=>record[key]??"");
    const total=values.every(v=>v!==""&&v!==null)?values.reduce((sum,v)=>sum+Number(v),0):"";
    const final=total===""?"":Math.round(total/3*100)/100;
    return '<tr data-half-roster-row="'+escapeHTML(student.id)+'"><td class="half-roster-index">'+(index+1)+'</td><td class="half-roster-name">'+escapeHTML(student.fullName)+'</td>'+parts.map(([key,label],i)=>'<td><input class="half-roster-part" data-part="'+key+'" aria-label="'+label+' - '+escapeHTML(student.fullName)+'" type="number" min="0" max="5" step="0.5" value="'+values[i]+'"></td>').join("")+'<td class="half-roster-total">'+(total===""?"—":total)+'</td><td class="half-roster-final">'+(final===""?"—":final)+'</td><td class="half-roster-words">'+(final===""?"—":numberToArabicWords(final))+'</td></tr>';
  }).join("");
  return '<article class="half-year-roster" dir="rtl"><header class="half-roster-heading"><div class="half-roster-administration">إدارة: __________________</div><div class="half-roster-title">قائمة درجات ('+escapeHTML(subject)+')<br>لامتحان نصف السنة</div><div class="half-roster-subject">المادة: '+escapeHTML(subject)+'</div><div class="half-roster-school">'+escapeHTML(state.settings.schoolName||"مدرسة القادسية الابتدائية")+'<br>للبنين</div><div class="half-roster-year">للعام الدراسي '+escapeHTML(state.settings.academicYear||"٢٠٢٦–٢٠٢٧")+'</div><div class="half-roster-grade">الصف: '+escapeHTML(classLabel(cls))+'</div></header><div class="half-roster-table-wrap"><table class="half-roster-table"><thead><tr><th rowspan="2">ت</th><th rowspan="2">اسم التلميذ</th>'+parts.map(([key,label])=>'<th rowspan="2">'+label+'<br>٥ درجات</th>').join("")+'<th rowspan="2">المجموع<br>٣٠ درجة</th><th colspan="2">الدرجة النهائية بعد ÷ ٣</th></tr><tr><th>رقماً</th><th>كتابة</th></tr></thead><tbody>'+rows+'</tbody></table></div><footer class="half-roster-footer"><div class="half-roster-counts"><span>المشاركون: <b id="half-roster-participants">'+pupils.length+'</b></span><span>الناجحون: <b id="half-roster-passed">—</b></span><span>الراسبون: <b id="half-roster-failed">—</b></span><span>نسبة النجاح: <b id="half-roster-rate">—</b>٪</span></div><div class="half-roster-signatures"><span>اسم وتوقيع المدقق: __________________</span><span>اسم وتوقيع معلم المادة: '+escapeHTML(state.settings.teacherName||"__________________")+'</span></div></footer></article>';
}
function openHalfYearArabicRoster({classId,subject,date,pupils}){
  if(!classId||!pupils.length){toast("اختر صفاً يحتوي على تلاميذ أولاً");return;}
  const body='<div class="half-roster-toolbar no-print"><button type="button" class="btn primary" id="save-half-roster">حفظ الدرجات</button><button type="button" class="btn secondary" id="print-half-roster">🖨️ معاينة وطباعة</button></div><p class="hint no-print">أدخل درجة كل فقرة من ٥. يحسب التطبيق المجموع من ٣٠ ثم يقسمه على ٣ لإظهار الدرجة النهائية من ١٠.</p>'+halfYearArabicRosterMarkup({classId,subject,date,pupils});
  openModal("قائمة درجات امتحان نصف السنة",body,root=>{
    const updateRow=row=>{
      const inputs=[...row.querySelectorAll(".half-roster-part")],values=inputs.map(input=>input.value===""?null:Number(input.value));
      const invalid=values.some(value=>value!==null&&(!Number.isFinite(value)||value<0||value>5));
      const totalCell=row.querySelector(".half-roster-total"),finalCell=row.querySelector(".half-roster-final"),wordsCell=row.querySelector(".half-roster-words");
      if(invalid){totalCell.textContent="غير صالح";finalCell.textContent="—";wordsCell.textContent="—";return null;}
      if(values.some(value=>value===null)){totalCell.textContent="—";finalCell.textContent="—";wordsCell.textContent="—";return null;}
      const total=Math.round(values.reduce((sum,value)=>sum+value,0)*100)/100,score=Math.round(total/3*100)/100;
      totalCell.textContent=halfYearArabicRosterValue(total);finalCell.textContent=halfYearArabicRosterValue(score);wordsCell.textContent=numberToArabicWords(score);
      return {total,score,values};
    };
    const recalculate=()=>{
      const calculated=[...root.querySelectorAll("[data-half-roster-row]")].map(row=>({row,result:updateRow(row)}));
      const complete=calculated.filter(item=>item.result),passed=complete.filter(item=>item.result.score>=5).length,failed=complete.length-passed;
      root.querySelector("#half-roster-passed").textContent=passed;root.querySelector("#half-roster-failed").textContent=failed;
      root.querySelector("#half-roster-rate").textContent=complete.length?Math.round(passed/complete.length*100):"—";
      return calculated;
    };
    root.querySelectorAll(".half-roster-part").forEach(input=>input.oninput=()=>recalculate());recalculate();
    root.querySelector("#save-half-roster").onclick=()=>{
      const calculated=recalculate();
      const incomplete=calculated.find(item=>item.result===null&&[...item.row.querySelectorAll(".half-roster-part")].some(input=>input.value!==""));
      if(incomplete){toast("أكمل درجات الفقرات الست للتلميذ أو اتركها كلها فارغة");return;}
      const entries=calculated.filter(item=>item.result).map(({row,result})=>({studentId:row.dataset.halfRosterRow,total:result.total,score:result.score,values:result.values}));
      if(!entries.length){toast("أدخل درجات تلميذ واحد على الأقل");return;}
      const now=new Date().toISOString();
      const saved=commitAuditedMutation(()=>{
        entries.forEach(entry=>{
          const key=gradeKey(entry.studentId,subject,"نصف السنة",date),index=state.grades.findIndex(record=>record.key===key);
          const record={key,studentId:entry.studentId,classId,subject,subjectId:subjectIdForName(subject),assessment:"نصف السنة",date,score:entry.score,rawScore:entry.total,rawMaxScore:30,maxScore:10,listening:entry.values[0],conversation:entry.values[1],reading:entry.values[2],writing:entry.values[3],memorization:entry.values[4],dictation:entry.values[5],updatedAt:now,source:"قائمة امتحان نصف السنة"};
          if(index>=0)state.grades[index]=record;else state.grades.push(record);
        });
        return true;
      },"حفظ قائمة امتحان نصف السنة",subject+" – "+classLabel(byId(state.classes,classId))+" – "+entries.length+" تلميذ");
      if(!saved){toast("تعذر حفظ الدرجات؛ بقيت السجلات السابقة كما هي");return;}
      toast("تم حفظ درجات "+entries.length+" تلميذاً وربطها بسجل نصف السنة");
    };
    root.querySelector("#print-half-roster").onclick=printModal;
  });
}
function renderGrades() {
  const classId=routeContext.classId||visibleClasses()[0]?.id||"";
  const subject=routeContext.subject||defaultSubjectForClass(classId);
  const assessment=routeContext.assessment||"يومي";
  const date=routeContext.date||todayISO();
  const pupils=state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const islamic=byId(state.classes,classId)?.grade==="الثاني"&&subjectByName(subject)?.id==="subject_islamic"&&["نصف السنة","نهاية السنة"].includes(assessment);
  el("main-content").innerHTML=`${renderHeader("سجل الدرجات", "الدرجة من 10 وتظهر رقماً وكتابةً")}
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="grades-class"><option value="">اختر الصف</option>${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>المادة</label><select id="grades-subject">${classSubjectOptions(byId(state.classes,classId)).map(s=>`<option ${s===subject?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div><div class="field"><label>نوع التقييم</label><select id="grades-assessment">${["يومي","أسبوعي","شهري","نصف السنة","نهاية السنة"].map(v=>`<option ${v===assessment?"selected":""}>${v}</option>`).join("")}</select></div><div class="field"><label>التاريخ</label><input id="grades-date" type="date" value="${date}"></div></div>
    ${islamic?'<div class="notice">توزيع الإسلامية: القرآن 5 (حفظ 2، تلاوة 2، معاني 1)، الحديث 2، العقائد والعبادات 1، السيرة 1، الآداب 1.</div>':""}
    <div class="toolbar no-print" style="margin-top:14px"><button id="save-grades" class="btn primary">حفظ الدرجات</button><button id="print-grades" class="btn secondary">🖨️ طباعة السجل</button>${assessment==="نصف السنة"&&/قراءة|اللغة العربية/.test(subject)?'<button id="open-half-year-roster" class="btn secondary">📋 قائمة درجات الامتحان</button>':""}</div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${subject} • ${assessment} • ${classLabel(byId(state.classes,classId))} • ${state.settings.academicYear}</p></div>
    ${!classId?emptyState("📚","اختر الصف","اختر الصف لعرض سجل الدرجات."):!pupils.length?emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ أولاً."):`<div class="table-wrap"><table><thead><tr><th>#</th><th>اسم التلميذ</th>${islamic?"<th>حفظ /2</th><th>تلاوة /2</th><th>معاني /1</th><th>حديث /2</th><th>عقائد وعبادات /1</th><th>سيرة /1</th><th>آداب /1</th>":""}<th>الدرجة /10</th><th>كتابةً</th></tr></thead><tbody>${pupils.map((s,i)=>{const rec=gradeRecord(s.id,subject,assessment,date)||{},displayScore=Number(rec.maxScore)===9?Number(rec.score)*10/9:rec.score;return`<tr data-grade-row="${s.id}"><td>${i+1}</td><td>${escapeHTML(s.fullName)}</td>${islamic?[['memorization',2],['recitation',2],['meanings',1],['hadith',2],['beliefs',1],['sira',1],['adab',1]].map(([k,max])=>`<td><input class="table-input grade-part" data-part="${k}" type="number" min="0" max="${max}" step="0.5" value="${rec[k]??""}"></td>`).join(""):""}<td><input class="table-input grade-score" type="number" min="0" max="10" step="0.5" value="${displayScore??""}" ${islamic?"readonly":""}></td><td class="grade-words">${displayScore!==undefined?numberToArabicWords(displayScore):"—"}</td></tr>`}).join("")}</tbody></table></div>`}`;
  el("grades-class").onchange=e=>{routeContext.classId=e.target.value;routeContext.subject=defaultSubjectForClass(e.target.value);renderGrades();};
  el("grades-subject").onchange=e=>{routeContext.subject=e.target.value;renderGrades();};
  el("grades-assessment").onchange=e=>{routeContext.assessment=e.target.value;renderGrades();};
  el("grades-date").onchange=e=>{routeContext.date=e.target.value;renderGrades();};
  document.querySelectorAll(".grade-score").forEach(input=>input.oninput=()=>input.closest("tr").querySelector(".grade-words").textContent=input.value===""?"—":numberToArabicWords(input.value));
  document.querySelectorAll(".grade-part").forEach(input=>input.oninput=()=>{const row=input.closest("tr");const sum=[...row.querySelectorAll(".grade-part")].reduce((a,x)=>a+(Number(x.value)||0),0);row.querySelector(".grade-score").value=sum;row.querySelector(".grade-words").textContent=numberToArabicWords(sum);});
  el("save-grades").onclick=()=>{
    const rows=[...document.querySelectorAll("[data-grade-row]")].map(row=>{const studentId=row.dataset.gradeRow,scoreEl=row.querySelector(".grade-score");if(scoreEl.value==="")return {studentId,empty:true};const score=Number(scoreEl.value),parts=[...row.querySelectorAll(".grade-part")].map(input=>({key:input.dataset.part,value:input.value===""?null:Number(input.value)}));return {studentId,score,parts};});
    const partMaximums={memorization:2,recitation:2,meanings:1,hadith:2,beliefs:1,sira:1,adab:1};
    const invalid=rows.find(row=>!row.empty&&(!Number.isFinite(row.score)||row.score<0||row.score>10||row.parts.some(part=>part.value!==null&&(!Number.isFinite(part.value)||part.value<0||part.value>(partMaximums[part.key]??10)))||(row.parts.length&&Math.abs(row.parts.reduce((sum,part)=>sum+(part.value??0),0)-row.score)>0.001)));
    if(invalid){toast("توجد درجة أو مكوّن خارج النطاق؛ لم تُحفظ أي درجة");return;}
    const now=new Date().toISOString();
    const saved=commitAuditedMutation(()=>{rows.forEach(row=>{const key=gradeKey(row.studentId,subject,assessment,date),matches=[];state.grades.forEach((grade,index)=>{if(grade.key===key)matches.push(index);});const ix=matches.length?matches[matches.length-1]:-1,previous=ix>=0?state.grades[ix]:null,linkedDaily=assessment==="يومي"&&previous?.source==="التفقد اليومي"&&Number(previous.maxScore)===9,session=linkedDaily?state.dailySessions?.[dailySessionKey(date,classId)]:null,dailyRecord=(session?.subject||defaultSubjectForClass(classId))===subject?session.records?.[row.studentId]:null;if(row.empty){for(let index=matches.length-1;index>=0;index--)state.grades.splice(matches[index],1);if(dailyRecord){dailyRecord.score=null;dailyRecord.dailyTotal=null;dailyRecord.dailyBaseScore=null;dailyRecord.updatedAt=now;session.updatedAt=now;}return;}const normalizedDaily=linkedDaily?normalizeDailyInspectionGradeEdit(row.score,previous):null,storedScore=linkedDaily?normalizedDaily.score:row.score,item={...(previous||{}),key,studentId:row.studentId,classId,subject,subjectId:subjectIdForName(subject),assessment,date,score:storedScore,updatedAt:now};if(linkedDaily){item.maxScore=normalizedDaily.maxScore;item.source=normalizedDaily.source;item.baseScore=normalizedDaily.baseScore;if(dailyRecord){dailyRecord.score=storedScore;dailyRecord.dailyTotal=storedScore;dailyRecord.dailyBaseScore=item.baseScore;dailyRecord.updatedAt=now;session.updatedAt=now;}}row.parts.forEach(part=>{if(part.value!==null)item[part.key]=part.value;else delete item[part.key];});if(ix>=0){state.grades[ix]=item;for(let index=matches.length-1;index>=0;index--)if(matches[index]!==ix)state.grades.splice(matches[index],1);}else state.grades.push(item);});return true;},"حفظ سجل الدرجات",`${subject} – ${assessment} – ${classLabel(byId(state.classes,classId))}`);
    if(!saved){toast("تعذر حفظ الدرجات؛ أُعيدت السجلات السابقة");return;}toast("تم حفظ الدرجات");renderGrades();
  };
  el("print-grades").onclick=()=>window.print();
  el("open-half-year-roster")?.addEventListener("click",()=>openHalfYearArabicRoster({classId,subject,date,pupils}));
}

function average(values) {
  const clean = values.filter(v => v!==null&&v!==undefined&&String(v).trim()!==""&&Number.isFinite(Number(v))).map(Number);
  return clean.length ? Math.round((clean.reduce((a,b)=>a+b,0)/clean.length)*100)/100 : null;
}

function normalizedAssessmentScore(record) {
  if(!record||record.score===null||record.score===undefined||String(record.score).trim()==="")return null;
  const score=Number(record.score),max=Number(record.maxScore)>0?Number(record.maxScore):10;
  if(!Number.isFinite(score)||score<0||score>max)return null;
  return score*(max===9?10/9:10/max);
}

function roundWeeklyAverage(values) {
  const clean=values.filter(v=>v!==null&&v!==undefined&&String(v).trim()!==""&&Number.isFinite(Number(v))).map(Number);
  if(!clean.length)return null;
  const mean=clean.reduce((sum,value)=>sum+value,0)/clean.length;
  return Math.floor(mean+0.5);
}

function dailyAssessmentValues(records) {
  const latestByDay=new Map();
  records.filter(g=>g.assessment==="يومي"&&/^\d{4}-\d{2}-\d{2}$/.test(String(g.date||""))).forEach(g=>{
    const weekday=new Date(`${g.date}T12:00:00`).getDay();
    if(weekday===5||weekday===6)return;
    const previous=latestByDay.get(g.date);
    if(!previous||String(g.updatedAt||"")>=String(previous.updatedAt||""))latestByDay.set(g.date,g);
  });
  return [...latestByDay.values()].map(normalizedAssessmentScore).filter(value=>value!==null);
}

function monthlyAssessmentBreakdown(records) {
  const dated=records.filter(g=>/^\d{4}-\d{2}-\d{2}$/.test(String(g.date||"")));
  if(!dated.length)return {weekly:Array(6).fill(null),monthly:null};
  const monthKey=dated[0].date.slice(0,7),firstWeek=new Date(`${monthKey}-01T12:00:00`);
  firstWeek.setDate(firstWeek.getDate()-firstWeek.getDay());
  const weeklyExplicit=Array(6).fill(null),weeklyUpdated=Array(6).fill("");
  const weekIndexFor=dateValue=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(dateValue||"")))return -1;
    const date=new Date(`${dateValue}T12:00:00`),weekStart=new Date(date);
    weekStart.setDate(date.getDate()-date.getDay());
    return Math.floor((weekStart-firstWeek)/604800000);
  };
  records.filter(g=>g.assessment==="أسبوعي").forEach(g=>{
    const index=weekIndexFor(g.date),score=normalizedAssessmentScore(g),updated=String(g.updatedAt||"");
    if(index>=0&&index<weeklyExplicit.length&&score!==null&&updated>=weeklyUpdated[index]){
      weeklyExplicit[index]=score;weeklyUpdated[index]=updated;
    }
  });
  const dailyGroups=Array.from({length:6},()=>[]);
  const latestByDay=new Map();
  records.filter(g=>g.assessment==="يومي"&&/^\d{4}-\d{2}-\d{2}$/.test(String(g.date||""))).forEach(g=>{
    const weekday=new Date(`${g.date}T12:00:00`).getDay();
    if(weekday===5||weekday===6)return;
    const previous=latestByDay.get(g.date);
    if(!previous||String(g.updatedAt||"")>=String(previous.updatedAt||""))latestByDay.set(g.date,g);
  });
  latestByDay.forEach(g=>{
    const index=weekIndexFor(g.date),score=normalizedAssessmentScore(g);
    if(index>=0&&index<dailyGroups.length&&score!==null)dailyGroups[index].push(score);
  });
  const weekly=Array.from({length:6},(_,index)=>weeklyExplicit[index]??roundWeeklyAverage(dailyGroups[index]));
  return {weekly,monthly:average(weekly)};
}

function displayGrade(value) {
  return value === null || value === undefined ? "—" : Number(value).toLocaleString("ar-IQ", {maximumFractionDigits:2});
}

function summaryForStudent(studentId, subject, month) {
  const currentStudent=state.students.find(student=>student.id===studentId),currentClassId=currentStudent?.classId||"";
  const hasClassHistory=Array.isArray(currentStudent?.classHistory)&&currentStudent.classHistory.length>0;
  const records = state.grades.filter(g => g.studentId===studentId && g.subject===subject && (!currentClassId||(hasClassHistory?g.classId===currentClassId:(!g.classId||g.classId===currentClassId))));
  const inMonth = records.filter(g => String(g.date||"").startsWith(month));
  const daily = average(dailyAssessmentValues(inMonth));
  const breakdown=monthlyAssessmentBreakdown(inMonth);
  const weekly=average(breakdown.weekly);
  const monthlyExplicit=inMonth.filter(g=>g.assessment==="شهري").map(normalizedAssessmentScore).filter(value=>value!==null);
  const monthly=average(monthlyExplicit)??breakdown.monthly;
  const halfRecord=records.filter(g=>g.assessment==="نصف السنة").sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0],endRecord=records.filter(g=>g.assessment==="نهاية السنة").sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
  const half=normalizedAssessmentScore(halfRecord),end=normalizedAssessmentScore(endRecord);
  return {daily,weekly,monthly,half,end,count:inMonth.length};
}

function renderGradebook() {
  const classId=routeContext.classId||visibleClasses()[0]?.id||"";
  const subject=routeContext.subject||defaultSubjectForClass(classId);
  const month=routeContext.month||todayISO().slice(0,7);
  const pupils=state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const levelOrder=["ممتاز","جيد جداً","جيد","متوسط","ضعيف"];
  const gradebookLevelMembers=Object.fromEntries(levelOrder.map(level=>[level,[]]));
  pupils.forEach(student=>{const monthlyScore=summaryForStudent(student.id,subject,month).monthly;if(monthlyScore!==null&&monthlyScore!==undefined&&Number.isFinite(Number(monthlyScore))&&Number(monthlyScore)>=0&&Number(monthlyScore)<=10)gradebookLevelMembers[gradeLabel(Number(monthlyScore))].push({student,score:Number(monthlyScore)});});
  const gradebookLevelsMarkup=`<section class="level-distribution card"><h3>توزيع مستويات الصف – ${month}</h3><p>حسب التقدير الشهري. اضغط على المستوى لعرض الأسماء.</p><div class="level-chips">${levelOrder.map(level=>`<button type="button" class="level-chip" data-gradebook-level="${level}"><span>${level}</span><strong>${gradebookLevelMembers[level].length}</strong></button>`).join("")}</div><div id="gradebook-level-members" class="level-members" hidden></div></section>`;
  el("main-content").innerHTML=`${renderHeader("سجل الدرجات", "اليومي والأسبوعي والشهري ونصف السنة ونهاية السنة")}
    <div class="tabs gradebook-actions no-print"><button class="tab active">سجل المستويات</button><button class="tab" id="grade-entry">إدخال تقييم</button><button class="tab exam-tab" id="half-year-entry">نصف السنة</button><button class="tab exam-tab" id="end-year-entry">نهاية السنة</button></div>
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="book-class"><option value="">اختر الصف</option>${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>المادة</label><select id="book-subject">${classSubjectOptions(byId(state.classes,classId)).map(s=>`<option ${s===subject?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div><div class="field"><label>الشهر</label><input id="book-month" type="month" value="${month}"></div></div>
    <div class="toolbar no-print"><button id="print-book" class="btn secondary">🖨️ طباعة الصف كاملاً</button></div>
    ${gradebookLevelsMarkup}
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${state.settings.teacherName} • سجل ${subject} • ${classLabel(byId(state.classes,classId))} • ${state.settings.academicYear}</p></div>
    ${!classId?emptyState("📚","اختر الصف","اختر الصف لعرض المستويات."):!pupils.length?emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ أولاً."):`<div class="table-wrap"><table><thead><tr><th>صفحة</th><th>اسم التلميذ</th><th>اليومي</th><th>الأسبوعي</th><th>الشهري</th><th>نصف السنة</th><th>نهاية السنة</th><th>التقدير الشهري</th><th class="no-print">تقرير</th></tr></thead><tbody>${pupils.map((s,i)=>{const x=summaryForStudent(s.id,subject,month);return`<tr><td>${i+1}</td><td><strong>${escapeHTML(s.fullName)}</strong></td><td>${displayGrade(x.daily)}</td><td>${displayGrade(x.weekly)}</td><td class="grade-value">${displayGrade(x.monthly)}</td><td>${displayGrade(x.half)}</td><td>${displayGrade(x.end)}</td><td>${x.monthly===null?"—":gradeLabel(x.monthly)}</td><td class="no-print"><button class="btn small secondary" data-pupil-report="${s.id}">عرض/طباعة</button></td></tr>`}).join("")}</tbody></table></div>`}`;
  document.querySelectorAll("[data-gradebook-level]").forEach(button=>button.onclick=()=>{
    const level=button.dataset.gradebookLevel,members=gradebookLevelMembers[level]||[],container=el("gradebook-level-members");
    container.hidden=false;
    container.innerHTML=`<h4>${level} (${members.length})</h4>${members.length?members.map((item,index)=>`<div class="level-member"><span>${index+1}. ${escapeHTML(item.student.fullName)}</span><small>${displayGrade(item.score)} / 10</small></div>`).join(""):"<p>لا يوجد تلاميذ في هذا المستوى.</p>"}`;
    document.querySelectorAll("[data-gradebook-level]").forEach(item=>item.classList.toggle("active",item===button));
  });
  el("book-class").onchange=e=>{routeContext.classId=e.target.value;routeContext.subject=defaultSubjectForClass(e.target.value);renderGradebook();};
  el("book-subject").onchange=e=>{routeContext.subject=e.target.value;renderGradebook();};
  el("book-month").onchange=e=>{routeContext.month=e.target.value;renderGradebook();};
  el("grade-entry").onclick=()=>navigate("grades",{classId,subject});
  el("half-year-entry").onclick=()=>navigate("grades",{classId,subject,assessment:"نصف السنة"});
  el("end-year-entry").onclick=()=>navigate("grades",{classId,subject,assessment:"نهاية السنة"});
  el("print-book").onclick=()=>window.print();
  document.querySelectorAll("[data-pupil-report]").forEach(b=>b.onclick=()=>openPupilReport(byId(state.students,b.dataset.pupilReport),subject,month));
}

function gradeLabel(score) {
  const n=Number(score);
  if(score===null||score===undefined||String(score).trim()===""||!Number.isFinite(n)||n<0||n>10)return "—";
  if(n>=9)return "ممتاز";
  if(n>=8)return "جيد جداً";
  if(n>=7)return "جيد";
  if(n>=5)return "متوسط";
  return "ضعيف";
}

function dailyGradeLabel(score) {
  const n=Number(score);
  if(score===null||score===undefined||String(score).trim()===""||!Number.isFinite(n)||n<0||n>9)return "—";
  return gradeLabel(n*10/9);
}

function schoolYearMonthRows(selectedMonth) {
  const selectedYear=Number(selectedMonth.slice(0,4)),selectedNumber=Number(selectedMonth.slice(5,7)),startYear=selectedNumber>=9?selectedYear:selectedYear-1;
  return [[9,"أيلول"],[10,"تشرين الأول"],[11,"تشرين الثاني"],[12,"كانون الأول"],[1,"كانون الثاني"],[2,"شباط"],[3,"آذار"],[4,"نيسان"],[5,"أيار"]].map(([number,name])=>({number,name,year:number>=9?startYear:startYear+1,key:`${number>=9?startYear:startYear+1}-${String(number).padStart(2,"0")}`}));
}

function monthlyRegisterData(studentId,subject,selectedMonth) {
  const student=state.students.find(item=>item.id===studentId);
  return schoolYearMonthRows(selectedMonth).map(info=>{
    const records=state.grades.filter(g=>g.studentId===studentId&&g.subject===subject&&studentRecordBelongsToCurrentClass(student,g)&&String(g.date||"").startsWith(info.key));
    const breakdown=monthlyAssessmentBreakdown(records);
    const weekly=breakdown.weekly;
    const monthlyExplicit=records.filter(g=>g.assessment==="شهري").map(g=>g.score);
    const monthly=average(monthlyExplicit)??breakdown.monthly;
    const behavior=state.behavior.filter(r=>r.studentId===studentId&&studentRecordBelongsToCurrentClass(student,r)&&String(r.date||"").startsWith(info.key));
    const points=behavior.reduce((sum,r)=>sum+Number(r.points||0),0);
    return {...info,weekly,monthly,behavior:behavior.length?(points<0?"يحتاج متابعة":"جيد"):"—"};
  });
}

function primaryGradeRegister(student,subject,month,page) {
  const cls=byId(state.classes,student.classId),rows=monthlyRegisterData(student.id,subject,month),summary=summaryForStudent(student.id,subject,month);
  const classification=["ممتاز","جيد جداً","جيد","متوسط","ضعيف"],counts=Object.fromEntries(classification.map(x=>[x,0]));
  rows.forEach(row=>{if(row.monthly===null||row.monthly===undefined)return;const n=Number(row.monthly),label=gradeLabel(n);counts[label]++;});
  const tableRows=rows.map((row,index)=>`${index===5?'<tr class="spring-break-row"><td colspan="9">العطلة الربيعية</td></tr>':""}<tr><th>${row.name}</th>${row.weekly.map(displayGrade).map(value=>`<td>${value}</td>`).join("")}<td>${row.behavior}</td><td class="monthly-cell">${displayGrade(row.monthly)}</td></tr>${index===4?`<tr class="register-summary-row"><th>درجة نصف السنة</th><td colspan="8">${displayGrade(summary.half)} ${summary.half===null?"":`— ${numberToArabicWords(summary.half)}`}</td></tr>`:""}${index===rows.length-1?`<tr class="register-summary-row"><th>درجة نهاية السنة</th><td colspan="8">${displayGrade(summary.end)} ${summary.end===null?"":`— ${numberToArabicWords(summary.end)}`}</td></tr>`:""}`).join("");
  return `<div class="primary-register-viewport"><article class="primary-grade-register">
    <header class="primary-register-top"><div class="register-title-box"><strong>سجل الدرجات للصفوف الأولية</strong><span>${escapeHTML(state.settings.schoolName)}</span><small>للعام الدراسي ${escapeHTML(state.settings.academicYear)}</small></div><div class="register-side-box">إدارة المدرسة<br><strong>${escapeHTML(state.settings.schoolName)}</strong></div><div class="register-side-box">رقم الصفحة<strong class="page-number">${page}</strong></div></header>
    <section class="primary-student-info"><div class="wide"><strong>الاسم:</strong> ${escapeHTML(student.fullName)}</div><div><strong>هاتف ولي الأمر:</strong> ${escapeHTML(student.phone||"—")}</div><div><strong>الصف:</strong> ${escapeHTML(classLabel(cls))}</div><div><strong>المادة:</strong> ${escapeHTML(subject)}</div><div><strong>رقم التلميذ:</strong> ${escapeHTML(student.studentNumber||"—")}</div><div><strong>التولد:</strong> ${escapeHTML(student.birthDate||"—")}</div><div><strong>راسب من العام الماضي:</strong> ${student.repeated?"نعم":"لا"}</div><div><strong>يعيش مع والديه:</strong> ${escapeHTML(student.livesWithParents||"—")}</div><div><strong>حالة اليتم:</strong> ${escapeHTML(student.orphan||"غير محدد")}</div></section>
    <div class="primary-register-table-wrap"><table class="primary-register-table"><thead><tr><th rowspan="2">الشهر</th><th colspan="6">التقييم الأسبوعي</th><th rowspan="2">السلوك</th><th rowspan="2">التقييم الشهري</th></tr><tr><th>الأول</th><th>الثاني</th><th>الثالث</th><th>الرابع</th><th>الخامس</th><th>السادس</th></tr></thead><tbody>${tableRows}</tbody></table></div>
    <section class="classification-strip"><strong>التقييمات الشهرية:</strong>${classification.map(label=>`<div><span>${label}</span><b>${counts[label]}</b></div>`).join("")}</section>
    <section class="register-lower"><div class="register-signatures"><div><strong>مرشد/ة الصف</strong><span>${escapeHTML(state.settings.teacherName)}</span></div><div><strong>مدير/ة المدرسة</strong><span>${escapeHTML(state.settings.teacherName)}</span></div></div><div class="register-notes"><strong>الملاحظات</strong><p>${escapeHTML(student.notes||"لا توجد ملاحظات")}</p></div></section>
    <section class="parent-visits">${[1,2,3].map(i=>`<div><strong>اسم وتوقيع ولي الأمر (${i})</strong><span>${escapeHTML(student.guardianName||"________________")}</span><small>تاريخ الزيارة: ____ / ____ / ______</small></div>`).join("")}</section>
  </article></div>`;
}

function renderPupilSkillProgress(studentId,subject,classId="") {
  const levels={not_yet:"لم يكتسب بعد",developing:"في طور الإتقان",mastered:"متقن",advanced:"متقدم"};
  const records=(state.lessonSkillAssessments||[]).filter(row=>row.studentId===studentId&&(!classId||row.classId===classId)&&(!subject||row.subjectId===subjectIdForName(subject)||row.subjectId===subject)).sort((a,b)=>String(a.assessedAt||"").localeCompare(String(b.assessedAt||"")));
  if(!records.length)return '<section class="pupil-skill-progress"><h3>متابعة المهارات التعليمية</h3><p class="muted">لا توجد سجلات متابعة مهارات لهذا التلميذ في الفترة المسجلة.</p></section>';
  const latestBySkill=new Map();
  records.forEach(row=>latestBySkill.set(String(row.lessonId)+"|"+String(row.skillId),row));
  const latest=[...latestBySkill.values()].sort((a,b)=>String(a.skillName||"").localeCompare(String(b.skillName||""),"ar"));
  const counts=Object.values(levels).map(label=>({label,count:latest.filter(row=>levels[row.level]===label).length})).filter(item=>item.count);
  const rows=latest.map(row=>{
    const lesson=(state.curriculumLessons||[]).find(item=>item.id===row.lessonId);
    const history=records.filter(item=>item.lessonId===row.lessonId&&String(item.skillId)===String(row.skillId));
    return '<tr><td>'+escapeHTML(row.skillName||row.skillId||"مهارة")+'</td><td>'+escapeHTML(lesson?.title||"درس غير متاح")+'</td><td>'+escapeHTML(levels[row.level]||"غير محدد")+'</td><td>'+escapeHTML(String(row.assessedAt||"").slice(0,10))+'</td><td>'+history.length+'</td><td>'+escapeHTML(row.evidence||row.note||"—")+'</td></tr>';
  }).join("");
  const trend=records.slice(-8).reverse().map(row=>'<li><strong>'+escapeHTML(row.skillName||"مهارة")+'</strong> — '+escapeHTML(levels[row.level]||"غير محدد")+' <small>'+escapeHTML(String(row.assessedAt||"").slice(0,10))+'</small></li>').join("");
  return '<section class="pupil-skill-progress"><h3>متابعة المهارات التعليمية</h3><p>'+counts.map(item=>escapeHTML(item.label)+': '+item.count).join(' • ')+'</p><div class="table-wrap"><table><thead><tr><th>المهارة</th><th>الدرس</th><th>آخر مستوى</th><th>آخر تحديث</th><th>مرات المتابعة</th><th>الدليل / الملاحظة</th></tr></thead><tbody>'+rows+'</tbody></table></div><details><summary>السجل الزمني لآخر المتابعات ('+records.length+')</summary><ol>'+trend+'</ol></details></section>';
}

function openPupilReport(student, subject, month) {
  const cls=byId(state.classes,student.classId);
  const ordered=state.students.filter(s=>s.classId===student.classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const page=ordered.findIndex(s=>s.id===student.id)+1;
  const summary=summaryForStudent(student.id,subject,month);
  const attendanceRows=Object.entries(state.attendance).filter(([key,val])=>key.split("|")[1]===student.classId&&val[student.id]).map(([key,val])=>({date:key.split("|")[0],...val[student.id]})).sort((a,b)=>b.date.localeCompare(a.date));
  const absence=attendanceRows.filter(r=>["غائب","غائب بعذر","مريض"].includes(r.status)).length,inspectionRecords=studentInspectionRecords(student.id,student.classId,month,subject);
  const behavior=state.behavior.filter(r=>r.studentId===student.id&&studentRecordBelongsToCurrentClass(student,r)).sort((a,b)=>b.date.localeCompare(a.date));
  const monthRecords=state.grades.filter(g=>g.studentId===student.id&&g.subject===subject&&studentRecordBelongsToCurrentClass(student,g)&&String(g.date).startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date));
  if(cls?.grade==="الأول"){
    openModal("سجل تلميذ الصف الأول",`${primaryGradeRegister(student,subject,month,page)}${renderPupilSkillProgress(student.id,subject,student.classId)}${renderStudentInspectionTable(inspectionRecords)}<div class="form-actions no-print"><button id="print-pupil-report" class="btn primary">🖨️ طباعة النموذج</button><button id="message-parent-whatsapp" class="btn success">إرسال التقرير WhatsApp</button><button id="message-parent-report" class="btn secondary">إرسال التقرير Telegram</button></div>`,root=>{root.querySelector("#print-pupil-report").onclick=printModal;root.querySelector("#message-parent-whatsapp").onclick=()=>shareWhatsApp(student,subject,month);root.querySelector("#message-parent-report").onclick=()=>shareTelegram(student,subject,month);});
    return;
  }
  openModal("تقرير التلميذ",`<article class="pupil-report"><div class="print-header" style="display:block"><h2>${escapeHTML(state.settings.schoolName)}</h2><p>${escapeHTML(state.settings.teacherName)} • ${escapeHTML(state.settings.academicYear)} • رقم الصفحة ${page}</p></div><div class="card"><div class="grid two"><div><strong>اسم التلميذ:</strong> ${escapeHTML(student.fullName)}</div><div><strong>الصف:</strong> ${escapeHTML(classLabel(cls))}</div><div><strong>ولي الأمر:</strong> ${escapeHTML(student.guardianName)}</div><div><strong>الهاتف:</strong> ${escapeHTML(student.phone)}</div><div><strong>التولد:</strong> ${escapeHTML(student.birthDate||"—")}</div><div><strong>رقم التلميذ:</strong> ${escapeHTML(student.studentNumber||"—")}</div></div></div><h3>${escapeHTML(subject)} – ${escapeHTML(month)}</h3>${renderPupilSkillProgress(student.id,subject,student.classId)}<div class="table-wrap"><table><thead><tr><th>اليومي</th><th>الأسبوعي</th><th>الشهري</th><th>نصف السنة</th><th>نهاية السنة</th></tr></thead><tbody><tr><td>${displayGrade(summary.daily)}</td><td>${displayGrade(summary.weekly)}</td><td>${displayGrade(summary.monthly)}</td><td>${displayGrade(summary.half)}</td><td>${displayGrade(summary.end)}</td></tr></tbody></table></div><p><strong>الدرجة كتابةً:</strong> ${summary.monthly===null?"—":numberToArabicWords(summary.monthly)} من عشر درجات</p><p><strong>غياب مسجل:</strong> ${absence} يوم • <strong>ملاحظات سلوكية:</strong> ${behavior.length}</p>${monthRecords.length?`<h3>تفاصيل تقييمات الشهر</h3><div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>النوع</th><th>الدرجة</th><th>المقياس</th><th>كتابةً</th></tr></thead><tbody>${monthRecords.map(g=>{const max=Number(g.maxScore)===9?9:10,shown=Number(g.maxScore)===9?Number(g.score)*10/9:g.score;return`<tr><td>${escapeHTML(g.date)}</td><td>${escapeHTML(g.assessment)}</td><td>${displayGrade(g.score)}</td><td>/${max}</td><td>${numberToArabicWords(shown)}</td></tr>`;}).join("")}</tbody></table></div>`:""}${inspectionRecords.length?`<h3>تفاصيل التفقد اليومي</h3><div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الحضور</th><th>الدرجة /9</th><th>المهارة</th><th>الدفتر</th><th>النشاط</th><th>ملاحظة</th></tr></thead><tbody>${inspectionRecords.map(item=>{const r=item.record;return`<tr><td>${escapeHTML(item.date)}</td><td>${escapeHTML(r.status||"—")}</td><td>${displayGrade(r.dailyTotal??r.score)}</td><td>${escapeHTML(r.skill||"—")}</td><td>${r.notebookRequired?(r.notebookCompleted?"كامل":"لم يكتب"):"غير مطلوب"}</td><td>${r.activityRequired?escapeHTML(r.activityStatus||"—"):"غير مطلوب"}</td><td>${escapeHTML(r.note||"—")}</td></tr>`;}).join("")}</tbody></table></div>`:""}<section id="legacy-register" class="hidden"><h3>سجل الدرجات التقليدي (اختياري)</h3>${legacyRegisterTable(student.id,subject,month)}</section><h3>الملاحظات</h3><p>${escapeHTML(student.notes||"لا توجد ملاحظات")}</p><div class="grid three signatures"><div>توقيع المعلم: __________</div><div>توقيع المدير: __________</div><div>توقيع ولي الأمر: __________</div></div></article><div class="form-actions no-print"><button id="toggle-legacy" class="btn secondary">إظهار النموذج التقليدي</button><button id="print-pupil-report" class="btn primary">🖨️ طباعة التقرير</button><button id="message-parent-whatsapp" class="btn success">إرسال التقرير WhatsApp</button><button id="message-parent-report" class="btn secondary">إرسال التقرير Telegram</button></div>`,root=>{root.querySelector("#toggle-legacy").onclick=()=>{const section=root.querySelector("#legacy-register"),show=section.classList.toggle("hidden");root.querySelector("#toggle-legacy").textContent=show?"إظهار النموذج التقليدي":"إخفاء النموذج التقليدي";};root.querySelector("#print-pupil-report").onclick=printModal;root.querySelector("#message-parent-whatsapp").onclick=()=>shareWhatsApp(student,subject,month);root.querySelector("#message-parent-report").onclick=()=>shareTelegram(student,subject,month);});
}

function legacyRegisterTable(studentId,subject,selectedMonth) {
  const selectedYear=Number(selectedMonth.slice(0,4)),selectedNumber=Number(selectedMonth.slice(5,7)),startYear=selectedNumber>=9?selectedYear:selectedYear-1;
  const months=[[9,"أيلول"],[10,"تشرين الأول"],[11,"تشرين الثاني"],[12,"كانون الأول"],[1,"كانون الثاني"],[2,"شباط"],[3,"آذار"],[4,"نيسان"],[5,"أيار"]];
  const rows=months.map(([number,name])=>{const year=number>=9?startYear:startYear+1,key=`${year}-${String(number).padStart(2,"0")}`;const student=state.students.find(item=>item.id===studentId),recs=state.grades.filter(g=>g.studentId===studentId&&g.subject===subject&&studentRecordBelongsToCurrentClass(student,g)&&String(g.date).startsWith(key));const breakdown=monthlyAssessmentBreakdown(recs);const weekly=breakdown.weekly;const monthly=average(recs.filter(g=>g.assessment==="شهري").map(g=>g.score))??breakdown.monthly;return`<tr><td>${name}</td>${[0,1,2,3,4,5].map(i=>`<td>${displayGrade(weekly[i]??null)}</td>`).join("")}<td>${displayGrade(monthly)}</td></tr>`;}).join("");
  return `<div class="table-wrap"><table><thead><tr><th>الشهر</th><th>الأسبوع الأول</th><th>الثاني</th><th>الثالث</th><th>الرابع</th><th>الخامس</th><th>السادس</th><th>التقييم الشهري</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderBehavior() {
  const classId=routeContext.classId||visibleClasses()[0]?.id||"";
  const visibleIds=new Set(visibleClasses().map(item=>item.id));
  const pupils=state.students.filter(s=>classId?s.classId===classId:visibleIds.has(s.classId)).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const records=state.behavior.filter(r=>classId?r.classId===classId:visibleIds.has(r.classId)).sort((a,b)=>b.date.localeCompare(a.date));
  el("main-content").innerHTML=`${renderHeader("السلوك والانضباط", "سجل سري للسلوك الإيجابي والحالات التي تحتاج متابعة")}
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="behavior-class"><option value="">جميع الصفوف</option>${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><button id="add-behavior" class="btn primary">＋ تسجيل سلوك</button><button id="print-behavior" class="btn secondary">🖨️ طباعة</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>سجل السلوك والانضباط • ${state.settings.academicYear}</p></div>
    <h2 class="section-title">أسماء التلاميذ</h2>
    ${pupils.length?`<div class="behavior-pupil-list">${pupils.map((student,index)=>{const pupilRecords=records.filter(r=>r.studentId===student.id),points=pupilRecords.reduce((sum,r)=>sum+Number(r.points||0),0),latest=pupilRecords[0];return`<article class="behavior-pupil-card"><span class="pupil-order">${index+1}</span><div><strong>${escapeHTML(student.fullName)}</strong><small>${pupilRecords.length?`${pupilRecords.length} سجلات • آخرها ${escapeHTML(latest.date)}`:"لا توجد ملاحظات سلوكية"}</small><span class="pill ${points<0?"warning":"success"}">الرصيد ${points>0?"+":""}${points}</span></div><div class="no-print"><button class="btn small primary" data-add-pupil-behavior="${student.id}">تسجيل</button><button class="btn small secondary" data-behavior-profile="${student.id}">الملف</button></div></article>`;}).join("")}</div>`:emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ إلى الصف أولاً.")}
    <h2 class="section-title">السجل التفصيلي</h2>
    ${records.length?`<div class="list">${records.map(r=>{const s=byId(state.students,r.studentId);return`<article class="list-item"><div><strong>${escapeHTML(s?.fullName||"تلميذ محذوف")}</strong><small>${escapeHTML(r.date)} • ${escapeHTML(r.category)} • ${escapeHTML(r.severity)}</small><div>${escapeHTML(r.description)}</div><div class="chip-row"><span class="pill ${r.kind==="إيجابي"?"success":"warning"}">${escapeHTML(r.kind)} ${r.points?`(${r.points>0?"+":""}${r.points})`:""}</span>${r.resolved?'<span class="pill success">تمت المعالجة</span>':""}</div></div><button class="btn small secondary no-print" data-edit-behavior="${r.id}">تعديل</button></article>`}).join("")}</div>`:emptyState("🌟","لا توجد سجلات سلوكية","أضف إشادة أو حالة تحتاج متابعة.")}`;
  el("behavior-class").onchange=e=>{routeContext.classId=e.target.value;renderBehavior();};
  el("add-behavior").onclick=()=>openBehaviorForm(null,classId);
  el("print-behavior").onclick=()=>window.print();
  document.querySelectorAll("[data-add-pupil-behavior]").forEach(b=>b.onclick=()=>openBehaviorForm(null,classId,b.dataset.addPupilBehavior));
  document.querySelectorAll("[data-behavior-profile]").forEach(b=>b.onclick=()=>navigate("studentProfile",{studentId:b.dataset.behaviorProfile}));
  document.querySelectorAll("[data-edit-behavior]").forEach(b=>b.onclick=()=>openBehaviorForm(byId(state.behavior,b.dataset.editBehavior),classId));
}

function openBehaviorForm(record=null,defaultClassId="",defaultStudentId="") {
  if(!state.students.length){toast("أضف تلميذاً أولاً");return;}
  const r=record||{classId:defaultClassId||state.students[0].classId,studentId:defaultStudentId,date:todayISO(),kind:"إيجابي",category:"الالتزام والمواظبة",severity:"بسيط",points:1,description:"",action:"",parentFollowup:"",resolved:false};
  const body=`<form id="behavior-form"><div class="grid two"><div class="field"><label>الصف</label><select id="behavior-form-class" name="classId">${visibleClasses().map(c=>`<option value="${c.id}" ${c.id===r.classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>التلميذ</label><select id="behavior-student" name="studentId"></select></div></div><div class="grid two"><div class="field"><label>التاريخ</label><input name="date" type="date" value="${r.date}"></div><div class="field"><label>النوع</label><select name="kind"><option ${r.kind==="إيجابي"?"selected":""}>إيجابي</option><option ${r.kind==="يحتاج متابعة"?"selected":""}>يحتاج متابعة</option></select></div></div><div class="grid two"><div class="field"><label>التصنيف</label><select name="category">${["الالتزام والمواظبة","التعاون والمشاركة","احترام الآخرين","أداء الواجب","التأخر","التشويش","الشجار أو الإساءة","إتلاف الممتلكات","مخالفة التعليمات","أخرى"].map(v=>`<option ${v===r.category?"selected":""}>${v}</option>`).join("")}</select></div><div class="field"><label>الشدة</label><select name="severity">${["بسيط","متوسط","شديد"].map(v=>`<option ${v===r.severity?"selected":""}>${v}</option>`).join("")}</select></div></div><div class="field"><label>النقاط</label><input name="points" type="number" min="-20" max="20" value="${r.points}"></div><div class="field"><label>الوصف</label><textarea name="description" required>${escapeHTML(r.description)}</textarea></div><div class="field"><label>الإجراء المتخذ</label><textarea name="action">${escapeHTML(r.action)}</textarea></div><div class="field"><label>متابعة ولي الأمر</label><textarea name="parentFollowup">${escapeHTML(r.parentFollowup)}</textarea></div><label class="check-line"><input name="resolved" type="checkbox" ${r.resolved?"checked":""}> تمت المعالجة</label><div class="form-actions"><button class="btn primary">حفظ</button>${record?'<button id="delete-behavior" class="btn danger" type="button">حذف</button>':""}</div></form>`;
  openModal(record?"تعديل سجل السلوك":"تسجيل سلوك",body,root=>{
    const classSelect=root.querySelector("#behavior-form-class"),studentSelect=root.querySelector("#behavior-student");
    const fill=()=>{const pupils=state.students.filter(s=>s.classId===classSelect.value).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));studentSelect.innerHTML=pupils.map(s=>`<option value="${s.id}" ${s.id===r.studentId?"selected":""}>${escapeHTML(s.fullName)}</option>`).join("");};fill();classSelect.onchange=fill;
    root.querySelector("#behavior-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const item={...r,id:r.id||uid("behavior"),classId:String(fd.get("classId")),studentId:String(fd.get("studentId")),date:String(fd.get("date")),kind:String(fd.get("kind")),category:String(fd.get("category")),severity:String(fd.get("severity")),points:Number(fd.get("points")),description:String(fd.get("description")),action:String(fd.get("action")),parentFollowup:String(fd.get("parentFollowup")),resolved:fd.get("resolved")==="on",updatedAt:new Date().toISOString()};if(!item.studentId||!Number.isFinite(item.points)||item.points< -20||item.points>20){toast("تحقق من التلميذ والنقاط بين -20 و20");return;}const saved=commitAuditedMutation(()=>{const ix=state.behavior.findIndex(x=>x.id===item.id);if(ix>=0)state.behavior[ix]=item;else state.behavior.push(item);return true;},record?"تعديل سجل سلوك":"إضافة سجل سلوك",`${item.category} • ${item.kind}`);if(!saved){toast("تعذر حفظ سجل السلوك؛ بقيت البيانات السابقة");return;}closeModal();renderBehavior();};
    root.querySelector("#delete-behavior")?.addEventListener("click",()=>{if(!confirm("حذف سجل السلوك؟"))return;if(!commitAuditedMutation(()=>{state.behavior=state.behavior.filter(x=>x.id!==r.id);return true;},"حذف سجل سلوك",r.category||"")){toast("تعذر حذف سجل السلوك؛ بقي كما هو");return;}closeModal();renderBehavior();});
  });
}

function renderPlans() {
  const subject=routeContext.subject||"";
  const plans=state.plans.filter(p=>!subject||p.subject===subject).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
  el("main-content").innerHTML=`${renderHeader("الخطة الدراسية", "سنوية وشهرية وأسبوعية وتحضير يومي وخطة خماسية للعلوم")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد الدراسية</button><button id="add-plan" class="btn primary">＋ خطة جديدة</button><div class="field"><label>تصفية حسب المادة</label><select id="plan-filter"><option value="">جميع المواد</option>${allSubjectOptions().map(s=>`<option ${s===subject?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div></div>
    ${plans.length?`<div class="list">${plans.map(p=>`<article class="list-item"><div><strong>${escapeHTML(p.title)}</strong><small>${escapeHTML(p.subject)} • الصف ${escapeHTML(p.grade)} • ${fmtDate(p.date)}</small><div class="chip-row"><span class="pill">${p.type==="five"?"الخطة الخماسية":"تحضير يومي"}</span>${p.status?`<span class="pill success">${escapeHTML(p.status)}</span>`:""}</div></div><div class="no-print"><button class="btn small secondary" data-view-plan="${p.id}">عرض</button> <button class="btn small secondary" data-edit-plan="${p.id}">تعديل</button></div></article>`).join("")}</div>`:emptyState("📝","لا توجد خطط محفوظة","أضف أول خطة دراسية.")}`;
  el("plan-filter").onchange=e=>{routeContext.subject=e.target.value;renderPlans();};
  el("add-plan").onclick=()=>openPlanForm();
  document.querySelectorAll("[data-view-plan]").forEach(b=>b.onclick=()=>openPlanPreview(byId(state.plans,b.dataset.viewPlan)));
  document.querySelectorAll("[data-edit-plan]").forEach(b=>b.onclick=()=>openPlanForm(byId(state.plans,b.dataset.editPlan)));
}

function openPlanForm(plan=null) {
  const p=plan||{date:todayISO(),grade:"الأول",subject:"الرياضيات",title:"",unit:"",chapter:"",pages:"",type:"standard",objectives:"",behaviorObjectives:"",lessonId:"",strategyIds:[],strategyNames:"",learningSkills:"",assessmentCriteria:"",intro:"",aids:"",method:"",activity:"",evaluation:"",homework:"",notes:"",stage1:"",stage2:"",stage3:"",stage4:"",stage5:"",mathActivities:[],status:"مخطط",font:state.settings.planFont,image:""};
  const mathOptions=["أتأكد","أحل","أتحدث","أفكر","أتدرب","كتاب التمرينات"];
  const body=`<form id="plan-form">
    <div class="grid two"><div class="field"><label>المادة</label><select id="plan-subject" name="subject">${allSubjectOptions().map(s=>`<option ${s===p.subject?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div><div class="field"><label>الصف</label><select name="grade">${GRADES.map(g=>`<option ${g===p.grade?"selected":""}>${g}</option>`).join("")}</select></div></div>
    <div class="grid two"><div class="field"><label>اليوم والتاريخ</label><input type="date" name="date" value="${p.date}"></div><div class="field"><label>نوع الخطة</label><select id="plan-type" name="type"><option value="standard" ${p.type==="standard"?"selected":""}>تحضير يومي</option><option value="five" ${p.type==="five"?"selected":""}>الخطة الخماسية للعلوم</option></select></div></div>
    <div class="field"><label>عنوان الدرس</label><input name="title" required value="${escapeHTML(p.title)}"></div>
    <div class="grid three"><div class="field"><label>الوحدة</label><input name="unit" value="${escapeHTML(p.unit)}"></div><div class="field"><label>الفصل</label><input name="chapter" value="${escapeHTML(p.chapter)}"></div><div class="field"><label>الصفحات</label><input name="pages" value="${escapeHTML(p.pages)}"></div></div>
    <div class="grid two"><div class="field"><label>نوع الخط</label><select name="font"><option value="school" ${p.font==="school"?"selected":""}>خط يدوي مدرسي</option><option value="ruqaa" ${p.font==="ruqaa"?"selected":""}>الرقعة</option><option value="naskh" ${p.font==="naskh"?"selected":""}>النسخ</option><option value="formal" ${p.font==="formal"?"selected":""}>رسمي واضح</option></select></div><div class="field"><label>حالة الدرس</label><select name="status">${["مخطط","تم شرحه","يحتاج إعادة","مؤجل","ملغى"].map(v=>`<option ${v===p.status?"selected":""}>${v}</option>`).join("")}</select></div></div>
    <div id="math-activities" class="card ${p.subject==="الرياضيات"?"":"hidden"}"><strong>عناصر رياضيات الصف الأول (اختيارية)</strong><div class="chip-row">${mathOptions.map(v=>`<label class="chip"><input type="checkbox" name="mathActivities" value="${v}" ${(p.mathActivities||[]).includes(v)?"checked":""}> ${v}</label>`).join("")}</div></div>
    <div id="standard-plan" class="${p.type==="five"?"hidden":""}">
      <div class="field"><label>الأهداف التعليمية</label><textarea name="objectives">${escapeHTML(p.objectives)}</textarea></div>
      <div class="field"><label>التمهيد</label><textarea name="intro">${escapeHTML(p.intro)}</textarea></div>
      <div class="grid two"><div class="field"><label>الوسائل التعليمية</label><textarea name="aids">${escapeHTML(p.aids)}</textarea></div><div class="field"><label>طريقة التدريس</label><textarea name="method">${escapeHTML(p.method)}</textarea></div></div>
      <div class="field"><label>النشاط وخطوات الشرح</label><textarea name="activity">${escapeHTML(p.activity)}</textarea></div>
      <div class="field"><label>التقويم من 10</label><textarea name="evaluation">${escapeHTML(p.evaluation)}</textarea></div>
    </div>
    <div class="field"><label>الأهداف السلوكية ومؤشرات الأداء (كل هدف في سطر)</label><textarea name="behaviorObjectives">${escapeHTML(p.behaviorObjectives||"")}</textarea></div>
    <div class="field"><label>استراتيجيات التدريس المرتبطة بالدرس</label><textarea name="strategyNames" rows="2" readonly>${escapeHTML(p.strategyNames||"")}</textarea><small class="muted">تُدار الاستراتيجيات من ملف المادة وبطاقة الدرس.</small></div>\n     <div class="field"><label>المهارات المستهدفة</label><textarea name="learningSkills" rows="2" readonly>${escapeHTML(p.learningSkills||"")}</textarea></div>\n     <div class="field"><label>معايير التحقق من التعلم</label><textarea name="assessmentCriteria" rows="2" readonly>${escapeHTML(p.assessmentCriteria||"")}</textarea></div>

    <div id="five-plan" class="${p.type==="five"?"":"hidden"}">
      <div class="notice"><strong>نموذج العلوم الخماسي الرسمي:</strong> الحقول مرتبة مثل دفتر التحضير، ويمكن تعبئتها يدوياً أو توليدها آلياً من الكتاب في «التخطيط الذكي».</div>
      <details class="five-e-form-section" open><summary>البيانات الأساسية وجدول التعلم KWL</summary><div class="field"><label>الفكرة العامة للوحدة</label><textarea name="unitGeneralIdea">${escapeHTML(p.fiveE?.unitGeneralIdea||"")}</textarea></div><div class="field"><label>الفكرة العامة للفصل</label><textarea name="chapterGeneralIdea">${escapeHTML(p.fiveE?.chapterGeneralIdea||"")}</textarea></div><div class="field"><label>الفكرة الرئيسية للدرس</label><textarea name="lessonMainIdea">${escapeHTML(p.fiveE?.lessonMainIdea||"")}</textarea></div><div class="grid three"><div class="field"><label>ماذا أعرف؟</label><textarea name="kwlKnow">${escapeHTML(p.fiveE?.kwlKnow||"")}</textarea></div><div class="field"><label>ماذا أريد أن أعرف؟</label><textarea name="kwlWant">${escapeHTML(p.fiveE?.kwlWant||"")}</textarea></div><div class="field"><label>ماذا تعلمت؟</label><textarea name="kwlLearned">${escapeHTML(p.fiveE?.kwlLearned||"")}</textarea></div></div></details>
      <details class="five-e-form-section" open><summary>1. التهيئة Engage — أهلاً وإثارة واهتمام</summary><div class="field"><label>نتاجات التعلم</label><textarea name="engageOutcomes">${escapeHTML(p.fiveE?.engageOutcomes||p.stage1||"")}</textarea></div><div class="field"><label>أسئلة التمهيد</label><textarea name="engageWarmup">${escapeHTML(p.fiveE?.engageWarmup||"")}</textarea></div><div class="grid two"><div class="field"><label>ربط المفردات والخبرات السابقة</label><textarea name="engagePrior">${escapeHTML(p.fiveE?.engagePrior||"")}</textarea></div><div class="field"><label>ألاحظ وأتساءل وإثارة الاهتمام</label><textarea name="engageInterest">${escapeHTML(p.fiveE?.engageInterest||"")}</textarea></div></div></details>
      <details class="five-e-form-section"><summary>2. الاستكشاف Explore</summary><div class="field"><label>هدف النشاط</label><textarea name="exploreGoal">${escapeHTML(p.fiveE?.exploreGoal||"")}</textarea></div><div class="grid two"><div class="field"><label>المواد والأدوات</label><textarea name="exploreMaterials">${escapeHTML(p.fiveE?.exploreMaterials||"")}</textarea></div><div class="field"><label>الإعداد المسبق</label><textarea name="explorePreparation">${escapeHTML(p.fiveE?.explorePreparation||"")}</textarea></div></div><div class="field"><label>خطوات العمل</label><textarea name="exploreSteps">${escapeHTML(p.fiveE?.exploreSteps||p.stage2||"")}</textarea></div><div class="grid two"><div class="field"><label>نوع الاستقصاء</label><select name="exploreInquiry"><option value="GUIDED" ${p.fiveE?.exploreInquiry!=="OPEN"?"selected":""}>استقصاء موجه</option><option value="OPEN" ${p.fiveE?.exploreInquiry==="OPEN"?"selected":""}>استقصاء مفتوح</option></select></div><div class="field"><label>مرجع كتاب النشاط</label><input name="activityBookReference" value="${escapeHTML(p.fiveE?.activityBookReference||"")}"></div></div></details>
      <details class="five-e-form-section"><summary>3. الشرح والتفسير Explain</summary><div class="field"><label>الفكرة الرئيسية</label><textarea name="explainMain">${escapeHTML(p.fiveE?.explainMain||"")}</textarea></div><div class="field"><label>صفحة الكتاب وأسئلة توجيه انتباه التلاميذ</label><textarea name="textbookQuestions">${escapeHTML(p.fiveE?.textbookQuestions||p.stage3||"")}</textarea></div><div class="grid two"><div class="field"><label>مفردات السبورة والقراءة والترديد</label><textarea name="boardVocabulary">${escapeHTML(p.fiveE?.boardVocabulary||"")}</textarea></div><div class="field"><label>الصور والأشكال والرسوم وأسئلتها</label><textarea name="visualQuestions">${escapeHTML(p.fiveE?.visualQuestions||"")}</textarea></div></div><div class="grid two"><div class="field"><label>أفكر وأجيب: السبب والنتيجة</label><textarea name="causeEffect">${escapeHTML(p.fiveE?.causeEffect||"")}</textarea></div><div class="field"><label>أفكر وأجيب: التفكير الناقد</label><textarea name="criticalThinking">${escapeHTML(p.fiveE?.criticalThinking||"")}</textarea></div></div></details>
      <details class="five-e-form-section"><summary>4. التقويم Evaluate</summary><div class="grid two"><div class="field"><label>تطوير المفردات</label><textarea name="evaluateVocabulary">${escapeHTML(p.fiveE?.evaluateVocabulary||"")}</textarea></div><div class="field"><label>الخلفية العلمية</label><textarea name="scientificBackground">${escapeHTML(p.fiveE?.scientificBackground||"")}</textarea></div></div><div class="field"><label>أسئلة التقويم من 10</label><textarea name="stage4">${escapeHTML(p.stage4)}</textarea></div></details>
      <details class="five-e-form-section"><summary>5. التوسع والإثراء Elaborate</summary><div class="grid two"><div class="field"><label>حل أسئلة الدرس</label><textarea name="elaborateLesson">${escapeHTML(p.fiveE?.elaborateLesson||p.stage5||"")}</textarea></div><div class="field"><label>حل أسئلة الفصل</label><textarea name="elaborateChapter">${escapeHTML(p.fiveE?.elaborateChapter||"")}</textarea></div></div><div class="field"><label>مهام التوسع والإثراء</label><textarea name="enrichmentTasks">${escapeHTML(p.fiveE?.enrichmentTasks||"")}</textarea></div></details>
    </div>
    <div class="field"><label>الواجب البيتي ومكانه</label><textarea name="homework">${escapeHTML(p.homework)}</textarea></div>
    <div class="field"><label>الملاحظات</label><textarea name="notes">${escapeHTML(p.notes)}</textarea></div>
    <div class="field"><label>إرفاق صورة لخطة مكتوبة (اختياري، أقل من 1 ميغابايت)</label><input id="plan-image" type="file" accept="image/*"><span class="hint">تُحفظ الصورة داخل بيانات التطبيق ويمكن طباعتها مع الخطة.</span></div>
    <div class="form-actions"><button class="btn primary" type="submit">حفظ الخطة</button>${plan?'<button id="delete-plan" class="btn danger" type="button">حذف</button>':""}</div>
  </form>`;
  openModal(plan?"تعديل الخطة":"خطة دراسية جديدة",body,root=>{
    const type=root.querySelector("#plan-type"),subject=root.querySelector("#plan-subject");
    const toggle=()=>{root.querySelector("#standard-plan").classList.toggle("hidden",type.value==="five");root.querySelector("#five-plan").classList.toggle("hidden",type.value!=="five");root.querySelector("#math-activities").classList.toggle("hidden",subject.value!=="الرياضيات");if(subject.value==="العلوم"&&type.value==="standard")type.value="five";};
    type.onchange=toggle;subject.onchange=toggle;
    let imageData=p.image||"";
    root.querySelector("#plan-image").onchange=event=>{const file=event.target.files[0];if(!file)return;if(file.size>1024*1024){toast("حجم الصورة أكبر من 1 ميغابايت");event.target.value="";return;}const reader=new FileReader();reader.onload=()=>imageData=String(reader.result);reader.readAsDataURL(file);};
    root.querySelector("#plan-form").onsubmit=event=>{
      event.preventDefault();const fd=new FormData(event.currentTarget),now=new Date().toISOString();
      const fiveE={unitGeneralIdea:String(fd.get("unitGeneralIdea")||""),chapterGeneralIdea:String(fd.get("chapterGeneralIdea")||""),lessonMainIdea:String(fd.get("lessonMainIdea")||""),kwlKnow:String(fd.get("kwlKnow")||""),kwlWant:String(fd.get("kwlWant")||""),kwlLearned:String(fd.get("kwlLearned")||""),engageOutcomes:String(fd.get("engageOutcomes")||""),engageWarmup:String(fd.get("engageWarmup")||""),engagePrior:String(fd.get("engagePrior")||""),engageInterest:String(fd.get("engageInterest")||""),exploreGoal:String(fd.get("exploreGoal")||""),exploreMaterials:String(fd.get("exploreMaterials")||""),explorePreparation:String(fd.get("explorePreparation")||""),exploreSteps:String(fd.get("exploreSteps")||""),exploreInquiry:String(fd.get("exploreInquiry")||"GUIDED"),activityBookReference:String(fd.get("activityBookReference")||""),explainMain:String(fd.get("explainMain")||""),textbookQuestions:String(fd.get("textbookQuestions")||""),boardVocabulary:String(fd.get("boardVocabulary")||""),visualQuestions:String(fd.get("visualQuestions")||""),causeEffect:String(fd.get("causeEffect")||""),criticalThinking:String(fd.get("criticalThinking")||""),evaluateVocabulary:String(fd.get("evaluateVocabulary")||""),scientificBackground:String(fd.get("scientificBackground")||""),elaborateLesson:String(fd.get("elaborateLesson")||""),elaborateChapter:String(fd.get("elaborateChapter")||""),enrichmentTasks:String(fd.get("enrichmentTasks")||"")};
      const item={...p,id:p.id||uid("plan"),subject:String(fd.get("subject")),subjectId:subjectIdForName(String(fd.get("subject"))),grade:String(fd.get("grade")),date:String(fd.get("date")),type:String(fd.get("type")),title:String(fd.get("title")),unit:String(fd.get("unit")),chapter:String(fd.get("chapter")),pages:String(fd.get("pages")),font:String(fd.get("font")),status:String(fd.get("status")),objectives:String(fd.get("objectives")||""),behaviorObjectives:String(fd.get("behaviorObjectives")||""),lessonId:String(p.lessonId||""),strategyIds:Array.isArray(p.strategyIds)?p.strategyIds:[],strategyNames:String(fd.get("strategyNames")||""),learningSkills:String(p.learningSkills||""),assessmentCriteria:String(p.assessmentCriteria||""),intro:String(fd.get("intro")||""),aids:String(fd.get("aids")||""),method:String(fd.get("method")||""),activity:String(fd.get("activity")||""),evaluation:String(fd.get("evaluation")||""),stage1:fiveE.engageOutcomes,stage2:fiveE.exploreSteps,stage3:fiveE.textbookQuestions,stage4:String(fd.get("stage4")||""),stage5:fiveE.elaborateLesson,fiveE,homework:String(fd.get("homework")||""),notes:String(fd.get("notes")||""),mathActivities:fd.getAll("mathActivities"),image:imageData,createdAt:p.createdAt||now,updatedAt:now};
      const ix=state.plans.findIndex(x=>x.id===item.id);if(ix>=0)state.plans[ix]=item;else state.plans.push(item);logOperation(plan?"تعديل خطة دراسية":"إضافة خطة دراسية",`${item.subject}: ${item.title}`);closeModal();renderPlans();
    };
    const del=root.querySelector("#delete-plan");if(del)del.onclick=()=>{if(!confirm("حذف هذه الخطة؟"))return;state.plans=state.plans.filter(x=>x.id!==p.id);logOperation("حذف خطة دراسية",p.title);closeModal();renderPlans();};
  });
}

function openPlanPreview(p) {
  const lineItems=value=>String(value||"").split(/\n+/).map(item=>item.trim()).filter(Boolean),f=p.fiveE||{};
  const manualFiveE=p.type==="five"?renderAI5EPlan({basic_information:{page:p.pages||"—",unit:p.unit||"—",chapter:p.chapter||"—",lesson:p.title||"—",day:fmtDate(p.date).split("،")[0]||"—",date:p.date||"—",unit_general_idea:f.unitGeneralIdea||"—",chapter_general_idea:f.chapterGeneralIdea||"—",lesson_main_idea:f.lessonMainIdea||"—",kwl:{what_i_know:lineItems(f.kwlKnow),what_i_want_to_know:lineItems(f.kwlWant),what_i_learned:lineItems(f.kwlLearned)}},engage:{learning_outcomes:lineItems(f.engageOutcomes||p.stage1),warmup_questions:lineItems(f.engageWarmup),prior_vocabulary_connection:lineItems(f.engagePrior),interest_observe_question:lineItems(f.engageInterest)},explore:{activity_goal:f.exploreGoal||"—",materials_tools:lineItems(f.exploreMaterials),prior_preparation:lineItems(f.explorePreparation),work_steps:lineItems(f.exploreSteps||p.stage2),inquiry_type:f.exploreInquiry||"GUIDED",activity_book_reference:f.activityBookReference||"—"},explain:{main_idea:f.explainMain||"—",textbook_page_reference:p.pages||"—",textbook_guiding_questions:lineItems(f.textbookQuestions||p.stage3),board_vocabulary:lineItems(f.boardVocabulary),visual_questions:lineItems(f.visualQuestions),think_and_answer:{cause_and_effect:lineItems(f.causeEffect),critical_thinking:lineItems(f.criticalThinking)}},evaluate:{vocabulary_development:lineItems(f.evaluateVocabulary),scientific_background:f.scientificBackground||"—",kwl_learned:lineItems(f.kwlLearned),assessment_items:p.stage4?[{question:p.stage4,expected_answer:"يحددها المعلم وفق إجابة التلميذ",score:10}]:[]},elaborate:{lesson_questions:lineItems(f.elaborateLesson||p.stage5),chapter_questions:lineItems(f.elaborateChapter),enrichment_tasks:lineItems(f.enrichmentTasks)}},{showIntegration:false}):"";
  const stages=p.type==="five"?[["المهارات المستهدفة",p.learningSkills],["معايير التحقق من التعلم",p.assessmentCriteria],["استراتيجيات التدريس",p.strategyNames],["الأهداف السلوكية ومؤشرات الأداء",p.behaviorObjectives]]:[["الأهداف التعليمية",p.objectives],["المهارات المستهدفة",p.learningSkills],["معايير التحقق من التعلم",p.assessmentCriteria],["استراتيجيات التدريس",p.strategyNames],["الأهداف السلوكية ومؤشرات الأداء",p.behaviorObjectives],["التمهيد",p.intro],["الوسائل التعليمية",p.aids],["طريقة التدريس",p.method],["النشاط وخطوات الشرح",p.activity],["التقويم",p.evaluation]];
  openModal("معاينة الخطة",`<article class="plan-preview" style="font-family:${planFontValue(p.font)}"><div class="print-header" style="display:block"><h2>${escapeHTML(state.settings.schoolName)}</h2><p>${escapeHTML(state.settings.teacherName)} • ${escapeHTML(state.settings.academicYear)}</p></div><h2>${escapeHTML(p.title)}</h2><p>${escapeHTML(p.subject)} • الصف ${escapeHTML(p.grade)} • ${fmtDate(p.date)}</p>${manualFiveE}${p.mathActivities?.length?`<p><strong>الأنشطة:</strong> ${p.mathActivities.map(escapeHTML).join("، ")}</p>`:""}${stages.filter(x=>x[1]).map(([h,v])=>`<section class="plan-stage"><strong>${h}</strong><div>${escapeHTML(v).replace(/\n/g,"<br>")}</div></section>`).join("")}<section class="plan-stage"><strong>الواجب</strong><div>${escapeHTML(p.homework||"—").replace(/\n/g,"<br>")}</div></section>${p.notes?`<section class="plan-stage"><strong>الملاحظات</strong><div>${escapeHTML(p.notes).replace(/\n/g,"<br>")}</div></section>`:""}${p.image?`<img src="${p.image}" alt="صورة الخطة الورقية" style="max-width:100%;border-radius:14px;margin-top:12px">`:""}</article><div class="form-actions no-print"><button class="btn primary" id="print-plan">🖨️ طباعة</button></div>`,root=>{root.querySelector("#print-plan").onclick=printModal;});
}

function renderReleases() {
  el("main-content").innerHTML=`${renderHeader("تفريغ المعلمين", "يوم واحد أو عدة أيام، صباحي أو مسائي أو اليوم كاملاً")}
    <div class="toolbar"><button class="btn secondary" data-go="schedule">→ الجدول الأسبوعي</button><button id="add-teacher" class="btn secondary">＋ إضافة معلم</button><button id="add-release" class="btn primary">＋ إعداد تفريغ</button></div>
    ${state.releases.length?`<div class="list">${state.releases.map(r=>{const t=byId(state.teachers,r.teacherId);return`<article class="list-item"><div><strong>${escapeHTML(t?.name||"معلم محذوف")}</strong><small>${r.days.map(i=>DAYS[i]).join("، ")} • ${escapeHTML(r.shift)}</small><div class="chip-row"><span class="pill warning">${r.days.length} يوم تفريغ</span></div></div><button class="btn small danger" data-delete-release="${r.id}">حذف</button></article>`}).join("")}</div>`:emptyState("🧑‍🏫","لا توجد أيام تفريغ","أضف المعلمين ثم حدد أيام التفريغ.")}
    <h2 class="section-title">المعلمون</h2>${state.teachers.length?`<div class="list">${state.teachers.map(t=>{const summary=teacherScheduleSummary(t.id);return `<div class="list-item"><div><strong>${escapeHTML(t.name)}</strong><small>${summary.count} حصة في الجدول • مراقبة: ${(t.monitorDays||[]).map(i=>DAYS[i]).join("، ")||"لا يوجد"}</small></div><div class="form-actions"><button class="btn small secondary" data-edit-teacher="${t.id}">تعديل الاسم</button><button class="btn small danger" data-delete-teacher="${t.id}">حذف</button></div></div>`;}).join("")}</div>`:'<p class="hint">لم تتم إضافة معلمين بعد.</p>'}`;
  el("add-teacher").onclick=()=>openTeacherForm();
  el("add-release").onclick=openReleaseForm;
  document.querySelectorAll("[data-delete-release]").forEach(b=>b.onclick=()=>{const r=byId(state.releases,b.dataset.deleteRelease);state.releases=state.releases.filter(x=>x.id!==r.id);logOperation("حذف تفريغ معلم",byId(state.teachers,r.teacherId)?.name||"");renderReleases();});
  document.querySelectorAll("[data-edit-teacher]").forEach(b=>b.onclick=()=>openTeacherForm(byId(state.teachers,b.dataset.editTeacher)));
  document.querySelectorAll("[data-delete-teacher]").forEach(b=>b.onclick=()=>deleteTeacher(b.dataset.deleteTeacher));
}

function openTeacherForm(teacher=null) {
  const t=teacher||{id:"",name:"",monitorDays:[]};
  openModal(teacher?"تعديل اسم المعلم":"إضافة معلم",`<form id="teacher-form"><div class="field"><label>اسم المعلم *</label><input name="name" required value="${escapeHTML(t.name)}" placeholder="اكتب اسم المعلم"></div><div class="notice">تُحدَّد المادة وعدد الحصص عند تعبئة الجدول المدرسي، ويُحسب مجموع حصص المعلم تلقائياً.</div><p class="hint">تُحدد أيام المراقبة من صفحة «جدول المراقبين» ويخفف التوزيع حصص المعلم فيها قدر الإمكان.</p><button class="btn primary" type="submit">حفظ الاسم</button></form>`,root=>{root.querySelector("#teacher-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),name=String(fd.get("name")||"").trim();if(!name){toast("اكتب اسم المعلم");return;}const next={id:t.id||uid("teacher"),name,monitorDays:t.monitorDays||[]};if(teacher){state.teachers[state.teachers.findIndex(x=>x.id===t.id)]=next;Object.values(state.schedule).filter(x=>x.teacherId===t.id).forEach(x=>x.teacher=next.name);}else state.teachers.push(next);logOperation(teacher?"تعديل اسم معلم":"إضافة معلم",next.name);closeModal();navigate(currentRoute,routeContext);};});
}

function deleteTeacher(id) {
  const teacher=byId(state.teachers,id); if(!teacher)return;
  const used=Object.values(state.schedule).filter(x=>x.teacherId===id).length;
  if(!confirm(`حذف ${teacher.name}؟${used?` سيتم إخلاء اسمه من ${used} حصة.`:""}`))return;
  state.teachers=state.teachers.filter(x=>x.id!==id); state.releases=state.releases.filter(x=>x.teacherId!==id);
  Object.values(state.schedule).filter(x=>x.teacherId===id).forEach(x=>{x.teacherId="";x.teacher="";});
  logOperation("حذف معلم",teacher.name);navigate(currentRoute,routeContext);
}

function openReleaseForm() {
  if(!state.teachers.length){toast("أضف معلماً أولاً");openTeacherForm();return;}
  openModal("إعداد تفريغ معلم",`<form id="release-form"><div class="field"><label>المعلم</label><select name="teacherId">${state.teachers.map(t=>`<option value="${t.id}">${escapeHTML(t.name)}</option>`).join("")}</select></div><div class="field"><label>الأيام</label><div class="chip-row">${DAYS.map((d,i)=>`<label class="chip"><input type="checkbox" name="days" value="${i}"> ${d}</label>`).join("")}</div></div><div class="field"><label>نوع التفريغ</label><select name="shift"><option>اليوم كاملاً</option><option>صباحي فقط</option><option>مسائي فقط</option></select></div><button class="btn primary" type="submit">حفظ التفريغ</button></form>`,root=>{root.querySelector("#release-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),days=fd.getAll("days").map(Number);if(!days.length){toast("اختر يوماً واحداً على الأقل");return;}const r={id:uid("release"),teacherId:String(fd.get("teacherId")),days,shift:String(fd.get("shift"))};state.releases.push(r);logOperation("إضافة تفريغ معلم",`${byId(state.teachers,r.teacherId)?.name}: ${days.map(i=>DAYS[i]).join("، ")}`);closeModal();renderReleases();};});
}

function renderCalendar() {
  const events=(state.calendar||[]).slice().sort((a,b)=>String(a.date||"").localeCompare(String(b.date||"")));
  const enabledTypes=Array.isArray(state.settings.calendarEventTypes)?state.settings.calendarEventTypes:["امتحان","عطلة","موعد شخصي"];
  const typeOptions=[
    {value:"امتحان",label:"امتحان"},
    {value:"عطلة",label:"عطلة مدرسية"},
    {value:"موعد شخصي",label:"موعد شخصي"}
  ].filter(item=>enabledTypes.includes(item.value));
  const options=typeOptions.map(item=>`<option value="${item.value}">${item.label}</option>`).join("");
  const eventLabel=type=>type==="عطلة"?"عطلة مدرسية":type;
  const scheduleForDate=date=>{
    const dayIndex=new Date(date+"T12:00:00").getDay();
    if(dayIndex>=DAYS.length||(state.calendar||[]).some(item=>item.date===date&&item.type==="عطلة"))return [];
    const shift=schoolShiftForDay(dayIndex),rows=[];
    for(let period=1;period<=Number(state.settings.periodsPerDay);period++){
      const lessons=visibleClasses().map(cls=>({cls,item:scheduleItemForDate(shift+"|"+cls.id+"|"+dayIndex+"|"+period+"|slot",date)})).filter(row=>row.item);
      if(lessons.length)rows.push({period,lessons});
    }
    return rows;
  };
  const monthValue=/^\d{4}-\d{2}$/.test(routeContext.calendarMonth||"")?routeContext.calendarMonth:todayISO().slice(0,7);
  const [year,month]=monthValue.split("-").map(Number);
  const firstDay=new Date(year,month-1,1,12),daysInMonth=new Date(year,month,0,12).getDate(),offset=firstDay.getDay();
  const monthTitle=new Intl.DateTimeFormat("ar-IQ-u-ca-gregory-nu-latn",{month:"long",year:"numeric"}).format(firstDay);
  const weekdays=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  const hijriDay=date=>new Intl.DateTimeFormat("ar-IQ-u-ca-islamic-umalqura-nu-latn",{day:"numeric"}).format(date);
  const cells=Array.from({length:Math.ceil((offset+daysInMonth)/7)*7},(_,index)=>{
    const day=index-offset+1;
    if(day<1||day>daysInMonth)return '<div class="calendar-day calendar-day-empty" aria-hidden="true"></div>';
    const date=new Date(year,month-1,day,12),iso=`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    const dayEvents=events.filter(item=>item.date===iso),lessonCount=scheduleForDate(iso).reduce((total,row)=>total+row.lessons.length,0);
    const isToday=iso===todayISO();
    return `<button type="button" class="calendar-day ${isToday?"is-today":""}" data-calendar-day="${iso}" aria-label="${escapeHTML(formatCalendarDate(iso,"gregory"))} • ${dayEvents.length} أحداث">
      <span class="calendar-day-top"><strong>${day}</strong><small>${escapeHTML(hijriDay(date))} هـ</small></span>
      ${lessonCount?`<small class="calendar-lesson-count">حصص ${lessonCount}</small>`:""}
      <span class="calendar-day-events">${dayEvents.slice(0,3).map(item=>`<span class="calendar-event-dot ${item.type==="امتحان"?"event-exam":item.type==="عطلة"?"event-holiday":"event-personal"}" data-calendar-event="${item.id}">${escapeHTML(item.title)}</span>`).join("")}${dayEvents.length>3?'<small class="calendar-more">+'+(dayEvents.length-3)+' أخرى</small>':""}</span>
    </button>`;
  }).join("");
  el("main-content").innerHTML=`${renderHeader("التقويم المدرسي","عرض شهري تفاعلي للامتحانات والعطل المدرسية والمواعيد الشخصية")}
    <div class="toolbar"><button class="btn secondary" data-go="scheduleSettings">→ إعدادات الجدول</button></div>
    <div class="notice"><strong>إعدادات التقويم:</strong> التبديل بين الميلادي والهجري (أم القرى) • الأرقام الغربية 123 • التنبيهات متوقفة.</div>
    <section class="card calendar-month-card">
      <div class="calendar-month-toolbar"><button type="button" class="btn secondary" data-calendar-shift="-1" aria-label="الشهر السابق">‹ السابق</button><div class="calendar-month-heading"><h2>${escapeHTML(monthTitle)}</h2><button type="button" class="btn small secondary" data-calendar-today>هذا الشهر</button></div><button type="button" class="btn secondary" data-calendar-shift="1" aria-label="الشهر التالي">التالي ›</button></div>
      <div class="calendar-weekdays">${weekdays.map(day=>`<span>${day}</span>`).join("")}</div>
      <div class="calendar-month-grid">${cells}</div>
      <div class="calendar-legend"><span><i class="event-exam"></i> امتحان</span><span><i class="event-holiday"></i> عطلة</span><span><i class="event-personal"></i> موعد شخصي</span></div>
    </section>
    <form id="calendar-form" class="card"><h2 class="section-title">إضافة حدث</h2><div class="grid two"><div class="field"><label>التاريخ</label><input name="date" type="date" value="${todayISO()}" required></div><div class="field"><label>النوع</label><select name="type" required>${options}</select></div></div><div class="field"><label>العنوان</label><input name="title" required placeholder="مثال: امتحان الرياضيات"></div><div class="field"><label>التفاصيل</label><textarea name="details" placeholder="الوقت أو الصف أو تعليمات إضافية"></textarea></div><button class="btn primary">إضافة إلى التقويم</button></form>
    <h2 class="section-title">أحداث هذا الشهر</h2>${events.filter(x=>String(x.date||"").startsWith(monthValue)).length?`<div class="list">${events.filter(x=>String(x.date||"").startsWith(monthValue)).map(x=>`<article class="list-item"><div><strong>${escapeHTML(x.title)}</strong><small>${escapeHTML(formatCalendarDate(x.date,"gregory"))} • ${escapeHTML(eventLabel(x.type))}</small><div class="hint">${escapeHTML(x.details||"")}</div></div><div class="form-actions"><button class="btn small secondary" data-calendar-message="${x.id}">تبليغ</button><button class="btn small danger" data-delete-calendar="${x.id}">حذف</button></div></article>`).join("")}</div>`:emptyState("📅","لا توجد أحداث في هذا الشهر","اضغط على يوم في التقويم لاختيار تاريخه، أو أضف حدثاً جديداً.")}`;
  document.querySelectorAll("[data-calendar-shift]").forEach(button=>button.onclick=()=>{
    const next=new Date(year,month-1+Number(button.dataset.calendarShift),1,12);
    navigate("calendar",{calendarMonth:`${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,"0")}`});
  });
  el("main-content").querySelector("[data-calendar-today]")?.addEventListener("click",()=>navigate("calendar",{calendarMonth:todayISO().slice(0,7)}));
  document.querySelectorAll("[data-calendar-day]").forEach(button=>button.onclick=()=>{
    const date=button.dataset.calendarDay,field=el("calendar-form")?.querySelector('[name="date"]');
    if(field){field.value=date;el("calendar-form").scrollIntoView({behavior:"smooth",block:"center"});}
  });
  document.querySelectorAll("[data-calendar-event]").forEach(button=>button.onclick=event=>{
    event.stopPropagation();
    const item=byId(state.calendar,button.dataset.calendarEvent);if(!item)return;
    openModal(item.title,`<div class="notice">${escapeHTML(eventLabel(item.type))} • ${escapeHTML(formatCalendarDate(item.date,"gregory"))}</div><p>${escapeHTML(item.details||"لا توجد تفاصيل إضافية.")}</p><div class="form-actions"><button class="btn secondary" id="calendar-event-message">إنشاء تبليغ</button><button class="btn danger" id="calendar-event-delete">حذف الحدث</button></div>`,root=>{
      root.querySelector("#calendar-event-message")?.addEventListener("click",()=>{closeModal();navigate("announcements",{prefill:{template:item.type==="عطلة"?"يوم عطلة":item.type==="امتحان"?"موعد امتحان":"إعلان عام",date:item.date,subject:item.title,details:item.details}});});
      root.querySelector("#calendar-event-delete")?.addEventListener("click",()=>{if(!confirm(`حذف ${item.title}؟`))return;if(!commitAuditedMutation(()=>{state.calendar=state.calendar.filter(x=>x.id!==item.id);return true;},"حذف موعد من التقويم",item.title)){toast("تعذر حفظ حذف الموعد؛ بقي كما هو");return;}closeModal();syncNativeBellSchedule();renderCalendar();});
    });
  });
  el("calendar-form").onsubmit=e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget),item={id:uid("event"),date:String(fd.get("date")),type:String(fd.get("type")),title:String(fd.get("title")).trim(),details:String(fd.get("details")||""),createdAt:new Date().toISOString()};
    if(!enabledTypes.includes(item.type)){toast("نوع الحدث غير مفعّل في إعدادات التقويم");return;}
    if(!commitAuditedMutation(()=>{state.calendar.push(item);return true;},"إضافة موعد للتقويم",`${item.date}: ${item.title}`)){toast("تعذر حفظ الموعد؛ لم تتم إضافته");return;}
    syncNativeBellSchedule();navigate("calendar",{calendarMonth:item.date.slice(0,7)});
  };
  document.querySelectorAll("[data-delete-calendar]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.deleteCalendar,item=byId(state.calendar,id);if(!item||!confirm(`حذف ${item.title}؟`))return;
    if(!commitAuditedMutation(()=>{const current=byId(state.calendar,id);if(!current)return false;state.calendar=state.calendar.filter(x=>x.id!==id);return true;},"حذف موعد من التقويم",item.title)){toast("تعذر حفظ حذف الموعد؛ بقي كما هو");return;}
    syncNativeBellSchedule();renderCalendar();
  });
  document.querySelectorAll("[data-calendar-message]").forEach(b=>b.onclick=()=>{
    const item=byId(state.calendar,b.dataset.calendarMessage);
    navigate("announcements",{prefill:{template:item.type==="عطلة"?"يوم عطلة":item.type==="امتحان"?"موعد امتحان":"إعلان عام",date:item.date,subject:item.title,details:item.details}});
  });
}
function dateDayIndex(date){const day=new Date(`${date}T12:00:00`).getDay();return day>=0&&day<5?day:-1;}

function teacherUnavailable(teacherId,date,period,dayIndex) {
  if((state.teacherAbsences||[]).some(x=>x.teacherId===teacherId&&x.date===date))return true;
  if(state.releases.some(r=>r.teacherId===teacherId&&r.days.includes(dayIndex)))return true;
  return Object.entries(state.schedule).some(([k,v])=>{const p=k.split("|");return v.teacherId===teacherId&&Number(p[2])===dayIndex&&Number(p[3])===period;});
}

function substituteCandidates(absence,scheduleKey) {
  const parts=scheduleKey.split("|"),day=Number(parts[2]),period=Number(parts[3]);
  return state.teachers.filter(t=>t.id!==absence.teacherId&&!teacherUnavailable(t.id,absence.date,period,day)).map(t=>{const dayLoad=Object.entries(state.schedule).filter(([k,v])=>v.teacherId===t.id&&Number(k.split("|")[2])===day).length;const monitoring=(state.monitorSchedule?.[day]||[]).includes(t.id);return{...t,rank:dayLoad+(monitoring?5:0)};}).sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name,"ar"));
}

function renderSubstitutions() {
  const absences=(state.teacherAbsences||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));
  const selectedId=routeContext.absenceId||absences[0]?.id||"",selected=byId(absences,selectedId);
  let affected=[];if(selected){const day=dateDayIndex(selected.date);affected=Object.entries(state.schedule).filter(([k,v])=>v.teacherId===selected.teacherId&&Number(k.split("|")[2])===day).map(([key,value])=>({key,value,parts:key.split("|")})).sort((a,b)=>Number(a.parts[3])-Number(b.parts[3]));}
  el("main-content").innerHTML=`${renderHeader("غياب المعلمين والبدائل","إنشاء جدول طوارئ لليوم دون تغيير الجدول الأسبوعي")}
    <div class="toolbar"><button class="btn secondary" data-go="scheduleSettings">→ إعدادات الجدول</button></div>
    <form id="teacher-absence-form" class="card"><div class="grid two"><div class="field"><label>المعلم الغائب</label><select name="teacherId">${state.teachers.map(t=>`<option value="${t.id}">${escapeHTML(t.name)}</option>`).join("")}</select></div><div class="field"><label>التاريخ</label><input name="date" type="date" value="${todayISO()}" required></div></div><div class="field"><label>السبب (اختياري)</label><input name="reason"></div><button class="btn primary" ${state.teachers.length?"":"disabled"}>تسجيل الغياب واقتراح البدائل</button></form>
    <h2 class="section-title">حالات الغياب</h2>${absences.length?`<div class="tabs">${absences.map(x=>`<button class="tab ${x.id===selectedId?"active":""}" data-absence-tab="${x.id}">${escapeHTML(byId(state.teachers,x.teacherId)?.name||"معلم محذوف")} • ${escapeHTML(x.date)}</button>`).join("")}</div>`:emptyState("🔄","لا يوجد غياب مسجل","سجل غياب المعلم لإنشاء جدول البدائل.")}
    ${selected?`<section class="card"><h2>${escapeHTML(byId(state.teachers,selected.teacherId)?.name||"")} — ${fmtDate(selected.date)}</h2>${dateDayIndex(selected.date)<0?'<div class="notice warning">التاريخ ليس من الأحد إلى الخميس.</div>':!affected.length?'<div class="notice">لا توجد حصص لهذا المعلم في اليوم المحدد.</div>':`<div class="table-wrap"><table><thead><tr><th>الحصة</th><th>الصف</th><th>المادة</th><th>المعلم البديل</th></tr></thead><tbody>${affected.map(item=>{const current=state.substitutions.find(x=>x.date===selected.date&&x.scheduleKey===item.key),candidates=substituteCandidates(selected,item.key);return`<tr><td>${ordinal(Number(item.parts[3]))}</td><td>${escapeHTML(classLabel(byId(state.classes,item.parts[1])))}</td><td>${escapeHTML(item.value.subject)}</td><td><select class="table-select substitute-select" data-schedule-key="${item.key}"><option value="">لم يُحدد</option>${candidates.map((t,i)=>`<option value="${t.id}" ${(current?.substituteTeacherId===t.id)?"selected":""}>${escapeHTML(t.name)}${i===0?" — مقترح":""}</option>`).join("")}</select></td></tr>`;}).join("")}</tbody></table></div><button id="save-substitutions" class="btn success" style="margin-top:12px">حفظ جدول البدائل</button>`}<div class="form-actions"><button id="print-substitutions" class="btn secondary">🖨️ طباعة</button><button id="delete-absence" class="btn danger">حذف حالة الغياب</button></div></section>`:""}`;
  el("teacher-absence-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),item={id:uid("absence"),teacherId:String(fd.get("teacherId")),date:String(fd.get("date")),reason:String(fd.get("reason")||""),createdAt:new Date().toISOString()};if(state.teacherAbsences.some(x=>x.teacherId===item.teacherId&&x.date===item.date)){toast("غياب هذا المعلم مسجل في التاريخ نفسه");return;}state.teacherAbsences.push(item);logOperation("تسجيل غياب معلم",`${byId(state.teachers,item.teacherId)?.name} • ${item.date}`);navigate("substitutions",{absenceId:item.id});};
  document.querySelectorAll("[data-absence-tab]").forEach(b=>b.onclick=()=>navigate("substitutions",{absenceId:b.dataset.absenceTab}));
  el("save-substitutions")?.addEventListener("click",()=>{state.substitutions=state.substitutions.filter(x=>!(x.date===selected.date&&affected.some(a=>a.key===x.scheduleKey)));document.querySelectorAll(".substitute-select").forEach(select=>{if(!select.value)return;state.substitutions.push({id:uid("sub"),date:selected.date,absenceId:selected.id,scheduleKey:select.dataset.scheduleKey,substituteTeacherId:select.value,createdAt:new Date().toISOString()});});logOperation("حفظ جدول البدائل",`${selected.date} • ${byId(state.teachers,selected.teacherId)?.name}`);toast("تم حفظ جدول البدائل دون تغيير الجدول الأصلي");renderSubstitutions();});
  el("delete-absence")?.addEventListener("click",()=>{if(!confirm("حذف حالة الغياب وجدول بدائلها؟"))return;state.teacherAbsences=state.teacherAbsences.filter(x=>x.id!==selected.id);state.substitutions=state.substitutions.filter(x=>x.absenceId!==selected.id);logOperation("حذف غياب معلم",`${selected.date}`);navigate("substitutions");});el("print-substitutions")?.addEventListener("click",()=>window.print());
}

function renderMore() {
  const items=[["📚","سجل الدرجات","gradebook"],["📝","الخطة الدراسية","plans"],["🗓️","الجدول المدرسي","timetable"],["🖨️","التقارير والنسخ الاحتياطي","reports"],["🧾","سجل العمليات","operations"]];
  el("main-content").innerHTML=`${renderHeader("المزيد", "أقسام إدارة المدرسة والتقارير")}
    <div class="list">${items.map(([e,t,g])=>`<button class="feature-card" data-go="${g}"><span class="emoji">${e}</span><span><strong>${t}</strong><small>فتح القسم</small></span><span>‹</span></button>`).join("")}</div>`;
}

function nextAcademicYearLabel(current) {
  const years=String(current||"").match(/\d{4}/g);if(years?.length>=2)return `${Number(years[0])+1}–${Number(years[1])+1}`;const year=new Date().getFullYear();return `${year+1}–${year+2}`;
}

function renderSchoolYear() {
  const archives=state.schoolArchives||[],next=nextAcademicYearLabel(state.settings.academicYear);
  const counts=visibleClasses().map(cls=>[cls.grade,state.students.filter(student=>student.classId===cls.id).length]);
  el("main-content").innerHTML=`${renderHeader("إدارة السنة الدراسية","أرشفة النتائج وترحيل التلاميذ دون إعادة إدخال معلوماتهم")}
    <section class="card"><h2>${escapeHTML(state.settings.academicYear)}</h2><div class="chip-row">${counts.map(([g,n])=>`<span class="chip">${g}: ${n} تلميذ</span>`).join("")}</div><div class="notice warning" style="margin-top:14px">سيُنشئ التطبيق أرشيفاً كاملاً قبل الترحيل. ينتقل تلاميذ الأول إلى الخامس للصف التالي، ويبقى الراسب في صفه، وينتقل السادس إلى الأرشيف.</div><form id="roll-year-form"><div class="field" style="margin-top:12px"><label>السنة الدراسية الجديدة</label><input name="nextYear" value="${escapeHTML(next)}" required></div><label class="check-line"><input name="keepSchedule" type="checkbox"> الاحتفاظ بالجدول الأسبوعي الحالي للسنة الجديدة</label><button class="btn warning">أرشفة السنة وترحيل التلاميذ</button></form></section>
    <h2 class="section-title">أرشيف السنوات السابقة</h2>${archives.length?`<div class="list">${archives.map(a=>`<article class="list-item"><div><strong>${escapeHTML(a.academicYear)}</strong><small>${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(a.createdAt))}</small><div class="hint">${a.data.students.length} تلميذ • ${a.data.grades.length} سجل درجات</div></div><button class="btn small secondary" data-view-archive="${a.id}">عرض</button></article>`).join("")}</div>`:emptyState("🗄️","لا يوجد أرشيف","يظهر هنا أرشيف كل سنة بعد الترحيل.")}`;
  el("roll-year-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget);rollAcademicYear(String(fd.get("nextYear")).trim(),fd.get("keepSchedule")==="on");};
  document.querySelectorAll("[data-view-archive]").forEach(b=>b.onclick=()=>openArchive(byId(state.schoolArchives,b.dataset.viewArchive)));
}

function rollAcademicYear(nextYear,keepSchedule) {
  if(!confirm(`إنهاء ${state.settings.academicYear} وبدء ${nextYear}؟ سيتم إنشاء أرشيف ونسخة أمان داخلية أولاً.`))return false;
  const previousState=state;
  if(!safetySnapshot(`قبل ترحيل ${state.settings.academicYear}`)){toast("تعذر إنشاء نسخة الأمان؛ أُلغي ترحيل السنة ولم تتغير البيانات");return false;}
  try {
    const next=structuredClone(previousState);
    const archiveData={students:structuredClone(next.students),attendance:structuredClone(next.attendance),grades:structuredClone(next.grades),behavior:structuredClone(next.behavior),homework:structuredClone(next.homework),plans:structuredClone(next.plans),dailySessions:structuredClone(next.dailySessions),calendar:structuredClone(next.calendar),announcements:structuredClone(next.announcements),schedule:structuredClone(next.schedule)};
    next.schoolArchives.unshift({id:uid("archive"),academicYear:next.settings.academicYear,createdAt:new Date().toISOString(),data:archiveData});next.schoolArchives=next.schoolArchives.slice(0,12);
    const promoted=[];for(const student of next.students){const cls=byId(next.classes,student.classId),index=GRADES.indexOf(cls?.grade);if(index<0||index===5)continue;if(!student.repeated){const nextClass=next.classes.find(c=>c.grade===GRADES[index+1]);promoted.push({...student,classId:nextClass?.id||student.classId,repeated:false,previousGrade:cls.grade,previousYear:next.settings.academicYear,updatedAt:new Date().toISOString()});}else promoted.push({...student,repeated:false,previousGrade:cls.grade,previousYear:next.settings.academicYear,updatedAt:new Date().toISOString()});}
    next.students=promoted;next.attendance={};next.grades=[];next.behavior=[];next.parentContacts=[];next.homework={};next.plans=[];next.dailySessions={};next.announcements=[];next.calendar=[];next.teacherAbsences=[];next.substitutions=[];if(!keepSchedule){next.schedule={};next.scheduleHistory=[];}
    next.settings.academicYear=nextYear;
    next.operations=Array.isArray(next.operations)?next.operations:[];
    next.operations.unshift({id:uid("op"),at:new Date().toISOString(),action:"ترحيل السنة الدراسية",details:`بدء ${nextYear} • ${promoted.length} تلميذاً نشطاً`});next.operations=next.operations.slice(0,1500);
    next.notifications=Array.isArray(next.notifications)?next.notifications:[];
    next.notifications.unshift({id:uid("nt"),at:new Date().toISOString(),title:"بدأت سنة دراسية جديدة",message:`تم أرشفة السنة السابقة وترحيل ${promoted.length} تلميذاً.`,kind:"info",read:false});next.notifications=next.notifications.slice(0,300);
    state=next;
    if(!persist()){state=previousState;toast("فشل حفظ ترحيل السنة؛ أُعيدت البيانات السابقة ولم يُعتمد الترحيل");return false;}
    // localStorage persistence is the commit point. Post-commit UI/native refresh
    // failures must not roll memory back after the new academic year is durable.
    try { syncNativeBellSchedule(); } catch(error) { console.warn("Academic year saved, but native bell refresh failed.",error); }
    try { renderSchoolYear(); } catch(error) { console.warn("Academic year saved, but school-year view refresh failed.",error); }
    return true;
  } catch(error) {
    state=previousState;console.error("Academic year rollover failed",error);toast("تعذر ترحيل السنة؛ أُعيدت الحالة السابقة");return false;
  }
}

function openArchive(archive) {
  if(!archive)return;const counts=GRADES.map(g=>{const cls=state.classes.find(c=>c.grade===g);return[g,archive.data.students.filter(s=>s.classId===cls?.id).length];});
  openModal(`أرشيف ${archive.academicYear}`,`<article class="archive-report"><div class="print-header" style="display:block"><h2>${escapeHTML(state.settings.schoolName)}</h2><p>${escapeHTML(archive.academicYear)}</p></div><div class="dashboard-grid">${counts.map(([g,n])=>`<div class="card stat-card"><span class="label">الصف ${g}</span><span class="value">${n}</span><span class="hint">تلميذ</span></div>`).join("")}</div><div class="table-wrap" style="margin-top:14px"><table><thead><tr><th>#</th><th>اسم التلميذ</th><th>الصف</th><th>عدد التقييمات</th></tr></thead><tbody>${archive.data.students.slice().sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar")).map((s,i)=>`<tr><td>${i+1}</td><td>${escapeHTML(s.fullName)}</td><td>${escapeHTML(classLabel(byId(state.classes,s.classId)))}</td><td>${archive.data.grades.filter(g=>g.studentId===s.id).length}</td></tr>`).join("")}</tbody></table></div></article><div class="form-actions no-print"><button id="print-archive" class="btn primary">🖨️ طباعة</button></div>`,root=>root.querySelector("#print-archive").onclick=printModal);
}

function getAutomaticSnapshotNextLabel(frequency,lastAuto,now=Date.now()) {
  if(frequency==="معطل")return "النسخ التلقائي معطل";
  if(!lastAuto)return "بانتظار أول نسخة تلقائية";
  const interval=frequency==="يومي"?86400000:7*86400000;
  const nextAt=lastAuto+interval;
  if(nextAt<=now)return "مستحقة الآن؛ ستُنشأ عند فتح التطبيق أو عودته للواجهة";
  return new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(nextAt));
}

function updateBackupFrequency(frequency) {
  if(!["أسبوعي","يومي","معطل"].includes(frequency))return false;
  const previousFrequency=state.settings.backupFrequency||"أسبوعي";
  state.settings.backupFrequency=frequency;
  if(!logOperation("تغيير تكرار النسخ الداخلية",frequency)){
    state.settings.backupFrequency=previousFrequency;
    return false;
  }
  return true;
}

function renderDataSafety() {
  const snapshotIndex=readSafetySnapshotIndex();
  const snapshots=snapshotIndex.snapshots;
  const frequency=state.settings.backupFrequency||"أسبوعي";
  const lastAuto=Date.parse(state.settings.lastAutoSnapshotAt||"")||0;
  const nextAutoLabel=getAutomaticSnapshotNextLabel(frequency,lastAuto);
  const latestSnapshot=snapshots[0];
  const latestSnapshotLabel=latestSnapshot?.at?new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(latestSnapshot.at)):"لا توجد نقاط استعادة بعد";
  el("main-content").innerHTML=`${renderHeader("حماية البيانات وسلة المحذوفات","نسخ احتياطي موثوق واستعادة آمنة للبيانات")}
    <section class="card safety-panel"><div class="safety-panel-heading"><div><h2>نسخ الأمان الداخلية</h2><p class="hint">نسخ محلية محفوظة على هذا الجهاز قبل العمليات المهمة.</p></div><span class="safety-count">${snapshots.length} / ٥</span></div>${snapshotIndex.unreadable?`<p class="hint safety-note" role="alert">تعذر قراءة فهرس نقاط الاستعادة. لم يُستبدل الملف حفاظاً على البيانات؛ صدّر نسخة احتياطية من بيانات التطبيق قبل أي محاولة إصلاح.</p>`:""}${snapshotIndex.corruptCount?`<p class="hint safety-note" role="alert">توجد ${snapshotIndex.corruptCount} نقطة تالفة أو غير مكتملة؛ أُخفيت من قائمة الاستعادة، وبقيت النقاط السليمة متاحة.</p>`:""}<button id="manual-snapshot" class="btn primary" ${snapshotIndex.unreadable?"disabled":""}>إنشاء نقطة استعادة الآن</button>${snapshots.length?`<div class="list safety-snapshot-list">${snapshots.map(x=>`<article class="list-item"><div><strong>${escapeHTML(x.reason||"نقطة استعادة")}</strong><small>${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(x.at))}</small></div><button class="btn small secondary" data-restore-snapshot="${escapeHTML(x.id)}">استعادة</button></article>`).join("")}</div>`:""}<p class="hint safety-note">تُحفظ آخر خمس نقاط فقط على الجهاز. النقاط التالفة لا تمنع فتح النقاط السليمة، ولا يُستبدل الفهرس إذا تعذرت قراءته.</p></section>
    <section class="card safety-panel"><div class="safety-panel-heading"><div><h2>سلة المحذوفات</h2><p class="hint">استعد التلميذ مع سجلاته المرتبطة دون إعادة إدخالها.</p></div><span class="safety-count">${state.trash.length}</span></div>${state.trash.length?`<div class="list">${state.trash.map(x=>`<article class="list-item"><div><strong>${escapeHTML(x.student.fullName)}</strong><small>حُذف ${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(x.deletedAt))}</small></div><button class="btn small success" data-restore-student="${x.id}">استعادة</button></article>`).join("")}</div>`:emptyState("🗑️","السلة فارغة","يمكن استعادة التلميذ المحذوف وجميع سجلاته من هنا.")}</section><section class="card safety-panel"><h2>حالة النسخ الاحتياطي</h2>
      <div class="backup-status-grid">
        <div class="backup-status-item"><span class="backup-status-label">آخر نقطة استعادة ناجحة</span><strong class="backup-status-value">${escapeHTML(latestSnapshotLabel)}</strong></div>
        <div class="backup-status-item"><span class="backup-status-label">موعد النسخة التلقائية القادمة</span><strong class="backup-status-value">${escapeHTML(nextAutoLabel)}</strong></div>
        <div class="backup-status-item"><span class="backup-status-label">نقاط الاستعادة المتاحة</span><strong class="backup-status-value">${snapshots.length} من ٥</strong></div>
        <div class="backup-status-item"><span class="backup-status-label">آخر تعثر خلال الجلسة الحالية</span><strong class="backup-status-value">${escapeHTML(automaticSnapshotLastError||"لا توجد محاولة فاشلة مسجلة في هذه الجلسة")}</strong></div>
      </div>
      <p class="hint">حالة التعثر مؤقتة داخل الجلسة؛ إذا تعذر التخزين المحلي بالكامل فقد لا يمكن حفظ سجل الخطأ بعد إغلاق التطبيق.</p>
    </section>
    <section class="card safety-panel"><h2>النسخ الاحتياطي التلقائي إلى Google Drive</h2><p class="hint">تُرفع نسخة مشفّرة بكلمة حماية تختارها، ولا يحصل التطبيق إلا على صلاحية إدارة الملفات التي ينشئها بنفسه.</p><div id="drive-backup-status" class="backup-status-value">لم يتم التحقق من الاتصال بعد.</div><div class="form-actions"><button id="drive-connect" class="btn primary">ربط Google Drive</button><button id="drive-backup-now" class="btn secondary" disabled>إنشاء نسخة الآن</button><button id="drive-refresh" class="btn secondary">تحديث النسخ</button><button id="drive-disconnect" class="btn danger" hidden>فصل Google Drive</button></div><div id="drive-backup-list" class="list"></div><p class="hint">يحاول التطبيق إنشاء نسخة عند نجاح المزامنة السحابية أو عودة الاتصال، إذا حان موعد النسخ وكانت خدمة Drive مرتبطة وكلمة الحماية محفوظة. لا يُعدّ النسخ ناجحاً إلا بعد تأكيد الخادم. سياسة الاحتفاظ الدوري: آخر 7 نسخ يومية و4 أسبوعية و12 شهرية؛ وتُحفظ النسخ التأسيسية واليدوية والقديمة خارج هذه الحدود. احتفظ بكلمة الحماية لاستعادة النسخ على جهاز جديد.</p></section>
    <section class="card safety-panel"><h2>تصدير النسخ الاحتياطية واستعادتها</h2><p class="hint">النسخة المشفّرة تحمي بيانات المدرسة بكلمة مرور، وملف JSON غير مشفّر ويحتوي بيانات التلاميذ؛ لا تشاركه إلا عبر قناة موثوقة.</p><div class="field"><label>تكرار نسخ الأمان المحلية</label><select id="backup-frequency"><option selected>أسبوعي</option><option>يومي</option><option>معطل</option></select></div><div class="form-actions"><button id="export-backup" class="btn primary">تنزيل نسخة مشفّرة</button><button id="export-plain-backup" class="btn secondary">تصدير JSON غير مشفّر</button><label class="btn secondary">استعادة نسخة<input id="import-backup" type="file" accept="application/json" class="hidden"></label><button id="share-email" class="btn secondary">فتح البريد لإرفاق النسخة</button></div><p class="hint">زر البريد يفتح رسالة جديدة ولا يرفق الملف تلقائياً. هذا القسم مخصص للنسخ المحلية وتصديرها واستعادتها؛ المزامنة بين الأجهزة تتم عبر Supabase. ربط Google Drive تفويض منفصل عن تسجيل الدخول بحساب Google، وتظهر حالة الربط ونسخ Drive في لوحة الحماية أعلاه.</p></section>`;
  bindDriveBackupEvents();
  el("drive-connect").onclick=connectGoogleDrive;
  el("drive-backup-now").onclick=()=>createDriveBackupNow(true);
  el("drive-refresh").onclick=refreshDriveBackupPanel;
  el("drive-disconnect").onclick=disconnectGoogleDrive;
  refreshDriveBackupPanel();
  el("manual-snapshot").onclick=()=>{if(!safetySnapshot("نقطة استعادة يدوية")){toast("تعذر إنشاء نقطة الأمان؛ تحقق من مساحة التخزين");return;}logOperation("إنشاء نقطة استعادة داخلية",todayISO());renderDataSafety();};
  el("export-backup").onclick=exportBackup;
  el("export-plain-backup").onclick=exportPlainBackup;
  el("backup-frequency").value=state.settings.backupFrequency||"أسبوعي";
  el("backup-frequency").onchange=e=>{if(!updateBackupFrequency(e.target.value)){e.target.value=state.settings.backupFrequency||"أسبوعي";toast("تعذر حفظ تكرار النسخ؛ أُعيد الإعداد السابق.");return;}renderDataSafety();};
  el("import-backup").onchange=importBackup;
  el("share-email").onclick=()=>{const subject=encodeURIComponent("نسخة احتياطية - "+state.settings.schoolName),body=encodeURIComponent("أرفق ملف النسخة الاحتياطية الذي تم تنزيله من تطبيق مساعد المعلم.");location.href="mailto:?subject="+subject+"&body="+body;};
  document.querySelectorAll("[data-restore-snapshot]").forEach(b=>b.onclick=()=>{const snapshot=snapshots.find(x=>x.id===b.dataset.restoreSnapshot);if(!snapshot||!confirm("استعادة نقطة الأمان؟ ستُحفظ نسخة من البيانات الحالية أولاً، مع إبقاء إعدادات الجهاز وأسرار الحساب الحالي."))return;if(!restoreSafetySnapshot(snapshot))return;navigate("home");});
  document.querySelectorAll("[data-restore-student]").forEach(b=>b.onclick=()=>restoreTrashedStudent(b.dataset.restoreStudent));
}

function restoreSafetySnapshot(snapshot) {
  const previousState=state;
  const restoreAccountId=activeAccountId==null?null:String(activeAccountId);
  const restoreDbKey=activeDbKey;
  const restoreSafetyKey=activeSafetyKey;
  try {
    if(!snapshot||typeof snapshot.id!=="string"||!snapshot.id)throw new Error("invalid-snapshot-reference");
    if(activeDbKey!==restoreDbKey||activeSafetyKey!==restoreSafetyKey||String(activeAccountId??"")!==String(restoreAccountId??""))throw new Error("snapshot-account-context-changed");
    const index=readSafetySnapshotIndex();
    if(index.unreadable)throw new Error("unreadable-snapshot-index");
    const matches=index.snapshots.filter(item=>item.id===snapshot.id);
    if(matches.length!==1)throw new Error(matches.length?"ambiguous-snapshot-id":"snapshot-not-in-active-index");
    const stored=matches[0];
    if(snapshot.data&&stableStateStringify(snapshot.data)!==stableStateStringify(stored.data))throw new Error("snapshot-reference-mismatch");
    if(stored.schemaVersion!==undefined&&stored.schemaVersion!==1)throw new Error("unsupported-snapshot-version");
    if(stored.ownerId!==undefined&&stored.ownerId!==null&&String(stored.ownerId)!==restoreAccountId)throw new Error("foreign-snapshot-owner");
    if(stored.ownerId===null&&restoreAccountId!==null&&!confirm("هذه نقطة استعادة محلية غير مرتبطة بحساب. هل تريد استعادتها إلى الحساب الحالي؟"))return false;
    if(stored.ownerId===undefined&&!confirm("هذه نقطة استعادة قديمة لا تحتوي هوية الحساب. تحقق من مصدرها قبل المتابعة. هل تريد استعادتها؟"))return false;
    if(stored.checksum!==undefined&&stored.checksum!==safetySnapshotChecksum(stored.data))throw new Error("snapshot-checksum-mismatch");
    if(!stored.data||typeof stored.data!=="object"||Array.isArray(stored.data))throw new Error("invalid-snapshot-data");
    const candidate={...stored.data,schoolArchives:stored.data.schoolArchives||state.schoolArchives||[]};
    const validated=validateBackupState(candidate);
    if(!safetySnapshot("نسخة تلقائية قبل استعادة نقطة أمان")){toast("تعذّر حفظ الحالة الحالية؛ أُلغيت الاستعادة لحماية البيانات");return false;}
    const next=mergeRestoredState(validated,previousState);
    next.operations=Array.isArray(next.operations)?next.operations:[];
    next.operations.unshift({id:uid("op"),at:new Date().toISOString(),action:"استعادة نقطة أمان داخلية",details:sanitizeAuditText(String(stored.reason||"نسخة داخلية"))});
    next.operations=next.operations.slice(0,1500);
    if(activeDbKey!==restoreDbKey||activeSafetyKey!==restoreSafetyKey||String(activeAccountId??"")!==String(restoreAccountId??""))throw new Error("snapshot-account-context-changed");
    state=next;
    if(!persist()){state=previousState;toast("فشل حفظ نقطة الأمان المستعادة؛ أُعيدت الحالة السابقة ولم تُعتمد الاستعادة");return false;}
    try { syncNativeBellSchedule(); } catch(error) { console.warn("Safety snapshot restored, but native notification refresh failed.",error); }
    try { toast("تمت استعادة نقطة الأمان وحفظها بنجاح"); } catch(error) { console.warn("Safety snapshot restored, but confirmation display failed.",error); }
    return true;
  } catch(error) {
    state=previousState;
    console.error("Safety snapshot restore failed",error);
    toast("تعذرت الاستعادة: نقطة الأمان تالفة أو غير متوافقة");
    return false;
  }
}

function restoreTrashedStudent(id) {
  const item=byId(state.trash,id);if(!item)return false;
  if(state.students.some(s=>s.id===item.student.id)){toast("التلميذ موجود بالفعل");return false;}
  if(!safetySnapshot("قبل استعادة التلميذ "+item.student.fullName)){toast("تعذر إنشاء نسخة أمان؛ أُلغيت الاستعادة لحماية البيانات");return false;}
  const next=structuredClone(state);next.students.push(structuredClone(item.student));restoreStudentLinkedRecords(next,item);
  next.trash=next.trash.filter(x=>x.id!==id);
  if(!commitStudentState(next,"استعادة تلميذ من السلة")){toast("تعذر حفظ الاستعادة؛ بقيت النسخة في سلة المحذوفات");return false;}
  renderDataSafety();return true;
}


function unifiedPrintTable(headers,rows){
 return '<table class="unified-print-table"><thead><tr>'+headers.map(x=>'<th>'+escapeHTML(x)+'</th>').join('')+'</tr></thead><tbody>'+
 (rows.length?rows.map(row=>'<tr>'+row.map(x=>'<td>'+escapeHTML(x??'—')+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'">لا توجد سجلات</td></tr>')+'</tbody></table>';
}
function unifiedStudentAttendance(student){
 return Object.entries(state.attendance||{}).flatMap(([key,group])=>{const parts=key.split('|');if(parts.length<2||parts[1]!==student.classId)return[];const record=group?.[student.id];return record?[{date:parts[0],status:record.status||'غير مسجل',note:record.note||'',updatedAt:record.updatedAt||''}]:[];}).sort((a,b)=>a.date.localeCompare(b.date));
}
function unifiedStudentHomework(student){
 return Object.entries(state.homework||{}).flatMap(([key,group])=>{const parts=key.split('|');if(parts.length<2||parts[1]!==student.classId)return[];const record=group?.[student.id];return record?[{date:parts[0],subject:parts[2]||'—',notebook:!!record.notebook,workbook:!!record.workbook,activityCompletion:record.activityCompletion||(record.workbook?'full':'none'),activityStatus:record.activityStatus||(record.workbook?'كامل':'لم يكتب'),notebookRequired:!!record.notebookRequired,activityRequired:!!record.activityRequired,status:record.status||'—',note:record.note||'',source:record.source||'',updatedAt:record.updatedAt||''}]:[];}).sort((a,b)=>a.date.localeCompare(b.date));
}
function unifiedStudentIdentityCard(student){
 const cls=byId(state.classes,student.classId),photo=student.photoDataUrl||student.photoUrl;
 const avatar=photo?'<img class="student-id-photo" src="'+escapeHTML(photo)+'" alt="صورة التلميذ">':'<div class="student-id-photo student-id-placeholder">'+escapeHTML(String(student.fullName||"ت").trim().charAt(0)||"ت")+'</div>';
 return '<article class="student-id-card"><header><strong>'+escapeHTML(state.settings.schoolName||"المدرسة")+'</strong><small>بطاقة تعريف التلميذ</small></header><div class="student-id-body">'+avatar+'<div class="student-id-details"><h2>'+escapeHTML(student.fullName||"—")+'</h2><p><b>الصف:</b> '+escapeHTML(classLabel(cls))+'</p><p><b>الشعبة:</b> '+escapeHTML(cls?.section||student.section||"—")+'</p><p><b>التسلسل:</b> '+escapeHTML(student.studentNumber||"—")+'</p><p><b>العام الدراسي:</b> '+escapeHTML(state.settings.academicYear||"—")+'</p></div></div><footer><span>'+escapeHTML(state.settings.teacherName||"")+'</span><span>بطاقة مدرسية</span></footer></article>';
}
function unifiedIndividualPrint(student,options={}){
 const cls=byId(state.classes,student.classId),from=String(options.from||""),to=String(options.to||""),selected=new Set(Array.isArray(options.sections)?options.sections:["profile","attendance","grades","homework","behavior","inspection","interventions"]);
 const inRange=value=>{const date=String(value||"").slice(0,10);return (!from||date>=from)&&(!to||date<=to);};
 const attendance=unifiedStudentAttendance(student).filter(row=>inRange(row.date));
 const homework=unifiedStudentHomework(student).filter(row=>inRange(row.date));
 const grades=(state.grades||[]).filter(row=>row.studentId===student.id&&inRange(row.date)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const behavior=(state.behavior||[]).filter(row=>row.studentId===student.id&&inRange(row.date)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const inspections=Object.entries(state.dailySessions||{}).flatMap(([key,session])=>{const parts=key.split("|"),date=String(session.date||parts[0]||"").slice(0,10),classId=session.classId||parts[1];const record=session.records?.[student.id];return classId===student.classId&&record&&inRange(date)?[{date,subject:session.subject||defaultSubjectForClass(classId),record}]:[];}).sort((a,b)=>a.date.localeCompare(b.date));
 const interventions=(state.interventionFeedback||[]).filter(row=>row.studentId===student.id&&inRange(row.createdAt||row.date)).sort((a,b)=>String(a.createdAt||a.date).localeCompare(String(b.createdAt||b.date)));
 const age=student.birthDate?Math.max(0,Math.floor((Date.now()-new Date(student.birthDate+"T00:00:00").getTime())/31557600000))+" سنة":"—";
 const data=[["الاسم الثلاثي",student.fullName],["الصف والشعبة",classLabel(cls)],["رقم التلميذ",student.studentNumber],["الميلاد",student.birthDate],["العمر",age],["ولي الأمر",student.guardianName],["الهاتف",student.phone],["مهنة الأب",student.fatherJob],["الأب أميّ/غير متعلم",student.fatherIlliterate?"نعم":"لا"],["حالة اليتم",student.orphan],["راسب من العام الماضي",student.repeated?"نعم":"لا"],["الصف السابق",student.previousGrade],["العام السابق",student.previousYear],["يعيش مع والديه",student.livesWithParents],["مع من يعيش",student.livesWith],["ملاحظات",student.notes]];
 const sections=[];
 if(selected.has("profile"))sections.push('<section><h3>البيانات الشخصية</h3><div class="individual-data-grid">'+data.filter(x=>x[1]!==undefined&&x[1]!==null&&String(x[1])!=="").map(x=>'<div><b>'+escapeHTML(x[0])+':</b> '+escapeHTML(x[1])+'</div>').join("")+'</div></section>');
 if(selected.has("attendance"))sections.push('<section><h3>الحضور والغياب ('+attendance.length+')</h3>'+unifiedPrintTable(["التاريخ","الحالة","التفاصيل"],attendance.map(x=>[x.date,x.status,x.note]))+'</section>');
 if(selected.has("grades"))sections.push('<section><h3>الدرجات والتقييمات ('+grades.length+')</h3>'+unifiedPrintTable(["التاريخ","المادة","نوع التقييم","الدرجة","التفاصيل","المصدر"],grades.map(x=>[x.date,x.subject,x.assessment||x.type,displayGrade(x.score)+" / "+(x.maxScore??(x.assessment==="يومي"?9:10)),[x.skill,x.baseScore!==undefined?"الأساس "+displayGrade(x.baseScore):"",x.attendanceScore!==undefined?"الحضور "+displayGrade(x.attendanceScore):"",x.notebookScore!==undefined?"الدفتر "+displayGrade(x.notebookScore):"",x.activityScore!==undefined?"النشاط "+displayGrade(x.activityScore):""].filter(Boolean).join(" • "),x.source||"إدخال الدرجات"]))+'</section>');
 if(selected.has("homework"))sections.push('<section><h3>الواجبات والأنشطة ('+homework.length+')</h3>'+unifiedPrintTable(["التاريخ","المادة","دفتر","نشاط","حالة المتابعة","ملاحظة"],homework.map(x=>[x.date,x.subject,x.notebookRequired?(x.notebook?"منجز":"لم ينجز"):"غير مطلوب",x.activityRequired?x.activityStatus:"غير مطلوب",x.status,x.note]))+'</section>');
 if(selected.has("behavior"))sections.push('<section><h3>السلوك والملاحظات ('+behavior.length+')</h3>'+unifiedPrintTable(["التاريخ","النوع","التصنيف","الشدة","الوصف","الإجراء","متابعة ولي الأمر","النقاط","المعالجة"],behavior.map(x=>[x.date,x.kind,x.category,x.severity,x.description,x.action,x.parentFollowup,x.points??0,x.resolved?"تمت":"مفتوحة"]))+'</section>');
 if(selected.has("inspection"))sections.push('<section><h3>التفقد اليومي ('+inspections.length+')</h3>'+unifiedPrintTable(["التاريخ","المادة","الحضور","الدرجة","المهارة","واجب الدفتر","واجب النشاط","السلوك والملاحظة"],inspections.map(item=>{const record=item.record;return[item.date,item.subject,record.status||"—",record.dailyTotal??record.score??"—",record.skill||"—",record.notebookRequired?(record.notebookCompleted?"كامل":"لم يكتب"):"غير مطلوب",record.activityRequired?(record.activityStatus||({full:"كامل",half:"نصف",none:"لم يكتب"}[record.activityCompletion]||"لم يكتب")):"غير مطلوب",[record.behavior,record.note].filter(Boolean).join(" • ")||"—"];}))+'</section>');
 if(selected.has("interventions"))sections.push('<section><h3>نتائج التدخلات العلاجية ('+interventions.length+')</h3>'+unifiedPrintTable(["التاريخ","النتيجة","عدد المتابعات","ملاحظات"],interventions.map(row=>[String(row.createdAt||row.date||"").slice(0,10),row.succeeded?"نجح التدخل":"يحتاج دعماً أعمق",row.counterAfter??"—",row.notes||"—"]))+'</section>');
 if(!sections.length)return '<article class="unified-individual"><h2 class="individual-name">'+escapeHTML(student.fullName)+'</h2><p>لم يتم اختيار أي قسم لإضافته إلى التقرير.</p></article>';
 const periodLabel=(from||to)?'<p class="individual-period">الفترة: '+escapeHTML(from||"بداية السجلات")+' — '+escapeHTML(to||"حتى آخر سجل")+'</p>':'';
 const photo=student.photoDataUrl||student.photoUrl?'<img class="individual-photo" src="'+escapeHTML(student.photoDataUrl||student.photoUrl)+'" alt="صورة التلميذ">':'';
 return '<article class="unified-individual">'+photo+'<h2 class="individual-name">'+escapeHTML(student.fullName)+'</h2>'+periodLabel+sections.join("")+'</article>';
}
function unifiedGroupPrint(type,cls,subject,month){
 const pupils=state.students.filter(s=>(!cls||s.classId===cls.id)&&isClassVisible(byId(state.classes,s.classId))).sort((a,b)=>a.fullName.localeCompare(b.fullName,'ar'));
 if(type==='students')return unifiedPrintTable(['ت','اسم التلميذ','الصف والشعبة','رقم التلميذ','ولي الأمر ووسائل الاتصال','الميلاد','بيانات الأسرة والملاحظات'],pupils.map((s,i)=>[i+1,s.fullName,classLabel(byId(state.classes,s.classId)),s.studentNumber,['ولي الأمر: '+(s.guardianName||'—'),'هاتف ولي الأمر: '+(s.guardianPhone||s.phone||'—'),'الهاتف البديل: '+(s.phone||s.guardianPhone||'—')].join(' • '),s.birthDate,['مهنة الأب: '+(s.fatherJob||'—'),'الأب أميّ/غير متعلم: '+(s.fatherIlliterate?'نعم':'لا'),'حالة اليتم: '+(s.orphan||'—'),'راسب سابقاً: '+(s.repeated?'نعم':'لا'),'الصف السابق: '+(s.previousGrade||'—'),'العام السابق: '+(s.previousYear||'—'),'يعيش مع والديه: '+(s.livesWithParents??'—'),'مع من يعيش: '+(s.livesWith||'—'),'ملاحظات: '+(s.notes||'—')].join(' • ')]));
 if(type==='attendance')return unifiedPrintTable(['ت','اسم التلميذ','ملخص الحضور','إجمالي السجلات','تفاصيل السجلات (التاريخ، الحالة، الملاحظة)'],pupils.map((s,i)=>{const r=unifiedStudentAttendance(s).filter(x=>!month||x.date.startsWith(month)),n=v=>r.filter(x=>x.status===v).length;return[i+1,s.fullName,['حضور: '+n('حاضر'),'تأخر: '+n('متأخر'),'غياب: '+(n('غائب')+n('غائب بعذر')),'إجازة: '+n('إجازة'),'استئذان: '+n('استئذان')].join(' • '),r.length,r.map(x=>[x.date,x.status,x.note].filter(Boolean).join(' — ')).join(' | ')||'—'];}));
 if(type==='grades'){
  const summaries=pupils.map((s,i)=>{const x=summaryForStudent(s.id,subject,month||todayISO().slice(0,7));return[i+1,s.fullName,displayGrade(x.daily),displayGrade(x.weekly),displayGrade(x.monthly),displayGrade(x.half),displayGrade(x.end),x.monthly==null?'—':gradeLabel(x.monthly)];});
  const records=(state.grades||[]).filter(x=>pupils.some(s=>s.id===x.studentId)&&(!month||String(x.date).startsWith(month))).map(x=>{const student=byId(state.students,x.studentId);return[student?.fullName||'—',x.date,x.subject,x.assessment||x.type,displayGrade(x.score)+' / '+(x.maxScore??(x.assessment==='يومي'?9:10)),x.skill,x.baseScore,x.attendanceScore,x.notebookScore,x.activityScore,x.source,x.note||x.notes||''];});
  return '<section><h3>ملخص الدرجات والتقديرات</h3>'+unifiedPrintTable(['ت','اسم التلميذ','اليومي','الأسبوعي','الشهري','نصف السنة','نهاية السنة','التقدير'],summaries)+'</section><section><h3>سجل التقييمات التفصيلي ('+records.length+')</h3>'+unifiedPrintTable(['اسم التلميذ','التاريخ','المادة','نوع التقييم','الدرجة','تفاصيل احتساب الدرجة','المصدر والملاحظات'],records.map(x=>[x[0],x[1],x[2],x[3],x[4],[x[5]?'المهارة: '+x[5]:'',x[6]!==undefined?'الأساس: '+x[6]:'',x[7]!==undefined?'الحضور: '+x[7]:'',x[8]!==undefined?'الدفتر: '+x[8]:'',x[9]!==undefined?'النشاط: '+x[9]:''].filter(Boolean).join(' • '),[x[10],x[11]].filter(Boolean).join(' • ')]))+'</section>';
 }
 if(type==='behavior')return unifiedPrintTable(['اسم التلميذ','التاريخ','النوع والتصنيف','الشدة والنقاط والمعالجة','الوصف','الإجراء ومتابعة ولي الأمر','ملاحظات'],(state.behavior||[]).filter(x=>pupils.some(s=>s.id===x.studentId)&&(!month||String(x.date).startsWith(month))).map(x=>[byId(state.students,x.studentId)?.fullName,x.date,[x.kind,x.category].filter(Boolean).join(' • '),['الشدة: '+(x.severity||'—'),'النقاط: '+(x.points??0),'حالة المعالجة: '+(x.resolved?'تمت':'مفتوحة')].join(' • '),x.description,[x.action?'الإجراء: '+x.action:'',x.parentFollowup?'متابعة ولي الأمر: '+x.parentFollowup:''].filter(Boolean).join(' • '),x.notes||x.note||'']));
 if(type==='homework')return unifiedPrintTable(['اسم التلميذ','التاريخ','المادة','متابعة الدفتر','متابعة النشاط','حالة المتابعة','الملاحظة والمصدر والتحديث'],pupils.flatMap(s=>unifiedStudentHomework(s).filter(x=>!month||x.date.startsWith(month)).map(x=>[s.fullName,x.date,x.subject,['مطلوب: '+(x.notebookRequired?'نعم':'لا'),'الحالة: '+(x.notebook?'منجز':x.notebookRequired?'لم ينجز':'غير مطلوب')].join(' • '),['مطلوب: '+(x.activityRequired?'نعم':'لا'),'الحالة: '+(x.activityRequired?x.activityStatus:'غير مطلوب')].join(' • '),x.status,[x.note?'الملاحظة: '+x.note:'',x.source?'المصدر: '+x.source:'',x.updatedAt?'آخر تحديث: '+x.updatedAt:''].filter(Boolean).join(' • ')])));
 if(type==='plans')return (state.plans||[]).filter(x=>(!cls||!x.classId||x.classId===cls.id)&&(!x.classId||isClassVisible(byId(state.classes,x.classId)))).map(x=>'<section><h3>'+escapeHTML(x.title||x.lesson||x.topic||'خطة دراسية')+'</h3>'+unifiedPrintTable(['الحقل','التفاصيل'],[['التاريخ',x.date||x.createdAt],['الصف',x.grade],['المادة',x.subject],['نوع الخطة',x.type],['الوحدة',x.unit],['الفصل',x.chapter],['الصفحات',x.pages],['الحالة',x.status],['الأهداف',x.objectives||x.objective||x.goals],['التمهيد',x.intro],['الوسائل التعليمية',x.aids],['الطريقة',x.method],['النشاط',x.activity],['التقويم',x.evaluation],['المرحلة الأولى',x.stage1],['المرحلة الثانية',x.stage2],['أسئلة الكتاب',x.stage3],['المرحلة الرابعة',x.stage4],['المرحلة الخامسة',x.stage5],['الواجب',x.homework],['الأنشطة الرياضية/الحسابية',Array.isArray(x.mathActivities)?x.mathActivities.join('، '):x.mathActivities],['ملاحظات',x.notes],['تاريخ الإنشاء',x.createdAt],['آخر تحديث',x.updatedAt]])+'</section>').join('')||'<section><h3>الخطط الدراسية</h3>'+unifiedPrintTable(['الحقل','التفاصيل'],[])+'</section>';
 if(type==='schedule')return fullSchedulePrintMarkup();
 return '';
}
function getReportPalette(){
 const styles=getComputedStyle(document.documentElement);
 const toHex=value=>{
  const text=String(value||"").trim();
  const hex=text.match(/^#([0-9a-f]{6})$/i);if(hex)return hex[1].toUpperCase();
  const rgb=text.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if(rgb)return rgb.slice(1,4).map(part=>Math.max(0,Math.min(255,Number(part))).toString(16).padStart(2,"0")).join("").toUpperCase();
  return "";
 };
 const read=(name,fallback)=>toHex(styles.getPropertyValue(name))||fallback;
 const palette={primary:read("--primary","123A6D"),accent:read("--accent","D8A31A"),surface:"FFFFFF",surface2:"F2F4F7",text:"172332",onPrimary:read("--on-primary","FFFFFF"),border:read("--border","C9D2DC")};
 if(state.settings.printColorMode==="mono")return {primary:"333333",accent:"777777",surface:"FFFFFF",surface2:"F0F0F0",text:"111111",onPrimary:"FFFFFF",border:"999999"};
 return palette;
}

async function exportUnifiedReport(format,type,content,title){
 try{
  if(!window.MoalemReportExport||!window.MoalemReportFormats)throw new Error("وحدة تصدير الملفات غير جاهزة");
  const parsed=new DOMParser().parseFromString('<!doctype html><html lang="ar" dir="rtl"><body>'+String(content||'')+'</body></html>',"text/html");
  const tables=[...parsed.querySelectorAll("table")];
  const sections=tables.map((table,index)=>{
   const heading=table.closest("section")?.querySelector("h2,h3,h4")?.textContent?.trim()||table.previousElementSibling?.textContent?.trim()||("قسم "+(index+1));
   const rows=[...table.querySelectorAll("tr")].map(row=>[...row.children].map(cell=>(cell.textContent||"").replace(/\s+/g," ").trim()));
   return {title:heading,rows};
  }).filter(section=>section.rows.length);
  if(!sections.length){
   const textContent=(parsed.body.textContent||"").replace(/\s+/g," ").trim();
   sections.push({title:title||"محتوى التقرير",rows:[["المحتوى"],[textContent]]});
  }
  const metadata=[
   ["المدرسة",state.settings.schoolName||"مدرسة القادسية الابتدائية للبنين"],
   ["المعلم",state.settings.teacherName||""],
   ["العام الدراسي",state.settings.academicYear||""],
   ["عنوان التقرير",title||"تقرير مدرسي"],
   ["تاريخ التصدير",todayISO()]
  ];
  const palette=getReportPalette();
  const filenameBase=String(title||"تقرير مدرسي").replace(/[\\\\/:*?"<>|]/g,"-").slice(0,70);
  const filename=filenameBase+"-"+todayISO();
  let blob,extension;
  if(format==="xlsx"){
   const sheets=[{name:"معلومات التقرير",rows:metadata},...sections.slice(0,19).map(section=>({name:section.title,rows:section.rows}))];
   blob=window.MoalemReportFormats.buildXlsx(sheets,{palette});extension="xlsx";
  }else if(format==="docx"){
   blob=window.MoalemReportFormats.buildDocx({
    title:title||"تقرير مدرسي",
    schoolName:metadata[0][1],
    teacherName:metadata[1][1],
    academicYear:metadata[2][1],
    sections,palette
   });extension="docx";
  }else if(format==="png"||format==="jpeg"){
   const selectedFont=ARABIC_FONT_CATALOG.find(font=>font.key===state.settings.appFontFamily)||ARABIC_FONT_CATALOG[0];
   blob=await window.MoalemReportFormats.renderReportImage({
    title:title||"تقرير مدرسي",schoolName:metadata[0][1],teacherName:metadata[1][1],
    academicYear:metadata[2][1],exportedAt:metadata[4][1],sections
   },{mimeType:format==="jpeg"?"image/jpeg":"image/png",fontFamily:selectedFont.family,scale:1.0,palette});
   extension=format==="jpeg"?"jpg":"png";
  }else throw new Error("صيغة التصدير غير مدعومة");
  const saved=await window.MoalemReportExport.saveBlob(blob,filename+"."+extension);
  if(saved){logOperation("تصدير تقرير "+extension.toUpperCase(),title||type);toast("تم حفظ ملف "+extension.toUpperCase());}
  else toast("أُلغي حفظ ملف التقرير");
  return saved;
 }catch(error){
  console.error("Report export failed",error);
  toast(error.message||"تعذر تصدير التقرير");
  return Promise.resolve(false);
 }
}

function openUnifiedPrint(type,classId,studentId,subject,month,term,individualOptions={}){
 const cls=byId(state.classes,classId),student=byId(state.students,studentId),titles:{'student-card':'بطاقة هوية التلميذ',students:'قائمة التلاميذ',attendance:'سجل الحضور والغياب',grades:'سجل الدرجات',behavior:'سجل السلوك',homework:'سجل الواجبات والأنشطة',plans:'الخطط الدراسية',schedule:'الجدول المدرسي',individual:'الملف المدرسي الشامل للتلميذ'};
 if(['individual','student-card'].includes(type)&&!student){toast('اختر التلميذ أولاً');return;}
 state.settings.printTerm=term==='الثاني'?'الثاني':'الأول';
 const title=titles[type]||'تقرير مدرسي',subtitle=['individual','student-card'].includes(type)?(type==='individual'?'الملف المدرسي الشامل — ':'بطاقة تعريف التلميذ — ')+student.fullName:title+(month?' — '+month:''),content=type==='individual'?unifiedIndividualPrint(student,individualOptions):type==='student-card'?unifiedStudentIdentityCard(student):unifiedGroupPrint(type,cls,subject,month);
 const selectedPupils=state.students.filter(s=>(!cls||s.classId===cls.id)&&isClassVisible(byId(state.classes,s.classId))),selectedIds=new Set(selectedPupils.map(s=>s.id)),individualDensity=type==='individual'?(unifiedStudentAttendance(student).length+(state.grades||[]).filter(x=>x.studentId===student.id).length+(state.behavior||[]).filter(x=>x.studentId===student.id).length+unifiedStudentHomework(student).length):0,groupDensity=type==='attendance'?selectedPupils.reduce((n,s)=>n+unifiedStudentAttendance(s).filter(x=>!month||x.date.startsWith(month)).length,0):type==='behavior'?(state.behavior||[]).filter(x=>selectedIds.has(x.studentId)&&(!month||String(x.date).startsWith(month))).length:type==='homework'?selectedPupils.reduce((n,s)=>n+unifiedStudentHomework(s).filter(x=>!month||x.date.startsWith(month)).length,0):type==='grades'?selectedPupils.length:type==='plans'?(state.plans||[]).filter(x=>(!cls||!x.classId||x.classId===cls.id)&&(!x.classId||isClassVisible(byId(state.classes,x.classId)))).length:selectedPupils.length,dense=type==='individual'?individualDensity>10:groupDensity>12,defaultLandscape=['attendance','grades','behavior','homework','schedule'].includes(type);
 const pageMode=['auto','portrait','landscape'].includes(state.settings.printPaperMode)?state.settings.printPaperMode:'auto',landscape=pageMode==='landscape'||(pageMode==='auto'&&defaultLandscape),marginMode=['auto','narrow','normal'].includes(state.settings.printMarginMode)?state.settings.printMarginMode:'auto',printMargin=marginMode==='narrow'?'6mm':marginMode==='normal'?'14mm':dense?'6mm':'14mm',fontSize=Math.min(18,Math.max(10,Number(state.settings.printFontSize)||14)),showPageNumbers=state.settings.printPageNumbers!==false;
 const nativePreview=!!window.Android?.printPage,w=nativePreview?null:window.open('','_blank');if(!nativePreview&&!w){toast('اسمح بفتح نافذة الطباعة');return;}
 const now=new Date(),school=state.settings.schoolName||'مدرسة القادسية الابتدائية',palette=getReportPalette();
 const printFont=ARABIC_FONT_CATALOG.find(font=>font.key===state.settings.appFontFamily)||ARABIC_FONT_CATALOG[0];
 const printFontCss=buildUnifiedPrintFontCss(printFont.key,location.href);
 const prefs=state.settings.printHeaderFields||{},positionNames=['right','center','left','footer'];
 const fieldDefs=[
  ['administration',state.settings.printAdministrationName||'إدارة المدرسة','','right'],
  ['school',school,'','right'],
  ['schoolGender',state.settings.printSchoolGender||'للبنين','','right'],
  ['reportTitle',state.settings.printTitleText||title,'','center'],
  ['reportSubtitle',state.settings.printSubtitleText||subtitle,'','center'],
  ['academicYear',state.settings.academicYear||'','العام الدراسي','center'],
  ['term',term==='الثاني'?'الثاني':'الأول','الدور','center'],
  ['class',cls?classLabel(cls):student?classLabel(byId(state.classes,student.classId)):'جميع الصفوف','الصف','left'],
  ['subject',subject||'—','المادة','left'],
  ['lesson',state.settings.printLesson||'','الدرس','left'],
  ['date',new Intl.DateTimeFormat('ar-IQ',{dateStyle:'full'}).format(now),'التاريخ','left'],
  ['time',new Intl.DateTimeFormat('ar-IQ',{timeStyle:'short'}).format(now),'الوقت','left'],
  ['teacher',state.settings.teacherName||'','معلم المادة','footer'],
  ['printDate',now.toLocaleDateString('ar-IQ'),'تاريخ الطباعة','footer']
 ];
 const renderedFields=fieldDefs.map(item=>{
  const cfg=prefs[item[0]]||{},enabled=cfg.enabled!==false,position=positionNames.includes(cfg.position)?cfg.position:item[3],label=typeof cfg.label==='string'?cfg.label:item[2],value=String(item[1]??'').trim();
  if(!enabled||!value)return null;
  const content=(label?'<b>'+escapeHTML(label)+':</b> ':'')+escapeHTML(value);
  return {key:item[0],position,html:'<div class="print-field print-field-'+item[0]+'">'+content+'</div>'};
 }).filter(Boolean);
 const headerEnabled=state.settings.printHeaderEnabled!==false,footerEnabled=state.settings.printFooterEnabled!==false;
 const makeHeaderColumn=position=>renderedFields.filter(x=>x.position===position).map(x=>x.html).join('');
 const header=headerEnabled?'<header class="unified-print-header"><section class="right">'+makeHeaderColumn('right')+'</section><section class="center">'+makeHeaderColumn('center')+'</section><section class="left">'+makeHeaderColumn('left')+'</section>'+(type==='individual'&&student?'<div class="individual-repeat-name">ملف التلميذ: '+escapeHTML(student.fullName)+'</div>':'')+'</header>':'';
 const footerFields=footerEnabled?renderedFields.filter(x=>x.position==='footer').map(x=>x.html).join(''):'';
 const footer=footerFields?'<footer class="unified-print-footer">'+footerFields+'</footer>':'';
 const pageNumberRule=showPageNumbers?'@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font:9pt Tahoma,Arial}':'';
 // Native table header/footer groups repeat on printed pages; long individual sections remain fragmentable.
 const css='<style>'+printFontCss+'@page{size:A4 '+(landscape?'landscape':'portrait')+';margin:'+printMargin+';'+pageNumberRule+'}*{box-sizing:border-box}body{direction:rtl;margin:0;font:'+fontSize+'pt/1.35 '+JSON.stringify(printFont.family)+',Tahoma,Arial,sans-serif;color:#'+palette.text+';background:#'+palette.surface+';-webkit-print-color-adjust:exact;print-color-adjust:exact}.unified-print-header{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:4mm;align-items:center;border-bottom:2px solid #'+palette.accent+';padding-bottom:3mm;margin-bottom:4mm}.unified-print-header section{display:flex;flex-direction:column;gap:1mm;font-size:10pt}.unified-print-header .center{text-align:center}.print-field-administration,.print-field-school{font-weight:800;color:#'+palette.primary+'}.print-field-reportTitle{font-size:16pt;font-weight:900;text-align:center;color:#'+palette.primary+'}.print-field-reportSubtitle{font-size:14pt;font-weight:800;text-align:center;color:#'+palette.accent+'}.unified-print-header h1{font-size:16pt;margin:0}.unified-print-header h2{font-size:14pt;margin:0}.unified-print-header .left{text-align:left}.unified-print-footer{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2mm;border-top:1px solid #'+palette.accent+';margin:0;padding-top:2mm;font-size:10pt}.unified-print-table{width:100%;border-collapse:collapse;font-size:'+fontSize+'pt}.unified-print-table th,.unified-print-table td{border:1px solid #'+palette.border+';padding:1.5mm;text-align:center;overflow-wrap:anywhere;color:#'+palette.text+'}.unified-print-table th{background:#'+palette.primary+';color:#'+palette.onPrimary+'}.unified-print-table tbody tr:nth-child(even) td{background:#'+palette.surface2+'}.unified-print-table thead{display:table-header-group}.unified-print-table tfoot{display:table-footer-group}.unified-print-table tr{break-inside:avoid;page-break-inside:avoid}.student-id-print-wrap{min-height:245mm;display:grid;place-items:center}.student-id-card{width:90mm;min-height:58mm;border:1px solid #'+palette.border+';border-top:4px solid #'+palette.primary+';border-radius:4mm;padding:4mm;background:#'+palette.surface+';color:#'+palette.text+';box-shadow:0 2mm 5mm #'+palette.border+';display:flex;flex-direction:column;gap:3mm;direction:rtl}.student-id-card>header{display:flex;align-items:center;justify-content:space-between;gap:2mm;border-bottom:1px solid #'+palette.accent+';padding-bottom:2mm}.student-id-card>header strong{font-size:11pt;color:#'+palette.primary+'}.student-id-card>header small{font-size:8pt;color:#'+palette.accent+'}.student-id-body{display:flex;align-items:center;gap:4mm;min-height:31mm}.student-id-photo{width:25mm;height:30mm;object-fit:cover;border:1px solid #'+palette.accent+';border-radius:2mm;flex:0 0 25mm}.student-id-placeholder{display:grid;place-items:center;background:#'+palette.surface2+';color:#'+palette.primary+';font-size:22pt;font-weight:900}.student-id-details{min-width:0;flex:1}.student-id-details h2{font-size:12pt;margin:0 0 2mm;color:#'+palette.primary+'}.student-id-details p{font-size:9pt;margin:1mm 0;overflow-wrap:anywhere}.student-id-card>footer{border-top:1px solid #'+palette.border+';padding-top:2mm;display:flex;justify-content:space-between;gap:2mm;font-size:8pt;color:#'+palette.muted+'}.individual-name{text-align:center;font-size:15pt;margin:0 0 3mm;color:#'+palette.primary+'}.unified-individual section{margin-bottom:2.5mm;break-inside:auto;page-break-inside:auto}.unified-individual h3{font-size:10.5pt;margin:0 0 1mm;border-bottom:1px solid #'+palette.accent+';color:#'+palette.primary+';break-after:avoid;page-break-after:avoid}.individual-data-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1mm 3mm;font-size:'+fontSize+'pt}.individual-data-grid>div{border-bottom:1px dotted #'+palette.border+';padding:.7mm}.unified-individual .unified-print-table{font-size:'+fontSize+'pt}.unified-individual .unified-print-table th,.unified-individual .unified-print-table td{padding:.8mm}@media screen{body{padding:8mm}.unified-print-layout{width:100%;border-collapse:collapse;table-layout:fixed}.unified-print-layout td{padding:0;border:0;vertical-align:top}}@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}.unified-print-layout{width:100%;border-collapse:collapse;table-layout:fixed}.unified-print-layout>thead{display:table-header-group}.unified-print-layout>tbody{display:table-row-group}.unified-print-layout>tfoot{display:table-footer-group}.unified-print-layout>tbody>tr{break-inside:auto;page-break-inside:auto}.unified-print-layout td{padding:0;border:0;vertical-align:top}.unified-individual{padding-bottom:0}.unified-individual section{break-inside:auto;page-break-inside:auto}}</style>';
 const toolbarMarkup='<nav class="print-preview-toolbar no-print" aria-label="أدوات معاينة التقرير"><button class="primary" type="button" id="confirm-print">طباعة / حفظ PDF</button><button class="secondary" type="button" id="export-xlsx">تصدير Excel</button><button class="secondary" type="button" id="export-docx">تصدير Word</button><button class="secondary" type="button" id="export-png">صورة PNG</button><button class="secondary" type="button" id="export-jpeg">صورة JPEG</button><button class="secondary" type="button" id="close-preview">إغلاق المعاينة</button></nav>';
 const reportMarkup=type==='student-card'?'<main class="student-id-print-wrap">'+content+'</main>':'<table class="unified-print-layout"><thead><tr><td>'+header+'</td></tr></thead><tbody><tr><td><main>'+content+'</main></td></tr></tbody><tfoot><tr><td>'+footer+'</td></tr></tfoot></table>';
 const toolbarStyles='<style>@media screen{.print-preview-toolbar{position:sticky;top:0;z-index:10;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:12px;background:#'+palette.primary+';color:#'+palette.onPrimary+';margin:-8mm -8mm 8mm}.print-preview-toolbar button{border:1px solid #'+palette.accent+';border-radius:8px;padding:9px 18px;font:700 14px Tahoma,Arial;cursor:pointer}.print-preview-toolbar .primary{background:#'+palette.accent+';color:#'+palette.text+'}.print-preview-toolbar .secondary{background:transparent;color:#'+palette.onPrimary+'}}@media print{.print-preview-toolbar{display:none!important}}</style>';
 const bindPreviewActions=(root)=>{root.querySelector('#confirm-print').onclick=async()=>{const targetDocument=nativePreview?document:root;await targetDocument.fonts.load(String(fontSize)+'pt '+JSON.stringify(printFont.family));await targetDocument.fonts.ready;if(nativePreview)window.Android.printPage();else w.print();};root.querySelector('#close-preview').onclick=()=>{if(nativePreview){root.remove();document.getElementById('unified-native-print-style')?.remove();}else w.close();};root.querySelector('#export-xlsx').onclick=()=>exportUnifiedReport('xlsx',type,content,title);root.querySelector('#export-docx').onclick=()=>exportUnifiedReport('docx',type,content,title);root.querySelector('#export-png').onclick=()=>exportUnifiedReport('png',type,content,title);root.querySelector('#export-jpeg').onclick=()=>exportUnifiedReport('jpeg',type,content,title);};
 if(nativePreview){
  document.getElementById('unified-native-print-preview')?.remove();
  document.getElementById('unified-native-print-style')?.remove();
  const overlay=document.createElement('div');overlay.id='unified-native-print-preview';
  const scopedCss=css.replace(/body\{/g,'#unified-native-print-preview .report-page{');
  overlay.innerHTML=scopedCss+toolbarStyles+toolbarMarkup+'<div class="report-page">'+reportMarkup+'</div>';
  const nativeStyle=document.createElement('style');nativeStyle.id='unified-native-print-style';
  nativeStyle.textContent='#unified-native-print-preview{position:fixed;inset:0;z-index:99999;overflow:auto;background:#'+palette.surface+';color:#'+palette.text+';padding:8mm;direction:rtl;-webkit-print-color-adjust:exact;print-color-adjust:exact}#unified-native-print-preview .report-page{min-height:100%;background:#'+palette.surface+'}@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{margin:0!important}body>*:not(#unified-native-print-preview){display:none!important}#unified-native-print-preview{position:static;inset:auto;overflow:visible;padding:0;background:#'+palette.surface+'}#unified-native-print-preview .report-page{padding:0;min-height:0}#unified-native-print-preview .print-preview-toolbar{display:none!important}}';
  document.head.appendChild(nativeStyle);document.body.appendChild(overlay);bindPreviewActions(overlay);return;
 }
 w.document.open();w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHTML(title)+'</title>'+css+toolbarStyles+'</head><body>'+toolbarMarkup+reportMarkup+'</body></html>');w.document.close();bindPreviewActions(w.document);
}
function renderUnifiedPrintStudio(){
 const classes=visibleClasses(),defaultClass=routeContext.classId||classes[0]?.id||'',pupils=state.students.filter(s=>(!defaultClass||s.classId===defaultClass)&&isClassVisible(byId(state.classes,s.classId))).sort((a,b)=>a.fullName.localeCompare(b.fullName,'ar'));
 const opts=[['students','قائمة التلاميذ'],['attendance','الحضور والغياب'],['grades','سجل الدرجات'],['behavior','السلوك'],['homework','الواجبات والأنشطة'],['plans','الخطط الدراسية'],['schedule','الجدول المدرسي'],['individual','ملف تلميذ شامل']];
 const printFields=[
  ['administration','الإدارة','right',''],['school','اسم المدرسة','right',''],['schoolGender','وصف المدرسة','right',''],
  ['reportTitle','عنوان التقرير','center',''],['reportSubtitle','العنوان الفرعي','center',''],
  ['academicYear','العام الدراسي','center','العام الدراسي'],['term','الدور','center','الدور'],
  ['class','الصف والشعبة','left','الصف'],['subject','المادة','left','المادة'],['lesson','الدرس','left','الدرس'],
  ['date','التاريخ','left','التاريخ'],['time','الوقت','left','الوقت'],
  ['teacher','معلم المادة','footer','معلم المادة'],['printDate','تاريخ الطباعة','footer','تاريخ الطباعة']
 ];
 const printPositions=[['right','يمين الترويسة'],['center','وسط الترويسة'],['left','يسار الترويسة'],['footer','أسفل الصفحة']];
 const savedPrintFields=state.settings.printHeaderFields||{};
 const printFieldRows=printFields.map(field=>{
  const saved=savedPrintFields[field[0]]||{},enabled=saved.enabled!==false,position=printPositions.some(p=>p[0]===saved.position)?saved.position:field[2],label=typeof saved.label==='string'?saved.label:field[3];
  return '<div class="print-header-setting-row"><label class="print-header-toggle"><input type="checkbox" id="print-show-'+field[0]+'" '+(enabled?'checked':'')+'><span>'+escapeHTML(field[1])+'</span></label><input type="text" id="print-label-'+field[0]+'" value="'+escapeHTML(label)+'" placeholder="عنوان اختياري يظهر قبل القيمة"><select id="print-position-'+field[0]+'">'+printPositions.map(p=>'<option value="'+p[0]+'" '+(position===p[0]?'selected':'')+'>'+p[1]+'</option>').join('')+'</select></div>';
 }).join('');
 el('main-content').innerHTML=renderHeader('مركز الطباعة والتصدير','تقارير مدرسية بإعدادات ترويسة وتذييل وتنسيق ورقي قابل للتخصيص')+
 '<section class="card no-print unified-print-controls"><div class="grid two"><div class="field"><label>نوع التقرير</label><select id="unified-type">'+opts.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join('')+'</select></div><div class="field"><label>الصف</label><select id="unified-class"><option value="">جميع الصفوف</option>'+classes.map(c=>'<option value="'+c.id+'" '+(c.id===defaultClass?'selected':'')+'>'+classLabel(c)+'</option>').join('')+'</select></div><div class="field"><label>المادة</label><select id="unified-subject">'+classSubjectOptions(byId(state.classes,defaultClass)).map(s=>'<option>'+escapeHTML(s)+'</option>').join('')+'</select></div><div class="field"><label>الشهر</label><input id="unified-month" type="month" value="'+todayISO().slice(0,7)+'"></div><div class="field" id="unified-pupil-wrap"><label>التلميذ</label><select id="unified-pupil"><option value="">اختر التلميذ</option>'+pupils.map(s=>'<option value="'+s.id+'">'+escapeHTML(s.fullName)+'</option>').join('')+'</select></div><div class="field"><label>الدور</label><select id="unified-term"><option value="الأول">الدور الأول</option><option value="الثاني">الدور الثاني</option></select></div></div><button id="unified-run" class="btn primary block">معاينة وطباعة</button><p class="hint">الخط الافتراضي 14 نقطة. الهوامش ذكية حسب كثافة البيانات ما لم تختر ضبطاً يدوياً. لا تُحذف سجلات لفرض عدد صفحات محدد.</p></section>'+
 '<section class="card no-print individual-report-options" id="individual-report-options"><h3>خيارات التقرير الفردي</h3><p class="hint">تُطبق هذه الخيارات عند اختيار «ملف تلميذ شامل». اترك التاريخ فارغاً لعرض كامل السجل.</p><div class="grid two"><div class="field"><label for="individual-from">من تاريخ</label><input id="individual-from" type="date"></div><div class="field"><label for="individual-to">إلى تاريخ</label><input id="individual-to" type="date"></div></div><div class="individual-section-options"><label><input type="checkbox" name="individual-section" value="profile" checked> البيانات الشخصية</label><label><input type="checkbox" name="individual-section" value="attendance" checked> الحضور والغياب</label><label><input type="checkbox" name="individual-section" value="grades" checked> الدرجات والتقييمات</label><label><input type="checkbox" name="individual-section" value="homework" checked> الواجبات والأنشطة</label><label><input type="checkbox" name="individual-section" value="behavior" checked> السلوك والملاحظات</label><label><input type="checkbox" name="individual-section" value="inspection" checked> التفقد اليومي</label><label><input type="checkbox" name="individual-section" value="interventions" checked> التدخلات العلاجية</label></div></section><section class="card no-print"><h3>بيانات المدرسة والنصوص القابلة للتعديل</h3><div class="grid two"><div class="field"><label>الإدارة</label><input id="print-admin" value="'+escapeHTML(state.settings.printAdministrationName||'إدارة المدرسة')+'"></div><div class="field"><label>اسم المدرسة</label><input id="print-school" value="'+escapeHTML(state.settings.schoolName||'')+'"></div><div class="field"><label>وصف المدرسة</label><input id="print-gender" value="'+escapeHTML(state.settings.printSchoolGender||'للبنين')+'"></div><div class="field"><label>معلم المادة</label><input id="print-teacher" value="'+escapeHTML(state.settings.teacherName||'')+'"></div><div class="field"><label>العام الدراسي</label><input id="print-year" value="'+escapeHTML(state.settings.academicYear||'')+'"></div><div class="field"><label>عنوان تقرير بديل (اختياري)</label><input id="print-title-text" value="'+escapeHTML(state.settings.printTitleText||'')+'" placeholder="اتركه فارغاً لاستخدام عنوان التقرير تلقائياً"></div><div class="field"><label>عنوان فرعي بديل (اختياري)</label><input id="print-subtitle-text" value="'+escapeHTML(state.settings.printSubtitleText||'')+'" placeholder="اتركه فارغاً لاستخدام العنوان الفرعي تلقائياً"></div><div class="field"><label>اسم الدرس</label><input id="print-lesson" value="'+escapeHTML(state.settings.printLesson||'')+'" placeholder="اختياري"></div></div></section>'+
 '<section class="card no-print print-header-settings"><h3>إظهار وإخفاء عناصر الترويسة والتذييل</h3><p class="hint">ضع علامة الصح لإظهار العنصر، وأزلها لإخفائه. يمكنك تغيير النص التعريفي وموضع كل عنصر، بما في ذلك نقله إلى أسفل الصفحة.</p><div class="print-global-options"><label><input type="checkbox" id="print-header-enabled" '+(state.settings.printHeaderEnabled!==false?'checked':'')+'> إظهار الترويسة العلوية</label><label><input type="checkbox" id="print-footer-enabled" '+(state.settings.printFooterEnabled!==false?'checked':'')+'> إظهار التذييل</label><label><input type="checkbox" id="print-page-numbers" '+(state.settings.printPageNumbers!==false?'checked':'')+'> إظهار أرقام الصفحات</label></div><div class="print-header-setting-head"><span>العنصر</span><span>النص التعريفي</span><span>موضع الظهور</span></div>'+printFieldRows+'</section>'+
 '<section class="card no-print print-layout-settings"><h3>إعدادات الورق والطباعة</h3><div class="grid two"><div class="field"><label>نمط الألوان</label><select id="print-color-mode"><option value="color" '+((state.settings.printColorMode||'color')==='color'?'selected':'')+'>ملون حسب الثيم النشط</option><option value="mono" '+(state.settings.printColorMode==='mono'?'selected':'')+'>أبيض وأسود</option></select><p class="hint">يُطبق الاختيار على معاينة الطباعة وملفات Word وExcel والصور.</p></div><div class="field"><label>اتجاه الورقة</label><select id="print-paper-mode"><option value="auto" '+((state.settings.printPaperMode||'auto')==='auto'?'selected':'')+'>تلقائي حسب التقرير</option><option value="portrait" '+(state.settings.printPaperMode==='portrait'?'selected':'')+'>عمودي A4</option><option value="landscape" '+(state.settings.printPaperMode==='landscape'?'selected':'')+'>أفقي A4</option></select></div><div class="field"><label>الهوامش</label><select id="print-margin-mode"><option value="auto" '+((state.settings.printMarginMode||'auto')==='auto'?'selected':'')+'>تلقائية حسب كثافة البيانات</option><option value="narrow" '+(state.settings.printMarginMode==='narrow'?'selected':'')+'>ضيقة 6 ملم</option><option value="normal" '+(state.settings.printMarginMode==='normal'?'selected':'')+'>عادية 14 ملم</option></select></div><div class="field"><label>حجم خط التقرير (نقطة)</label><input id="print-font-size" type="number" min="10" max="18" step="1" value="'+escapeHTML(String(state.settings.printFontSize||14))+'"></div></div><button id="save-print-header" class="btn primary">حفظ جميع إعدادات الطباعة</button></section>'+
 '<section class="card no-print"><p>الملف الفردي يجمع البيانات الشخصية والحضور والدرجات والواجبات والسلوك والملاحظات المتاحة. لا تُحذف أي معلومة لفرض صفحة واحدة؛ وقد يمتد الملف إلى صفحات إضافية عند كثرة السجلات.</p><p class="hint">الكشوف الجماعية تستهدف صفحة أو صفحتين بحسب عدد التلاميذ وكمية البيانات.</p></section><section class="card no-print"><h3>خدمات السجلات المدرسية</h3><div class="grid two"><button class="btn secondary" data-go="schoolYear">إدارة السنة والأرشيف</button><button class="btn secondary" data-go="dataSafety">سلة المحذوفات والاستعادة</button></div><h3>Telegram</h3><p>الحساب: '+escapeHTML(state.settings.telegramUsername||'غير مربوط')+' • المجموعة: '+escapeHTML(state.settings.telegramGroup||'غير محددة')+'</p><button id="test-telegram" class="btn secondary">اختبار فتح Telegram</button></section>';
 const type=el('unified-type'),cls=el('unified-class'),pupil=el('unified-pupil'),subjectSelect=el('unified-subject'),wrap=el('unified-pupil-wrap');
 const refresh=()=>{pupil.innerHTML='<option value="">اختر التلميذ</option>'+state.students.filter(s=>(!cls.value||s.classId===cls.value)&&isClassVisible(byId(state.classes,s.classId))).sort((a,b)=>a.fullName.localeCompare(b.fullName,'ar')).map(s=>'<option value="'+s.id+'">'+escapeHTML(s.fullName)+'</option>').join('');const current=subjectSelect.value,available=[...new Set((cls.value?classSubjectOptions(byId(state.classes,cls.value)):classes.flatMap(c=>classSubjectOptions(c))).filter(Boolean))];subjectSelect.innerHTML=available.map(v=>'<option>'+escapeHTML(v)+'</option>').join('');subjectSelect.value=available.includes(current)?current:(cls.value?defaultSubjectForClass(cls.value):available[0]||'');};
 cls.onchange=refresh;type.onchange=()=>wrap.hidden=type.value!=='individual';wrap.hidden=type.value!=='individual';
 el('save-print-header').onclick=()=>{
  const previousState=state;state=structuredClone(state);
  state.settings.printAdministrationName=el('print-admin').value.trim();state.settings.schoolName=el('print-school').value.trim();state.settings.printSchoolGender=el('print-gender').value.trim();state.settings.teacherName=el('print-teacher').value.trim();state.settings.academicYear=el('print-year').value.trim();
  state.settings.printTitleText=el('print-title-text').value.trim();state.settings.printSubtitleText=el('print-subtitle-text').value.trim();state.settings.printLesson=el('print-lesson').value.trim();
  state.settings.printHeaderEnabled=el('print-header-enabled').checked;state.settings.printFooterEnabled=el('print-footer-enabled').checked;state.settings.printPageNumbers=el('print-page-numbers').checked;state.settings.printColorMode=el('print-color-mode').value==='mono'?'mono':'color';state.settings.printPaperMode=el('print-paper-mode').value;state.settings.printMarginMode=el('print-margin-mode').value;state.settings.printFontSize=Math.min(18,Math.max(10,Number(el('print-font-size').value)||14));
  state.settings.printHeaderFields={};
  printFields.forEach(field=>{state.settings.printHeaderFields[field[0]]={enabled:el('print-show-'+field[0]).checked,label:el('print-label-'+field[0]).value.trim(),position:el('print-position-'+field[0]).value};});
  if(!persist()){state=previousState;refreshBadge();toast('تعذر حفظ إعدادات الطباعة؛ أُعيدت الإعدادات السابقة.');return;}
  refreshBadge();toast('حُفظت جميع إعدادات الطباعة');
 };
 const individualOptionsPanel=el('individual-report-options');const refreshIndividualOptions=()=>{individualOptionsPanel.classList.toggle('hidden',type.value!=='individual');wrap.classList.toggle('hidden',type.value!=='individual');};type.addEventListener('change',refreshIndividualOptions);refreshIndividualOptions();
 el('unified-run').onclick=()=>{const from=el('individual-from').value,to=el('individual-to').value;if(type.value==='individual'&&from&&to&&from>to){toast('تاريخ البداية يجب أن يسبق تاريخ النهاية');return;}const sections=[...document.querySelectorAll('input[name="individual-section"]:checked')].map(input=>input.value);if(type.value==='individual'&&!sections.length){toast('اختر قسماً واحداً على الأقل للتقرير');return;}openUnifiedPrint(type.value,cls.value,pupil.value,el('unified-subject').value,el('unified-month').value,el('unified-term').value,{from,to,sections});};
 el('test-telegram').onclick=()=>openExternal(state.settings.telegramGroup||'https://t.me/');
}
function renderReports() {
  renderUnifiedPrintStudio();
}

function bytesToBase64(bytes) {
  let binary="";for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary);
}

function base64ToBytes(value) {if(typeof value!=="string"||!value||value.length%4!==0||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value))throw new Error("invalid-base64");const binary=atob(value),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);if(bytesToBase64(bytes)!==value)throw new Error("invalid-base64");return bytes;}

async function backupKey(password,salt) {
  const material=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:210000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}

async function createEncryptedBackupEnvelope(source,password) {
  if(!globalThis.crypto?.subtle)throw new Error("crypto-unavailable");
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const plaintext=new TextEncoder().encode(JSON.stringify(createEncryptedBackupPayload(source)));
  const cipher=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},await backupKey(password,salt),plaintext));
  return JSON.stringify({format:"moalem-encrypted-v1",algorithm:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:210000,salt:bytesToBase64(salt),iv:bytesToBase64(iv),data:bytesToBase64(cipher)});
}

function requestSecret(title,{confirmEntry=false,minLength=1}={}) {
  return new Promise(resolve=>{
    openModal(title,`<form id="secret-form"><div class="field"><label>كلمة الحماية</label><input name="secret" type="password" minlength="${minLength}" required autocomplete="new-password"></div>${confirmEntry?`<div class="field"><label>تأكيد كلمة الحماية</label><input name="confirm" type="password" minlength="${minLength}" required autocomplete="new-password"></div>`:""}<p id="secret-error" class="error-text"></p><button class="btn primary" type="submit">متابعة</button></form>`,root=>{
      let settled=false;const finish=value=>{if(settled)return;settled=true;closeModal();resolve(value);};
      root.querySelector(".modal-close").onclick=()=>finish(null);root.addEventListener("click",e=>{if(e.target===root)finish(null);});
      root.querySelector("#secret-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),secret=String(fd.get("secret")||"");if(secret.length<minLength){root.querySelector("#secret-error").textContent=`اكتب ${minLength} أحرف على الأقل.`;return;}if(confirmEntry&&secret!==String(fd.get("confirm")||"")){root.querySelector("#secret-error").textContent="كلمتا الحماية غير متطابقتين.";return;}finish(secret);};
    });
  });
}

function createPlainBackupPayload(source = state, exportedAt = new Date().toISOString()) {
  // ownerId keeps portable backup files bound to the account that created them.
  if (!source || typeof source !== "object" || Array.isArray(source)) throw new Error("بيانات النسخة غير صالحة");
  const snapshot = structuredClone(source);
  delete snapshot.security;
  if (snapshot.settings && typeof snapshot.settings === "object") {
    for (const key of ["telegramBotToken", "geminiApiKey", "backendPassword", "serviceRoleKey"]) delete snapshot.settings[key];
  }
  return {
    format: "moalem-json-backup",
    schemaVersion: 1,
    appVersion: "2.6.0",
    exportedAt,
    ownerId: (typeof activeAccountId !== "undefined" && activeAccountId) ? String(activeAccountId) : null,
    state: snapshot
  };
}

function saveNativeTextFile(filename, content) {
  if (nativeSaveResolver) {
    toast("توجد عملية حفظ نسخة احتياطية قيد التنفيذ؛ انتظر اكتمالها.");
    return Promise.resolve(false);
  }
  return new Promise(resolve => {
    let settled = false;
    let timedOut = false;
    const finish = success => {
      if (settled) return;
      settled = true;
      if (nativeSaveTimeout !== null) { clearTimeout(nativeSaveTimeout); nativeSaveTimeout = null; }
      if (nativeSaveResolver === finish && !timedOut) nativeSaveResolver = null;
      resolve(!!success);
    };
    nativeSaveResolver = finish;
    nativeSaveTimeout = setTimeout(() => {
      timedOut = true; nativeSaveTimeout = null;
      finish(false); toast("تأخر رد نافذة الحفظ؛ أكمل الحفظ أو ألغِ النافذة قبل بدء عملية أخرى.");
    }, 60000);
    try {
      window.Android.saveTextFile(filename, content);
    } catch (error) {
      finish(false);
      console.error("Native backup save request failed", error);
    }
  });
}

async function exportPlainBackup() {
  try {
    const payload = createPlainBackupPayload(state);
    const content = JSON.stringify(payload, null, 2);
    const filename = `moalem-backup-${todayISO()}.json`;
    if (window.Android?.saveTextFile) {
      const saved = await saveNativeTextFile(filename, content);
      if (!saved) { toast("أُلغي حفظ ملف JSON"); return false; }
    } else {
      const blob = new Blob([content], {type:"application/json;charset=utf-8"});
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
    }
    logOperation("تصدير نسخة JSON عادية", todayISO());
    toast("تم تجهيز نسخة JSON العادية");
    return true;
  } catch (error) {
    console.error("Plain JSON backup failed", error);
    toast("تعذر تصدير نسخة JSON");
    return false;
  }
}

function createEncryptedBackupPayload(source = state, exportedAt = new Date().toISOString()) {
  const plain = createPlainBackupPayload(source, exportedAt);
  return {format:"moalem-encrypted-payload",schemaVersion:1,appVersion:plain.appVersion,exportedAt:plain.exportedAt,ownerId:plain.ownerId,state:plain.state};
}

async function exportBackup(sourceState = state) {
  const exportAccountId=activeAccountId,exportDbKey=activeDbKey;
  const exportState=structuredClone(sourceState);
  const exportContextIsCurrent=()=>activeAccountId===exportAccountId&&activeDbKey===exportDbKey;
  try {
    if(!globalThis.crypto?.subtle){toast("التشفير غير مدعوم في هذا الجهاز");return false;}
    const password=await requestSecret("حماية النسخة الاحتياطية",{confirmEntry:true,minLength:8});if(password===null)return false;
    if(!exportContextIsCurrent())throw new Error("account-changed");
    const content=await createEncryptedBackupEnvelope(exportState,password);
    if(!exportContextIsCurrent())throw new Error("account-changed");
    const filename="moalem-backup-"+todayISO()+".encrypted.json";
    if(window.Android?.saveTextFile){const saved=await saveNativeTextFile(filename,content);if(!saved){toast("أُلغي حفظ النسخة");return false;}}
    else{const blob=new Blob([content],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
    if(!exportContextIsCurrent())throw new Error("account-changed");
    logOperation("تصدير نسخة احتياطية مشفّرة",todayISO());toast("تم تجهيز النسخة الاحتياطية المشفّرة");return true;
  } catch(error) {
    if(error.message==="account-changed"){toast("تغير الحساب أثناء التصدير؛ أُوقفت العملية لحماية بيانات الحسابين.");return false;}
    console.error("Encrypted backup export failed",error);
    toast("تعذر تصدير النسخة المشفّرة؛ لم يُعتمد التصدير.");
    return false;
  }
}

window.__backupSaveResult=success=>{if(nativeSaveResolver){const finish=nativeSaveResolver;nativeSaveResolver=null;finish(!!success);}};
window.__gallerySaveResult=(success,error)=>{if(success)toast("تم حفظ صورة الصفحة في الاستديو داخل مجلد Pictures/Moalem");else toast("تعذر حفظ الصورة في الاستديو"+(error?": "+error:""));};

function validateBackupState(candidate) {
  if(!candidate||typeof candidate!=="object"||Array.isArray(candidate))throw new Error("invalid-state");
  if(!candidate.settings||typeof candidate.settings!=="object"||Array.isArray(candidate.settings)||!Array.isArray(candidate.students))throw new Error("invalid-state");
  for(const [key,defaultValue] of Object.entries(DEFAULT_STATE)) {
    if(!Object.hasOwn(candidate,key))continue;
    if(Array.isArray(defaultValue)&&!Array.isArray(candidate[key]))throw new Error("invalid-collection:"+key);
    if(defaultValue&&typeof defaultValue==="object"&&!Array.isArray(defaultValue)&&(!candidate[key]||typeof candidate[key]!=="object"||Array.isArray(candidate[key])))throw new Error("invalid-object:"+key);
  }
  for(const collectionName of ["students","classes","subjects"]) {
    const rows=candidate[collectionName];if(!Array.isArray(rows))continue;
    if(rows.some(row=>!row||typeof row!=="object"||Array.isArray(row)))throw new Error("invalid-row:"+collectionName);
    const ids=rows.map(row=>row.id).filter(id=>id!==undefined&&id!==null&&String(id).trim()!=="").map(String);
    if(ids.length!==new Set(ids).size)throw new Error("duplicate-id:"+collectionName);
  }
  return structuredClone(candidate);
}

function extractBackupState(parsed) {
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error("invalid-file");
  if(parsed.format==="moalem-json-backup"||parsed.format==="moalem-encrypted-payload") {
    if(parsed.schemaVersion!==1||!parsed.state)throw new Error("unsupported-version");
    return validateBackupState(parsed.state);
  }
  if(parsed.format==="moalem-encrypted-v1")throw new Error("encrypted-envelope-not-opened");
  // Legacy encrypted files stored the validated application state directly.
  return validateBackupState(parsed);
}

function mergeRestoredState(imported,current=state) {
  const next=structuredClone(imported);delete next.security;
  const secretKeys=["telegramBotToken","geminiApiKey","backendPassword","serviceRoleKey"];
  const settings={...DEFAULT_STATE.settings,...next.settings};
  for(const key of secretKeys) {delete settings[key];if(current?.settings&&Object.hasOwn(current.settings,key))settings[key]=current.settings[key];}
  return {...structuredClone(DEFAULT_STATE),...next,settings};
}

function commitImportedBackup(imported,fileName,recoveryMode=false,expectedContext=null) {
  // Recheck ownership at the final synchronous write boundary, not only in the async caller.
  // The initiating account token is checked again immediately before mutating state.
  if(expectedContext && (activeAccountId!==expectedContext.accountId || activeDbKey!==expectedContext.dbKey)) {
    toast("تغير الحساب قبل اعتماد الاستعادة؛ لم تُكتب النسخة الاحتياطية.");
    return false;
  }
  const previousState=state;
  try {
    const next=mergeRestoredState(imported,previousState);
    next.operations=Array.isArray(next.operations)?next.operations:[];
    next.operations.unshift({id:uid("op"),at:new Date().toISOString(),action:"استعادة نسخة احتياطية",details:sanitizeAuditText(String(fileName||"ملف نسخة احتياطية"))});
    next.operations=next.operations.slice(0,1500);
    state=next;
    if(!persist({allowRecovery:recoveryMode})){state=previousState;return false;}
    try { syncNativeBellSchedule(); } catch(error) { console.warn("Backup restored, but native notification refresh failed.",error); }
    return true;
  } catch(error) {
    state=previousState;
    console.error("Imported backup commit failed",error);
    return false;
  }
}

async function importBackup(event) {
  const file=event.target.files?.[0];if(!file)return;
  // Bind this asynchronous restore to the exact account storage context that
  // initiated it. A login, logout, or account switch invalidates the operation.
  const importAccountId=activeAccountId,importDbKey=activeDbKey;
  const importContextIsCurrent=()=>activeAccountId===importAccountId&&activeDbKey===importDbKey;
  try {
    if(file.size>50*1024*1024)throw new Error("file-too-large");
    const parsed=JSON.parse(await file.text());
    if(!importContextIsCurrent())throw new Error("account-changed");
    let imported,backupEnvelope=parsed;
    if(parsed?.format==="moalem-encrypted-v1") {
      if(parsed.algorithm!=="AES-256-GCM"||parsed.kdf!=="PBKDF2-SHA256"||parsed.iterations!==210000)throw new Error("unsupported-encryption");
      if(typeof parsed.salt!=="string"||typeof parsed.iv!=="string"||typeof parsed.data!=="string")throw new Error("invalid-envelope");
      const salt=base64ToBytes(parsed.salt),iv=base64ToBytes(parsed.iv),cipher=base64ToBytes(parsed.data);
      if(salt.length!==16||iv.length!==12||cipher.length<16)throw new Error("invalid-envelope");
      if(!globalThis.crypto?.subtle)throw new Error("crypto-unavailable");
      const password=await requestSecret("فتح النسخة الاحتياطية",{minLength:1});if(password===null)throw new Error("cancelled");
      if(!importContextIsCurrent())throw new Error("account-changed");
      const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv},await backupKey(password,salt),cipher);
      if(!importContextIsCurrent())throw new Error("account-changed");
      backupEnvelope=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(plain));
      imported=extractBackupState(backupEnvelope);
    } else imported=extractBackupState(parsed);
    if(!importContextIsCurrent())throw new Error("account-changed");
    const currentOwnerId=activeAccountId?String(activeAccountId):null;
    if(Object.prototype.hasOwnProperty.call(backupEnvelope,"ownerId")) {
      if(backupEnvelope.ownerId!==null && typeof backupEnvelope.ownerId!=="string")throw new Error("invalid-owner");
      if(backupEnvelope.ownerId!==null && backupEnvelope.ownerId!==currentOwnerId)throw new Error("account-mismatch");
      if(backupEnvelope.ownerId===null && currentOwnerId!==null && !confirm("هذه النسخة أُنشئت دون ربط بحساب. لا يوجد معرّف يثبت مالكها. هل تؤكد أنك تريد استعادتها إلى الحساب الحالي؟")) {
        throw new Error("cancelled");
      }
    } else if(!confirm("هذه نسخة قديمة لا تحتوي على معرّف الحساب الذي صدرت منه. لا يمكن التحقق من مالكها. هل تؤكد أنك اخترت الملف الصحيح وتريد استعادته إلى الحساب الحالي؟")) {
      throw new Error("cancelled");
    }
    const recoveryMode = !!window.__moalemStorageRecoveryRequired && (!window.__moalemStorageRecoveryKey || window.__moalemStorageRecoveryKey === importDbKey);
    const confirmation = recoveryMode
      ? "تعذر قراءة التخزين الحالي. ستبقى البيانات الأصلية التالفة محفوظة دون تعديل، وسيُستبدل محتواها بنسخة الاستعادة التي تم التحقق منها. هل تتابع؟"
      : "تم فحص النسخة. ستُستبدل البيانات الحالية بعد إنشاء نسخة أمان مشفّرة. هل تتابع؟";
    if(!confirm(confirmation))throw new Error("cancelled");
    if(!importContextIsCurrent())throw new Error("account-changed");
    if(!recoveryMode && !await exportBackup(state)){toast("أُلغيت الاستعادة لأن نسخة الأمان لم تُنشأ");return;}
    if(!importContextIsCurrent())throw new Error("account-changed");
    if(!commitImportedBackup(imported,file.name,recoveryMode,{accountId:importAccountId,dbKey:importDbKey}))throw new Error("recovery-write-failed");
    toast("تمت استعادة النسخة بعد التحقق منها");navigate("home");
  } catch(error) {
    const messages={"cancelled":"أُلغيت الاستعادة","account-changed":"تغير الحساب أثناء الاستعادة؛ أُلغيت العملية ولم تُكتب بيانات النسخة في حساب آخر.","account-mismatch":"هذه النسخة تخص حساباً آخر؛ رُفضت الاستعادة لحماية بيانات الحساب الحالي.","invalid-owner":"معرّف مالك النسخة غير صالح.","file-too-large":"حجم ملف النسخة يتجاوز الحد المسموح","unsupported-version":"إصدار النسخة غير مدعوم","unsupported-encryption":"صيغة التشفير غير مدعومة","crypto-unavailable":"التشفير غير مدعوم في هذا الجهاز","recovery-write-failed":"تعذرت كتابة النسخة المستعادة؛ بقيت البيانات الأصلية محفوظة ولم تُعتمد الاستعادة"};
    toast(messages[error.message]||"تعذرت الاستعادة: الملف تالف أو كلمة الحماية غير صحيحة أو بنية البيانات غير صالحة");
  } finally {if(event.target)event.target.value="";}
}

function getDueDriveBackupType(backups,now=Date.now()) {
  const rows=Array.isArray(backups)?backups:[];
  if(!rows.length)return "initial";
  const latestOverall=Math.max(0,...rows.map(row=>Date.parse(row.created_at||"")||0));
  const latestInitial=Math.max(0,...rows.filter(row=>String(row.file_name||"").startsWith("Moalem-Backup-initial-")).map(row=>Date.parse(row.created_at||"")||0));
  const hasPeriodic=rows.some(row=>/^Moalem-Backup-(daily|weekly|monthly)-/.test(String(row.file_name||"")));
  const baseline=latestInitial||(!hasPeriodic?latestOverall:0);
  const latestFor=type=>Math.max(0,...rows.filter(row=>String(row.file_name||"").startsWith("Moalem-Backup-"+type+"-")).map(row=>Date.parse(row.created_at||"")||0))||baseline;
  const dailyDue=now-latestFor("daily")>=24*60*60*1000;
  const weeklyDue=now-latestFor("weekly")>=7*24*60*60*1000;
  const monthlyLast=latestFor("monthly");
  const monthlyDate=new Date(monthlyLast);
  monthlyDate.setMonth(monthlyDate.getMonth()+1);
  const monthlyDue=!monthlyLast||now>=monthlyDate.getTime();
  if(monthlyDue)return "monthly";
  if(weeklyDue)return "weekly";
  if(dailyDue)return "daily";
  return "";
}

let driveBackupBusy = false;
let driveBackupEventsBound = false;
let driveBackupLastAttemptAt = 0;

function driveBackupPasswordSecretName() {
  const accountId=activeAccountId?String(activeAccountId):"";
  if(!accountId)throw new Error("سجّل الدخول إلى حساب التطبيق قبل إعداد كلمة حماية النسخ.");
  return "moalem_drive_backup_password_"+accountId;
}

async function getDriveBackupPassword(promptIfMissing=false) {
  let saved="";
  const secretName=driveBackupPasswordSecretName();
  try { saved=String(window.Android?.readSecret?.(secretName)||""); } catch (_) {}
  if(saved.length>=8)return saved;
  if(!promptIfMissing)return "";
  if(!window.Android||typeof window.Android.saveSecret!=="function") {
    throw new Error("يلزم استخدام نسخة Android لحفظ كلمة حماية النسخ تلقائياً بأمان.");
  }
  const password=await requestSecret("كلمة حماية نسخ Google Drive",{confirmEntry:true,minLength:8});
  if(password===null)return "";
  if(!window.Android.saveSecret(secretName,password)) {
    throw new Error("تعذر حفظ كلمة الحماية داخل Android Keystore.");
  }
  return password;
}

function renderDriveBackupStatus(status,message="") {
  const target=el("drive-backup-status");
  if(!target)return;
  if(message){target.textContent=message;return;}
  if(!status?.connected){target.textContent="Google Drive غير مربوط بهذا الحساب.";return;}
  const latest=status.backups?.[0];
  const latestLabel=latest?.created_at?new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(latest.created_at)):"لا توجد نسخة محفوظة بعد";
  target.textContent="الحالة: متصل • آخر نسخة: "+latestLabel+" • النسخ المحتفظ بها: "+String(status.backups?.length||0);
}

async function refreshDriveBackupPanel() {
  if(!window.MoalemCloud?.getDriveBackupStatus)return;
  renderDriveBackupStatus(null,"جارٍ التحقق من Google Drive...");
  try {
    const status=await window.MoalemCloud.getDriveBackupStatus();
    renderDriveBackupStatus(status);
    const list=el("drive-backup-list");
    if(list)list.innerHTML=(status.backups||[]).map(item=>`<article class="list-item"><div><strong>${escapeHTML(item.file_name||"نسخة Google Drive")}</strong><small>${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(item.created_at))} • ${Math.max(1,Math.ceil(Number(item.size_bytes||0)/1024))} كيلوبايت</small></div><button class="btn small secondary" data-drive-restore="${escapeHTML(item.id)}" ${status.connected?"":"disabled"}>استعادة</button></article>`).join("")||emptyState("☁️","لا توجد نسخ على Drive","ستظهر النسخ المشفّرة هنا بعد إنشاء أول نسخة.");
    list?.querySelectorAll("[data-drive-restore]").forEach(button=>button.addEventListener("click",()=>restoreDriveBackup(button.dataset.driveRestore)));
    const connected=!!status.connected;
    if(el("drive-connect"))el("drive-connect").hidden=connected;
    if(el("drive-disconnect"))el("drive-disconnect").hidden=!connected;
    if(el("drive-backup-now"))el("drive-backup-now").disabled=!connected;
  } catch(error) {
    renderDriveBackupStatus(null,error.message||"تعذر قراءة حالة Google Drive.");
  }
}

async function connectGoogleDrive() {
  if(!window.Android||typeof window.Android.authorizeGoogleDrive!=="function") {
    toast("تفويض Google Drive متاح في تطبيق Android فقط.");
    return false;
  }
  try {
    const session=await window.MoalemCloud.getSession();
    if(!session?.user)throw new Error("سجّل الدخول إلى حساب التطبيق أولاً.");
    window.Android.authorizeGoogleDrive();
    renderDriveBackupStatus(null,"بانتظار موافقتك على صلاحية Google Drive المحدودة...");
    return true;
  } catch(error) {
    toast(error.message||"تعذر بدء ربط Google Drive.");
    return false;
  }
}

async function configureDriveBackupPassword() {
  try {
    const password=await getDriveBackupPassword(true);
    if(!password){toast("لم تُحفظ كلمة حماية النسخ.");return false;}
    toast("حُفظت كلمة حماية النسخ على الجهاز. احتفظ بها لاستعادة النسخ على جهاز آخر.");
    await createDriveBackupNow(false);
    return true;
  } catch(error) {
    toast(error.message||"تعذر إعداد حماية نسخ Google Drive.");
    return false;
  }
}

async function createDriveBackupNow(interactive=true) {
  if(driveBackupBusy)return false;
  driveBackupBusy=true;
  try {
    const status=await window.MoalemCloud.getDriveBackupStatus();
    if(!status.connected)throw new Error("اربط Google Drive أولاً.");
    const password=await getDriveBackupPassword(interactive);
    if(!password){if(interactive)toast("لم تبدأ عملية النسخ.");return false;}
    const backupContext={accountId:activeAccountId,dbKey:activeDbKey};
    const envelope=await createEncryptedBackupEnvelope(state,password);
    if(activeAccountId!==backupContext.accountId||activeDbKey!==backupContext.dbKey)throw new Error("تغير الحساب أثناء تجهيز النسخة؛ أُلغيت العملية.");
    await window.MoalemCloud.uploadDriveBackup(envelope,interactive?"manual":(status.backups?.length?"manual":"initial"));
    driveBackupLastAttemptAt=Date.now();
    await refreshDriveBackupPanel();
    if(interactive)toast("تم رفع نسخة مشفّرة إلى Google Drive.");
    return true;
  } catch(error) {
    if(interactive)toast(error.message||"تعذر إنشاء نسخة Google Drive.");
    else renderDriveBackupStatus(null,error.message||"تعذر تنفيذ النسخ التلقائي.");
    return false;
  } finally {driveBackupBusy=false;}
}

async function maybeAutoDriveBackup() {
  if(driveBackupBusy||navigator.onLine===false||Date.now()-driveBackupLastAttemptAt<60000)return;
  driveBackupBusy=true;
  driveBackupLastAttemptAt=Date.now();
  try {
    const status=await window.MoalemCloud.getDriveBackupStatus();
    if(!status.connected)return;
    const backupType=getDueDriveBackupType(status.backups,Date.now());
    if(!backupType)return;
    const password=await getDriveBackupPassword(false);
    if(!password)return;
    const accountId=activeAccountId,dbKey=activeDbKey;
    const envelope=await createEncryptedBackupEnvelope(state,password);
    if(activeAccountId!==accountId||activeDbKey!==dbKey)return;
    await window.MoalemCloud.uploadDriveBackup(envelope,backupType);
    driveBackupLastAttemptAt=Date.now();
    await refreshDriveBackupPanel();
  } catch(error) {
    renderDriveBackupStatus(null,error.message||"تعذر النسخ التلقائي إلى Google Drive.");
  } finally {driveBackupBusy=false;}
}

async function restoreDriveBackup(backupId) {
  const restoreAccountId=activeAccountId,restoreDbKey=activeDbKey;
  try {
    const result=await window.MoalemCloud.downloadDriveBackup(backupId);
    if(activeAccountId!==restoreAccountId||activeDbKey!==restoreDbKey)throw new Error("تغير الحساب أثناء تنزيل النسخة؛ أُلغيت الاستعادة.");
    const parsed=JSON.parse(String(result.encryptedEnvelope||""));
    if(parsed?.format!=="moalem-encrypted-v1"||parsed.algorithm!=="AES-256-GCM"||parsed.kdf!=="PBKDF2-SHA256"||parsed.iterations!==210000)throw new Error("صيغة النسخة المشفّرة غير مدعومة.");
    const salt=base64ToBytes(parsed.salt),iv=base64ToBytes(parsed.iv),cipher=base64ToBytes(parsed.data);
    if(salt.length!==16||iv.length!==12||cipher.length<16)throw new Error("ملف النسخة غير صالح.");
    let password=await getDriveBackupPassword(false);
    if(!password)password=await requestSecret("كلمة حماية نسخة Google Drive",{minLength:1});
    if(!password)return false;
    const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv},await backupKey(password,salt),cipher);
    if(activeAccountId!==restoreAccountId||activeDbKey!==restoreDbKey)throw new Error("تغير الحساب أثناء فك التشفير؛ أُلغيت الاستعادة.");
    const payload=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(plain));
    const imported=extractBackupState(payload);
    const currentOwnerId=activeAccountId?String(activeAccountId):null;
    if(Object.prototype.hasOwnProperty.call(payload,"ownerId")) {
      if(payload.ownerId!==null&&typeof payload.ownerId!=="string")throw new Error("معرّف مالك النسخة غير صالح.");
      if(payload.ownerId!==null&&payload.ownerId!==currentOwnerId)throw new Error("هذه النسخة تخص حساباً آخر؛ رُفضت الاستعادة.");
      if(payload.ownerId===null&&currentOwnerId!==null&&!confirm("هذه النسخة لا تحتوي على معرّف مالك. هل تؤكد استعادتها إلى الحساب الحالي؟"))return false;
    }
    if(!confirm("تم التحقق من سلامة النسخة وفك تشفيرها. ستُستبدل البيانات الحالية بعد إنشاء نسخة أمان محلية. هل تتابع؟"))return false;
    if(!await exportBackup(state)){toast("أُلغيت الاستعادة لأن نسخة الأمان الحالية لم تُنشأ.");return false;}
    if(activeAccountId!==restoreAccountId||activeDbKey!==restoreDbKey)throw new Error("تغير الحساب قبل اعتماد الاستعادة.");
    if(!commitImportedBackup(imported,result.fileName||"Google Drive",false,{accountId:restoreAccountId,dbKey:restoreDbKey}))throw new Error("تعذرت كتابة النسخة المستعادة؛ بقيت البيانات الحالية دون اعتماد التغيير.");
    // Persist the password only after ownership checks, user confirmation, and durable restore commit.
    if(window.Android?.saveSecret)window.Android.saveSecret(driveBackupPasswordSecretName(),password);
    toast("تمت استعادة النسخة من Google Drive بعد التحقق منها.");
    navigate("home");
    return true;
  } catch(error) {
    toast(error.message||"تعذرت استعادة نسخة Google Drive؛ تحقق من كلمة الحماية وسلامة الملف.");
    return false;
  }
}

async function disconnectGoogleDrive() {
  if(!confirm("سيُفصل التطبيق عن Google Drive. ستبقى ملفات النسخ الموجودة في Drive ولن تُحذف. هل تتابع؟"))return;
  try {
    await window.MoalemCloud.disconnectDriveBackup();
    await refreshDriveBackupPanel();
    toast("تم فصل Google Drive. بقيت النسخ الموجودة في حسابك.");
  } catch(error) {toast(error.message||"تعذر فصل Google Drive.");}
}

function bindDriveBackupEvents() {
  if(driveBackupEventsBound)return;
  driveBackupEventsBound=true;
  window.addEventListener("moalem-drive-status",event=>{
    if(event.detail?.connected)configureDriveBackupPassword();
    else refreshDriveBackupPanel();
  });
  window.addEventListener("moalem-drive-error",event=>toast(event.detail?.message||"تعذر ربط Google Drive."));
  window.addEventListener("moalem-cloud-sync-success",()=>maybeAutoDriveBackup());
  window.addEventListener("online",()=>maybeAutoDriveBackup());
}

function renderAnnouncements() {
  ensurePrimaryClasses();
  const prefill=routeContext.prefill||{};
  const recent=(state.announcements||[]).slice().sort((a,b)=>b.at.localeCompare(a.at)).slice(0,20);
  el("main-content").innerHTML=`${renderHeader("الإشعارات والتبليغات", "إنشاء رسالة ومراجعتها ثم فتح WhatsApp أو Telegram للإرسال")}
    <form id="announcement-form" class="card"><div class="grid two"><div class="field"><label>نوع التبليغ</label><select name="template">${["موعد امتحان","يوم عطلة","استدعاء ولي الأمر","تنبيه غياب","إعلان عام"].map(x=>`<option ${prefill.template===x?"selected":""}>${x}</option>`).join("")}</select></div><div class="field"><label>وسيلة الإرسال</label><select name="channel"><option>WhatsApp</option><option>Telegram</option></select></div><div class="field"><label>المستلمون</label><select id="announcement-scope" name="scope"><option value="all">جميع الصفوف</option><option value="class">صف كامل</option><option value="student">تلميذ محدد</option></select></div><div class="field"><label>الصف</label><select id="announcement-class" name="classId">${visibleClasses().map(c=>`<option value="${c.id}">${classLabel(c)}</option>`).join("")}</select></div></div><div id="announcement-student-field" class="field hidden"><label>التلميذ</label><select id="announcement-student" name="studentId"></select></div><div class="grid two"><div class="field"><label>التاريخ</label><input name="date" type="date" value="${escapeHTML(prefill.date||todayISO())}"></div><div class="field"><label>المادة/العنوان</label><input name="subject" value="${escapeHTML(prefill.subject||"")}" placeholder="مثال: الرياضيات"></div></div><div class="field"><label>التفاصيل</label><textarea name="details" required placeholder="اكتب وقت الامتحان أو سبب العطلة أو سبب الاستدعاء...">${escapeHTML(prefill.details||"")}</textarea></div><div class="field"><label>معاينة الرسالة</label><textarea id="announcement-preview" readonly></textarea></div><div class="form-actions"><button id="preview-announcement" class="btn secondary" type="button">معاينة</button><button class="btn primary" type="submit">فتح وسيلة الإرسال</button></div><p class="hint">لن تُرسل الرسالة خفيةً أو تلقائياً؛ تُفتح في التطبيق المختار لتراجعها وتؤكد الإرسال.</p></form>
    <h2 class="section-title">آخر التبليغات</h2>${recent.length?`<div class="list">${recent.map(a=>`<article class="list-item"><div><strong>${escapeHTML(a.template)}</strong><small>${escapeHTML(a.channel)} • ${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(a.at))}</small><div class="hint">${escapeHTML(a.message)}</div></div></article>`).join("")}</div>`:emptyState("📣","لا توجد تبليغات","ستظهر الرسائل التي فتحتها للإرسال هنا.")}`;
  const form=el("announcement-form"),classSelect=el("announcement-class"),studentSelect=el("announcement-student"),scope=el("announcement-scope");
  const fillStudents=()=>{const pupils=state.students.filter(x=>x.classId===classSelect.value).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));studentSelect.innerHTML=pupils.map(x=>`<option value="${x.id}">${escapeHTML(x.fullName)}</option>`).join("");};
  const preview=()=>{const fd=new FormData(form),student=byId(state.students,String(fd.get("studentId")||"")),cls=byId(state.classes,String(fd.get("classId")||""));el("announcement-preview").value=announcementMessage({template:String(fd.get("template")),date:String(fd.get("date")),subject:String(fd.get("subject")||""),details:String(fd.get("details")||""),student,cls,scope:String(fd.get("scope"))});};
  fillStudents();classSelect.onchange=()=>{fillStudents();preview();};scope.onchange=()=>{el("announcement-student-field").classList.toggle("hidden",scope.value!=="student");preview();};form.oninput=preview;el("preview-announcement").onclick=preview;preview();
  form.onsubmit=e=>{e.preventDefault();preview();const fd=new FormData(form),channel=String(fd.get("channel")),student=byId(state.students,String(fd.get("studentId")||"")),message=el("announcement-preview").value;if(!String(fd.get("details")||"").trim()){toast("اكتب تفاصيل التبليغ");return;}const item={id:uid("announcement"),at:new Date().toISOString(),template:String(fd.get("template")),channel,scope:scope.value,classId:String(fd.get("classId")||""),studentId:String(fd.get("studentId")||""),message};state.announcements.unshift(item);logOperation("فتح تبليغ للإرسال",`${item.template} عبر ${channel}`);if(channel==="WhatsApp"&&scope.value!=="student"){const visibleRecipientClassIds=new Set(visibleClasses().map(cls=>cls.id)),recipients=state.students.filter(s=>scope.value==="all"?visibleRecipientClassIds.has(s.classId):s.classId===item.classId).filter(s=>s.phone);openBulkWhatsApp(recipients,{template:item.template,date:String(fd.get("date")),subject:String(fd.get("subject")||""),details:String(fd.get("details")||"")});return;}if(channel==="WhatsApp"){const phone=String(student?.phone||"").replace(/[^0-9]/g,"").replace(/^0/,"964");openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`);}else openExternal(`https://t.me/share/url?url=&text=${encodeURIComponent(message)}`);notify("تم تجهيز التبليغ","فُتحت وسيلة التواصل لمراجعة الرسالة وإرسالها.");renderAnnouncements();};
}

function openBulkWhatsApp(recipients,data) {
  openModal("إرسال واتساب لأولياء الأمور",`${recipients.length?`<p class="notice">اضغط «فتح» بجانب كل ولي أمر. يؤكد واتساب كل رسالة يدوياً لحماية الحساب.</p><div class="list">${recipients.map((s,i)=>`<article class="list-item"><div><strong>${i+1}. ${escapeHTML(s.fullName)}</strong><small>${escapeHTML(s.guardianName||"")} • ${escapeHTML(s.phone)}</small></div><button class="btn small success" data-bulk-whatsapp="${s.id}">فتح WhatsApp</button></article>`).join("")}</div>`:emptyState("📱","لا توجد أرقام","أضف أرقام أولياء الأمور أولاً.")}<div class="form-actions"><button id="close-bulk" class="btn secondary">إنهاء</button></div>`,root=>{root.querySelectorAll("[data-bulk-whatsapp]").forEach(b=>b.onclick=()=>{const s=byId(state.students,b.dataset.bulkWhatsapp),message=announcementMessage({...data,student:s,scope:"student"}),phone=String(s.phone||"").replace(/[^0-9]/g,"").replace(/^0/,"964");openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`);b.textContent="تم الفتح";b.disabled=true;state.announcements.unshift({id:uid("announcement"),at:new Date().toISOString(),template:data.template,channel:"WhatsApp",scope:"student",classId:s.classId,studentId:s.id,message});logOperation("فتح تبليغ واتساب",s.fullName);});root.querySelector("#close-bulk").onclick=()=>{closeModal();navigate("announcements");};});
}

function announcementMessage({template,date,subject,details,student,cls,scope}) {
  const recipient=scope==="student"&&student?`ولي أمر التلميذ ${student.fullName}`:scope==="class"&&cls?`أولياء أمور تلاميذ ${classLabel(cls)}`:"أولياء الأمور الكرام";
  const titles={"موعد امتحان":"إعلان موعد امتحان","يوم عطلة":"إعلان عطلة","استدعاء ولي الأمر":"استدعاء ولي أمر","تنبيه غياب":"تنبيه غياب","إعلان عام":"إعلان مدرسي"};
  return `السلام عليكم ${recipient}،\n${titles[template]||template}${subject?` – ${subject}`:""}\nالتاريخ: ${date}\n${details}\nمع التقدير، ${state.settings.schoolName}\n${state.settings.teacherName}`;
}

function renderOperations() {
  el("main-content").innerHTML=renderHeader("سجل العمليات","كل إضافة وتعديل وحذف داخل البرنامج")+
    '<div class="toolbar no-print"><input id="operations-search" type="search" placeholder="ابحث في نوع العملية أو تفاصيلها..." aria-label="البحث في سجل العمليات"><select id="operations-filter" aria-label="تصفية سجل العمليات"><option value="">كل العمليات</option><option value="إضافة">إضافة</option><option value="تعديل">تعديل</option><option value="حذف">حذف</option><option value="استعادة">استعادة</option><option value="حضور">حضور</option><option value="درجة">درجات</option><option value="مزامنة">مزامنة</option><option value="نسخة">نسخ احتياطي</option></select><button class="btn secondary" onclick="window.print()">🖨️ طباعة</button><button id="clear-ops" class="btn danger">مسح السجل</button></div><div class="hint no-print" id="operations-count"></div><div class="print-header"><h2>'+escapeHTML(state.settings.schoolName)+'</h2><p>سجل العمليات • '+escapeHTML(state.settings.academicYear)+'</p></div><div id="operations-list"></div>';
  const search=el("operations-search"),filter=el("operations-filter"),list=el("operations-list"),count=el("operations-count");
  const renderRows=()=>{
    const query=String(search.value||"").trim().toLocaleLowerCase("ar"),category=String(filter.value||"");
    const all=Array.isArray(state.operations)?state.operations:[];
    const visible=all.filter(op=>{const haystack=(String(op.action||"")+" "+String(op.details||"")).toLocaleLowerCase("ar");return (!query||haystack.includes(query))&&(!category||String(op.action||"").includes(category));});
    count.textContent="عرض "+visible.length+" من "+all.length+" عملية";
    list.innerHTML=visible.length?'<div class="list">'+visible.map(op=>'<article class="list-item"><div><strong>'+escapeHTML(op.action||"")+"</strong><small>"+new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(op.at))+"</small><div class=\"hint\">"+escapeHTML(sanitizeAuditText(op.details||""))+"</div></div></article>").join("")+"</div>":emptyState("🔎","لا توجد نتائج","جرّب تغيير كلمة البحث أو نوع العملية.");
  };
  search.oninput=renderRows;filter.onchange=renderRows;renderRows();
  el("clear-ops").onclick=()=>{
    if(!confirm("مسح سجل العمليات بالكامل؟"))return;
    const removedCount=state.operations.length;
    if(!commitAuditedMutation(()=>{state.operations=[];return true;},"مسح سجل العمليات","تم مسح "+removedCount+" عملية مع الاحتفاظ بهذا الأثر الرقابي.")){toast("تعذر حفظ عملية المسح؛ بقي السجل السابق كما هو.");return;}
    toast("تم مسح السجل مع الاحتفاظ بأثر عملية المسح");renderOperations();
  };
}
function openSchoolMaterialsManagementSettings() {
  openModal("إدارة المواد والصفوف", `
    <div class="settings-submenu">
      <button type="button" class="settings-submenu-entry" data-school-manage-subjects>
        <strong>إدارة المواد الدراسية</strong>
        <small>إضافة المواد وتعديلها وإيقافها واستعادة المواد المؤرشفة</small><span>‹</span>
      </button>
      <button type="button" class="settings-submenu-entry" data-school-manage-classes>
        <strong>إدارة الصفوف والشعب</strong>
        <small>إضافة الشعب وتعديل أسمائها وإخفاؤها وإظهارها دون حذف سجلات التلاميذ</small><span>‹</span>
      </button>
    </div>`, root => {
      root.querySelector("[data-school-manage-subjects]").onclick = () => {
        closeModal();
        navigate("subjectsManagement");
      };
      root.querySelector("[data-school-manage-classes]").onclick = () => {
        openClassVisibilitySettings();
      };
    });
}

function openAddClassSectionForm() {
  const grades=GRADES;
  openModal("إضافة شعبة", `
    <form id="add-class-section-form">
      <div class="field"><label>الصف</label><select name="grade" required>${grades.map(grade=>`<option value="${escapeHTML(grade)}">${escapeHTML("الصف "+grade)}</option>`).join("")}</select></div>
      <div class="field"><label>اسم الشعبة</label><input name="section" required maxlength="24" placeholder="مثال: أ أو ب"></div>
      <p class="hint">ستُنشأ الشعبة بمعرّف مستقل. لن يُنقل إليها أي تلميذ أو سجل من الشعب الأخرى.</p>
      <div class="form-actions"><button class="btn primary" type="submit">إنشاء الشعبة</button><button class="btn secondary" type="button" id="cancel-add-section">إلغاء</button></div>
    </form>`, root => {
      root.querySelector("#cancel-add-section").onclick=()=>openClassVisibilitySettings();
      root.querySelector("#add-class-section-form").onsubmit=event=>{
        event.preventDefault();
        const fd=new FormData(event.currentTarget),grade=String(fd.get("grade")||""),section=String(fd.get("section")||"").trim();
        if(!grades.includes(grade)||!section){toast("أدخل الصف واسم الشعبة بصورة صحيحة");return;}
        const duplicate=state.classes.some(cls=>cls.grade===grade&&String(cls.section||"").trim().toLocaleLowerCase("ar")===section.toLocaleLowerCase("ar"));
        if(duplicate){toast("هذه الشعبة موجودة في الصف المحدد");return;}
        const template=state.classes.find(cls=>cls.grade===grade);
        const assignments=template?classSubjectAssignments(template).map(row=>({...row,id:uid("subject"),teacherId:"",weeklyCount:0})):activeSubjectsForGrade(GRADES.indexOf(grade)+1).map(subject=>({id:uid("subject"),subjectId:subject.id,subject:subject.name,teacherId:"",weeklyCount:0}));
        const newClass={id:uid("class"),grade,section,shift:template?.shift||"متناوب",hidden:false,primarySubject:template?.primarySubject||defaultSubjectForGrade(grade),subjectAssignments:assignments,subjectQuotas:Object.fromEntries(assignments.filter(row=>Number(row.weeklyCount)>0).map(row=>[row.subject,Number(row.weeklyCount)]))};
        newClass.weeklyTarget=classWeeklyTarget(newClass);
        if(!commitAuditedMutation(()=>{state.classes.push(newClass);return true;},"إضافة شعبة",classLabel(newClass))){toast("تعذر إنشاء الشعبة؛ لم تُحفظ أي تغييرات");return;}
        toast("تم إنشاء الشعبة. أضف التلاميذ إليها بصورة مستقلة.");
        openClassVisibilitySettings();
      };
    });
}

function openRenameClassSectionForm(classId) {
  const cls=byId(state.classes,classId);if(!cls)return;
  openModal("تعديل اسم الصف أو الشعبة", `
    <form id="rename-class-section-form">
      <div class="field"><label>الصف</label><input value="${escapeHTML(cls.grade)}" disabled></div>
      <div class="field"><label>اسم الشعبة</label><input name="section" required maxlength="24" value="${escapeHTML(cls.section||"")}" placeholder="اسم الشعبة"></div>
      <p class="hint">تغيير الاسم لا يغيّر معرّف الصف ولا ينقل التلاميذ أو السجلات.</p>
      <div class="form-actions"><button class="btn primary" type="submit">حفظ الاسم</button><button class="btn secondary" type="button" id="cancel-rename-section">إلغاء</button></div>
    </form>`, root => {
      root.querySelector("#cancel-rename-section").onclick=()=>openClassVisibilitySettings();
      root.querySelector("#rename-class-section-form").onsubmit=event=>{
        event.preventDefault();
        const section=String(new FormData(event.currentTarget).get("section")||"").trim();
        if(!section){toast("اسم الشعبة مطلوب");return;}
        if(state.classes.some(item=>item.id!==classId&&item.grade===cls.grade&&String(item.section||"").trim().toLocaleLowerCase("ar")===section.toLocaleLowerCase("ar"))){toast("اسم الشعبة مستخدم بالفعل في هذا الصف");return;}
        if(!commitAuditedMutation(()=>{const target=byId(state.classes,classId);if(!target)return false;target.section=section;return true;},"تعديل اسم الشعبة",classLabel({...cls,section}))){toast("تعذر حفظ اسم الشعبة");return;}
        toast("تم تعديل الاسم مع المحافظة على جميع السجلات");
        openClassVisibilitySettings();
      };
    });
}

function openClassVisibilitySettings() {
  ensurePrimaryClasses();
  const render = () => {
    const classes = (state.classes || []).slice().sort((a,b) =>
      (GRADES.indexOf(a.grade)-GRADES.indexOf(b.grade)) ||
      String(a.name||"").localeCompare(String(b.name||""),"ar")
    );
    const visibleCount = classes.filter(isClassVisible).length;
    const hiddenCount = classes.length-visibleCount;
    openModal("إدارة الصفوف والشعب", `
      <section class="card">
        <h3>الصفوف والشعب المسجلة</h3>
        <p>يمكنك إنشاء شعبة مستقلة أو تعديل اسمها أو إخفاؤها. الإخفاء لا يحذف التلاميذ أو الدرجات أو الحضور أو أي سجل محفوظ.</p>
        <div class="grid two">
          <div><strong>${visibleCount}</strong><small>ظاهر</small></div>
          <div><strong>${hiddenCount}</strong><small>مخفي</small></div>
        </div>
        <div class="form-actions"><button type="button" class="btn primary" id="add-class-section">＋ إضافة شعبة</button></div>
      </section>
      <div class="list">${classes.map(cls => {
        const visible = isClassVisible(cls);
        const count = (state.students||[]).filter(student=>student.classId===cls.id).length;
        return `<article class="list-item">
          <div><strong>${escapeHTML(classLabel(cls))}</strong><small>${count} تلميذ • ${visible?"ظاهر":"مخفي"}</small></div>
          <div class="form-actions">
            <button type="button" class="btn small secondary" data-rename-class-section="${escapeHTML(cls.id)}">تعديل الاسم</button>
            <button type="button" class="btn small ${visible?"warning":"success"}" data-class-visibility-toggle="${escapeHTML(cls.id)}" data-visible="${visible?"true":"false"}">${visible?"إخفاء":"إظهار"}</button>
          </div>
        </article>`;
      }).join("") || "<p>لا توجد صفوف مسجلة.</p>"}</div>
    `, root => {
      root.querySelector("#add-class-section").onclick=()=>openAddClassSectionForm();
      root.querySelectorAll("[data-rename-class-section]").forEach(button=>button.onclick=()=>openRenameClassSectionForm(button.dataset.renameClassSection));
      root.querySelectorAll("[data-class-visibility-toggle]").forEach(button => {
        button.onclick = () => {
          const classId = button.dataset.classVisibilityToggle;
          const nextVisible = button.dataset.visible !== "true";
          if (!setClassVisibility(classId,nextVisible)) {
            toast("تعذر حفظ حالة الصف؛ لم يتغير الإعداد.");
            return;
          }
          render();
        };
      });
    });
  };
  render();
}

function openSettings() {
  const groups = [
    {title:"الإدارة المدرسية",eyebrow:"إدارة العمل اليومي",items:[
      {number:"01",icon:"book",title:"إدارة المواد والصفوف",description:"المواد الدراسية وإظهار الصفوف المخفية واستعادتها",action:"materials",keywords:"المواد الكتب المصادر الصفوف إخفاء إظهار مخفية"},
      {number:"02",icon:"users",title:"إدارة سجلات التلاميذ",description:"ملفات التلاميذ والصفوف والأرشفة",action:"students",keywords:"التلاميذ الطلاب الملفات الصفوف الشعب"}
    ]},
    {title:"الحساب والحماية",eyebrow:"البيانات والأمان",items:[
      {number:"03",icon:"cloud",title:"الحساب والمزامنة",description:"حساب Google وحالة المزامنة السحابية",action:"account",keywords:"google حساب مزامنة سحابة"},
      {number:"04",icon:"shield",title:"الأمان وقفل التطبيق",description:"قفل البصمة ورمز PIN الاحتياطي",action:"security",keywords:"البصمة pin كلمة المرور قفل"},
      {number:"05",icon:"database",title:"النسخ الاحتياطي والاستعادة",description:"حفظ بيانات المدرسة واسترجاعها",action:"backup",keywords:"نسخة احتياطية استعادة json تصدير استيراد"}
    ]},
    {title:"الخدمات والتخصيص",eyebrow:"التقارير وتجربة الاستخدام",items:[
      {number:"06",icon:"printer",title:"الطباعة والتصدير",description:"التقارير والمستندات وملفات المدرسة",action:"printing",keywords:"طباعة pdf excel word تقارير"},
      {number:"07",icon:"activity",title:"سجل العمليات والتنبيهات",description:"مراجعة النشاط والإشعارات والتبليغات",action:"activity",keywords:"السجل العمليات التنبيهات الإشعارات التبليغات"},
      {number:"08",icon:"palette",title:"المظهر والثيمات والخطوط",description:"الألوان والوضع الداكن والخطوط",action:"appearance",keywords:"الثيمات الألوان الخطوط داكن فاتح"},
      {number:"09",icon:"info",title:"حول التطبيق",description:"بيانات المدرسة ومعلومات التطبيق والتواصل",action:"about",keywords:"حول معلومات المدرسة المعلم التواصل whatsapp telegram"}
    ]}
  ];
  const icons = {
    book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8M8 11h8"/>',
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    cloud:'<path d="M20 16.2A4.8 4.8 0 0 0 18 7h-1.1A7 7 0 0 0 3 9a5 5 0 0 0 1 9.9h15"/>',
    shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11"/><path d="m9 12 2 2 4-4"/>',
    database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    printer:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6zM18 12h.01"/>',
    activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    palette:'<path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.9 1.9 0 0 1 1.4-3.2H18a3 3 0 0 0 3-3c0-4.7-4-8.5-9-8.5Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="8" r="1"/>',
    info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
  const markup = groups.map((group,index)=>`
    <section class="settings-group" data-settings-group>
      <header class="settings-group-heading"><span class="settings-group-index">0${index+1}</span><div><h3>${group.title}</h3><p>${group.eyebrow}</p></div><span class="settings-group-line"></span></header>
      <div class="settings-group-items">${group.items.map(item=>`
        <button type="button" class="settings-entry" data-settings-action="${item.action}" data-settings-search="${escapeHTML(item.title+" "+item.description+" "+item.keywords)}">
          <span class="settings-entry-number">${item.number}</span>
          <span class="settings-entry-icon">${icon(item.icon)}</span>
          <span class="settings-entry-copy"><strong>${item.title}</strong><small>${item.description}</small></span>
          <span class="settings-entry-arrow" aria-hidden="true">‹</span>
        </button>`).join("")}</div>
    </section>`).join("");
  openModal("مركز التحكم", `
    <div class="settings-hub" dir="rtl">
      <section class="settings-hero">
        <div class="settings-hero-copy"><span class="settings-hero-kicker">مدرسة القادسية الابتدائية للبنين</span><h2>إدارة التطبيق</h2><p>كل أدواتك المدرسية في مكان واحد</p></div>
        <div class="settings-hero-emblem" aria-hidden="true"><span>م</span><i></i></div>
        <div class="settings-hero-rule"></div>
      </section>
      <label class="settings-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></svg><input id="settings-search-input" type="search" placeholder="ابحث عن إعداد أو وظيفة..." autocomplete="off"><kbd>بحث</kbd></label>
      <div class="settings-groups">${markup}</div>
      <p class="settings-hub-credit">إعداد وتصميم الأستاذ أكرم حاتم الغزالي</p>
    </div>`, root => {
      root.querySelector(".modal-card")?.classList.add("settings-modal-card");
      root.querySelectorAll("[data-settings-action]").forEach(button=>button.addEventListener("click",()=>{
        const action=button.dataset.settingsAction;
        closeModal();
        if(action==="materials")openSchoolMaterialsManagementSettings();
        else if(action==="students")navigate("studentRecordsManagement");
        else if(action==="account")openSyncSettings();
        else if(action==="security")openAppLockSettings();
        else if(action==="backup")navigate("dataSafety");
        else if(action==="printing")navigate("reports");
        else if(action==="activity")openActivitySettings();
        else if(action==="appearance")openThemeSettings();
        else if(action==="about")openAboutSettings();
      }));
      const search=root.querySelector("#settings-search-input");
      search?.addEventListener("input",()=>{
        const query=search.value.trim().toLocaleLowerCase("ar");
        root.querySelectorAll("[data-settings-group]").forEach(group=>{
          let visible=0;
          group.querySelectorAll("[data-settings-action]").forEach(button=>{
            const match=!query||button.dataset.settingsSearch.toLocaleLowerCase("ar").includes(query);
            button.hidden=!match;
            if(match)visible++;
          });
          group.hidden=visible===0;
        });
      });
    });
}

function openActivitySettings() {
  openModal("سجل العمليات والتنبيهات", `
    <div class="settings-submenu">
      <button type="button" class="settings-submenu-entry" data-activity-go="operations"><strong>سجل العمليات</strong><small>مراجعة الإضافات والتعديلات والحذف</small><span>‹</span></button>
      <button type="button" class="settings-submenu-entry" data-activity-go="announcements"><strong>التبليغات المدرسية</strong><small>إعلانات الامتحانات والعطل واستدعاء أولياء الأمور</small><span>‹</span></button>
      <button type="button" class="settings-submenu-entry" data-activity-alerts><strong>تنبيهات التطبيق</strong><small>عرض التنبيهات وحالة قراءتها</small><span>‹</span></button>
    </div>`,root=>{
      root.querySelectorAll("[data-activity-go]").forEach(button=>button.onclick=()=>{const route=button.dataset.activityGo;closeModal();navigate(route);});
      root.querySelector("[data-activity-alerts]").onclick=()=>{closeModal();openAlerts();};
    });
}

function openAboutSettings() {
  openModal("حول التطبيق", `
    <section class="settings-about">
      <div class="settings-about-mark">م</div>
      <h3>مساعد المعلم</h3>
      <p>منظومة تنظيم ومتابعة العمل المدرسي</p>
      <div class="settings-about-details"><span>المدرسة</span><strong>${escapeHTML(state.settings.schoolName)}</strong><span>المعلم</span><strong>${escapeHTML(state.settings.teacherName)}</strong><span>السنة الدراسية</span><strong>${escapeHTML(state.settings.academicYear)}</strong></div>
      <div class="settings-submenu">
        <button type="button" class="settings-submenu-entry" data-about-school><strong>معلومات المدرسة والدوام</strong><small>بيانات المدرسة والتنبيهات وأوقات الحصص</small><span>‹</span></button>
        <button type="button" class="settings-submenu-entry" data-about-social><strong>إعدادات التواصل الاجتماعي</strong><small>WhatsApp وTelegram وبيانات المجموعات</small><span>‹</span></button>
      </div>
      <small class="settings-about-credit">إعداد وتصميم الأستاذ أكرم حاتم الغزالي</small>
    </section>`,root=>{
      root.querySelector("[data-about-school]").onclick=()=>{closeModal();openSchoolInfoSettings();};
      root.querySelector("[data-about-social]").onclick=()=>{closeModal();openSocialSettings();};
    });
}


function appLockNativeAvailable() {
  const bridge = window.Android;
  return !!(bridge &&
    ["isAppLockEnabled","hasAppLockPin","setAppLockEnabled","saveAppLockPin","verifyAppLockPin","getAppLockPinLockoutSeconds"]
      .every(method => typeof bridge[method] === "function"));
}
function openAppLockSettings() {
  if (!appLockNativeAvailable()) { toast("قفل التطبيق متاح في نسخة Android فقط."); return; }
  const enabled = !!window.Android.isAppLockEnabled();
  const hasPin = !!window.Android.hasAppLockPin();
  openModal("قفل التطبيق بالبصمة ورمز PIN", '<section class="app-lock-panel"><div class="app-lock-summary"><span class="app-lock-icon" aria-hidden="true">🛡️</span><div><strong>حماية بيانات المدرسة</strong><small>' + (enabled ? "القفل مفعّل على هذا الجهاز" : "القفل غير مفعّل حالياً") + '</small></div><span class="app-lock-state ' + (enabled ? "is-enabled" : "is-disabled") + '">' + (enabled ? "مفعّل" : "متوقف") + '</span></div><p class="app-lock-description">تُستخدم البصمة للتحقق عند فتح التطبيق أو العودة إليه، ويبقى رمز PIN المكوّن من ٦ أرقام وسيلة بديلة عند تعذر التحقق الحيوي أو إلغائه.</p><div class="app-lock-methods"><div><span>١</span><strong>البصمة</strong><small>التحقق الحيوي من الجهاز</small></div><div><span>٢</span><strong>رمز PIN</strong><small>بديل احتياطي مشفّر</small></div></div>' + (hasPin ? '<div class="field"><label>رمز PIN الحالي للتأكيد</label><input id="app-lock-current-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" placeholder="••••••"></div>' : '') + '<div class="field"><label>رمز PIN جديد (٦ أرقام)</label><input id="app-lock-pin" type="password" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="new-password" placeholder="••••••"></div><div class="field"><label>تأكيد رمز PIN</label><input id="app-lock-pin-confirm" type="password" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="new-password" placeholder="••••••"></div><p class="hint">' + (hasPin ? "أدخل الرمز الحالي عند تغيير الرمز أو تعطيل القفل. اترك حقلي الرمز الجديد فارغين للإبقاء على الرمز الحالي." : "يجب إنشاء رمز PIN أولاً لتفعيل القفل.") + '</p><label class="check-line"><input id="app-lock-enabled" type="checkbox" ' + (enabled ? "checked" : "") + '> تفعيل قفل التطبيق عند العودة إليه</label><p id="app-lock-settings-error" class="hint" role="alert"></p><button id="app-lock-save" class="btn primary">حفظ إعدادات القفل</button></section>', root => {
    root.querySelector("#app-lock-save").onclick = () => {
      const pin = root.querySelector("#app-lock-pin").value;
      const confirmPin = root.querySelector("#app-lock-pin-confirm").value;
      const wantEnabled = root.querySelector("#app-lock-enabled").checked;
      const error = root.querySelector("#app-lock-settings-error");
      const currentPin = hasPin ? root.querySelector("#app-lock-current-pin").value : "";
      const changingPin = !!(pin || confirmPin);
      if (hasPin && (changingPin || wantEnabled !== enabled) && !window.Android.verifyAppLockPin(currentPin)) {
        const remaining = typeof window.Android.getAppLockPinLockoutSeconds === "function" ? Number(window.Android.getAppLockPinLockoutSeconds()) : 0;
        error.textContent = remaining > 0 ? "تم إيقاف المحاولات مؤقتاً. انتظر " + remaining + " ثانية." : "رمز PIN الحالي غير صحيح.";
        return;
      }
      if (pin || confirmPin) {
        if (!/^[0-9]{6}$/.test(pin)) { error.textContent = "أدخل رمزاً من ٦ أرقام بالضبط."; return; }
        if (pin !== confirmPin) { error.textContent = "رمزا PIN غير متطابقين."; return; }
        if (!window.Android.saveAppLockPin(pin)) { error.textContent = "تعذر حفظ الرمز المشفر على الجهاز."; return; }
      }
      if (wantEnabled && !window.Android.hasAppLockPin()) { error.textContent = "أنشئ رمز PIN أولاً قبل تفعيل القفل."; return; }
      if (!window.Android.setAppLockEnabled(wantEnabled)) { error.textContent = "تعذر حفظ حالة القفل."; return; }
      logOperation("تغيير إعدادات قفل التطبيق", wantEnabled ? "تم تفعيل البصمة ورمز PIN الاحتياطي" : "تم تعطيل قفل التطبيق");
      closeModal();
      toast(wantEnabled ? "تم تفعيل قفل التطبيق." : "تم تعطيل قفل التطبيق.");
    };
  });
}
function requireAppLockPin() {
  if (!appLockNativeAvailable() || !window.Android.isAppLockEnabled()) return;
  openModal("التحقق من هوية المستخدم", '<form id="app-lock-verify-form" class="card"><p>أدخل رمز PIN الاحتياطي المكوّن من ٦ أرقام لفتح مساعد المعلم. إذا تعذّر فك الرمز المحفوظ، افتح القفل بالبصمة ثم أنشئ رمزاً جديداً من إعدادات الأمان.</p><div class="field"><label>رمز PIN</label><input id="app-lock-verify-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required placeholder="••••••"></div><p id="app-lock-verify-error" class="hint" role="alert"></p><button class="btn primary" type="submit">فتح التطبيق</button></form>', root => {
    root.querySelector(".modal-close").hidden = true;
    root.addEventListener("click", event => { if (event.target === root) event.stopImmediatePropagation(); }, true);
    const input = root.querySelector("#app-lock-verify-pin");
    input.focus();
    root.querySelector("#app-lock-verify-form").onsubmit = event => {
      event.preventDefault();
      const error = root.querySelector("#app-lock-verify-error");
      if (!window.Android.verifyAppLockPin(input.value)) {
        const remaining = typeof window.Android.getAppLockPinLockoutSeconds === "function" ? Number(window.Android.getAppLockPinLockoutSeconds()) : 0;
        error.textContent = remaining > 0 ? "تجاوزت عدد المحاولات. أعد المحاولة بعد " + remaining + " ثانية." : "رمز PIN غير صحيح. حاول مرة أخرى.";
        input.value = ""; input.focus(); return;
      }
      closeModal();
    };
  });
}
window.MoalemAppLock = { requirePin: requireAppLockPin, unlock: () => closeModal() };

function openSyncSettings() {
  const cloud = window.MoalemCloud;
  const status = cloud?.getStatus?.() || {};
  const lastSnapshot = state.settings.lastAutoSnapshotAt ? new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(state.settings.lastAutoSnapshotAt)) : "لا توجد معلومات مسجلة";
  const lastSync = status.lastSuccessAt ? new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(status.lastSuccessAt)) : "لم تسجل مزامنة ناجحة بعد";
  openModal("حساب Google والمزامنة", `
    <section class="card">
      <h3 class="section-title" style="margin-top:0">حساب Google المرتبط</h3>
      <div class="feature-card" style="margin:0">
        <img id="sync-avatar" class="sync-avatar" src="assets/icon.svg" alt="صورة الحساب">
        <span><strong id="sync-account-name">حساب التطبيق</strong><small id="sync-account">جارٍ قراءة بيانات الحساب...</small></span>
        <span id="sync-state-badge" class="badge" style="position:static;background:var(--warning)">${escapeHTML(status.state || "جارٍ التحقق")}</span>
      </div>
      <p id="sync-account-hint" class="hint">يمكنك ربط حساب Google من هنا، وستظهر بيانات الحساب المرتبط بعد نجاح تسجيل الدخول.</p>
      <div class="form-actions">
        <button id="sync-connect-google" class="btn primary">ربط / تبديل حساب Google</button>
        <button id="sync-signout" class="btn secondary hidden">تسجيل الخروج</button>
      </div>
      <div class="grid two" style="margin-top:12px">
        <div class="stat-card"><span class="label">حالة المزامنة</span><strong id="sync-state-text">${escapeHTML(status.state || "غير معروف")}</strong></div>
        <div class="stat-card"><span class="label">آخر مزامنة ناجحة</span><strong id="sync-last-success">${escapeHTML(lastSync)}</strong></div>
      </div>
      <p id="sync-error" class="hint" style="margin-top:10px">${escapeHTML(status.lastError || (navigator.onLine ? "التغييرات تحفظ محلياً ثم ترفع تلقائياً عند توفر الاتصال." : "لا يوجد اتصال بالإنترنت؛ ستبقى التغييرات محفوظة على الجهاز."))}</p>
      <div class="form-actions"><button id="sync-now" class="btn primary">مزامنة الآن</button><button id="sync-refresh-account" class="btn secondary">تحديث بيانات الحساب</button></div>
    </section>
    <section id="sync-conflict" class="card ${status.conflict ? "" : "hidden"}" style="margin-top:12px"><h3 class="section-title" style="margin-top:0">تعارض بين نسختين</h3><p class="hint">حُفظت النسخة المحلية والنسخة السحابية دون استبدال أي منهما. اختر النسخة التي تريد اعتمادها بعد مراجعة البيانات.</p><div class="form-actions"><button id="sync-use-cloud" class="btn primary">اعتماد النسخة السحابية</button><button id="sync-use-local" class="btn secondary">رفع النسخة المحلية</button></div></section>
    <section class="card" style="margin-top:12px"><h3 class="section-title" style="margin-top:0">Google Drive</h3><p class="hint">تسجيل الدخول بواسطة Google لا يمنح التطبيق صلاحية Google Drive تلقائياً. اربط Drive وامنح التفويض المنفصل من لوحة حماية البيانات؛ ولا تُعد الخدمة متصلة إلا بعد ظهور حالة اتصال مؤكدة في لوحة النسخ الاحتياطي.</p></section>
    <section class="card" style="margin-top:12px"><h3 class="section-title" style="margin-top:0">النسخ الاحتياطي المحلي</h3><p class="hint">آخر نقطة أمان محلية: <strong>${escapeHTML(lastSnapshot)}</strong></p><div class="form-actions"><button id="sync-export-backup" class="btn primary">تنزيل نسخة مشفّرة</button><label class="btn secondary">استعادة نسخة<input id="sync-import-backup" type="file" accept="application/json" class="hidden"></label></div></section>`, root => {
    const connectButton=root.querySelector("#sync-connect-google");
    const signoutButton=root.querySelector("#sync-signout");
    const refresh = nextStatus => {
      const s = nextStatus || cloud?.getStatus?.() || {};
      const badge=root.querySelector("#sync-state-badge"), stateText=root.querySelector("#sync-state-text"), last=root.querySelector("#sync-last-success"), error=root.querySelector("#sync-error");
      if(badge)badge.textContent=s.state||"غير معروف";
      if(stateText)stateText.textContent=s.state||"غير معروف";
      if(last)last.textContent=s.lastSuccessAt?new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(s.lastSuccessAt)):"لم تسجل مزامنة ناجحة بعد";
      if(error)error.textContent=s.lastError||(s.pending?"توجد تغييرات بانتظار الإرسال.":"التغييرات تحفظ محلياً ثم ترفع تلقائياً عند توفر الاتصال.");
      root.querySelector("#sync-conflict")?.classList.toggle("hidden",!s.conflict);
    };
    let accountRequestVersion = 0;
    let displayedAccountUser = null;
    const isCurrentAccountRequest = version => version === accountRequestVersion && root.isConnected;
    const renderAccount = (user, version = accountRequestVersion) => {
      if (!isCurrentAccountRequest(version)) return;
      displayedAccountUser = user || null;
      const account=root.querySelector("#sync-account"), nameNode=root.querySelector("#sync-account-name"), avatar=root.querySelector("#sync-avatar"), hint=root.querySelector("#sync-account-hint");
      if(!account)return;
      const name=user?.user_metadata?.full_name||user?.user_metadata?.name||user?.user_metadata?.fullName||"";
      account.textContent=user?.email||user?.phone||"لا يوجد حساب متصل";
      if(nameNode)nameNode.textContent=user?name||"الحساب المرتبط":"لا يوجد حساب مرتبط";
      const photo=user?.user_metadata?.avatar_url||user?.user_metadata?.picture||"";
      if(avatar)avatar.src=/^https:\/\//i.test(photo)?photo:"assets/icon.svg";
      if(signoutButton)signoutButton.classList.toggle("hidden",!user);
      if(connectButton)connectButton.textContent=user?"تبديل حساب Google":"ربط حساب Google";
      if(hint)hint.textContent=user?"هذا هو الحساب المستخدم للمزامنة السحابية. زر تبديل الحساب يعرض حسابات Google المتاحة على الجهاز. تسجيل الخروج لا يحذف بياناتك المحلية.":"لا يوجد حساب مرتبط حالياً. اربط حساب Google لتفعيل المزامنة السحابية.";
    };
    const loadAccount = async () => {
      const requestVersion = ++accountRequestVersion;
      let cachedUser = null;
      try {
        const session = await cloud?.getSession();
        if (!isCurrentAccountRequest(requestVersion)) return;
        cachedUser = session?.user || null;
        renderAccount(cachedUser, requestVersion);
      } catch (_) {
        if (!isCurrentAccountRequest(requestVersion)) return;
        renderAccount(null, requestVersion);
      }
      // Keep the cached identity visible offline. Ignore a delayed profile
      // response if another auth event or account switch happened meanwhile.
      if (cachedUser && cloud?.refreshUser) {
        try {
          const freshUser = await cloud.refreshUser();
          if (freshUser && isCurrentAccountRequest(requestVersion)
            && String(freshUser.id) === String(cachedUser.id)) {
            renderAccount(freshUser, requestVersion);
          }
        } catch (_) { /* Keep the cached name, email and avatar visible offline. */ }
      }
    };
    loadAccount();
    connectButton.onclick=async()=>{
      if(!cloud?.signInWithGoogle){toast("خدمة ربط Google غير متاحة في هذه النسخة.");return;}
      const previousLabel=connectButton.textContent;
      connectButton.disabled=true;
      connectButton.textContent="بانتظار اختيار حساب Google...";
      try{await cloud.signInWithGoogle(!!displayedAccountUser);toast(displayedAccountUser?"تم تبديل حساب Google بنجاح.":"تم ربط حساب Google بنجاح.");}
      catch(error){toast(error.message||"تعذر بدء ربط Google.");}
      finally{
        connectButton.disabled=false;
        if(connectButton.textContent==="بانتظار اختيار حساب Google...")connectButton.textContent=previousLabel;
      }
    };
    root.querySelector("#sync-refresh-account").onclick=async()=>{
      const button=root.querySelector("#sync-refresh-account");button.disabled=true;
      try{renderAccount(await cloud.refreshUser());toast("تم تحديث بيانات الحساب.");}
      catch(error){toast(error.message||"تعذر تحديث بيانات الحساب.");}
      finally{button.disabled=false;}
    };
    root.querySelector("#sync-now").onclick=async()=>{const button=root.querySelector("#sync-now");button.disabled=true;try{await cloud.syncNow();refresh();}catch(error){toast(error.message||"تعذرت المزامنة.");}finally{button.disabled=false;}};
    signoutButton.onclick=async()=>{if(!confirm("تسجيل الخروج من الحساب الحالي؟ ستبقى بيانات هذا الحساب محفوظة محلياً، ولن تُحذف من السحابة."))return;signoutButton.disabled=true;try{await cloud.signOut();renderAccount(null);refresh();toast("تم تسجيل الخروج. بيانات الحساب محفوظة محلياً وسحابياً.");}catch(error){toast(error.message||"تعذر تسجيل الخروج.");}finally{signoutButton.disabled=false;}};
    root.querySelector("#sync-use-cloud")?.addEventListener("click",async()=>{if(!confirm("سيتم اعتماد النسخة السحابية على هذا الجهاز. تبقى النسخة المحلية محفوظة في سجل التعارض."))return;try{await cloud.resolveConflict("cloud");refresh();toast("تم اعتماد النسخة السحابية.");}catch(error){toast(error.message||"تعذرت معالجة التعارض.");}});
    root.querySelector("#sync-use-local")?.addEventListener("click",async()=>{if(!confirm("سيتم رفع النسخة المحلية فوق النسخة السحابية الحالية. هل راجعت البيانات وتؤكد ذلك؟"))return;try{await cloud.resolveConflict("local");refresh();toast("تم رفع النسخة المحلية.");}catch(error){toast(error.message||"تعذرت معالجة التعارض.");}});
    root.querySelector("#sync-export-backup").onclick=()=>exportBackup();
    root.querySelector("#sync-import-backup").onchange=event=>importBackup(event);
    window.addEventListener("moalem-sync-status",event=>{if(root.isConnected)refresh(event.detail);});
    window.addEventListener("moalem-native-google-signed-in",event=>{
      accountRequestVersion++;
      renderAccount(event.detail?.user||null);
    });
    window.addEventListener("moalem-auth-state",event=>{
      accountRequestVersion++;
      renderAccount(event.detail?.session?.user||null);
    });
    refresh(status);
  });
}


function openSchoolInfoSettings(initialTab="identity") {
  const s=state.settings;
  openModal("معلومات المدرسة",`<div class="tabs settings-inner-tabs"><button type="button" class="tab" data-school-settings-tab="identity">🏫 بيانات المدرسة</button><button type="button" class="tab" data-school-settings-tab="schedule">🕐 الدوام والتوقيت</button></div>
    <form id="school-info-form">
      <section data-school-settings-panel="identity">
        <div class="field"><label>اسم المدرسة</label><input name="schoolName" required value="${escapeHTML(s.schoolName)}"></div><div class="field"><label>اسم المعلم/المدير</label><input name="teacherName" required value="${escapeHTML(s.teacherName)}"></div>
        <div class="grid two"><div class="field"><label>السنة الدراسية</label><input name="academicYear" required value="${escapeHTML(s.academicYear)}"></div><div class="field"><label>نوع المدرسة</label><select name="schoolGender"><option ${s.schoolGender==="بنين"?"selected":""}>بنين</option><option ${s.schoolGender==="بنات"?"selected":""}>بنات</option><option ${s.schoolGender==="مختلطة"?"selected":""}>مختلطة</option></select></div></div>
        <h3>حدود التنبيهات الذكية</h3><div class="grid two"><div class="field"><label>تنبيه الغياب بعد عدد أيام</label><input name="absenceAlertDays" type="number" min="1" max="30" value="${s.absenceAlertDays}"></div><div class="field"><label>درجة انخفاض المستوى</label><input name="lowScoreThreshold" type="number" min="1" max="10" value="${s.lowScoreThreshold}"></div><div class="field"><label>عدد التقييمات المنخفضة</label><input name="lowScoreAlertCount" type="number" min="2" max="10" value="${s.lowScoreAlertCount}"></div><div class="field"><label>مرات عدم إنجاز الواجب</label><input name="homeworkAlertCount" type="number" min="2" max="10" value="${s.homeworkAlertCount}"></div><div class="field"><label>مرات تكرار السلوك</label><input name="behaviorAlertCount" type="number" min="2" max="10" value="${s.behaviorAlertCount}"></div></div>
      </section>
      <section data-school-settings-panel="schedule" class="hidden">
        <h3>نظام الدوام قبل وبعد نصف السنة</h3>
        <div class="phase-selector"><label><input type="radio" name="schedulePhase" value="before" ${!s.scheduleReversed?"checked":""}><span>قبل نصف السنة</span></label><label><input type="radio" name="schedulePhase" value="after" ${s.scheduleReversed?"checked":""}><span>بعد نصف السنة</span></label></div>
        <div id="school-shift-preview" class="shift-preview"></div>
        <h3>أوقات الحصص والاستراحة</h3><div class="grid two"><div class="field"><label>بداية الدوام الصباحي</label><input name="morningStart" type="time" value="${s.morningStart}" required></div><div class="field"><label>بداية الدوام المسائي</label><input name="eveningStart" type="time" value="${s.eveningStart}" required></div><div class="field"><label>مدة الحصة بالدقائق</label><input name="periodMinutes" type="number" min="20" max="90" value="${s.periodMinutes}" required></div><div class="field"><label>الفاصل بين الحصص</label><input name="periodGapMinutes" type="number" min="0" max="30" value="${s.periodGapMinutes||0}" required></div><div class="field"><label>عدد الحصص يومياً</label><input name="periodsPerDay" type="number" min="1" max="10" value="${s.periodsPerDay}" required></div><div class="field"><label>الاستراحة بعد الحصة</label><input name="breakAfter" type="number" min="1" max="9" value="${s.breakAfter}" required></div><div class="field"><label>مدة الاستراحة الطويلة</label><input name="breakMinutes" type="number" min="1" max="60" value="${s.breakMinutes}" required></div></div>
        <label class="check-line"><input name="morningBreakEnabled" type="checkbox" ${s.morningBreakEnabled?"checked":""}> تفعيل الاستراحة الطويلة في الدوام الصباحي</label><label class="check-line"><input name="eveningBreakEnabled" type="checkbox" ${s.eveningBreakEnabled?"checked":""}> تفعيل الاستراحة الطويلة في الدوام المسائي</label><label class="check-line"><input name="bellsEnabled" type="checkbox" ${s.bellsEnabled?"checked":""}> تنبيهات بداية ونهاية الحصص حتى بعد إغلاق التطبيق</label>
      </section>
      <div class="form-actions"><button class="btn primary">حفظ جميع المعلومات</button><button id="manage-school-year" class="btn secondary" type="button">إدارة السنة الدراسية</button><button id="open-data-safety" class="btn secondary" type="button">سلة المحذوفات</button></div>
    </form>`,root=>{
      const selectTab=tab=>{root.querySelectorAll("[data-school-settings-tab]").forEach(button=>button.classList.toggle("active",button.dataset.schoolSettingsTab===tab));root.querySelectorAll("[data-school-settings-panel]").forEach(panel=>panel.classList.toggle("hidden",panel.dataset.schoolSettingsPanel!==tab));};
      const updateShiftPreview=()=>{const reversed=root.querySelector('[name="schedulePhase"]:checked')?.value==="after";root.querySelector("#school-shift-preview").innerHTML=`<div><strong>المدرسة الأصلية</strong><div class="chip-row">${DAYS.map((day,index)=>`<span class="chip">${day}: ${shiftForSchedulePhase(index,reversed)}</span>`).join("")}</div></div><div><strong>المدرسة الفرعية — دوام معاكس</strong><div class="chip-row">${DAYS.map((day,index)=>`<span class="chip">${day}: ${shiftForSchedulePhase(index,reversed,"secondary")}</span>`).join("")}</div></div>`;};
      root.querySelectorAll("[data-school-settings-tab]").forEach(button=>button.onclick=()=>selectTab(button.dataset.schoolSettingsTab));root.querySelectorAll('[name="schedulePhase"]').forEach(input=>input.onchange=updateShiftPreview);selectTab(initialTab);updateShiftPreview();
      root.querySelector("#school-info-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),periodsPerDay=Number(fd.get("periodsPerDay")),breakAfter=Number(fd.get("breakAfter"));if(breakAfter>=periodsPerDay){toast("يجب أن تكون الاستراحة قبل الحصة الأخيرة");selectTab("schedule");return;}const previousState=state;state=structuredClone(state);const phaseChanged=applySchedulePhase(fd.get("schedulePhase")==="after");Object.assign(state.settings,{schoolName:String(fd.get("schoolName")),teacherName:String(fd.get("teacherName")),academicYear:String(fd.get("academicYear")),schoolGender:String(fd.get("schoolGender")),absenceAlertDays:Number(fd.get("absenceAlertDays")),lowScoreThreshold:Number(fd.get("lowScoreThreshold")),lowScoreAlertCount:Number(fd.get("lowScoreAlertCount")),homeworkAlertCount:Number(fd.get("homeworkAlertCount")),behaviorAlertCount:Number(fd.get("behaviorAlertCount")),morningStart:String(fd.get("morningStart")),eveningStart:String(fd.get("eveningStart")),periodMinutes:Number(fd.get("periodMinutes")),periodGapMinutes:Number(fd.get("periodGapMinutes")),periodsPerDay,breakAfter,breakMinutes:Number(fd.get("breakMinutes")),morningBreakEnabled:fd.get("morningBreakEnabled")==="on",eveningBreakEnabled:fd.get("eveningBreakEnabled")==="on",bellsEnabled:fd.get("bellsEnabled")==="on"});state.operations.unshift({id:uid("op"),at:new Date().toISOString(),action:"تعديل معلومات المدرسة والدوام",details:`${state.settings.schoolName} • ${phaseChanged?(state.settings.scheduleReversed?"بعد نصف السنة":"قبل نصف السنة"):"دون تغيير مرحلة الدوام"}`});state.operations=state.operations.slice(0,1500);if(phaseChanged){state.notifications.unshift({id:uid("nt"),at:new Date().toISOString(),title:"تم تغيير نظام الدوام",message:"تم عكس أيام الدوام وتحديث الجدول والتنبيهات وفق مرحلة السنة.",kind:"warning",read:false});state.notifications=state.notifications.slice(0,300);}if(!persist()){state=previousState;refreshBadge();toast("تعذر حفظ معلومات المدرسة والدوام؛ أُعيدت البيانات السابقة.");return;}refreshBadge();try{syncNativeBellSchedule();}catch(error){console.warn("School settings saved, but native bell refresh failed.",error);toast("حُفظت المعلومات، لكن تعذر تحديث تنبيهات Android.");}closeModal();navigate(currentRoute,routeContext);};
      root.querySelector("#manage-school-year").onclick=()=>{closeModal();navigate("schoolYear");};root.querySelector("#open-data-safety").onclick=()=>{closeModal();navigate("dataSafety");};
    });
}

function openLegacySchoolInfoSettings() {
  const s=state.settings;
  openModal("معلومات المدرسة",`<form id="school-info-form"><div class="field"><label>اسم المدرسة</label><input name="schoolName" required value="${escapeHTML(s.schoolName)}"></div><div class="field"><label>اسم المعلم/المدير</label><input name="teacherName" required value="${escapeHTML(s.teacherName)}"></div><div class="grid two"><div class="field"><label>السنة الدراسية</label><input name="academicYear" required value="${escapeHTML(s.academicYear)}"></div><div class="field"><label>نوع المدرسة</label><select name="schoolGender"><option ${s.schoolGender==="بنين"?"selected":""}>بنين</option><option ${s.schoolGender==="بنات"?"selected":""}>بنات</option><option ${s.schoolGender==="مختلطة"?"selected":""}>مختلطة</option></select></div></div><h3>حدود التنبيهات الذكية</h3><div class="grid two"><div class="field"><label>تنبيه الغياب بعد عدد أيام</label><input name="absenceAlertDays" type="number" min="1" max="30" value="${s.absenceAlertDays}"></div><div class="field"><label>درجة انخفاض المستوى</label><input name="lowScoreThreshold" type="number" min="1" max="10" value="${s.lowScoreThreshold}"></div><div class="field"><label>عدد التقييمات المنخفضة</label><input name="lowScoreAlertCount" type="number" min="2" max="10" value="${s.lowScoreAlertCount}"></div><div class="field"><label>مرات عدم إنجاز الواجب</label><input name="homeworkAlertCount" type="number" min="2" max="10" value="${s.homeworkAlertCount}"></div><div class="field"><label>مرات تكرار السلوك</label><input name="behaviorAlertCount" type="number" min="2" max="10" value="${s.behaviorAlertCount}"></div></div><div class="form-actions"><button class="btn primary">حفظ المعلومات</button><button id="manage-school-year" class="btn secondary" type="button">إدارة السنة الدراسية</button><button id="open-data-safety" class="btn secondary" type="button">سلة المحذوفات</button></div></form>`,root=>{root.querySelector("#school-info-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget);Object.assign(state.settings,{schoolName:String(fd.get("schoolName")),teacherName:String(fd.get("teacherName")),academicYear:String(fd.get("academicYear")),schoolGender:String(fd.get("schoolGender")),absenceAlertDays:Number(fd.get("absenceAlertDays")),lowScoreThreshold:Number(fd.get("lowScoreThreshold")),lowScoreAlertCount:Number(fd.get("lowScoreAlertCount")),homeworkAlertCount:Number(fd.get("homeworkAlertCount")),behaviorAlertCount:Number(fd.get("behaviorAlertCount"))});logOperation("تعديل معلومات المدرسة",state.settings.schoolName);closeModal();navigate(currentRoute,routeContext);};root.querySelector("#manage-school-year").onclick=()=>{closeModal();navigate("schoolYear");};root.querySelector("#open-data-safety").onclick=()=>{closeModal();navigate("dataSafety");};});
}

function openThemeSettings() {
  const s=state.settings;
  const selectedFont=ARABIC_FONT_CATALOG.some(font=>font.key===s.appFontFamily)?s.appFontFamily:"almarai";
  const fontOptions=ARABIC_FONT_CATALOG.map(font=>`<option value="${font.key}" ${selectedFont===font.key?"selected":""}>${font.name}</option>`).join("");
  openModal("الثيمات والخطوط",`<form id="theme-form"><label class="check-line"><input name="darkMode" type="checkbox" ${s.darkMode?"checked":""}> الوضع الداكن</label><div class="theme-picker">${THEMES.map(theme=>`<label class="theme-option"><input type="radio" name="themeKey" value="${theme.key}" ${(s.themeKey||"default")===theme.key?"checked":""}><span class="theme-swatch" style="--swatch-1:${theme.colors[0]};--swatch-2:${theme.colors[1]};--swatch-3:${theme.colors[2]}"><span>${theme.icon}</span><strong>${theme.name}</strong><small><i></i><i></i><i></i></small></span></label>`).join("")}</div><label class="check-line"><input name="backgroundEnabled" type="checkbox" ${s.backgroundEnabled?"checked":""}> إظهار صورة الاسم كخلفية</label><div class="field"><label for="app-font-family">الخط الافتراضي للتطبيق والخطط</label><select id="app-font-family" name="appFontFamily">${fontOptions}</select><div id="font-preview" class="font-preview" style="font-family:${arabicFontFamily(selectedFont)}"><strong>معاينة الخط العربي</strong><span>مدرسة القادسية الابتدائية للبنين</span><small>أ ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ — ١٢٣٤٥٦٧٨٩٠</small></div><p class="hint">تُحمّل الخطوط محلياً وتعمل دون اتصال بعد تجهيز ملفات التطبيق.</p></div><button class="btn primary">حفظ المظهر والخط</button></form>`,root=>{
    const form=root.querySelector("#theme-form");
    form.onchange=e=>{
      if(["darkMode","themeKey"].includes(e.target.name)){
        const fd=new FormData(form);
        const previousDarkMode=state.settings.darkMode,previousThemeKey=state.settings.themeKey;
        state.settings.darkMode=fd.get("darkMode")==="on";
        state.settings.themeKey=String(fd.get("themeKey")||"default");
        if(!persist()){
          state.settings.darkMode=previousDarkMode;state.settings.themeKey=previousThemeKey;
          applySettings();toast("تعذر حفظ تغيير المظهر؛ أُعيدت الإعدادات السابقة.");
          return;
        }
        applySettings();
      }
      if(e.target.name==="appFontFamily"){
        root.querySelector("#font-preview")?.style.setProperty("font-family",arabicFontFamily(e.target.value));
      }
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const fd=new FormData(form);
      const chosenFont=String(fd.get("appFontFamily")||"almarai");
      const nextSettings={
        darkMode:fd.get("darkMode")==="on",
        themeKey:String(fd.get("themeKey")||"default"),
        backgroundEnabled:fd.get("backgroundEnabled")==="on",
        appFontFamily:ARABIC_FONT_CATALOG.some(font=>font.key===chosenFont)?chosenFont:"almarai"
      };
      if(!commitAuditedMutation(()=>{Object.assign(state.settings,nextSettings);return true;},"تغيير مظهر التطبيق",THEMES.find(t=>t.key===nextSettings.themeKey)?.name||"")){
        applySettings();toast("تعذر حفظ المظهر والخط؛ أُعيدت الإعدادات السابقة.");return;
      }
      applySettings();
      closeModal();
      navigate(currentRoute,routeContext);
    };
  });
}

function openSocialSettings() {
  const s=state.settings;
  openModal("التواصل الاجتماعي",`<form id="social-form"><h3>WhatsApp</h3><div class="grid two"><div class="field"><label>رقم واتساب المعلم</label><input name="whatsappNumber" inputmode="tel" value="${escapeHTML(s.whatsappNumber||"")}" placeholder="9647xxxxxxxxx"></div><div class="field"><label>رابط مجموعة واتساب</label><input name="whatsappGroup" value="${escapeHTML(s.whatsappGroup||"")}" placeholder="https://chat.whatsapp.com/..."></div></div><h3>Telegram</h3><div class="grid two"><div class="field"><label>اسم مستخدم المعلم</label><input name="telegramUsername" value="${escapeHTML(s.telegramUsername||"")}" placeholder="@username"></div><div class="field"><label>رابط المجموعة أو القناة</label><input name="telegramGroup" value="${escapeHTML(s.telegramGroup||"")}" placeholder="https://t.me/..."></div><div class="field"><label>رمز البوت (اختياري)</label><input name="telegramBotToken" type="password" value="${escapeHTML(s.telegramBotToken||"")}" autocomplete="off"></div><div class="field"><label>معرّف المجموعة/Chat ID</label><input name="telegramChatId" value="${escapeHTML(s.telegramChatId||"")}"></div></div><p class="hint">الإرسال عبر الحساب الشخصي يفتح التطبيق برسالة جاهزة لتراجعها وتؤكد إرسالها. البوت يُحفظ للربط المباشر في إصدار الخادم الآمن ولا يظهر في التقارير.</p><div class="form-actions"><button class="btn primary">حفظ الربط</button><button id="test-whatsapp" class="btn secondary" type="button">اختبار WhatsApp</button><button id="test-telegram" class="btn secondary" type="button">اختبار Telegram</button></div></form>`,root=>{root.querySelector("#social-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),previousState=state;state=structuredClone(state);Object.assign(state.settings,{whatsappNumber:String(fd.get("whatsappNumber")||""),whatsappGroup:String(fd.get("whatsappGroup")||""),telegramUsername:String(fd.get("telegramUsername")||""),telegramGroup:String(fd.get("telegramGroup")||""),telegramBotToken:String(fd.get("telegramBotToken")||""),telegramChatId:String(fd.get("telegramChatId")||"")});state.operations.unshift({id:uid("op"),at:new Date().toISOString(),action:"تعديل ربط التواصل",details:"تم تحديث WhatsApp وTelegram"});state.operations=state.operations.slice(0,1500);if(!persist()){state=previousState;toast("تعذر حفظ إعدادات التواصل؛ أُعيدت البيانات السابقة.");return;}closeModal();navigate(currentRoute,routeContext);};root.querySelector("#test-whatsapp").onclick=()=>openExternal(s.whatsappGroup||"https://wa.me/");root.querySelector("#test-telegram").onclick=()=>openExternal(s.telegramGroup||"https://t.me/");});
}

function openAlerts() {
  const list=(Array.isArray(state.notifications)?state.notifications:[]).slice().sort((a,b)=>(Date.parse(b.at)||0)-(Date.parse(a.at)||0));
  openModal("التنبيهات",`${list.length?`<div class="list">${list.map(n=>`<article class="list-item"><div><strong>${escapeHTML(n.title)}</strong><small>${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(n.at))}</small><div class="hint">${escapeHTML(n.message)}</div></div><div class="form-actions">${n.studentId?`<button class="btn small primary" data-alert-student="${n.studentId}">فتح الملف</button>`:""}<button class="btn small secondary" data-read-alert="${n.id}">${n.read?"مقروء":"تعليم كمقروء"}</button></div></article>`).join("")}</div>`:emptyState("🔔","لا توجد تنبيهات","ستظهر تنبيهات الغياب والتعارضات هنا.")}<div class="form-actions"><button id="read-all" class="btn secondary">تحديد الكل كمقروء</button><button id="clear-alerts" class="btn danger">حذف الكل</button></div>`,root=>{
    root.querySelectorAll("[data-read-alert]").forEach(button=>button.onclick=()=>{
      const notification=byId(state.notifications,button.dataset.readAlert);if(!notification)return;if(notification.read){button.textContent="مقروء";return;}
      if(!commitAuditedMutation(()=>{const current=byId(state.notifications,button.dataset.readAlert);if(!current)return false;current.read=true;return true;},"تعليم تنبيه كمقروء",notification.category||notification.kind||"عام")){toast("تعذر حفظ حالة التنبيه؛ لم يتغير وضعه.");return;}
      refreshBadge();button.textContent="مقروء";
    });
    root.querySelectorAll("[data-alert-student]").forEach(button=>button.onclick=()=>{closeModal();navigate("studentProfile",{studentId:button.dataset.alertStudent});});
    root.querySelector("#read-all").onclick=()=>{
      const unread=state.notifications.filter(item=>!item.read).length;if(!unread){closeModal();return;}
      if(!commitAuditedMutation(()=>{state.notifications.forEach(item=>item.read=true);return true;},"تعليم جميع التنبيهات كمقروءة","عدد التنبيهات: "+unread)){refreshBadge();toast("تعذر حفظ حالة التنبيهات؛ لم تُعتمد التغييرات.");return;}
      refreshBadge();closeModal();
    };
    root.querySelector("#clear-alerts").onclick=()=>{
      if(!confirm("حذف جميع التنبيهات؟"))return;
      const removedCount=state.notifications.length;
      if(!commitAuditedMutation(()=>{state.notifications=[];return true;},"حذف جميع التنبيهات",`تم حذف ${removedCount} تنبيهاً.`)){
        refreshBadge();toast("تعذر حذف التنبيهات أو تسجيل العملية؛ بقيت كما هي.");return;
      }
      refreshBadge();closeModal();
    };
  });
}

function openModal(title, body, onReady) {
  closeModal();const tpl=el("modal-template").content.cloneNode(true);tpl.querySelector(".modal-title").textContent=title;tpl.querySelector(".modal-body").innerHTML=body;el("modal-root").appendChild(tpl);const root=el("modal-root").firstElementChild;root.querySelector(".modal-close").onclick=closeModal;root.addEventListener("click",e=>{if(e.target===root)closeModal();});onReady?.(root);
}
function closeModal(){el("modal-root").innerHTML="";}
function printModal(){document.body.classList.add("printing-modal");window.print();setTimeout(()=>document.body.classList.remove("printing-modal"),700);}

document.addEventListener("DOMContentLoaded",()=>{
  const nativePrint=typeof window.print==="function"?window.print.bind(window):null;
  window.print=()=>{
    document.body.classList.toggle("print-color-mono",state.settings.printColorMode==="mono");
    if(window.Android?.printPage)window.Android.printPage();
    else if(nativePrint)nativePrint();
    else throw new Error("خدمة الطباعة غير متاحة في هذا المتصفح");
  };
  initializeAuthGate();
  if (window.__moalemStorageRecoveryRequired) {
    toast("تنبيه سلامة البيانات: تعذرت قراءة التخزين السابق. لم تُحذف البيانات الأصلية أو تُستبدل. استعد نسخة احتياطية سليمة قبل إجراء أي تعديل.");
  }
});
