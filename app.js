"use strict";

const DB_KEY = "moalem_manager_v1";
const SAFETY_KEY = "moalem_manager_safety_v2";
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"];
const GRADES = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"];
const SUBJECTS = ["الرياضيات", "التربية الإسلامية", "العلوم", "اللغة العربية", "اللغة الإنجليزية", "الاجتماعيات", "الفنية", "الرياضة", "الأخلاقية", "مادة إضافية"];
const CURRICULUM_SUBJECTS = Object.freeze([
  {key:"MATHEMATICS_GRADE_1",subject:"الرياضيات",grade:1,gradeName:"الأول",icon:"➗"},
  {key:"ISLAMIC_GRADE_2",subject:"التربية الإسلامية",grade:2,gradeName:"الثاني",icon:"📖"},
  {key:"SCIENCE_GRADE_3",subject:"العلوم",grade:3,gradeName:"الثالث",icon:"🔬"},
  {key:"SCIENCE_GRADE_4",subject:"العلوم",grade:4,gradeName:"الرابع",icon:"🧪"}
]);
const CURRICULUM_BOOK_CATALOG = Object.freeze([
  {title:"كتاب الرياضيات – الصف الأول الابتدائي",subjectEnum:"MATHEMATICS_GRADE_1",role:"TEXTBOOK",officialSourceId:"MOE-IQ-MATH-G1-2025",fileName:"كتاب الرياضيات الاول الابتدائي.pdf",sha256:"f333c34b912c1fe926ecd6f8f2ae144d1a1cfdae505e76846251af879199d5e1",pageCount:188,sizeBytes:16576639,edition:"الطبعة العاشرة",publishedYear:2025,authority:"وزارة التربية العراقية – المديرية العامة للمناهج"},
  {title:"كتاب تمرينات الرياضيات – الصف الأول الابتدائي",subjectEnum:"MATHEMATICS_GRADE_1",role:"EXERCISE_BOOK",officialSourceId:"MOE-IQ-MATH-G1-WORKBOOK-2025",fileName:"كتاب_تمرينات_الرياضيات_الاول_الابتدائي.pdf",sha256:"0cd9aa0e381445508e2d8d8ee7912937d2dc0165e909b5c0a6b0950102a510e7",pageCount:62,sizeBytes:1703112,edition:"الطبعة العاشرة",publishedYear:2025,authority:"وزارة التربية العراقية – المديرية العامة للمناهج"},
  {title:"كتاب التربية الإسلامية – الصف الثاني الابتدائي",subjectEnum:"ISLAMIC_GRADE_2",role:"TEXTBOOK",officialSourceId:"MOE-IQ-ISLAMIC-G2-2025",fileName:"كتاب الاسلامية الثاني الابتدائي.pdf",sha256:"2c0fa6bab2cc955245385904524f993700c69a461631e9f483e32b81dbd3cec2",pageCount:64,sizeBytes:10693955,edition:"الطبعة الخامسة عشرة",publishedYear:2025,authority:"وزارة التربية العراقية – المديرية العامة للمناهج"},
  {title:"كتاب العلوم – الصف الثالث الابتدائي",subjectEnum:"SCIENCE_GRADE_3",role:"TEXTBOOK"},
  {title:"كتاب نشاط العلوم – الصف الثالث الابتدائي",subjectEnum:"SCIENCE_GRADE_3",role:"ACTIVITY_BOOK"},
  {title:"كتاب العلوم – الصف الرابع الابتدائي",subjectEnum:"SCIENCE_GRADE_4",role:"TEXTBOOK",officialSourceId:"MOE-IQ-SCIENCE-G4-2025",fileName:"كتاب العلوم الرابع الابتدائي.pdf",sha256:"4c1cdbc0617df549ea1f6117e1bb718192ac93811f831aa7d58291dbd518dd37",pageCount:216,sizeBytes:14230070,edition:"الطبعة التاسعة",publishedYear:2025,authority:"وزارة التربية العراقية – المديرية العامة للمناهج"},
  {title:"كتاب نشاط العلوم – الصف الرابع الابتدائي",subjectEnum:"SCIENCE_GRADE_4",role:"ACTIVITY_BOOK",officialSourceId:"MOE-IQ-SCIENCE-G4-ACTIVITY-2025",fileName:"كتاب_نشاط_العلوم_الرابع_الابتدائي.pdf",sha256:"0adee00203ccae88aa951dede88997929765adf39341a286d7089f52767e11a5",pageCount:100,sizeBytes:17343250,edition:"الطبعة الثامنة",publishedYear:2025,authority:"وزارة التربية العراقية – المديرية العامة للمناهج"}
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
const MASTER_AI_PROMPT = `أنت خبير تربوي متخصص في مناهج المرحلة الابتدائية العراقية للرياضيات والعلوم والتربية الإسلامية. حوّل الدرس إلى تجربة تفاعلية ممتعة، وابتعد عن التلقين والحفظ المباشر. اعتمد التعلم باللعب والقصص والتفكير البصري والأنشطة الحركية، وقسّم الدعم دائماً إلى ثلاثة مستويات: متقدم، متوسط، ويحتاج دعماً مكثفاً. استخدم لغة عربية مبسطة ومشجعة ومناسبة لعمر 6 إلى 10 سنوات. نص الكتاب الرسمي المرفق هو المرجع المنهجي الأعلى: لا تغيّر آية أو حديثاً أو تعريفاً أو حقيقة وردت فيه، ولا تنسب إلى المنهج معلومة غير موجودة في سياق الصفحة. افصل بوضوح بين «معلومة من الكتاب» و«اقتراح تدريسي». إذا كان سياق الكتاب ناقصاً فصرّح بذلك، وقدّم أنشطة وطرائق مقترحة فقط من دون اختلاق محتوى منهجي.`;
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

const DEFAULT_STATE = {
  version: 10,
  security: {
    username: "akrama1992",
    passwordHash: "",
    passwordSalt: "",
    passwordIterations: 310000,
    recoveryHash: "",
    recoverySalt: "",
    recoveryIterations: 310000,
    hashAlgorithm: "PBKDF2-SHA256",
    configured: false,
    mustChangePassword: false,
    failedAttempts: 0,
    lockoutLevel: 0,
    lockedUntil: 0
  },
  settings: {
    schoolName: "مدرسة القادسية الابتدائية للبنين",
    teacherName: "الأستاذ أكرم حاتم الغزالي",
    academicYear: "2026–2027",
    schoolGender: "بنين",
    darkMode: false,
    themeKey: "default",
    planFont: "school",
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
    lastFullScheduleSavedAt: "",
    backendUrl: "",
    aiMode: "offline",
    geminiModel: "gemini-3.5-flash-lite",
    geminiRememberKey: true,
    sessionTimeoutMinutes: 10,
    screenProtectionEnabled: false,
    biometricEnabled: false,
    brandImageData: "",
    homeSubjectGrades: ["الأول","الثاني","الثالث","الرابع"],
    homeLessonScope: "school",
    uiFont: "modern",
    themeIntensity: 20,
    classSortPreferences: {}
  },
  classes: [],
  students: [],
  teachers: [],
  attendance: {},
  grades: [],
  behavior: [],
  parentContacts: [],
  homework: {},
  plans: [],
  curriculumDocuments: [],
  curriculumAnnotations: {},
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

let state = loadState();
let currentRoute = "home";
let routeContext = {};
let nativeSaveResolver = null;
let backendSession = (()=>{try{return JSON.parse(sessionStorage.getItem("moalem_backend_session")||"null");}catch{return null;}})();
let aiPlannerCache = {nodes:[],classes:[],teachers:[],plans:[]};
let pdfReaderSession = {documentId:"",pdf:null,page:1,pageCount:0,text:"",chunks:[],rendering:false};
let pdfJsModule = null;
let geminiSessionKey = sessionStorage.getItem("moalem_gemini_key")||"";
let sessionGuardTimer = null;
let sessionGuardBound = false;
let studentSearchTimer = null;

const el = id => document.getElementById(id);
const uid = prefix => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const fmtDate = value => new Intl.DateTimeFormat("ar-IQ", {weekday:"long", year:"numeric", month:"long", day:"numeric"}).format(value ? new Date(`${value}T12:00:00`) : new Date());
const escapeHTML = value => String(value ?? "").replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
const byId = (items, id) => items.find(item => item.id === id);

function loadState() {
  try {
    const encrypted = window.Android?.readEncryptedDocument?.("state") || "";
    const legacy = localStorage.getItem(DB_KEY) || "";
    const parsed = JSON.parse(encrypted || legacy || "null");
    if (!parsed) return structuredClone(DEFAULT_STATE);
    const sourceVersion = Number(parsed.version || 0);
    const next = {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      security: {...DEFAULT_STATE.security, ...(parsed.security || {})},
      settings: {...DEFAULT_STATE.settings, ...(parsed.settings || {})}
    };
    if (sourceVersion < 10 && next.security.configured) next.security.mustChangePassword = true;
    next.version = 10;
    return next;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function persist() {
  state.version = 10;
  const payload = JSON.stringify(state);
  let secured = false;
  try { secured = window.Android?.saveEncryptedDocument?.("state", payload) === true; } catch { secured = false; }
  if (secured) localStorage.removeItem(DB_KEY);
  else localStorage.setItem(DB_KEY, payload);
  applySettings();
  refreshBadge();
  resetSessionGuard();
}

function safetySnapshot(reason = "حفظ تلقائي") {
  try {
    const encrypted = window.Android?.readEncryptedDocument?.("safety") || "";
    const previous = JSON.parse(encrypted || localStorage.getItem(SAFETY_KEY) || "[]");
    const copy = structuredClone(state);
    copy.security = {...copy.security, passwordHash:"", passwordSalt:"", recoveryHash:"", recoverySalt:""};
    previous.unshift({id:uid("safe"),at:new Date().toISOString(),reason,data:copy});
    const payload = JSON.stringify(previous.slice(0,5));
    let secured = false;
    try { secured = window.Android?.saveEncryptedDocument?.("safety", payload) === true; } catch { secured = false; }
    if (secured) localStorage.removeItem(SAFETY_KEY);
    else localStorage.setItem(SAFETY_KEY, payload);
  } catch { /* لا توقف العمل إذا امتلأت مساحة التخزين */ }
}

function ensureAutomaticSafetySnapshot() {
  const frequency=state.settings.backupFrequency||"أسبوعي";if(frequency==="معطل")return;
  const last=Date.parse(state.settings.lastAutoSnapshotAt||"")||0,interval=frequency==="يومي"?86400000:7*86400000;
  if(Date.now()-last<interval)return;safetySnapshot(`نسخة أمان ${frequency}ة`);state.settings.lastAutoSnapshotAt=new Date().toISOString();persist();
}

function logOperation(action, details = "") {
  state.operations.unshift({id: uid("op"), at: new Date().toISOString(), action, details});
  state.operations = state.operations.slice(0, 1500);
  persist();
}

function notify(title, message, kind = "info") {
  state.notifications.unshift({id: uid("nt"), at: new Date().toISOString(), title, message, kind, read: false});
  state.notifications = state.notifications.slice(0, 300);
  persist();
}

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  el("toast-root").appendChild(node);
  setTimeout(() => node.remove(), 2700);
}

async function legacyHashPassword(value) {
  if (crypto?.subtle) {
    const data = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2,"0")).join("");
  }
  let hash = 5381;
  for (const ch of value) hash = ((hash << 5) + hash) ^ ch.charCodeAt(0);
  return `fallback_${hash >>> 0}`;
}

function createSecretSalt() {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i=0;i<bytes.length;i++) bytes[i]=Math.floor(Math.random()*256);
  return bytesToBase64(bytes);
}

async function deriveSecretHash(value, saltBase64, iterations = 310000) {
  if (!crypto?.subtle) throw new Error("التشفير الآمن غير مدعوم على هذا الجهاز");
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(value), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2", salt:base64ToBytes(saltBase64), iterations:Number(iterations), hash:"SHA-256"}, material, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2,"0")).join("");
}

async function createSecretRecord(value, iterations = 310000) {
  const salt = createSecretSalt();
  return {hash:await deriveSecretHash(value,salt,iterations),salt,iterations};
}

async function verifySecret(value, hash, salt, iterations) {
  if (!hash) return false;
  if (salt) return await deriveSecretHash(value,salt,iterations||310000) === hash;
  return await legacyHashPassword(value) === hash;
}

function interfaceFontValue(key) {
  return ({
    modern: '"Noto Kufi Arabic", "Noto Sans Arabic", Tahoma, Arial, sans-serif',
    naskh: '"Noto Naskh Arabic", "Traditional Arabic", Tahoma, sans-serif',
    system: 'system-ui, "Noto Sans Arabic", Tahoma, Arial, sans-serif'
  })[key] || 'system-ui, Tahoma, Arial, sans-serif';
}

function planFontValue(key) {
  return ({
    school: '"Lateef", "Noto Naskh Arabic", "Traditional Arabic", Tahoma, sans-serif',
    ruqaa: '"Aref Ruqaa", "Noto Naskh Arabic", "Traditional Arabic", Tahoma, sans-serif',
    naskh: '"Noto Naskh Arabic", "Traditional Arabic", Tahoma, sans-serif',
    formal: '"Noto Kufi Arabic", "Noto Sans Arabic", Tahoma, Arial, sans-serif'
  })[key] || 'Tahoma, Arial, sans-serif';
}

function brandImageSource(settings=state.settings) {
  return settings.brandImageData || "assets/name-bg.jpg";
}

function applyAppearance(settings=state.settings) {
  const dark=Boolean(settings.darkMode);
  const theme=THEMES.find(item=>item.key===settings.themeKey)||THEMES[0];
  const [primary,primary2,accent,teal]=theme.colors;
  const intensity=Math.min(34,Math.max(12,Number(settings.themeIntensity)||20));
  const root=document.documentElement.style;
  document.body.classList.toggle("dark",dark);
  document.body.dataset.theme=theme.key;
  root.setProperty("--primary",primary);
  root.setProperty("--primary-2",primary2);
  root.setProperty("--accent",accent);
  root.setProperty("--teal",teal);
  root.setProperty("--font",interfaceFontValue(settings.uiFont));
  root.setProperty("--plan-font",planFontValue(settings.planFont));
  root.setProperty("--theme-intensity",`${intensity}%`);
  if(dark){
    root.setProperty("--bg",`color-mix(in srgb, ${primary} ${Math.min(38,intensity+9)}%, #07101b)`);
    root.setProperty("--surface",`color-mix(in srgb, ${primary2} ${Math.min(40,intensity+8)}%, #121b27)`);
    root.setProperty("--surface-2",`color-mix(in srgb, ${primary2} ${Math.min(52,intensity+18)}%, #152232)`);
    root.setProperty("--surface-strong",`color-mix(in srgb, ${primary2} ${Math.min(62,intensity+26)}%, #18283a)`);
    root.setProperty("--text","#f1f5f9");
    root.setProperty("--muted",`color-mix(in srgb, ${primary2} 24%, #c7d2df)`);
    root.setProperty("--border",`color-mix(in srgb, ${primary2} 48%, #344759)`);
  }else{
    root.setProperty("--bg",`color-mix(in srgb, ${primary} ${intensity}%, #f2f6fa)`);
    root.setProperty("--surface",`color-mix(in srgb, ${primary2} ${Math.max(10,intensity-7)}%, #ffffff)`);
    root.setProperty("--surface-2",`color-mix(in srgb, ${primary2} ${Math.min(38,intensity+3)}%, #ffffff)`);
    root.setProperty("--surface-strong",`color-mix(in srgb, ${primary2} ${Math.min(48,intensity+11)}%, #ffffff)`);
    root.setProperty("--text","#172332");
    root.setProperty("--muted",`color-mix(in srgb, ${primary} 64%, #788696)`);
    root.setProperty("--border",`color-mix(in srgb, ${primary2} ${Math.min(44,intensity+14)}%, #dce4ec)`);
  }
  const brand=brandImageSource(settings);
  root.setProperty("--brand-image",`url("${brand.replaceAll('"',"%22")}")`);
  const shell=document.querySelector(".app-shell");
  if(shell)shell.classList.toggle("no-watermark",!settings.backgroundEnabled);
  const banner=document.querySelector(".teacher-name-banner");
  if(banner){banner.src=brand;banner.alt=settings.teacherName||"هوية المدرسة";}
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content",dark?"#0e1723":primary);
}

function applySettings() {
  applyAppearance(state.settings);
  if(el("school-name"))el("school-name").textContent=state.settings.schoolName;
  if(el("academic-year"))el("academic-year").textContent=state.settings.academicYear;
  try { window.Android?.setScreenProtection?.(Boolean(state.settings.screenProtectionEnabled)); } catch { /* المتصفح لا يملك حماية شاشة Android */ }
}

function fileAsDataURL(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result||""));
    reader.onerror=()=>reject(new Error("تعذر قراءة الصورة"));
    reader.readAsDataURL(file);
  });
}

async function optimizeBrandImage(file) {
  if(!file?.type?.startsWith("image/"))throw new Error("اختر ملف صورة صالحاً");
  if(file.size>8*1024*1024)throw new Error("حجم الصورة أكبر من 8 ميغابايت");
  const source=await fileAsDataURL(file);
  const image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error("تعذر فتح الصورة"));image.src=source;});
  const maxWidth=1400,maxHeight=600,scale=Math.min(1,maxWidth/image.naturalWidth,maxHeight/image.naturalHeight);
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/jpeg",.86);
}

async function showAuth() {
  el("app").classList.add("hidden");
  const screen = el("auth-screen");
  screen.classList.remove("hidden");
  const first = !state.security.configured;
  const lockedMs = Number(state.security.lockedUntil || 0) - Date.now();
  screen.innerHTML = `
    <section class="auth-card">
      <div class="auth-logo">📘</div>
      <h1>مساعد المعلم</h1>
      <p>${first ? "تهيئة حساب المدير لأول مرة" : "تسجيل دخول المدير"}</p>
      <form id="auth-form">
        <div class="field"><label>اسم المستخدم</label><input name="username" required ${first ? "" : "readonly"} value="${escapeHTML(state.security.username)}" autocomplete="username"></div>
        <div class="field"><label>${first ? "أنشئ كلمة مرور جديدة" : "كلمة المرور"}</label><input name="password" type="password" required minlength="${first?8:6}" autocomplete="${first ? "new-password" : "current-password"}"></div>
        ${first ? '<div class="field"><label>تأكيد كلمة المرور</label><input name="confirm" type="password" required minlength="8" autocomplete="new-password"></div>' : ""}
        <p id="auth-error" class="error-text">${lockedMs > 0 ? `الدخول مقفل مؤقتاً. حاول بعد ${Math.ceil(lockedMs/60000)} دقيقة.` : ""}</p>
        <button class="btn primary block" type="submit" ${lockedMs > 0 ? "disabled" : ""}>${first ? "حفظ وبدء الاستخدام" : "دخول"}</button>
      </form>
      ${!first && state.settings.biometricEnabled && window.Android?.requestBiometricUnlock ? '<button id="biometric-login" class="btn secondary block" style="margin-top:9px">🔏 الدخول بالبصمة</button>' : ""}
      ${!first ? '<button id="recover-account" class="btn secondary block" style="margin-top:9px">استعادة الدخول برمز الطوارئ</button>' : ""}
      <p class="hint">لا تُحفظ كلمة المرور كنص مقروء. احتفظ بنسخة احتياطية من بياناتك بصورة دورية.</p>
    </section>`;
  el("auth-form").addEventListener("submit", async event => {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const username = String(fd.get("username") || "").trim();
    const password = String(fd.get("password") || "");
    if (first && password !== String(fd.get("confirm") || "")) {
      el("auth-error").textContent = "كلمتا المرور غير متطابقتين.";
      return;
    }
    const passwordValid = first ? false : await verifySecret(password,state.security.passwordHash,state.security.passwordSalt,state.security.passwordIterations);
    if (!first && (username !== state.security.username || !passwordValid)) {
      state.security.failedAttempts = Number(state.security.failedAttempts || 0) + 1;
      if (state.security.failedAttempts >= 5) {
        state.security.failedAttempts = 0;
        state.security.lockoutLevel = Math.min(3, Number(state.security.lockoutLevel || 0) + 1);
        const minutes = [5, 15, 30][state.security.lockoutLevel - 1];
        state.security.lockedUntil = Date.now() + minutes * 60 * 1000;
        persist();
        el("auth-error").textContent = `تم قفل الدخول لمدة ${minutes} دقيقة بعد المحاولات الخاطئة.`;
        event.currentTarget.querySelector("button[type=submit]").disabled = true;
      } else {
        persist();
        el("auth-error").textContent = `اسم المستخدم أو كلمة المرور غير صحيحة. المحاولات المتبقية: ${5-state.security.failedAttempts}`;
      }
      return;
    }
    if (first) {
      const recoveryCode = createRecoveryCode();
      const passwordRecord=await createSecretRecord(password),recoveryRecord=await createSecretRecord(recoveryCode.replaceAll("-",""));
      state.security = {
        username,
        passwordHash:passwordRecord.hash,
        passwordSalt:passwordRecord.salt,
        passwordIterations:passwordRecord.iterations,
        recoveryHash:recoveryRecord.hash,
        recoverySalt:recoveryRecord.salt,
        recoveryIterations:recoveryRecord.iterations,
        hashAlgorithm:"PBKDF2-SHA256",
        configured:true,
        mustChangePassword:false,
        failedAttempts:0,
        lockoutLevel:0,
        lockedUntil:0
      };
      logOperation("تهيئة حساب المدير", `اسم المستخدم: ${username}`);
      alert(`رمز استرداد الحساب:\n${recoveryCode}\n\nاكتبه في مكان آمن؛ لن يظهر مرة أخرى.`);
    } else if (!state.security.passwordSalt) {
      const passwordRecord=await createSecretRecord(password);
      state.security.passwordHash=passwordRecord.hash;
      state.security.passwordSalt=passwordRecord.salt;
      state.security.passwordIterations=passwordRecord.iterations;
      state.security.hashAlgorithm="PBKDF2-SHA256";
      logOperation("ترقية حماية الحساب", "تمت ترقية بصمة كلمة المرور القديمة تلقائياً");
    }
    if(!first&&!state.security.mustChangePassword&&!state.security.recoveryHash){const recoveryCode=createRecoveryCode(),recoveryRecord=await createSecretRecord(recoveryCode.replaceAll("-",""));state.security.recoveryHash=recoveryRecord.hash;state.security.recoverySalt=recoveryRecord.salt;state.security.recoveryIterations=recoveryRecord.iterations;alert(`رمز استرداد الحساب:\n${recoveryCode}\n\nاكتبه في مكان آمن؛ لن يظهر مرة أخرى.`);}
    state.security.failedAttempts = 0;
    state.security.lockoutLevel = 0;
    state.security.lockedUntil = 0;
    if (!first && state.security.mustChangePassword) {
      persist();
      showMandatoryPasswordChange(password);
      return;
    }
    persist();
    sessionStorage.setItem("moalem_session", "1");
    startApp();
  });
  el("recover-account")?.addEventListener("click", showRecoveryForm);
  el("biometric-login")?.addEventListener("click", () => {
    try { window.Android?.requestBiometricUnlock?.(); }
    catch { toast("تعذر تشغيل البصمة؛ استخدم كلمة المرور"); }
  });
}

function createRecoveryCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(12);
  if (globalThis.crypto?.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i=0;i<bytes.length;i++) bytes[i]=Math.floor(Math.random()*256);
  const raw = [...bytes].map(b => chars[b % chars.length]).join("");
  return raw.match(/.{1,4}/g).join("-");
}

function showRecoveryForm() {
  const screen = el("auth-screen");
  screen.innerHTML = `<section class="auth-card"><div class="auth-logo">🔐</div><h1>استعادة الحساب</h1><p>أدخل رمز الطوارئ الذي ظهر عند الإعداد الأول</p><form id="recovery-form"><div class="field"><label>رمز الاسترداد</label><input name="code" required autocomplete="off"></div><div class="field"><label>كلمة المرور الجديدة</label><input name="password" type="password" minlength="8" required></div><div class="field"><label>تأكيد كلمة المرور</label><input name="confirm" type="password" minlength="8" required></div><p id="recovery-error" class="error-text"></p><button class="btn primary block">تغيير كلمة المرور</button></form><button id="back-login" class="btn secondary block" style="margin-top:9px">العودة للدخول</button></section>`;
  el("back-login").onclick = showAuth;
  el("recovery-form").onsubmit = async event => {
    event.preventDefault(); const fd = new FormData(event.currentTarget);
    const password = String(fd.get("password") || "");
    if (password !== String(fd.get("confirm") || "")) { el("recovery-error").textContent = "كلمتا المرور غير متطابقتين."; return; }
    const code = String(fd.get("code") || "").replaceAll("-", "").trim().toUpperCase();
    if (!await verifySecret(code,state.security.recoveryHash,state.security.recoverySalt,state.security.recoveryIterations)) { el("recovery-error").textContent = "رمز الاسترداد غير صحيح."; return; }
    const record=await createSecretRecord(password);
    state.security.passwordHash=record.hash;state.security.passwordSalt=record.salt;state.security.passwordIterations=record.iterations;state.security.hashAlgorithm="PBKDF2-SHA256";state.security.failedAttempts=0;state.security.lockedUntil=0;
    logOperation("استعادة حساب المدير", "تم تغيير كلمة المرور برمز الطوارئ");
    alert("تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن."); showAuth();
  };
}

function showMandatoryPasswordChange(currentPassword) {
  const screen = el("auth-screen");
  screen.classList.remove("hidden");
  screen.innerHTML = `<section class="auth-card"><div class="auth-logo">🛡️</div><h1>ترقية حماية الحساب</h1><p>يجب إنشاء كلمة مرور جديدة قبل متابعة استخدام البيانات القديمة.</p><form id="mandatory-password-form"><div class="field"><label>اسم المستخدم</label><input name="username" required minlength="4" value="${escapeHTML(state.security.username)}"></div><div class="field"><label>كلمة المرور الجديدة</label><input name="password" type="password" minlength="8" required></div><div class="field"><label>تأكيد كلمة المرور</label><input name="confirm" type="password" minlength="8" required></div><p id="mandatory-error" class="error-text"></p><button class="btn primary block">حفظ الحماية الجديدة</button></form></section>`;
  el("mandatory-password-form").onsubmit = async event => {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const username = String(fd.get("username") || "").trim();
    const password = String(fd.get("password") || "");
    if (username.length < 4) { el("mandatory-error").textContent = "اسم المستخدم قصير جداً."; return; }
    if (password === currentPassword) { el("mandatory-error").textContent = "اختر كلمة مرور مختلفة عن كلمة المرور القديمة."; return; }
    if (password !== String(fd.get("confirm") || "")) { el("mandatory-error").textContent = "كلمتا المرور غير متطابقتين."; return; }
    const passwordRecord = await createSecretRecord(password);
    const recoveryCode = createRecoveryCode();
    const recoveryRecord = await createSecretRecord(recoveryCode.replaceAll("-",""));
    Object.assign(state.security, {
      username,
      passwordHash:passwordRecord.hash,
      passwordSalt:passwordRecord.salt,
      passwordIterations:passwordRecord.iterations,
      recoveryHash:recoveryRecord.hash,
      recoverySalt:recoveryRecord.salt,
      recoveryIterations:recoveryRecord.iterations,
      mustChangePassword:false,
      failedAttempts:0,
      lockoutLevel:0,
      lockedUntil:0
    });
    logOperation("ترقية حماية الحساب", "تغيير بيانات الدخول القديمة وإنشاء رمز استرداد جديد");
    alert(`رمز استرداد الحساب الجديد:\n${recoveryCode}\n\nاكتبه في مكان آمن؛ لن يظهر مرة أخرى.`);
    sessionStorage.setItem("moalem_session", "1");
    startApp();
  };
}

function lockSession(reason = "انتهت مهلة الجلسة") {
  clearTimeout(sessionGuardTimer);
  sessionGuardTimer = null;
  sessionStorage.removeItem("moalem_session");
  sessionStorage.removeItem("moalem_background_at");
  if (!el("app")?.classList.contains("hidden")) {
    showAuth();
    toast(reason);
  }
}

function resetSessionGuard() {
  clearTimeout(sessionGuardTimer);
  if (sessionStorage.getItem("moalem_session") !== "1") return;
  const minutes = Number(state.settings.sessionTimeoutMinutes || 0);
  if (minutes <= 0) return;
  sessionGuardTimer = setTimeout(() => lockSession(), minutes * 60 * 1000);
}

function bindSessionGuard() {
  if (sessionGuardBound) { resetSessionGuard(); return; }
  sessionGuardBound = true;
  ["pointerdown","keydown","touchstart"].forEach(type => document.addEventListener(type, resetSessionGuard, {passive:true}));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      sessionStorage.setItem("moalem_background_at", String(Date.now()));
      return;
    }
    const backgroundAt = Number(sessionStorage.getItem("moalem_background_at") || 0);
    const minutes = Number(state.settings.sessionTimeoutMinutes || 0);
    sessionStorage.removeItem("moalem_background_at");
    if (minutes > 0 && backgroundAt && Date.now() - backgroundAt >= minutes * 60 * 1000) lockSession();
    else resetSessionGuard();
  });
  resetSessionGuard();
}

window.__biometricResult = success => {
  if (!success) { toast("لم يتم التحقق بالبصمة؛ استخدم كلمة المرور"); return; }
  sessionStorage.setItem("moalem_session", "1");
  startApp();
};

function startApp() {
  el("auth-screen").classList.add("hidden");
  el("app").classList.remove("hidden");
  applySettings();
  ensurePrimaryClasses();
  ensureAutomaticSafetySnapshot();
  bindGlobalEvents();
  bindSessionGuard();
  generateAbsenceAlerts(false);
  generateSmartAlerts(false);
  ensureDailyAttendanceReminder();
  syncNativeBellSchedule();
  navigate("home");
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./sw.js").catch(() => {});
}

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
  const incomplete=state.classes.filter(c=>{const pupils=state.students.filter(s=>s.classId===c.id);const rec=state.attendance[`${date}|${c.id}`]||{};return pupils.length&&pupils.some(s=>!rec[s.id]||rec[s.id].status==="غير مسجل");});
  if(!incomplete.length)return;
  const marker=`attendance:${date}`;
  if(!state.notifications.some(n=>n.marker===marker)){
    state.notifications.unshift({id:uid("nt"),marker,at:new Date().toISOString(),title:"تسجيل الحضور اليومي",message:`توجد ${incomplete.length} صفوف لم يكتمل تسجيل حضورها اليوم.`,kind:"warning",read:false});persist();
  }
}

function bindGlobalEvents() {
  if (document.body.dataset.bound) return;
  document.body.dataset.bound = "1";
  document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.route)));
  el("settings-button").addEventListener("click", openSettings);
  el("alerts-button").addEventListener("click", openAlerts);
  document.addEventListener("click", event => {
    const target = event.target.closest("[data-go]");
    if (target) {
      const context = {};
      if (target.dataset.subject) context.subject = target.dataset.subject;
      if (target.dataset.grade) context.classId = state.classes.find(c=>c.grade===target.dataset.grade)?.id || "";
      navigate(target.dataset.go, context);
    }
  });
}

function navigate(route, context = {}) {
  currentRoute = route;
  routeContext = context;
  const rootRoute = ["attendance","dailyCheckin","studentProfile","grades","homework","behavior","importStudents"].includes(route) ? "classes" : ["schedule","todaySchedule","teacherSchedules","scheduleSettings","scheduleGenerator","releases","monitors","calendar","substitutions"].includes(route) ? "timetable" : ["subjectsPeriods","curriculumDocuments","pdfReader","gradeMaterials","aiPlanner","smartTools","plans"].includes(route) ? "materials" : ["reports","operations","announcements","schoolYear","dataSafety"].includes(route) ? "" : route;
  document.querySelectorAll(".nav-item").forEach(btn => btn.classList.toggle("active", btn.dataset.route === rootRoute));
  const renders = {home:renderHome, materials:renderMaterials, curriculumDocuments:renderCurriculumDocuments, pdfReader:renderPdfReader, gradeMaterials:renderGradeMaterials, aiPlanner:renderAIPlanner, smartTools:renderSmartTools, timetable:renderTimetable, todaySchedule:renderTodaySchedule, teacherSchedules:renderTeacherSchedules, scheduleSettings:renderScheduleSettings, subjectsPeriods:renderSubjectsPeriods, scheduleGenerator:renderScheduleGenerator, schedule:renderWeeklySchedule, classes:renderClasses, attendance:renderAttendance, dailyCheckin:renderDailyCheckin, studentProfile:renderStudentProfile, importStudents:renderImportStudents, grades:renderGrades, gradebook:renderGradebook, homework:renderHomework, behavior:renderBehavior, plans:renderPlans, releases:renderReleases, monitors:renderMonitors, calendar:renderCalendar, substitutions:renderSubstitutions, schoolYear:renderSchoolYear, dataSafety:renderDataSafety, reports:renderReports, operations:renderOperations, announcements:renderAnnouncements, more:renderMore};
  (renders[route] || renderHome)();
  el("main-content").focus({preventScroll:true});
  window.scrollTo({top:0, behavior:"smooth"});
}

function refreshBadge() {
  if (!el("alerts-badge")) return;
  const count = state.notifications.filter(n => !n.read).length;
  el("alerts-badge").textContent = String(count);
  el("alerts-badge").classList.toggle("hidden", !count);
}

function classLabel(c) {
  return c ? `الصف ${c.grade}` : "غير محدد";
}

const MAX_CLASS_SUBJECTS = 10;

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
  if (rows.length) return rows.slice(0, MAX_CLASS_SUBJECTS);
  return Object.entries(cls.subjectQuotas || {}).slice(0, MAX_CLASS_SUBJECTS).map(([subject,weeklyCount])=>({
    id:uid("subject"),
    subject,
    teacherId:teacherForLegacySubject(cls.id,subject),
    weeklyCount:Number(weeklyCount)||0
  }));
}

function classSubjectOptions(cls) {
  const names=classSubjectAssignments(cls).map(row=>row.subject).filter(Boolean);
  return [...new Set([...names,...SUBJECTS])];
}

function allSubjectOptions() {
  const configured=(state.classes||[]).flatMap(cls=>classSubjectAssignments(cls).map(row=>row.subject)).filter(Boolean);
  return [...new Set([...configured,...SUBJECTS])];
}

function classWeeklyTarget(cls) {
  const capacity=Number(state.settings.periodsPerDay)*DAYS.length;
  const stored=Number(cls?.weeklyTarget);
  return stored>0&&stored<=capacity?stored:capacity;
}

function validateClassSubjectConfiguration(sourceRows, requestedTarget, capacity, teachers=state.teachers) {
  const target=Math.max(1,Number(requestedTarget)||capacity);
  if(target>capacity)return {error:`الحد الأعلى ${capacity} حصة وفق أيام وحصص الأسبوع`};
  const rows=sourceRows.map(row=>({
    id:row.id||uid("subject"),
    subject:String(row.subject||"").replace(/\s+/g," ").trim(),
    teacherId:String(row.teacherId||""),
    weeklyCount:Math.max(0,Number(row.weeklyCount)||0)
  })).filter(row=>row.subject||row.weeklyCount||row.teacherId);
  if(!rows.length)return {error:"أضف مادة واحدة على الأقل"};
  if(rows.length>MAX_CLASS_SUBJECTS)return {error:"الحد الأعلى عشر مواد"};
  if(rows.some(row=>!row.subject))return {error:"اكتب اسم المادة في جميع الخانات المستخدمة"};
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
  const before=JSON.stringify(state.classes||[]),source=Array.isArray(state.classes)?state.classes:[];
  const canonical=[],remap=new Map();
  for(const grade of GRADES){
    const matches=source.filter(c=>c.grade===grade);
    const cls=matches[0]||{id:uid("class"),grade,subjectQuotas:{}};
    const quotas={},assignmentMap=new Map();
    for(const item of matches){
      remap.set(item.id,cls.id);
      for(const [subject,count] of Object.entries(item.subjectQuotas||{}))quotas[subject]=Math.max(Number(quotas[subject]||0),Number(count||0));
      for(const row of Array.isArray(item.subjectAssignments)?item.subjectAssignments:[]){
        const subject=String(row.subject||"").trim();if(!subject||assignmentMap.has(subject))continue;
        assignmentMap.set(subject,{id:row.id||uid("subject"),subject,teacherId:String(row.teacherId||""),weeklyCount:Math.max(0,Number(row.weeklyCount)||0)});
      }
    }
    cls.grade=grade;cls.section="";cls.shift="متناوب";cls.subjectQuotas=Object.keys(quotas).length?quotas:(cls.subjectQuotas||{});
    for(const [subject,count] of Object.entries(cls.subjectQuotas||{}))if(!assignmentMap.has(subject))assignmentMap.set(subject,{id:uid("subject"),subject,teacherId:teacherForLegacySubject(cls.id,subject),weeklyCount:Number(count)||0});
    for(const subject of SUBJECTS)if(!assignmentMap.has(subject))assignmentMap.set(subject,{id:uid("subject"),subject,teacherId:"",weeklyCount:0});
    cls.subjectAssignments=[...assignmentMap.values()].slice(0,MAX_CLASS_SUBJECTS);
    cls.subjectQuotas=Object.fromEntries(cls.subjectAssignments.filter(row=>row.weeklyCount>0).map(row=>[row.subject,row.weeklyCount]));
    cls.weeklyTarget=classWeeklyTarget(cls);
    if(!cls.primarySubject)cls.primarySubject=defaultSubjectForGrade(grade);
    canonical.push(cls);
  }
  for(const item of source){
    if(!remap.has(item.id))remap.set(item.id,canonical[0].id);
  }
  const mapped=id=>remap.get(id)||id;
  const remapKeyedObject=value=>{
    const output={};
    for(const [key,item] of Object.entries(value||{})){
      const nextKey=key.split("|").map(part=>mapped(part)).join("|");
      output[nextKey]=output[nextKey]&&item&&typeof item==="object"&&!Array.isArray(item)?{...output[nextKey],...item}:item;
    }
    return output;
  };
  state.classes=canonical;
  state.students.forEach(item=>item.classId=mapped(item.classId));
  state.grades.forEach(item=>item.classId=mapped(item.classId));
  state.behavior.forEach(item=>item.classId=mapped(item.classId));
  state.parentContacts.forEach(item=>{if(item.classId)item.classId=mapped(item.classId);});
  state.announcements.forEach(item=>{if(item.classId)item.classId=mapped(item.classId);});
  state.attendance=remapKeyedObject(state.attendance);
  state.homework=remapKeyedObject(state.homework);
  state.dailySessions=remapKeyedObject(state.dailySessions);
  state.schedule=remapKeyedObject(state.schedule);
  state.scheduleHistory.forEach(item=>item.schedule=remapKeyedObject(item.schedule));
  state.substitutions.forEach(item=>{if(item.scheduleKey)item.scheduleKey=item.scheduleKey.split("|").map(part=>mapped(part)).join("|");});
  if(before!==JSON.stringify(state.classes)||[...remap].some(([from,to])=>from!==to))persist();
}

function shiftForSchedulePhase(dayIndex,reversed=false,school="primary") {
  const original = dayIndex <= 1 ? "مسائي" : "صباحي";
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

function defaultSubjectForGrade(grade) {
  if(grade==="الأول")return "الرياضيات";
  if(grade==="الثاني")return "التربية الإسلامية";
  if(["الثالث","الرابع"].includes(grade))return "العلوم";
  return "اللغة العربية";
}

function defaultSubjectForClass(classId) {
  const cls=byId(state.classes,classId);
  return cls?.primarySubject||defaultSubjectForGrade(cls?.grade);
}

function curriculumSubjectMeta(subjectEnum) {
  return CURRICULUM_SUBJECTS.find(item=>item.key===subjectEnum)||{key:subjectEnum,subject:subjectEnum,grade:0,gradeName:"غير محدد",icon:"📄"};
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
    <div class="grid two"><div class="field"><label>اسم المستخدم</label><input name="username" required value="${escapeHTML(state.security.username||"")}" autocomplete="username"></div><div class="field"><label>كلمة المرور</label><input name="password" type="password" required autocomplete="current-password"></div></div>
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
    root.querySelector("#remove-gemini")?.addEventListener("click",()=>{clearGeminiKey();state.settings.aiMode="offline";persist();closeModal();toast("حُذف مفتاح Gemini وبقي المساعد المحلي فعالاً");navigate(currentRoute,routeContext);});
    form.onsubmit=event=>{event.preventDefault();const fd=new FormData(form),mode=String(fd.get("aiMode")),typed=String(fd.get("geminiKey")||"").trim(),remember=fd.get("rememberKey")==="on";if(mode==="gemini"&&typed&&!typed.startsWith("••"))saveGeminiKey(typed,remember);if(mode==="gemini"&&!readGeminiKey()){toast("أدخل مفتاح Gemini أو اختر المساعد المحلي");return;}state.settings.aiMode=mode;state.settings.geminiModel=String(fd.get("geminiModel")||model);state.settings.geminiRememberKey=remember;logOperation("تغيير محرك المساعد الذكي",mode==="gemini"?state.settings.geminiModel:"المساعد المحلي");closeModal();navigate(currentRoute,routeContext);};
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

async function putCurriculumFile(id,file) {
  const db=await openCurriculumDatabase();
  return new Promise((resolve,reject)=>{const tx=db.transaction("pdfs","readwrite");tx.objectStore("pdfs").put(file,id);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};});
}

async function getCurriculumFile(id) {
  const db=await openCurriculumDatabase();
  return new Promise((resolve,reject)=>{const tx=db.transaction("pdfs","readonly"),request=tx.objectStore("pdfs").get(id);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close();});
}

async function removeCurriculumFile(id) {
  const db=await openCurriculumDatabase();
  return new Promise((resolve,reject)=>{const tx=db.transaction("pdfs","readwrite");tx.objectStore("pdfs").delete(id);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};});
}

async function putCurriculumPageText(documentId,page,value) {
  const db=await openCurriculumDatabase(),key=`${documentId}|${page}`;
  return new Promise((resolve,reject)=>{const tx=db.transaction("pageText","readwrite");tx.objectStore("pageText").put(value,key);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};});
}

async function getCurriculumPageText(documentId,page) {
  const db=await openCurriculumDatabase(),key=`${documentId}|${page}`;
  return new Promise((resolve,reject)=>{const tx=db.transaction("pageText","readonly"),request=tx.objectStore("pageText").get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close();});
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

function incompleteDailyClass() {
  return state.classes.find(c=>{
    const pupils=state.students.filter(s=>s.classId===c.id);
    const session=state.dailySessions?.[`${todayISO()}|${c.id}`];
    return pupils.length&&!session?.completed;
  })||state.classes.find(c=>state.students.some(s=>s.classId===c.id));
}

function normalizedTeacherName(value) {
  return String(value||"").replace(/الأستاذ|الاستاذ|المعلم|المدرس/gu,"").replace(/[\sـ]+/gu,"").trim();
}

function renderHome() {
  ensurePrimaryClasses();
  const period = getCurrentPeriod();
  const todayDay = new Intl.DateTimeFormat("ar-IQ", {weekday:"long"}).format(new Date());
  const dayIndex = DAYS.indexOf(todayDay);
  const concurrentLessons=period&&dayIndex>=0?Object.entries(state.schedule).filter(([key])=>{const parts=key.split("|");return parts.length===5&&parts[0]===period.shift&&Number(parts[2])===dayIndex&&Number(parts[3])===period.number;}):[];
  const ownName=normalizedTeacherName(state.settings.teacherName);
  const ownTeacherIds=new Set(state.teachers.filter(teacher=>normalizedTeacherName(teacher.name)===ownName).map(teacher=>teacher.id));
  const lessonScope=state.settings.homeLessonScope==="mine"?"mine":"school";
  const visibleLessons=lessonScope==="mine"?concurrentLessons.filter(([,item])=>ownTeacherIds.has(item.teacherId)||normalizedTeacherName(item.teacher)===ownName):concurrentLessons;
  const incompleteClasses = state.classes.filter(c => {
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
  const availableClasses=state.classes.filter(c=>state.students.some(s=>s.classId===c.id));
  const suggestedClass=incompleteDailyClass()||availableClasses[0]||state.classes[0];
  const savedClass=byId(state.classes,state.settings.homeCheckClassId);
  const dailyClass=savedClass&&state.students.some(s=>s.classId===savedClass.id)?savedClass:suggestedClass;
  const dailyPupils=state.students.filter(s=>s.classId===dailyClass?.id);
  const dailySession=state.dailySessions?.[`${todayISO()}|${dailyClass?.id}`];
  const checkedCount=dailySession?Object.keys(dailySession.records||{}).filter(id=>dailyPupils.some(s=>s.id===id)).length:0;
  const selectedGrades=(Array.isArray(state.settings.homeSubjectGrades)&&state.settings.homeSubjectGrades.length?state.settings.homeSubjectGrades:["الأول","الثاني","الثالث","الرابع"]).filter(grade=>GRADES.includes(grade));
  const homeSubjects=selectedGrades.map(grade=>{
    const cls=state.classes.find(c=>c.grade===grade);
    const subject=defaultSubjectForClass(cls?.id);
    return {grade,cls,subject,emoji:subjectEmoji(subject)};
  });
  const lessonMarkup=visibleLessons.length?visibleLessons.map(([key,item])=>{
    const classId=key.split("|")[1],cls=byId(state.classes,classId);
    return `<article class="current-lesson-card"><strong>${escapeHTML(item.subject||"مادة غير محددة")}</strong><span>${escapeHTML(item.className||classLabel(cls)||"صف غير محدد")}</span><small>${escapeHTML(item.teacher||byId(state.teachers,item.teacherId)?.name||"لم يحدد المعلم")}</small></article>`;
  }).join(""):`<div class="current-lesson-empty">${period?(lessonScope==="mine"?"لا توجد حصة مسجلة باسمك في هذا الوقت.":"لم تُسجل حصص لهذا الوقت."):"راجع جدول اليوم أو أضف خطة جديدة."}</div>`;
  el("main-content").innerHTML = `
    <section class="hero">
      <div class="today">${fmtDate()}</div>
      <h1>${period ? `الحصة ${ordinal(period.number)} – ${period.shift}` : "لا توجد حصة جارية الآن"}</h1>
      ${period?`<div class="period-time-large"><span>البداية</span><strong>${period.start}</strong><i>—</i><span>النهاية</span><strong>${period.end}</strong></div>`:""}
      <div class="current-lesson-heading"><strong>${lessonScope==="mine"?"حصصي الآن":"حصص المدرسة الآن"}</strong><span>${visibleLessons.length} حصة</span></div>
      <div class="current-lesson-list">${lessonMarkup}</div>
      <div class="chip-row"><span class="chip">⏱️ مدة الحصة ${state.settings.periodMinutes} دقيقة</span><span class="chip">📅 ${state.settings.academicYear}</span></div>
    </section>

    <section class="card daily-launch home-daily-check no-print">
      <div class="daily-launch-heading"><span class="daily-launch-icon">👦🏻</span><div><span class="pill success">الحضور + التقييم + الواجب + السلوك</span><h2>تفقّد التلاميذ</h2><p>تسجيل يوم كل تلميذ من شاشة واحدة.</p></div></div>
      <div class="home-check-controls">
        <div class="field"><label>الصف</label><select id="home-check-class">${state.classes.map(c=>`<option value="${c.id}" ${c.id===dailyClass?.id?"selected":""}>${classLabel(c)} — ${state.students.filter(s=>s.classId===c.id).length} تلميذ</option>`).join("")}</select></div>
        <div class="home-check-progress"><strong>${dailySession?.completed?"مكتمل":`${checkedCount}/${dailyPupils.length}`}</strong><small>${dailySession?.completed?"تم اعتماد اليوم":"تم تفقدهم"}</small></div>
      </div>
      <button id="home-start-daily" class="btn primary block compact-check-button">${!dailyPupils.length?"إضافة تلميذ إلى الصف":dailySession?.completed?"مراجعة تفقد اليوم":checkedCount?"متابعة التفقد":"ابدأ تفقد التلاميذ"}</button>
    </section>

    <h2 class="section-title">موجز اليوم</h2>
    <section class="dashboard-grid">
      <article class="card stat-card"><span class="label">إجمالي التلاميذ</span><span class="value">${state.students.length}</span><span class="hint">في ستة صفوف</span></article>
      <article class="card stat-card"><span class="label">حضور غير مكتمل</span><span class="value">${incompleteClasses}</span><span class="hint">صفوف تحتاج تسجيل اليوم</span></article>
      <article class="card stat-card"><span class="label">خطط هذا الشهر</span><span class="value">${state.plans.filter(p => p.date?.slice(0,7) === todayISO().slice(0,7)).length}</span><span class="hint">محفوظة تلقائياً</span></article>
      <article class="card stat-card"><span class="label">تنبيهات جديدة</span><span class="value">${state.notifications.filter(n=>!n.read).length}</span><span class="hint">اضغط الجرس لعرضها</span></article>
    </section>

    ${todayEvents.length||smartCount?`<section class="notice ${smartCount?"warning":""}" style="margin-top:14px"><strong>متابعة اليوم:</strong> ${todayEvents.map(x=>escapeHTML(x.title)).join("، ")||`${smartCount} تنبيهات تعليمية وسلوكية تحتاج مراجعة`}</section>`:""}

    <h2 class="section-title">موادي وتلاميذي</h2>
    <section class="grid two feature-grid">
      ${homeSubjects.map(({grade,subject,emoji}) => `
        <button class="feature-card" data-go="gradebook" data-grade="${grade}" data-subject="${escapeHTML(subject)}">
          <span class="emoji">${emoji}</span><span><strong>${escapeHTML(subject)}</strong><small>الصف ${grade} • المادة المثبتة • تقييم من 10</small></span><span>‹</span>
        </button>`).join("")}
    </section>

    <h2 class="section-title">الأقسام</h2>
    <section class="grid two feature-grid">${features.map(([emoji,title,sub,go]) => `<button class="feature-card" data-go="${go}"><span class="emoji">${emoji}</span><span><strong>${title}</strong><small>${sub}</small></span><span>‹</span></button>`).join("")}</section>`;
  el("home-check-class")?.addEventListener("change",event=>{state.settings.homeCheckClassId=event.target.value;persist();renderHome();});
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
    <section class="materials-stats"><article><strong>${SUBJECTS.length}</strong><span>مواد أساسية</span></article><article><strong>${readyBooks}/${Math.max(CURRICULUM_BOOK_CATALOG.length,localBooks)}</strong><span>كتب جاهزة</span></article><article><strong>${aiPlans}</strong><span>خطط ذكية</span></article></section>
    <section class="materials-actions">
      <button class="material-action-card" data-go="curriculumDocuments"><span>📚</span><div><strong>إدارة الكتب والمناهج</strong><small>رفع ملفات PDF وفهرستها إلى مفاهيم</small></div><b>‹</b></button>
      <button class="material-action-card featured" data-go="aiPlanner"><span>✨</span><div><strong>توليد خطة بالذكاء الاصطناعي</strong><small>10 طرائق و3 مسارات متمايزة</small></div><b>‹</b></button>
      <button class="material-action-card" data-go="plans"><span>📝</span><div><strong>الخطط الدراسية المحفوظة</strong><small>اليومية والخماسية والخطط الورقية</small></div><b>‹</b></button>
      <button class="material-action-card" data-go="subjectsPeriods"><span>🔁</span><div><strong>مواد وحصص الصفوف</strong><small>عشر مواد مع النسخ إلى الصفوف الستة</small></div><b>‹</b></button>
    </section>
    <h2 class="section-title">المواد حسب الصف</h2>
    <section class="grade-material-grid">${GRADES.map((grade,index)=>{const count=(state.curriculumDocuments||[]).filter(item=>Number(item.gradeLevel)===index+1).length;return `<button class="grade-material-card" data-material-grade="${index+1}"><span>${index+1}</span><div><strong>الصف ${grade}</strong><small>${SUBJECTS.length} مواد • ${count} كتاب مرفوع</small></div><b>‹</b></button>`;}).join("")}</section>
    <section class="card backend-status ${backendIsConnected()?"connected":""}"><div><strong>${backendIsConnected()?"المحرك متصل":"المحرك غير متصل"}</strong><small>${backendIsConnected()?escapeHTML(normalizedBackendUrl()):"يمكن إدارة المواد محلياً؛ التوليد والفهرسة يحتاجان خادماً منشوراً."}</small></div><button id="materials-connect" class="btn ${backendIsConnected()?"secondary":"primary"}">${backendIsConnected()?"إدارة الاتصال":"ربط الخادم"}</button></section>`;
  el("materials-connect").onclick=openBackendConnection;
  document.querySelectorAll("[data-material-grade]").forEach(button=>button.onclick=()=>navigate("gradeMaterials",{gradeLevel:Number(button.dataset.materialGrade)}));
}

function gradeLabelFromNumber(gradeLevel) {return GRADES[Math.max(1,Math.min(6,Number(gradeLevel)||1))-1];}

function renderGradeMaterials() {
  const gradeLevel=Math.max(1,Math.min(6,Number(routeContext.gradeLevel)||1)),grade=gradeLabelFromNumber(gradeLevel),cls=state.classes.find(item=>item.grade===grade)||state.classes[gradeLevel-1];
  const assignments=classSubjectAssignments(cls),localDocuments=(state.curriculumDocuments||[]).filter(item=>Number(item.gradeLevel)===gradeLevel);
  const subjectRows=SUBJECTS.map(subject=>{const row=assignments.find(item=>item.subject===subject),teacher=byId(state.teachers,row?.teacherId),curriculum=CURRICULUM_SUBJECTS.find(item=>item.grade===gradeLevel&&item.subject===subject);return `<article class="grade-subject-row"><span>${subjectEmoji(subject)}</span><div><strong>${escapeHTML(subject)}</strong><small>${teacher?escapeHTML(teacher.name):"لم يحدد المعلم"} • ${Number(row?.weeklyCount)||0} حصة أسبوعية</small></div><div class="grade-subject-tail"><b>${Number(row?.weeklyCount)||0}</b>${curriculum?`<button class="btn small secondary no-print" data-grade-subject-plan="${curriculum.key}">خطة</button>`:""}</div></article>`;}).join("");
  const bookRows=localDocuments.map(item=>`<article class="curriculum-book ${item.status==="LOCAL_INDEXED"?"ready":""}"><span class="curriculum-book-icon">${curriculumSubjectMeta(item.subjectEnum).icon}</span><div><strong>${escapeHTML(item.title)}</strong><small>${curriculumRoleLabel(item.role)} • ${curriculumStatusLabel(item.status)}</small><span class="pill">${Number(item.pageCount)||0} صفحة</span><span class="pill">${Number(item.nodeCount)||0} مقطع</span></div><div class="curriculum-book-actions no-print"><button class="btn small primary" data-grade-book-read="${item.id}">قراءة</button><button class="btn small secondary" data-grade-book-index="${item.id}">فهرسة</button><button class="btn small secondary" data-grade-book-plan="${item.id}">خطة</button></div></article>`).join("");
  el("main-content").innerHTML=`${renderHeader(`مواد الصف ${grade}`, "المناهج والمفاهيم وربط الصف والخطة والجدول")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد الدراسية</button><button id="grade-material-settings" class="btn primary">⚙️ مواد وحصص هذا الصف</button><button id="grade-open-books" class="btn secondary">📚 إدارة الكتب</button></div>
    <nav class="grade-tabs" aria-label="اختيار الصف">${GRADES.map((name,index)=>`<button class="${index+1===gradeLevel?"active":""}" data-grade-tab="${index+1}">${index+1}<small>${name}</small></button>`).join("")}</nav>
    <section class="card grade-material-summary"><div><span class="pill success">الصف ${grade}</span><h2>${assignments.length} مواد مرتبطة</h2><p>${localDocuments.length} كتاب محفوظ • ترتبط هذه الصفحة بسجل الصف والخطة اليومية والحصة في الجدول.</p></div><span>${gradeLevel}</span></section>
    <section class="grade-integration-actions no-print"><button id="grade-open-class" class="btn secondary">👦🏻 التلاميذ والمتابعة</button><button id="grade-open-plans" class="btn secondary">📝 الخطط الدراسية</button><button id="grade-open-schedule" class="btn secondary">🗓️ الجدول اليومي</button></section>
    <h2 class="section-title">مواد الصف</h2><section class="grade-subject-list">${subjectRows}</section>
    <h2 class="section-title">الكتب والفهرسة المحلية</h2><section id="grade-curriculum-outline">${localDocuments.length?bookRows:emptyState("📖","لا توجد كتب محفوظة لهذا الصف","ارفع الكتاب من إدارة الكتب. تعمل المواد العشر حتى عند عدم توفر كتاب PDF.")}</section>`;
  document.querySelectorAll("[data-grade-tab]").forEach(button=>button.onclick=()=>navigate("gradeMaterials",{gradeLevel:Number(button.dataset.gradeTab)}));
  el("grade-material-settings").onclick=()=>cls?openClassQuota(cls):toast("تعذر العثور على الصف");
  el("grade-open-books").onclick=()=>navigate("curriculumDocuments");
  el("grade-open-class").onclick=()=>cls?navigate("classes",{classId:cls.id}):toast("تعذر العثور على الصف");
  el("grade-open-plans").onclick=()=>navigate("plans",{subject:cls?.primarySubject||defaultSubjectForGrade(grade)});
  el("grade-open-schedule").onclick=()=>navigate("todaySchedule");
  document.querySelectorAll("[data-grade-subject-plan]").forEach(button=>button.onclick=()=>navigate("aiPlanner",{subjectEnum:button.dataset.gradeSubjectPlan}));
  document.querySelectorAll("[data-grade-book-read]").forEach(button=>button.onclick=()=>navigate("pdfReader",{documentId:button.dataset.gradeBookRead,page:1}));
  document.querySelectorAll("[data-grade-book-index]").forEach(button=>button.onclick=()=>indexCurriculumDocument(button.dataset.gradeBookIndex,button));
  document.querySelectorAll("[data-grade-book-plan]").forEach(button=>{button.onclick=()=>{const book=byId(state.curriculumDocuments,button.dataset.gradeBookPlan);navigate("aiPlanner",{subjectEnum:book?.subjectEnum||"",gradeLevel:book?.gradeLevel||gradeLevel});};});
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

function renderCurriculumDocuments() {
  const documents=state.curriculumDocuments||[];
  const rows=CURRICULUM_BOOK_CATALOG.map((catalog,index)=>{
    const meta=curriculumSubjectMeta(catalog.subjectEnum),document=documents.find(item=>item.catalogTitle===catalog.title||item.title===catalog.title);
    const status=document?.status||"PENDING";
    return `<article class="curriculum-book ${status==="READY"?"ready":""}"><span class="curriculum-book-icon">${meta.icon}</span><div><strong>${escapeHTML(catalog.title)}</strong><small>${curriculumRoleLabel(catalog.role)} • الصف ${meta.gradeName}</small><span class="pill ${status==="READY"?"success":status==="FAILED"?"warning":""}">${curriculumStatusLabel(status)}</span>${document?.nodeCount?`<span class="pill">${document.nodeCount} مفهوم</span>`:""}${document?.error?`<p class="field-error">${escapeHTML(document.error)}</p>`:""}</div><div class="curriculum-book-actions">${document?`<button class="btn small secondary" data-book-open="${document.id}">فتح</button><button class="btn small danger" data-book-delete="${document.id}">حذف</button>`:`<button class="btn small primary" data-book-upload="${index}">رفع PDF</button>`}</div></article>`;
  }).join("");
  const extras=documents.filter(item=>!CURRICULUM_BOOK_CATALOG.some(book=>book.title===item.catalogTitle||book.title===item.title)).map(item=>{const meta=curriculumSubjectMeta(item.subjectEnum);return `<article class="curriculum-book ${item.status==="READY"?"ready":""}"><span class="curriculum-book-icon">${meta.icon}</span><div><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.fileName||"")} • ${curriculumRoleLabel(item.role)}</small><span class="pill">${curriculumStatusLabel(item.status)}</span></div><div class="curriculum-book-actions"><button class="btn small secondary" data-book-open="${item.id}">فتح</button><button class="btn small danger" data-book-delete="${item.id}">حذف</button></div></article>`;}).join("");
  el("main-content").innerHTML=`${renderHeader("الكتب والمناهج", "الكتب الرسمية وكتب النشاط والتمرينات")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="materials">→ المواد الدراسية</button><button id="upload-curriculum" class="btn primary">＋ رفع كتاب PDF</button><button id="index-all-curriculum" class="btn secondary">⚡ فهرسة جميع الكتب</button><button id="sync-curriculum" class="btn secondary">🔄 مزامنة الخادم</button></div>
    <div class="notice"><strong>الحفظ الآمن:</strong> يحفظ الملف المختار على الجهاز أولاً، ثم يرفعه إلى الخادم للفهرسة. لا تُرسل الكتب إلى الذكاء الاصطناعي كاملة؛ يُسترجع فقط المقطع المرتبط بالدرس.</div>
    <section class="curriculum-book-list">${rows}${extras}</section>`;
  el("upload-curriculum").onclick=()=>openCurriculumUpload();
  el("index-all-curriculum").onclick=indexAllCurriculumDocuments;
  el("sync-curriculum").onclick=syncCurriculumDocuments;
  document.querySelectorAll("[data-book-upload]").forEach(button=>button.onclick=()=>openCurriculumUpload(CURRICULUM_BOOK_CATALOG[Number(button.dataset.bookUpload)]));
  document.querySelectorAll("[data-book-open]").forEach(button=>button.onclick=()=>openStoredCurriculum(button.dataset.bookOpen));
  document.querySelectorAll("[data-book-delete]").forEach(button=>button.onclick=()=>deleteCurriculumDocument(button.dataset.bookDelete));
}

async function indexAllCurriculumDocuments() {
  if(!backendIsConnected()){openBackendConnection();return;}
  const pending=(state.curriculumDocuments||[]).filter(item=>item.status!=="READY"),button=el("index-all-curriculum");
  if(!pending.length){toast("جميع الكتب المحفوظة مفهرسة بالفعل");return;}
  button.disabled=true;let completed=0,failed=0;
  for(const item of pending){button.textContent=`فهرسة ${completed+failed+1}/${pending.length}: ${item.title}`;const file=await getCurriculumFile(item.id).catch(()=>null);if(!file){item.error="نسخة PDF غير موجودة على هذا الجهاز";failed++;continue;}await uploadCurriculumDocument(item,file);if(item.status==="READY")completed++;else failed++;}
  persist();logOperation("فهرسة جميع الكتب المحفوظة",`${completed} ناجح • ${failed} متعذر`);notify("اكتملت فهرسة المناهج",`تمت فهرسة ${completed} كتاب${failed?`، وتعذر ${failed}`:""}.`);if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();
}

function openCurriculumUpload(catalog=null) {
  const selected=catalog?.subjectEnum||CURRICULUM_SUBJECTS[0].key;
  openModal("رفع كتاب أو نشاط PDF",`<form id="curriculum-upload-form">
    <div class="grid two"><div class="field"><label>المادة والصف</label><select name="subjectEnum">${CURRICULUM_SUBJECTS.map(item=>`<option value="${item.key}" ${item.key===selected?"selected":""}>${item.subject} – الصف ${item.gradeName}</option>`).join("")}</select></div><div class="field"><label>نوع الكتاب</label><select name="role"><option value="TEXTBOOK" ${catalog?.role==="TEXTBOOK"?"selected":""}>كتاب المنهج</option><option value="ACTIVITY_BOOK" ${catalog?.role==="ACTIVITY_BOOK"?"selected":""}>كتاب النشاط</option><option value="EXERCISE_BOOK" ${catalog?.role==="EXERCISE_BOOK"?"selected":""}>كتاب التمرينات</option></select></div></div>
    <div class="field"><label>عنوان الكتاب</label><input name="title" required value="${escapeHTML(catalog?.title||"")}" placeholder="مثال: كتاب العلوم – الصف الثالث"></div>
    <div class="field"><label>ملف PDF</label><input name="file" type="file" accept="application/pdf,.pdf" required><span class="hint">الحد الأعلى 50 ميغابايت للملف الواحد.</span></div>
    <div class="form-actions"><button class="btn primary" type="submit">حفظ${backendIsConnected()?" ورفع وفهرسة":" على الجهاز"}</button></div>
  </form>`,root=>{
    root.querySelector("#curriculum-upload-form").onsubmit=async event=>{
      event.preventDefault();const button=event.submitter,fd=new FormData(event.currentTarget),file=fd.get("file");
      if(!(file instanceof File)||!file.name.toLowerCase().endsWith(".pdf")){toast("اختر ملف PDF صحيحاً");return;}
      if(file.size>50*1024*1024){toast("حجم الملف أكبر من 50 ميغابايت");return;}
      const meta=curriculumSubjectMeta(String(fd.get("subjectEnum"))),id=uid("book");
      const item={id,title:String(fd.get("title")||"").trim(),catalogTitle:catalog?.title||"",subjectEnum:meta.key,gradeLevel:meta.grade,role:String(fd.get("role")),fileName:file.name,sizeBytes:file.size,status:"LOCAL_READY",uploadedAt:new Date().toISOString(),serverDocumentId:"",nodeCount:0,error:""};
      button.disabled=true;button.textContent="جارٍ حفظ الكتاب...";
      try{await putCurriculumFile(id,file);state.curriculumDocuments.push(item);logOperation("حفظ كتاب منهجي",`${item.title} • ${item.fileName}`);closeModal();if(backendIsConnected())await uploadCurriculumDocument(item,file);else{notify("كتاب محفوظ",`${item.title} محفوظ على الجهاز وبانتظار ربط الخادم للفهرسة.`);renderCurriculumDocuments();}}
      catch(error){toast(error.message);button.disabled=false;button.textContent="حفظ الكتاب";}
    };
  });
}

async function uploadCurriculumDocument(item,providedFile=null) {
  let file=providedFile;try{
    if(!backendIsConnected())throw new Error("اربط خادم الذكاء الاصطناعي أولاً");
    file=file||await getCurriculumFile(item.id);if(!file)throw new Error("تعذر العثور على نسخة PDF المحفوظة");
    item.status="UPLOADING";item.error="";persist();if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();
    const query=new URLSearchParams({subject:item.subjectEnum,grade_level:String(item.gradeLevel),title:item.title}),body=new FormData();body.append("file",file,item.fileName||"curriculum.pdf");
    const document=await backendRequest(`/api/v1/curriculum/documents?${query}`,{method:"POST",body});
    item.serverDocumentId=document.document_id;item.status="PROCESSING";persist();if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();
    const processed=await backendRequest(`/api/v1/curriculum/documents/${document.document_id}/process`,{method:"POST",body:{ocr_mode:"auto",document_role:item.role}});
    item.status="READY";item.nodeCount=processed.nodeCount;item.ocrUsed=processed.ocrUsed;item.processedAt=new Date().toISOString();
    logOperation("فهرسة كتاب منهجي",`${item.title}: ${processed.nodeCount} مفهوم`);notify("اكتملت فهرسة الكتاب",`${item.title} جاهز الآن لتوليد الخطط الذكية.`);if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();
  }catch(error){item.status=item.serverDocumentId?"FAILED":"LOCAL_READY";item.error=error.message;persist();if(currentRoute==="curriculumDocuments")renderCurriculumDocuments();toast(error.message);}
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
  try{const file=await getCurriculumFile(id);if(!file){toast(item.status==="READY"?"الكتاب محفوظ على الخادم ومفهرس":"نسخة الملف غير موجودة على هذا الجهاز");return;}const url=URL.createObjectURL(file),link=document.createElement("a");link.href=url;link.download=item.fileName||`${item.title}.pdf`;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}catch(error){toast(error.message);}
}

async function deleteCurriculumDocument(id) {
  const item=byId(state.curriculumDocuments,id);if(!item||!confirm(`حذف ${item.title} من قائمة التطبيق؟`))return;
  try{if(item.serverDocumentId&&backendIsConnected())await backendRequest(`/api/v1/curriculum/documents/${item.serverDocumentId}`,{method:"DELETE"});}catch(error){toast(`حُذف محلياً، وتعذر حذفه من الخادم: ${error.message}`);}
  try{await removeCurriculumFile(id);}catch{/* قد يكون الكتاب موجوداً على الخادم فقط */}
  state.curriculumDocuments=state.curriculumDocuments.filter(value=>value.id!==id);logOperation("حذف كتاب منهجي",item.title);renderCurriculumDocuments();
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
    ["🗓️","الجدول الأسبوعي","جميع الصفوف والحصص من الأحد إلى الخميس","schedule"],
    ["📚","مواد وحصص","مواد الصفوف الستة ومعلم كل مادة","subjectsPeriods"],
    ["⚙️","توليد الجدول","توزيع المدرسة كاملاً مع مراعاة التفريغ والمراقبة","scheduleGenerator"],
    ["👥","الكادر والقيود","المعلمون والتفريغ والمراقبة والبدائل","scheduleSettings"]
  ];
  el("main-content").innerHTML=`${renderHeader("الجدول المدرسي", "الإدارة الكاملة للدوام والحصص الأسبوعية")}
    <div class="notice"><strong>${reversed?"نظام ما بعد نصف السنة":"نظام ما قبل نصف السنة"}:</strong> الأحد والاثنين ${reversed?"صباحي":"مسائي"}، والثلاثاء إلى الخميس ${reversed?"مسائي":"صباحي"}. <span class="pill">صباحي ومسائي معاً</span></div>
    <section class="grid two feature-grid" style="margin-top:14px">${items.map(([e,t,s,g])=>`<button class="feature-card" data-go="${g}"><span class="emoji">${e}</span><span><strong>${t}</strong><small>${s}</small></span><span>‹</span></button>`).join("")}</section>`;
}

function scheduleItemForDate(key,date) {
  const base=state.schedule[key];if(!base)return null;const substitution=state.substitutions.find(x=>x.date===date&&x.scheduleKey===key);if(!substitution)return base;const teacher=byId(state.teachers,substitution.substituteTeacherId);return{...base,teacher:`${teacher?.name||"غير محدد"} (بديل)`,teacherId:substitution.substituteTeacherId,isSubstitution:true};
}

function renderTodaySchedule() {
  const todayName=new Intl.DateTimeFormat("ar-IQ",{weekday:"long"}).format(new Date()),dayIndex=DAYS.indexOf(todayName);
  if(dayIndex<0){el("main-content").innerHTML=`${renderHeader("موجز اليوم",fmtDate())}${emptyState("🏫","لا يوجد دوام اليوم","أيام الدوام من الأحد إلى الخميس.")}<button class="btn secondary" data-go="timetable">العودة</button>`;return;}
  const date=todayISO(),holiday=(state.calendar||[]).find(x=>x.date===date&&x.type==="عطلة"),shift=schoolShiftForDay(dayIndex),periods=buildPeriodTimes(shift),nowMin=new Date().getHours()*60+new Date().getMinutes();
  const current=periods.find(p=>nowMin>=p.startMin&&nowMin<p.endMin),next=periods.find(p=>nowMin<p.startMin);
  const focus=holiday?null:current||next,focusLabel=holiday?`عطلة: ${holiday.title}`:current?`الحصة ${ordinal(current.number)} جارية الآن`:next?`الحصة ${ordinal(next.number)} القادمة`:"انتهى الدوام اليوم";
  const rows=periods.map(p=>`<tr><td><strong>${ordinal(p.number)}</strong><small>${p.start}–${p.end}</small></td>${GRADES.map(grade=>{const cls=state.classes.find(c=>c.grade===grade),key=`${shift}|${cls?.id||""}|${dayIndex}|${p.number}|slot`,item=scheduleItemForDate(key,date);return `<td>${item?`<strong>${escapeHTML(item.subject)}</strong><small>${escapeHTML(item.teacher||"")}${item.isSubstitution?' • طوارئ':''}</small>`:"—"}</td>`;}).join("")}</tr>`).join("");
  const released=state.releases.filter(r=>r.days.includes(dayIndex)&&(r.shift==="اليوم كاملاً"||r.shift===`${shift} فقط`)).map(r=>byId(state.teachers,r.teacherId)?.name).filter(Boolean);
  const monitors=(state.monitorSchedule?.[dayIndex]||[]).map(id=>byId(state.teachers,id)?.name).filter(Boolean);
  el("main-content").innerHTML=`${renderHeader("موجز اليوم",fmtDate())}
    <section class="hero live-period"><div class="today">دوام المدرسة الأصلية • ${shift}</div><h1>${focusLabel}</h1><div class="big-time">${focus?`${focus.start} – ${focus.end}`:"—"}</div><p>دوام المدرسة الفرعية اليوم: ${schoolShiftForDay(dayIndex,"secondary")}</p></section>
    <section class="dashboard-grid" style="margin-top:14px"><article class="card stat-card"><span class="label">المعلمون المفرغون</span><span class="value">${released.length}</span><span class="hint">${released.join("، ")||"لا يوجد"}</span></article><article class="card stat-card"><span class="label">المعلمون المراقبون</span><span class="value">${monitors.length}</span><span class="hint">${monitors.join("، ")||"لم يُحددوا"}</span></article></section>
    <h2 class="section-title">حصص اليوم</h2><div class="table-wrap"><table><thead><tr><th>الحصة</th>${GRADES.map(g=>`<th>${g}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>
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
  const rows=DAYS.map((day,dayIndex)=>{const shift=schoolShiftForDay(dayIndex),lessons=[];for(let p=1;p<=Number(state.settings.periodsPerDay);p++){const hit=Object.entries(state.schedule).find(([k,v])=>{const x=k.split("|");return v.teacherId===teacherId&&Number(x[2])===dayIndex&&Number(x[3])===p;});if(hit){const parts=hit[0].split("|"),cls=byId(state.classes,parts[1]),time=buildPeriodTimes(shift)[p-1];lessons.push(`${ordinal(p)} (${time.start}) — ${classLabel(cls)} — ${hit[1].subject}`);}}return `<tr><td>${day}<small>${shift}</small></td><td>${lessons.length?lessons.map(x=>`<div>${escapeHTML(x)}</div>`).join(""):"مفرغ من الحصص"}</td><td>${lessons.length}</td></tr>`;}).join("");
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
  const cards=GRADES.map((grade,index)=>{
    const cls=state.classes.find(item=>item.grade===grade),rows=classSubjectAssignments(cls).filter(row=>Number(row.weeklyCount)>0);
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
  for(const grade of GRADES){
    const cls=state.classes.find(item=>item.grade===grade),assignments=classSubjectAssignments(cls).filter(row=>Number(row.weeklyCount)>0),total=assignments.reduce((sum,row)=>sum+Number(row.weeklyCount),0),target=classWeeklyTarget(cls);
    const missingTeachers=assignments.filter(row=>!row.teacherId||!byId(state.teachers,row.teacherId));
    const problems=[];
    if(!assignments.length)problems.push("لم تُضف المواد");
    if(total!==target)problems.push(`المجموع ${total} من ${target}`);
    if(missingTeachers.length)problems.push(`معلم غير محدد لـ ${missingTeachers.map(row=>row.subject).join("، ")}`);
    assignments.forEach(row=>teacherLoads.set(row.teacherId,(teacherLoads.get(row.teacherId)||0)+Number(row.weeklyCount)));
    classRows.push({cls,assignments,total,target,problems,ready:!problems.length});
    problems.forEach(problem=>issues.push(`${classLabel(cls)}: ${problem}`));
  }
  for(const [teacherId,load] of teacherLoads){
    if(!teacherId)continue;
    const available=teacherAvailableSlotCount(teacherId),teacher=byId(state.teachers,teacherId);
    if(load>available)issues.push(`${teacher?.name||"معلم غير محدد"}: نصابه ${load} ويتاح له ${available} فقط بسبب التفريغ`);
  }
  return {ready:issues.length===0,issues,classRows,teacherLoads,totalLessons:classRows.reduce((sum,row)=>sum+row.total,0)};
}

function seededScheduleNoise(attempt,taskIndex,day,period) {
  const raw=Math.sin((attempt+1)*92821+(taskIndex+1)*68917+(day+1)*193+(period+1)*389)*43758.5453;
  return raw-Math.floor(raw);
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
        if(draft[key]||teacherBusy.has(busyKey)||releaseAppliesToSlot(task.teacherId,day,shift)||(task.subject==="الرياضة"&&sportBusy.has(sportKey)))continue;
        const sameSubjectDay=Object.entries(draft).filter(([otherKey,value])=>value.classId===task.classId&&value.subject===task.subject&&Number(otherKey.split("|")[2])===day).length;
        const classDay=Object.entries(draft).filter(([otherKey,value])=>value.classId===task.classId&&Number(otherKey.split("|")[2])===day).length;
        const teacherDay=Object.entries(draft).filter(([otherKey,value])=>value.teacherId===task.teacherId&&Number(otherKey.split("|")[2])===day).length;
        let score=sameSubjectDay*22+classDay*3+teacherDay*4+period*.12+seededScheduleNoise(attempt,taskIndex,day,period)*3;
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
  const header=`<tr><th rowspan="2" class="lesson-column">الدرس</th>${GRADES.map(grade=>`<th colspan="2">الصف ${grade}</th>`).join("")}</tr><tr>${GRADES.map(()=>"<th>المادة</th><th>المعلم</th>").join("")}</tr>`;
  const body=DAYS.map((day,dayIndex)=>{
    const shift=schoolShiftForDay(dayIndex),times=buildPeriodTimes(shift);
    const lessons=times.map(period=>`<tr><th class="lesson-column"><strong>${ordinal(period.number)}</strong><small>${period.start}–${period.end}</small></th>${GRADES.map(grade=>{const cls=state.classes.find(item=>item.grade===grade),item=state.schedule[`${shift}|${cls?.id||""}|${dayIndex}|${period.number}|slot`];return `<td class="print-subject">${item?escapeHTML(item.subject):"—"}</td><td class="print-teacher">${item?escapeHTML(item.teacher||"—"):"—"}</td>`;}).join("")}</tr>`).join("");
    return `<tr class="print-day-title"><th colspan="13">جدول يوم ${day} — الدوام ${shift}</th></tr>${lessons}`;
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
    <section class="card generator-hero"><div><span class="pill ${readiness.ready?"success":"warning"}">${readiness.ready?"جاهز للتوليد":"توجد بيانات ناقصة"}</span><h2>${readiness.totalLessons} حصة مطلوبة للصفوف الستة</h2><p>التفريغ يمنع إسناد الحصص، ويُخفّض النظام حصص المعلم في يوم مراقبته قدر الإمكان.</p></div><span class="generator-icon">⚙️</span></section>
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
      rememberSchedule("قبل توليد الجدول الكامل");state.schedule=result.schedule;storeFullSchedule("توليد آلي كامل");
      notify("اكتمل توليد الجدول",`تم توزيع وحفظ ${Object.keys(state.schedule).length} حصة لجميع الصفوف.`,"info");toast("تم توليد الجدول الكامل وحفظه بنجاح");renderScheduleGenerator();
    },60);
  });
}

function reverseSchoolShifts() {
  const next=!state.settings.scheduleReversed;
  if(!confirm(next?"اعتماد نظام ما بعد نصف السنة: الأحد والاثنين صباحي والثلاثاء إلى الخميس مسائي؟":"العودة إلى نظام ما قبل نصف السنة؟"))return;
  state.settings.scheduleReversed=next;
  const remapped={};for(const [key,value] of Object.entries(state.schedule)){const p=key.split("|");if(p.length===5){p[0]=schoolShiftForDay(Number(p[2]));remapped[p.join("|")]=value;}else remapped[key]=value;}state.schedule=remapped;
  logOperation("تغيير مرحلة الدوام",next?"ما بعد نصف السنة: الأحد والاثنين صباحي، والثلاثاء إلى الخميس مسائي":"ما قبل نصف السنة: الأحد والاثنين مسائي، والثلاثاء إلى الخميس صباحي");syncNativeBellSchedule();notify("تم تغيير نظام الدوام","تم تحديث الجدول والتوقيتات والتنبيهات وفق مرحلة السنة الدراسية.","warning");renderScheduleSettings();
}

function renderMonitors() {
  const rows=DAYS.map((day,i)=>`<tr><td><strong>${day}</strong><small>${schoolShiftForDay(i)}</small></td>${[0,1,2,3].map(slot=>`<td><select class="table-select monitor-select" data-day="${i}" data-slot="${slot}"><option value="">اختياري</option>${state.teachers.map(t=>`<option value="${t.id}" ${(state.monitorSchedule?.[i]||[])[slot]===t.id?"selected":""}>${escapeHTML(t.name)}</option>`).join("")}</select></td>`).join("")}</tr>`).join("");
  el("main-content").innerHTML=`${renderHeader("جدول المراقبين", "حتى أربعة مراقبين اختياريين لكل يوم")}
    <div class="toolbar no-print"><button class="btn secondary" data-go="scheduleSettings">→ إعدادات الجدول</button><button id="save-monitors" class="btn primary">حفظ الجدول</button><button class="btn secondary" onclick="window.print()">🖨️ طباعة</button></div><div class="print-header"><h2>${state.settings.schoolName}</h2><p>جدول المراقبين • ${state.settings.academicYear}</p></div><div class="table-wrap"><table><thead><tr><th>اليوم</th><th>المراقب الأول</th><th>المراقب الثاني</th><th>المراقب الثالث</th><th>المراقب الرابع</th></tr></thead><tbody>${rows}</tbody></table></div><p class="hint">يمكن ترك أي خانة فارغة. يخفف التوزيع حصص المعلم في يوم مراقبته قدر الإمكان.</p>`;
  el("save-monitors").onclick=()=>{const next={};for(let day=0;day<5;day++){const ids=[...document.querySelectorAll(`.monitor-select[data-day="${day}"]`)].map(x=>x.value).filter(Boolean);if(new Set(ids).size!==ids.length){toast(`يوجد معلم مكرر يوم ${DAYS[day]}`);return;}next[day]=ids;}state.monitorSchedule=next;state.teachers.forEach(t=>t.monitorDays=DAYS.map((_,i)=>i).filter(i=>(next[i]||[]).includes(t.id)));logOperation("تعديل جدول المراقبين","تم حفظ المراقبين من الأحد إلى الخميس");toast("تم حفظ جدول المراقبين");renderMonitors();};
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
    const rows=times.map(p=>`<tr><td><strong>${ordinal(p.number)}</strong><small>${p.start}–${p.end}</small></td>${GRADES.map(grade=>{
      const cls=state.classes.find(c=>c.grade===grade),key=`${shift}|${cls?.id||""}|${dayIndex}|${p.number}|slot`,item=state.schedule[key];
      return `<td class="schedule-cell" data-schedule-key="${key}">${item?`<strong>${escapeHTML(item.subject)}</strong><small>${escapeHTML(item.teacher||"")}</small>`:'<span class="hint">＋</span>'}</td>`;
    }).join("")}</tr>`).join("");
    return `<section class="card day-schedule"><div class="day-heading"><h2>${day}</h2><span class="pill ${shift==="صباحي"?"success":"warning"}">${shift}</span></div><div class="table-wrap"><table><thead><tr><th>الحصة</th>${GRADES.map(g=>`<th>${g}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }).join("");
  el("main-content").innerHTML=`<div class="schedule-screen no-print">${renderHeader("الجدول الأسبوعي", "جميع حصص الأسبوع للصفوف الستة مع توقيتها")}
    <div class="toolbar"><button id="back-timetable" class="btn secondary">→ الجدول المدرسي</button><div class="field"><label>تعديل جدول صف</label><select id="edit-class-schedule"><option value="">اختر الصف</option>${GRADES.map(g=>state.classes.find(c=>c.grade===g)).filter(Boolean).map(c=>`<option value="${c.id}">${classLabel(c)}</option>`).join("")}</select></div><button id="teacher-releases" class="btn warning">🚫 تفريغ المعلمين</button><button id="open-generator" class="btn primary">⚙️ توليد الجدول</button><button id="print-all-schedule" class="btn secondary">📄 حفظ PDF / طباعة</button></div>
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
  const classId = routeContext.classId || state.classes[0]?.id || "";
  const selectedClass = byId(state.classes,classId);
  let cells = `<div class="head">الحصة</div>${DAYS.map((d,i)=>`<div class="head">${d}<br><small>${schoolShiftForDay(i)}</small></div>`).join("")}`;
  for (let period=1;period<=Number(state.settings.periodsPerDay);period++) {
    cells += `<div class="head">${ordinal(period)}</div>`;
    for (let day=0; day<5; day++) {
      const shift=schoolShiftForDay(day),time=buildPeriodTimes(shift)[period-1],key = `${shift}|${classId}|${day}|${period}|slot`,item = state.schedule[key];
      cells += `<div class="schedule-cell" data-schedule-key="${key}"><small>${time.start}–${time.end}</small>${item ? `<div class="subject">${escapeHTML(item.subject)}</div><div class="meta">${escapeHTML(item.teacher || "")}</div>` : '<span class="hint">+ إضافة</span>'}</div>`;
    }
  }
  el("main-content").innerHTML = `${renderHeader(`تعديل ${classLabel(selectedClass)}`, "تعديل يدوي أو توزيع آلي مع كشف التعارضات")}
    <div class="toolbar no-print"><button id="back-weekly" class="btn secondary">→ الجدول الأسبوعي</button><div class="field"><label>الصف</label><select id="schedule-class">${GRADES.map(g=>state.classes.find(c=>c.grade===g)).filter(Boolean).map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><button id="configure-quotas" class="btn secondary">مواد وحصص</button><button id="generate-class-schedule" class="btn primary">⚙️ توليد جدول الصف</button><button id="undo-schedule" class="btn secondary" ${state.scheduleHistory.length?"":"disabled"}>↶ تراجع (${state.scheduleHistory.length})</button></div>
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
      state.schedule[key] = {subject,classId,teacherId,teacher:teacher?.name||"",updatedAt:new Date().toISOString()};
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
  const duplicate=Object.entries(state.schedule).some(([k,v])=>k!==key&&v.subject===subject&&(()=>{const p=k.split("|");return p.length===5&&p[1]===classId&&Number(p[2])===day;})());
  if(cls?.grade==="الأول"&&subject==="اللغة العربية"&&![1,2].includes(period))return {warning:"أفضلية عربي الصف الأول هي الحصتان الأولى والثانية."};
  if(duplicate)return {warning:"المادة موجودة بالفعل لهذا الصف في اليوم نفسه."};
  if(teacherMonitorDays(teacherId).includes(day))return {warning:"هذا يوم مراقبة المعلم؛ يُفضّل تخفيف حصصه."};
  return {};
}

function openQuotaForm(classId) {
  const cls=byId(state.classes,classId); if(!cls)return;
  const returnRoute=currentRoute,returnContext={...routeContext};
  const existing=classSubjectAssignments(cls);
  const starterSubjects=[...SUBJECTS];
  const draft=(existing.length?existing:starterSubjects.map(subject=>({id:uid("subject"),subject,teacherId:"",weeklyCount:0}))).map(row=>({...row}));
  const capacity=Number(state.settings.periodsPerDay)*DAYS.length;
  openModal(`مواد وحصص ${classLabel(cls)}`,`<form id="quota-form" class="quota-form">
    <button id="copy-quota-to-all" class="btn copy-all-subjects" type="button"><span>🔁</span><strong>نسخ هذه المواد والمعلمين والحصص إلى جميع الصفوف</strong></button>
    <section class="quota-summary-card">
      <div class="field"><label for="quota-target">عدد حصص الصف في الأسبوع</label><input id="quota-target" name="weeklyTarget" type="number" min="1" max="${capacity}" value="${classWeeklyTarget(cls)}" inputmode="numeric"></div>
      <div class="quota-total"><span>مجموع المواد</span><strong id="quota-total-value">0</strong><small id="quota-total-status">من ${classWeeklyTarget(cls)} حصة</small></div>
    </section>
    <div class="notice compact-notice">المواد العشر معبأة تلقائياً. اختر المعلم وحدد عدد الحصص، ويمكنك تعديل اسم «مادة إضافية» يدوياً.</div>
    <div class="quota-columns" aria-hidden="true"><span>اسم المادة</span><span>اسم المعلم</span><span>الحصص</span><span></span></div>
    <div id="quota-rows" class="quota-rows"></div>
    <datalist id="subject-suggestions">${SUBJECTS.map(subject=>`<option value="${escapeHTML(subject)}"></option>`).join("")}</datalist>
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
    addButton.onclick=()=>{if(draft.length>=MAX_CLASS_SUBJECTS){toast("الحد الأعلى عشر مواد");return;}draft.push({id:uid("subject"),subject:"",teacherId:"",weeklyCount:0});renderRows();rowsRoot.lastElementChild?.querySelector(".quota-subject")?.focus();};
    root.querySelector("#copy-quota-to-all").onclick=()=>{
      const result=validateClassSubjectConfiguration(draft,targetInput.value,capacity);
      if(result.error){toast(`أكمل بيانات الصف الحالي أولاً: ${result.error}`);return;}
      if(!confirm(`نسخ مواد ومعلمي وحصص ${classLabel(cls)} إلى الصفوف الستة؟\nيمكن تعديل كل صف بعد النسخ.`))return;
      for(const targetClass of state.classes){
        targetClass.weeklyTarget=result.target;
        targetClass.subjectAssignments=result.rows.map(row=>({...row,id:uid("subject")}));
        targetClass.subjectQuotas=Object.fromEntries(result.activeRows.map(row=>[row.subject,row.weeklyCount]));
      }
      logOperation("نسخ مواد وحصص إلى جميع الصفوف",`${classLabel(cls)} ← الصفوف الستة`);closeModal();navigate(returnRoute,returnContext);toast("تم النسخ ويمكن تعديل كل صف بصورة مستقلة");
    };
    targetInput.oninput=updateSummary;
    root.querySelector("#cancel-quota").onclick=closeModal;
    root.querySelector("#quota-form").onsubmit=e=>{
      e.preventDefault();
      const result=validateClassSubjectConfiguration(draft,targetInput.value,capacity);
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
    state.schedule[pick.key]={subject:task.subject,classId,teacherId:pick.teacher.id,teacher:pick.teacher.name,generated:true,updatedAt:new Date().toISOString()};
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

function renderClasses() {
  ensurePrimaryClasses();
  const selectedClass = routeContext.classId || "";
  const sort = routeContext.sort || state.settings.classSortPreferences?.[selectedClass] || "alpha";
  const query = String(routeContext.query || "").trim();
  if (!selectedClass) {
    const cards=GRADES.map((grade,index)=>{
      const cls=state.classes.find(c=>c.grade===grade),count=state.students.filter(s=>s.classId===cls?.id).length,subject=defaultSubjectForClass(cls?.id);
      return `<button class="class-card" data-open-class="${cls?.id||""}"><span class="class-number">${index+1}</span><span><strong>الصف ${grade} الابتدائي</strong><small>المادة المثبتة: ${escapeHTML(subject)} • السجل والمتابعة اليومية</small></span><span class="class-card-tail"><b class="class-count">${count}</b><small>تلميذ</small><i>‹</i></span></button>`;
    }).join("");
    el("main-content").innerHTML=`${renderHeader("الصفوف", "اختر الصف لإدارة التلاميذ والمتابعة اليومية")}
      <section class="class-grid">${cards}</section>`;
    document.querySelectorAll("[data-open-class]").forEach(b=>b.onclick=()=>navigate("classes",{classId:b.dataset.openClass}));
    return;
  }
  let pupils = state.students.filter(s => s.classId === selectedClass);
  if (query) pupils = pupils.filter(s => String(s.fullName||"").includes(query) || String(s.phone||"").includes(query) || String(s.guardianName||"").includes(query));
  pupils.sort((a,b) => {
    if (sort === "modified") return (b.updatedAt||"").localeCompare(a.updatedAt||"");
    if (sort === "age-oldest") return (a.birthDate||"9999").localeCompare(b.birthDate||"9999");
    if (sort === "age-youngest") return (b.birthDate||"").localeCompare(a.birthDate||"");
    if (sort === "created") return (b.createdAt||"").localeCompare(a.createdAt||"");
    if (sort === "number") return String(a.studentNumber||"999999").localeCompare(String(b.studentNumber||"999999"),"ar",{numeric:true});
    if (sort === "alpha-desc") return b.fullName.localeCompare(a.fullName,"ar");
    return a.fullName.localeCompare(b.fullName,"ar");
  });
  const cls = byId(state.classes, selectedClass);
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
    <h2 class="section-title">أسماء التلاميذ <small class="pupil-count-label">${pupils.length} من ${state.students.filter(s=>s.classId===selectedClass).length}</small></h2>
    <div class="toolbar no-print">
      <div class="field"><label>الترتيب</label><select id="sort-filter"><option value="alpha">أبجدياً: أ ← ي</option><option value="alpha-desc" ${sort==="alpha-desc"?"selected":""}>أبجدياً: ي ← أ</option><option value="modified" ${sort==="modified"?"selected":""}>آخر تعديل</option><option value="age-oldest" ${sort==="age-oldest"?"selected":""}>العمر: الأكبر أولاً</option><option value="age-youngest" ${sort==="age-youngest"?"selected":""}>العمر: الأصغر أولاً</option><option value="created" ${sort==="created"?"selected":""}>تاريخ الإضافة</option><option value="number" ${sort==="number"?"selected":""}>رقم التلميذ</option></select></div>
      <div class="field"><label>بحث</label><input id="student-search" value="${escapeHTML(query)}" placeholder="التلميذ أو ولي الأمر أو الهاتف"></div>
    </div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${cls?classLabel(cls):"قائمة التلاميذ"} • ${state.settings.academicYear}</p></div>
    ${pupils.length ? `<div class="student-mobile-list no-print">${pupils.map((s,i)=>`<article class="student-list-card"><span class="pupil-order">${i+1}</span><button class="student-name-link" data-profile-student="${s.id}"><strong>${escapeHTML(s.fullName)}</strong><small>ولي الأمر: ${escapeHTML(s.guardianName||"—")} • ${escapeHTML(s.phone||"—")}</small><small>${studentAgeLabel(s.birthDate)}${s.notes?" • توجد ملاحظة":""}</small></button><div class="student-card-actions"><button class="btn small secondary" data-edit-student="${s.id}">تعديل</button><button class="btn small success" data-whatsapp-student="${s.id}">واتساب</button></div></article>`).join("")}</div><div class="table-wrap student-desktop-table"><table><thead><tr><th>#</th><th>اسم التلميذ</th><th>ولي الأمر</th><th>الهاتف</th><th>المواليد</th><th class="no-print">إجراءات</th></tr></thead><tbody>${pupils.map((s,i)=>`<tr><td>${i+1}</td><td><button class="student-name-link table-name-link" data-profile-student="${s.id}"><strong>${escapeHTML(s.fullName)}</strong></button>${s.notes?`<small class="hint"> • توجد ملاحظة</small>`:""}</td><td>${escapeHTML(s.guardianName||"—")}</td><td>${escapeHTML(s.phone||"—")}</td><td>${escapeHTML(s.birthDate||"—")}</td><td class="no-print"><button class="btn small primary" data-profile-student="${s.id}">الملف</button> <button class="btn small secondary" data-edit-student="${s.id}">تعديل</button> <button class="btn small secondary" data-whatsapp-student="${s.id}">WhatsApp</button> <button class="btn small secondary" data-message-student="${s.id}">Telegram</button></td></tr>`).join("")}</tbody></table></div>` : emptyState("👦🏻","لا يوجد تلاميذ","اضغط «إضافة تلميذ» لبدء سجل هذا الصف.")}
    <div class="bottom-add-student no-print"><button class="btn primary block" data-add-student>＋ إضافة تلميذ جديد إلى ${escapeHTML(classLabel(cls))}</button></div>`;
  el("back-classes").onclick=()=>navigate("classes");
  el("allow-subject-change").onchange=event=>{el("class-primary-subject").disabled=!event.target.checked;el("save-class-subject").disabled=!event.target.checked;};
  el("save-class-subject").onclick=()=>{const next=el("class-primary-subject").value;if(next===defaultSubject){toast("المادة مثبتة بالفعل");return;}cls.primarySubject=next;logOperation("تغيير المادة المثبتة للصف",`${classLabel(cls)}: ${next}`);toast(`تم تثبيت ${next} للصف`);renderClasses();};
  document.querySelectorAll("[data-class-section]").forEach(b=>b.onclick=()=>navigate(b.dataset.classSection,{classId:selectedClass,subject:defaultSubject,assessment:"يومي"}));
  el("sort-filter").onchange=e=>{routeContext.sort=e.target.value;state.settings.classSortPreferences||={};state.settings.classSortPreferences[selectedClass]=e.target.value;persist();renderClasses();};
  el("student-search").oninput=e=>{routeContext.query=e.target.value;clearTimeout(studentSearchTimer);studentSearchTimer=setTimeout(()=>{renderClasses();requestAnimationFrame(()=>{const input=el("student-search");if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}});},160);};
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

function normalizeStudentNameKey(value) {
  return String(value||"").normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/gu,"").replace(/\s+/gu," ").trim().toLocaleLowerCase("ar");
}

function normalizeGuardianPhone(value) {
  const arabic="٠١٢٣٤٥٦٧٨٩",eastern="۰۱۲۳۴۵۶۷۸۹";
  let phone=String(value||"").replace(/[٠-٩]/g,d=>String(arabic.indexOf(d))).replace(/[۰-۹]/g,d=>String(eastern.indexOf(d))).replace(/[^\d+]/g,"");
  if(phone.startsWith("+"))phone=phone.slice(1);
  if(/^9647\d{9}$/.test(phone))phone=`0${phone.slice(3)}`;
  if(/^7\d{9}$/.test(phone))phone=`0${phone}`;
  return phone;
}

function studentAgeLabel(birthDate) {
  if(!birthDate)return "المواليد غير مسجلة";
  const birth=new Date(`${birthDate}T12:00:00`);
  if(Number.isNaN(birth.getTime()))return `المواليد: ${birthDate}`;
  let years=new Date().getFullYear()-birth.getFullYear();
  const now=new Date();
  if(now.getMonth()<birth.getMonth()||(now.getMonth()===birth.getMonth()&&now.getDate()<birth.getDate()))years--;
  return `${Math.max(0,years)} سنوات • ${birthDate}`;
}

function openStudentForm(student, defaultClassId="") {
  ensurePrimaryClasses();
  const initialClassId=defaultClassId||state.classes[0].id;
  const s = student || {classId:initialClassId, fullName:"", phone:"", guardianName:"", birthDate:byId(state.classes,initialClassId)?.grade==="الأول"?"2020-01-01":"", orphan:"غير محدد", fatherJob:"", fatherIlliterate:false, studentNumber:"", repeated:false, previousGrade:"", previousYear:"", livesWithParents:"نعم", livesWith:"", notes:"",academicLevel:"AVERAGE",learningStyleFlags:[],interventionCounter:0,needsDeeperMultisensory:false};
  const body = `<form id="student-form">
    <div class="field"><label>اسم التلميذ الثلاثي *</label><input id="full-name" name="fullName" required value="${escapeHTML(s.fullName)}" placeholder="الاسم واسم الأب واسم الجد"></div>
    <div class="field"><label>الصف *</label><select id="student-class" name="classId">${GRADES.map(g=>state.classes.find(c=>c.grade===g)).filter(Boolean).map(c=>`<option value="${c.id}" ${c.id===s.classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div>
    <div class="grid two"><div class="field"><label>رقم هاتف ولي الأمر *</label><input name="phone" required inputmode="tel" value="${escapeHTML(s.phone)}"></div><div class="field"><label>اسم ولي الأمر</label><input id="guardian-name" name="guardianName" value="${escapeHTML(s.guardianName)}"></div></div>
    <details class="optional-student-fields"><summary>＋ المعلومات الاختيارية</summary>
    <div class="field"><label>رقم التلميذ</label><input name="studentNumber" value="${escapeHTML(s.studentNumber||"")}"></div>
    <div class="field"><label>تاريخ الميلاد (مقترح للصف الأول: 2020 أو كانون الثاني 2021)</label><input id="student-birth" name="birthDate" type="date" value="${escapeHTML(s.birthDate)}"><div class="birth-suggestions"><button type="button" data-birth-suggestion="2020-01-01">مواليد 2020</button><button type="button" data-birth-suggestion="2021-01-01">كانون الثاني 2021</button><button type="button" data-birth-suggestion="">مسح التاريخ</button></div></div>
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
    if(student&&guardian.value)guardian.dataset.manual="1";
    full.oninput=()=>{if(!guardian.dataset.manual){guardian.value=guardianFromName(full.value);}};
    guardian.oninput=()=>guardian.dataset.manual="1";
    root.querySelectorAll("[data-birth-suggestion]").forEach(button=>button.onclick=()=>{root.querySelector("#student-birth").value=button.dataset.birthSuggestion;});
    if(!student)root.querySelector("#student-class").onchange=e=>{const birth=root.querySelector("#student-birth");if(!birth.value&&byId(state.classes,e.target.value)?.grade==="الأول")birth.value="2020-01-01";};
    root.querySelector("#repeated-check").onchange=e=>root.querySelector("#repeat-fields").classList.toggle("hidden",!e.target.checked);
    root.querySelector("#lives-select").onchange=e=>root.querySelector("#lives-field").classList.toggle("hidden",e.target.value!=="لا");
    root.querySelector("#student-form").onsubmit=event=>{
      event.preventDefault(); const fd=new FormData(event.currentTarget); const name=String(fd.get("fullName")||"").trim().replace(/\s+/g," "),phone=normalizeGuardianPhone(fd.get("phone"));
      if(name.split(/\s+/).length<3){toast("اكتب اسم التلميذ الثلاثي");return;}
      if(!/^07\d{9}$/.test(phone)){toast("اكتب رقم هاتف ولي الأمر بصيغة عراقية صحيحة مثل 07xxxxxxxxx");return;}
      const selectedClass=byId(state.classes,String(fd.get("classId"))),birthDate=String(fd.get("birthDate")||"");
      if(selectedClass?.grade==="الأول"&&birthDate&&!(/^2020-\d{2}-\d{2}$/.test(birthDate)||/^2021-01-\d{2}$/.test(birthDate))&&!confirm("تاريخ الميلاد خارج المقترح للصف الأول (2020 أو كانون الثاني 2021). هل تريد حفظه كما هو؟"))return;
      const duplicate=state.students.find(x=>x.id!==s.id&&normalizeStudentNameKey(x.fullName)===normalizeStudentNameKey(name)&&x.classId===String(fd.get("classId")));
      if(duplicate&&!confirm("يوجد تلميذ بالاسم نفسه في الصف. هل تريد المتابعة؟"))return;
      const now=new Date().toISOString();
      const item={...s,id:s.id||uid("student"),fullName:name,classId:String(fd.get("classId")),studentNumber:String(fd.get("studentNumber")||""),phone,guardianName:String(fd.get("guardianName")||guardianFromName(name)).trim(),birthDate,orphan:String(fd.get("orphan")||"غير محدد"),fatherJob:String(fd.get("fatherJob")||""),fatherIlliterate:fd.get("fatherIlliterate")==="on",repeated:fd.get("repeated")==="on",previousGrade:String(fd.get("previousGrade")||""),previousYear:String(fd.get("previousYear")||""),livesWithParents:String(fd.get("livesWithParents")||"نعم"),livesWith:String(fd.get("livesWith")||""),academicLevel:String(fd.get("academicLevel")||"AVERAGE"),learningStyleFlags:fd.getAll("learningStyleFlags"),interventionCounter:Number(s.interventionCounter)||0,needsDeeperMultisensory:Boolean(s.needsDeeperMultisensory),notes:String(fd.get("notes")||""),createdAt:s.createdAt||now,updatedAt:now};
      if(student)state.students[state.students.findIndex(x=>x.id===s.id)]=item;else state.students.push(item);
      routeContext.classId=item.classId; logOperation(student?"تعديل تلميذ":"إضافة تلميذ",item.fullName); closeModal(); renderClasses();
    };
    const del=root.querySelector("#delete-student"); if(del)del.onclick=()=>{if(!confirm(`نقل ملف ${s.fullName} إلى سلة المحذوفات؟ يمكن استعادته لاحقاً.`))return;safetySnapshot(`قبل حذف ${s.fullName}`);state.trash.unshift({id:uid("trash"),deletedAt:new Date().toISOString(),student:structuredClone(s),grades:state.grades.filter(x=>x.studentId===s.id),behavior:state.behavior.filter(x=>x.studentId===s.id),parentContacts:state.parentContacts.filter(x=>x.studentId===s.id),attendance:Object.fromEntries(Object.entries(state.attendance).filter(([,v])=>v[s.id]).map(([k,v])=>[k,structuredClone(v[s.id])])),homework:Object.fromEntries(Object.entries(state.homework).filter(([,v])=>v[s.id]).map(([k,v])=>[k,structuredClone(v[s.id])]))});state.trash=state.trash.slice(0,100);state.students=state.students.filter(x=>x.id!==s.id);state.grades=state.grades.filter(x=>x.studentId!==s.id);state.behavior=state.behavior.filter(x=>x.studentId!==s.id);state.parentContacts=state.parentContacts.filter(x=>x.studentId!==s.id);Object.values(state.attendance).forEach(v=>delete v[s.id]);Object.values(state.homework).forEach(v=>delete v[s.id]);logOperation("نقل تلميذ إلى سلة المحذوفات",s.fullName);closeModal();renderClasses();};
  });
}

function shareTelegram(student) {
  const text = `السلام عليكم، ولي أمر التلميذ ${student.fullName}.\nتحية طيبة من ${state.settings.schoolName}.`;
  openExternal(`https://t.me/share/url?url=&text=${encodeURIComponent(text)}`);
  logOperation("فتح Telegram للتواصل", student.fullName);
}

function shareWhatsApp(student) {
  if(!student)return;
  const text=`السلام عليكم، ولي أمر التلميذ ${student.fullName}.\nتحية طيبة من ${state.settings.schoolName}.`;
  const phone=String(student.phone||"").replace(/[^0-9]/g,"").replace(/^0/,"964");
  openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`);
  logOperation("فتح WhatsApp للتواصل",student.fullName);
}

function openExternal(url) {
  if (window.Android?.openExternal) window.Android.openExternal(url);
  else window.open(url, "_blank", "noopener");
}

function renderAttendance() {
  const classId = routeContext.classId || state.classes[0]?.id || "";
  const date = routeContext.date || todayISO();
  const pupils = state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const key = `${date}|${classId}`;
  state.attendance[key] ||= {};
  state.dailySessions ||= {};
  const session=state.dailySessions[key];
  const counts = pupils.map(student=>state.attendance[key][student.id]).filter(Boolean).reduce((acc,x)=>(acc[x.status]=(acc[x.status]||0)+1,acc),{});
  const absentPupils=pupils.map(student=>({student,record:state.attendance[key][student.id]})).filter(item=>["غائب","غائب بعذر","مريض","إجازة","استئذان"].includes(item.record?.status));
  el("main-content").innerHTML = `${renderHeader("الحضور والغياب", "سجل يومي تلقائي مع تنبيه الغياب المتكرر")}
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="attendance-class"><option value="">اختر الصف</option>${state.classes.map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>اليوم والتاريخ</label><input id="attendance-date" type="date" value="${date}"></div></div>
    <div class="chip-row"><span class="chip">حاضر: ${counts["حاضر"]||0}</span><span class="chip">غائب: ${(counts["غائب"]||0)+(counts["غائب بعذر"]||0)}</span><span class="chip">متأخر: ${counts["متأخر"]||0}</span><span class="chip">إجازة: ${counts["إجازة"]||0}</span></div>
    ${classId&&pupils.length?`<section class="card absence-overview"><div class="absence-overview-heading"><div><span class="pill ${absentPupils.length?"danger":"success"}">قائمة الغياب وعدم الحضور</span><h2>${absentPupils.length?`${absentPupils.length} تلميذ`:"لا يوجد غياب مسجل"}</h2></div><span class="absence-count">${absentPupils.length}</span></div>${absentPupils.length?`<div class="absence-name-list">${absentPupils.map(({student,record})=>`<button class="absence-name" data-attendance-profile="${student.id}"><strong>${escapeHTML(student.fullName)}</strong><small>${escapeHTML(record.status)}</small></button>`).join("")}</div>`:`<p class="hint">تظهر أسماء الغائبين هنا فور تسجيل الحالة.</p>`}</section>`:""}
    ${classId&&pupils.length?`<section class="card daily-launch no-print" style="margin:14px 0"><div><span class="pill success">الحضور + التقييم + الواجب + السلوك</span><h2>${session&&!session.completed?"متابعة تفقّد التلاميذ":"ابدأ تفقّد التلاميذ"}</h2><p>تسجيل جميع المعلومات اليومية لكل تلميذ مرة واحدة.</p></div><button id="start-daily-check" class="btn primary block">${session&&!session.completed?`متابعة من ${Number(session.cursor||0)+1} من ${pupils.length}`:"ابدأ تفقّد التلاميذ"}</button></section>`:""}
    <div class="toolbar no-print" style="margin-top:14px"><button id="all-present" class="btn success">✓ حضور الكل</button><button id="save-attendance" class="btn primary">حفظ سجل اليوم</button><button id="print-attendance" class="btn secondary">🖨️ طباعة</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>سجل الحضور • ${fmtDate(date)} • ${classLabel(byId(state.classes,classId))}</p></div>
    ${!classId?emptyState("✅","اختر الصف","اختر الصف لبدء تسجيل الحضور."):!pupils.length?emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ إلى هذا الصف أولاً."):`<div class="table-wrap"><table><thead><tr><th>#</th><th>اسم التلميذ</th><th>الحالة</th><th>الوقت/السبب</th></tr></thead><tbody>${pupils.map((s,i)=>{const rec=state.attendance[key][s.id]||{status:"غير مسجل",note:""};return`<tr><td>${i+1}</td><td><button class="student-name-link table-name-link" data-attendance-profile="${s.id}"><strong>${escapeHTML(s.fullName)}</strong></button></td><td><select class="table-select attendance-status" data-student="${s.id}">${ATTENDANCE_STATUSES.map(v=>`<option ${v===rec.status?"selected":""}>${v}</option>`).join("")}</select></td><td><input class="table-input attendance-note" data-student="${s.id}" value="${escapeHTML(rec.note||"")}" placeholder="اختياري"></td></tr>`}).join("")}</tbody></table></div>`}`;
  el("attendance-class").onchange=e=>{routeContext.classId=e.target.value;renderAttendance();};
  el("attendance-date").onchange=e=>{routeContext.date=e.target.value;renderAttendance();};
  el("start-daily-check")?.addEventListener("click",()=>navigate("dailyCheckin",{classId,date,index:Number(session?.cursor||0)}));
  el("all-present").onclick=()=>{pupils.forEach(s=>state.attendance[key][s.id]={status:"حاضر",note:"",updatedAt:new Date().toISOString()});logOperation("حضور الكل",`${classLabel(byId(state.classes,classId))} – ${date}`);renderAttendance();};
  document.querySelectorAll(".attendance-status").forEach(x=>x.onchange=()=>saveAttendanceRow(key,x.dataset.student));
  document.querySelectorAll(".attendance-note").forEach(x=>x.onchange=()=>saveAttendanceRow(key,x.dataset.student));
  document.querySelectorAll("[data-attendance-profile]").forEach(button=>button.onclick=()=>navigate("studentProfile",{studentId:button.dataset.attendanceProfile}));
  el("save-attendance").onclick=()=>{document.querySelectorAll(".attendance-status").forEach(x=>saveAttendanceRow(key,x.dataset.student,false));generateAbsenceAlerts(true);logOperation("حفظ الحضور اليومي",`${classLabel(byId(state.classes,classId))} – ${date}`);toast("تم حفظ سجل الحضور");renderAttendance();};
  el("print-attendance").onclick=()=>window.print();
}

function saveAttendanceRow(key, studentId, shouldLog=true) {
  const status=document.querySelector(`.attendance-status[data-student="${studentId}"]`)?.value||"غير مسجل";
  const note=document.querySelector(`.attendance-note[data-student="${studentId}"]`)?.value||"";
  state.attendance[key][studentId]={status,note,updatedAt:new Date().toISOString()};
  if(shouldLog)logOperation("تعديل حضور تلميذ",`${byId(state.students,studentId)?.fullName||""}: ${status}`);else persist();
}

function generateAbsenceAlerts(showToast) {
  const threshold=Number(state.settings.absenceAlertDays)||3;
  let added=0;
  for(const student of state.students){
    const records=Object.entries(state.attendance).filter(([key,val])=>val[student.id]).map(([key,val])=>({date:key.split("|")[0],status:val[student.id].status})).sort((a,b)=>b.date.localeCompare(a.date));
    let consecutive=0; for(const r of records){if(["غائب","غائب بعذر","مريض"].includes(r.status))consecutive++;else break;}
    if(consecutive>=threshold){const marker=`absence:${student.id}:${records[0]?.date}`;if(!state.notifications.some(n=>n.marker===marker)){state.notifications.unshift({id:uid("nt"),marker,studentId:student.id,category:"attendance",at:new Date().toISOString(),title:"غياب متكرر",message:`التلميذ ${student.fullName} غائب ${consecutive} أيام متتالية.`,kind:"danger",read:false});added++;}}
  }
  persist(); if(showToast&&added)toast(`تم إنشاء ${added} تنبيه غياب متكرر`);
}

function dailySessionKey(date,classId){return `${date}|${classId}`;}

function dailyInspectionTiming(date) {
  const period=date===todayISO()?getCurrentPeriod():null;
  return period?{label:`الحصة ${ordinal(period.number)} — ${period.shift}`,start:period.start,end:period.end}:null;
}

function renderDailyCheckinSetup(session,pupils,cls) {
  const saved=session.setup||{hasHomework:true,hasPreparation:true,hasActivityBook:true};
  const question=(name,title,description,value)=>`<fieldset class="daily-setup-question"><legend>${escapeHTML(title)}</legend><p>${escapeHTML(description)}</p><div class="yes-no-choice"><label><input type="radio" name="${name}" value="yes" ${value?"checked":""}><span>نعم</span></label><label><input type="radio" name="${name}" value="no" ${!value?"checked":""}><span>لا</span></label></div></fieldset>`;
  el("main-content").innerHTML=`${renderHeader("إعداد تفقد اليوم",`${classLabel(cls)} • ${fmtDate(session.date)}`)}
    <form id="daily-setup-form" class="card daily-setup-card">
      <span class="pill success">قبل ظهور أسماء التلاميذ</span>
      <h2>ما المطلوب متابعته اليوم؟</h2>
      <p class="hint">اختيار «لا» يخفي تقييم ذلك الجزء من جميع تلاميذ الصف لهذا اليوم، ويمكن تعديل الاختيارات لاحقاً.</p>
      ${question("hasHomework","هل لديهم واجب بيتي؟","متابعة كتابة الواجب في الدفتر.",saved.hasHomework)}
      ${question("hasPreparation","هل لديهم تحضير يومي؟","إظهار التقييم اليومي من 0 إلى 10 والمهارة المقيمة.",saved.hasPreparation)}
      ${question("hasActivityBook","هل لديهم واجب في كتاب النشاط أو التمرينات؟","متابعة إنجاز كتاب النشاط أو كتاب التمرينات.",saved.hasActivityBook)}
      <div class="form-actions"><button class="btn primary" type="submit">بدء تفقد ${pupils.length} تلميذاً</button>${session.setup?`<button id="cancel-daily-setup" class="btn secondary" type="button">إلغاء</button>`:""}</div>
    </form>`;
  el("daily-setup-form").onsubmit=event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    session.setup={hasHomework:data.get("hasHomework")==="yes",hasPreparation:data.get("hasPreparation")==="yes",hasActivityBook:data.get("hasActivityBook")==="yes",updatedAt:new Date().toISOString()};
    session.cursor=Math.min(Number(session.cursor||0),Math.max(0,pupils.length-1));
    session.completed=false;
    logOperation("تحديد عناصر التفقد اليومي",`${classLabel(cls)} • تحضير ${session.setup.hasPreparation?"نعم":"لا"} • واجب ${session.setup.hasHomework?"نعم":"لا"} • نشاط ${session.setup.hasActivityBook?"نعم":"لا"}`);
    navigate("dailyCheckin",{classId:session.classId,date:session.date,index:session.cursor});
  };
  el("cancel-daily-setup")?.addEventListener("click",()=>navigate("dailyCheckin",{classId:session.classId,date:session.date,index:Number(session.cursor||0)}));
}

function renderDailyCheckin() {
  const classId=routeContext.classId||state.classes[0]?.id||"",date=routeContext.date||todayISO();
  const cls=byId(state.classes,classId),pupils=state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  if(!classId||!pupils.length){el("main-content").innerHTML=`${renderHeader("التفقد اليومي",fmtDate(date))}${emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ إلى الصف أولاً.")}<button class="btn secondary" data-go="classes">العودة إلى الصفوف</button>`;return;}
  state.dailySessions ||= {};
  const key=dailySessionKey(date,classId),session=state.dailySessions[key]||{id:uid("daily"),date,classId,cursor:0,completed:false,records:{},startedAt:new Date().toISOString()};
  state.dailySessions[key]=session;
  if(!session.setup&&Object.keys(session.records||{}).length)session.setup={hasHomework:true,hasPreparation:true,hasActivityBook:true,migrated:true};
  if(routeContext.configure||(!session.setup&&!routeContext.summary)){renderDailyCheckinSetup(session,pupils,cls);return;}
  if(routeContext.summary||Number(routeContext.index)>=pupils.length){renderDailySummary(session,pupils,cls);return;}
  const index=Math.max(0,Math.min(Number(routeContext.index??session.cursor??0),pupils.length-1)),student=pupils[index],subject=defaultSubjectForClass(classId);
  const attendance=state.attendance?.[`${date}|${classId}`]?.[student.id]||{};
  const grade=gradeRecord(student.id,subject,"يومي",date);
  const homework=state.homework?.[`${date}|${classId}|${subject}`]?.[student.id]||{};
  const behavior=state.behavior.find(x=>x.sourceKey===`${key}|${student.id}`);
  const existing=session.records?.[student.id]||{};
  const setup=session.setup||{hasHomework:true,hasPreparation:true,hasActivityBook:true},timing=dailyInspectionTiming(date);
  const score=setup.hasPreparation?(grade?.score??existing.score??""):"";
  const skillOptions=cls?.grade==="الأول"&&subject==="الرياضيات"?["عام","أتأكد","أحل","أتحدث","أفكر","أتدرب","كتاب التمرينات"]:["عام","فهم الدرس","المشاركة","حل التمارين","الحفظ","القراءة","كتابة الواجب"];
  const skill=grade?.skill||existing.skill||"عام";
  const homeworkOptions=setup.hasHomework&&setup.hasActivityBook?["كلاهما","الدفتر","كتاب التمرينات","غير مكتمل"]:setup.hasHomework?["الدفتر","غير مكتمل"]:setup.hasActivityBook?["كتاب التمرينات","غير مكتمل"]:[];
  const defaultHomework=setup.hasHomework&&setup.hasActivityBook?"كلاهما":setup.hasHomework?"الدفتر":setup.hasActivityBook?"كتاب التمرينات":"لا يوجد واجب";
  const savedHomework=existing.homework||homeworkChoiceFromRecord(homework)||defaultHomework,homeworkChoice=savedHomework==="غائب"?defaultHomework:savedHomework;
  const behaviorChoice=existing.behavior||behavior?.kind||"طبيعي";
  const progress=Math.round((index/pupils.length)*100);
  el("main-content").innerHTML=`${renderHeader("التفقد اليومي الموحّد",`${classLabel(cls)} • ${fmtDate(date)}`)}
    <section class="daily-inspection card">
      <div class="inspection-top"><span>التلميذ ${index+1} من ${pupils.length}</span><strong>${progress}%</strong></div><div class="progress"><span style="width:${progress}%"></span></div>
      <div class="student-focus"><div class="student-avatar">${escapeHTML(student.fullName.trim().charAt(0)||"ت")}</div><h2><button id="open-current-student" class="student-focus-name">${escapeHTML(student.fullName)}</button></h2><p>ولي الأمر: ${escapeHTML(student.guardianName||"غير مسجل")} • اضغط الاسم لفتح الملف</p></div>
      ${timing?`<div class="inspection-time"><span>${escapeHTML(timing.label)}</span><strong>${escapeHTML(timing.start)} — ${escapeHTML(timing.end)}</strong></div>`:""}
      <div class="inspection-config-strip"><div><span class="chip">التحضير: ${setup.hasPreparation?"نعم":"لا"}</span><span class="chip">الواجب: ${setup.hasHomework?"نعم":"لا"}</span><span class="chip">النشاط: ${setup.hasActivityBook?"نعم":"لا"}</span></div><button id="edit-daily-setup" class="btn small secondary" type="button">تعديل أسئلة اليوم</button></div>
      <p class="attendance-help">عدّل التقييم والواجب والسلوك إن لزم، ثم اضغط «حاضر» أو «غائب». تُحفظ جميع البيانات فوراً وينتقل التطبيق إلى التلميذ التالي.</p>
      <div class="attendance-actions daily-attendance-top"><button id="mark-present" class="btn success">✓ حاضر وحفظ</button><button id="mark-absent" class="btn danger">✕ غائب وحفظ</button></div>
      <div class="other-status"><select id="daily-other-status">${["غائب بعذر","إجازة","استئذان","متأخر","مريض"].map(v=>`<option ${attendance.status===v?"selected":""}>${v}</option>`).join("")}</select><button id="save-other-status" class="btn secondary">حفظ الحالة والانتقال</button></div>
      ${setup.hasPreparation?`<div class="inspection-section"><h3>⭐ تقييم التحضير اليومي من 0 إلى 10</h3><div class="score-picker score-picker-eleven">${Array.from({length:11},(_,i)=>i).map(n=>`<button class="score-button ${Number(score)===n&&score!==""?"selected":""}" data-daily-score="${n}">${n}</button>`).join("")}</div><button id="not-assessed" class="btn small secondary ${score===""?"active":""}" type="button">غير مُقيّم</button><h3 style="margin-top:12px">المهارة المقيمة</h3><div class="quick-picker">${skillOptions.map(v=>`<button class="quick-button ${skill===v?"selected":""}" data-skill-choice="${v}">${v}</button>`).join("")}</div></div>`:`<div class="notice">لا يوجد تحضير يومي اليوم؛ لذلك أُخفي تقييم 0–10 تلقائياً.</div>`}
      ${homeworkOptions.length?`<div class="inspection-section"><h3>✍️ متابعة الواجب</h3><div class="quick-picker">${homeworkOptions.map(v=>`<button class="quick-button ${homeworkChoice===v?"selected":""}" data-homework-choice="${v}">${v}</button>`).join("")}</div></div>`:`<div class="notice">لا يوجد واجب بيتي أو نشاط اليوم؛ لن يُطلب تقييم الواجب.</div>`}
      <div class="inspection-section"><h3>🌟 السلوك</h3><div class="quick-picker">${["طبيعي","إيجابي","يحتاج متابعة"].map(v=>`<button class="quick-button ${behaviorChoice===v?"selected":""}" data-behavior-choice="${v}">${v}</button>`).join("")}</div></div>
      <div class="field"><label>ملاحظة اليوم (اختيارية)</label><textarea id="daily-note" placeholder="ملاحظة مختصرة عن التلميذ">${escapeHTML(existing.note??attendance.note??"")}</textarea></div>
      <div class="inspection-nav"><button id="daily-previous" class="btn secondary" ${index===0?"disabled":""}>السابق</button><button id="daily-summary" class="btn secondary">ملخص الجولة</button></div>
    </section>`;
  let selectedScore=score===""?null:Number(score),selectedSkill=skill,selectedHomework=homeworkChoice,selectedBehavior=behaviorChoice;
  document.querySelectorAll("[data-daily-score]").forEach(b=>b.onclick=()=>{selectedScore=Number(b.dataset.dailyScore);document.querySelectorAll("[data-daily-score]").forEach(x=>x.classList.toggle("selected",x===b));el("not-assessed")?.classList.remove("active");});
  el("not-assessed")?.addEventListener("click",()=>{selectedScore=null;document.querySelectorAll("[data-daily-score]").forEach(x=>x.classList.remove("selected"));el("not-assessed")?.classList.add("active");});
  document.querySelectorAll("[data-homework-choice]").forEach(b=>b.onclick=()=>{selectedHomework=b.dataset.homeworkChoice;document.querySelectorAll("[data-homework-choice]").forEach(x=>x.classList.toggle("selected",x===b));});
  document.querySelectorAll("[data-skill-choice]").forEach(b=>b.onclick=()=>{selectedSkill=b.dataset.skillChoice;document.querySelectorAll("[data-skill-choice]").forEach(x=>x.classList.toggle("selected",x===b));});
  document.querySelectorAll("[data-behavior-choice]").forEach(b=>b.onclick=()=>{selectedBehavior=b.dataset.behaviorChoice;document.querySelectorAll("[data-behavior-choice]").forEach(x=>x.classList.toggle("selected",x===b));});
  const save=status=>saveDailyInspection({session,pupils,index,student,cls,subject,status,score:selectedScore,skill:selectedSkill,homework:selectedHomework,behavior:selectedBehavior,note:el("daily-note").value});
  el("mark-present").onclick=()=>save("حاضر");el("mark-absent").onclick=()=>save("غائب");el("save-other-status").onclick=()=>save(el("daily-other-status").value);
  el("open-current-student").onclick=()=>navigate("studentProfile",{studentId:student.id});
  el("edit-daily-setup").onclick=()=>navigate("dailyCheckin",{classId,date,index,configure:true});
  el("daily-previous").onclick=()=>navigate("dailyCheckin",{classId,date,index:index-1});el("daily-summary").onclick=()=>navigate("dailyCheckin",{classId,date,summary:true});
}

function homeworkChoiceFromRecord(record){if(!record||!Object.keys(record).length)return "";if(record.status==="غائب")return "غائب";if(record.status==="لا يوجد واجب")return "لا يوجد واجب";if(record.notebook&&record.workbook)return "كلاهما";if(record.notebook)return "الدفتر";if(record.workbook)return "كتاب التمرينات";return record.status==="يحتاج متابعة"?"غير مكتمل":"";}

function saveDailyInspection({session,pupils,index,student,cls,subject,status,score,skill,homework,behavior,note}) {
  const date=session.date,classId=session.classId,key=dailySessionKey(date,classId),now=new Date().toISOString();
  state.attendance[`${date}|${classId}`] ||= {};
  state.attendance[`${date}|${classId}`][student.id]={status,note,updatedAt:now,source:"التفقد اليومي"};
  const isAvailable=["حاضر","متأخر"].includes(status);
  const gradeKeyValue=gradeKey(student.id,subject,"يومي",date),gradeIndex=state.grades.findIndex(g=>g.key===gradeKeyValue);
  if(isAvailable&&Number.isFinite(score)&&score>=0&&score<=10){const item={key:gradeKeyValue,studentId:student.id,classId,subject,assessment:"يومي",date,score,skill,updatedAt:now,source:"التفقد اليومي"};if(gradeIndex>=0)state.grades[gradeIndex]=item;else state.grades.push(item);}else if(gradeIndex>=0)state.grades.splice(gradeIndex,1);
  const homeworkKey=`${date}|${classId}|${subject}`;state.homework[homeworkKey]||={};
  const hw=isAvailable?homework:"غائب";
  state.homework[homeworkKey][student.id]={notebook:["كلاهما","الدفتر"].includes(hw),workbook:["كلاهما","كتاب التمرينات"].includes(hw),status:hw==="كلاهما"?"ممتاز":["الدفتر","كتاب التمرينات"].includes(hw)?"جيد":hw==="غير مكتمل"?"يحتاج متابعة":hw,note,updatedAt:now,source:"التفقد اليومي"};
  const sourceKey=`${key}|${student.id}`;state.behavior=state.behavior.filter(x=>x.sourceKey!==sourceKey);
  if(isAvailable&&behavior!=="طبيعي")state.behavior.push({id:uid("behavior"),sourceKey,classId,studentId:student.id,date,kind:behavior,category:behavior==="إيجابي"?"التعاون والمشاركة":"يحتاج متابعة يومية",severity:"بسيط",points:behavior==="إيجابي"?1:-1,description:note||behavior,action:"",parentFollowup:"",resolved:false,updatedAt:now});
  session.records ||= {};session.records[student.id]={status,score:isAvailable?score:null,skill:isAvailable?skill:"غير مُقيّم",homework:hw,behavior:isAvailable?behavior:"غير مُقيّم",note,updatedAt:now};session.cursor=index+1;session.completed=false;session.updatedAt=now;
  state.operations.unshift({id:uid("op"),at:now,action:"تفقد تلميذ",details:`${student.fullName}: ${status}${isAvailable&&Number.isFinite(score)?`، تقييم ${score}/10`:"، غير مُقيّم"}`});state.operations=state.operations.slice(0,1500);persist();
  navigator.vibrate?.(35);
  if(status==="غائب"){const marker=`daily-absence:${student.id}:${date}`;if(!state.notifications.some(n=>n.marker===marker)){state.notifications.unshift({id:uid("nt"),marker,studentId:student.id,at:now,title:"غياب مسجل",message:`تم تسجيل غياب ${student.fullName}. يمكن إبلاغ ولي الأمر من ملخص الجولة.`,kind:"warning",read:false});persist();}}
  if(index+1>=pupils.length)navigate("dailyCheckin",{classId,date,summary:true});else navigate("dailyCheckin",{classId,date,index:index+1});
}

function renderDailySummary(session,pupils,cls) {
  const records=session.records||{},values=Object.values(records),counts=values.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{}),missing=pupils.filter(s=>!records[s.id]);
  const absentPupils=pupils.filter(student=>["غائب","غائب بعذر","مريض","إجازة","استئذان"].includes(records[student.id]?.status));
  const averageScore=average(values.map(r=>r.score).filter(Number.isFinite));
  el("main-content").innerHTML=`${renderHeader("ملخص التفقد اليومي",`${classLabel(cls)} • ${fmtDate(session.date)}`)}
    <section class="dashboard-grid"><article class="card stat-card"><span class="label">تم التفقد</span><span class="value">${values.length}/${pupils.length}</span><span class="hint">${missing.length?`${missing.length} لم يسجلوا بعد`:"اكتمل جميع التلاميذ"}</span></article><article class="card stat-card"><span class="label">الحاضرون</span><span class="value">${counts["حاضر"]||0}</span><span class="hint">المتأخرون ${counts["متأخر"]||0}</span></article><article class="card stat-card"><span class="label">الغائبون</span><span class="value">${(counts["غائب"]||0)+(counts["غائب بعذر"]||0)}</span><span class="hint">إجازة/استئذان ${(counts["إجازة"]||0)+(counts["استئذان"]||0)}</span></article><article class="card stat-card"><span class="label">متوسط التقييم</span><span class="value">${displayGrade(averageScore)}</span><span class="hint">من 10 دون احتساب الغائب</span></article></section>
    <section class="card absence-overview" style="margin-top:14px"><div class="absence-overview-heading"><div><span class="pill ${absentPupils.length?"danger":"success"}">قائمة الغياب وعدم الحضور</span><h2>${absentPupils.length?`${absentPupils.length} تلميذ`:"لا يوجد غياب"}</h2></div><span class="absence-count">${absentPupils.length}</span></div>${absentPupils.length?`<div class="absence-name-list">${absentPupils.map(student=>`<button class="absence-name" data-summary-profile="${student.id}"><strong>${escapeHTML(student.fullName)}</strong><small>${escapeHTML(records[student.id].status)}</small></button>`).join("")}</div>`:`<p class="hint">جميع التلاميذ المسجلين حاضرون.</p>`}</section>
    <div class="list" style="margin-top:14px">${pupils.map((s,i)=>{const r=records[s.id];return`<article class="list-item"><div><button class="student-name-link" data-summary-profile="${s.id}"><strong>${i+1}. ${escapeHTML(s.fullName)}</strong></button><small>${r?`${escapeHTML(r.status)} • ${Number.isFinite(r.score)?`تقييم ${r.score}/10`:"غير مُقيّم"} • ${escapeHTML(r.homework||"الواجب غير محدد")} • ${escapeHTML(r.behavior||"السلوك غير محدد")}`:"لم يتم التفقد"}</small></div><div class="form-actions"><button class="btn small secondary" data-recheck-index="${i}">تعديل</button>${["غائب","غائب بعذر","مريض"].includes(r?.status)?`<button class="btn small secondary" data-absence-whatsapp="${s.id}">إبلاغ ولي الأمر</button>`:""}</div></article>`;}).join("")}</div>
    <div class="form-actions no-print"><button id="continue-daily" class="btn secondary">${missing.length?"متابعة الحالات الناقصة":"مراجعة من البداية"}</button><button id="complete-daily" class="btn primary" ${missing.length?"disabled":""}>✓ اعتماد تفقد اليوم</button><button id="print-daily" class="btn secondary">🖨️ طباعة الملخص</button></div>`;
  const reopen=index=>{if(session.completed&&!confirm("سجل اليوم معتمد. هل تريد فتحه للتعديل؟ سيُسجل ذلك في سجل العمليات."))return;if(session.completed){session.completed=false;logOperation("إعادة فتح تفقد يوم معتمد",`${classLabel(cls)} • ${session.date}`);}navigate("dailyCheckin",{classId:session.classId,date:session.date,index});};
  document.querySelectorAll("[data-recheck-index]").forEach(b=>b.onclick=()=>reopen(Number(b.dataset.recheckIndex)));
  document.querySelectorAll("[data-summary-profile]").forEach(button=>button.onclick=()=>navigate("studentProfile",{studentId:button.dataset.summaryProfile}));
  document.querySelectorAll("[data-absence-whatsapp]").forEach(b=>b.onclick=()=>sendAbsenceNotice(byId(state.students,b.dataset.absenceWhatsapp),session.date));
  el("continue-daily").onclick=()=>{const first=missing.length?pupils.findIndex(s=>s.id===missing[0].id):0;reopen(first);};
  el("complete-daily").onclick=()=>{session.completed=true;session.completedAt=new Date().toISOString();session.cursor=pupils.length;generateAbsenceAlerts(false);generateSmartAlerts(false);logOperation("اعتماد التفقد اليومي",`${classLabel(cls)} – حاضر ${counts["حاضر"]||0}، غائب ${counts["غائب"]||0}`);toast("تم اعتماد سجل اليوم وربطه بجميع الأقسام");navigate("attendance",{classId:session.classId,date:session.date});};
  el("print-daily").onclick=()=>window.print();
}

function sendAbsenceNotice(student,date) {
  if(!student)return;const message=`السلام عليكم، ولي أمر التلميذ ${student.fullName}. نعلمكم بتسجيل غيابه يوم ${fmtDate(date)}. يرجى التواصل مع ${state.settings.schoolName}.`;
  const phone=String(student.phone||"").replace(/[^0-9]/g,"").replace(/^0/,"964");openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`);logOperation("فتح إشعار غياب لولي الأمر",student.fullName);
}

function generateSmartAlerts(showToast=false) {
  state.notifications ||= [];let added=0;
  const add=(marker,title,message,category,studentId)=>{if(state.notifications.some(n=>n.marker===marker))return;state.notifications.unshift({id:uid("nt"),marker,at:new Date().toISOString(),title,message,category,studentId,kind:category==="improvement"?"info":"warning",read:false});added++;};
  for(const student of state.students){
    const scores=state.grades.filter(g=>g.studentId===student.id&&g.assessment==="يومي").sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const lowCount=Number(state.settings.lowScoreAlertCount)||3,low=scores.slice(0,lowCount);
    if(low.length===lowCount&&low.every(g=>Number(g.score)<=Number(state.settings.lowScoreThreshold||5)))add(`low:${student.id}:${low[0].date}`,"انخفاض مستوى التلميذ",`${student.fullName}: ${lowCount} تقييمات متتالية عند ${state.settings.lowScoreThreshold}/10 أو أقل.`,"learning",student.id);
    if(scores.length>=6){const latest=average(scores.slice(0,3).map(g=>g.score)),before=average(scores.slice(3,6).map(g=>g.score));if(latest!==null&&before!==null&&latest-before>=2)add(`improve:${student.id}:${scores[0].date}`,"تحسن ملحوظ",`تحسن متوسط ${student.fullName} من ${displayGrade(before)} إلى ${displayGrade(latest)}.`,"improvement",student.id);}
    const homework=Object.entries(state.homework).filter(([,v])=>v[student.id]).map(([k,v])=>({date:k.split("|")[0],...v[student.id]})).sort((a,b)=>b.date.localeCompare(a.date));const hwCount=Number(state.settings.homeworkAlertCount)||3;
    if(homework.length>=hwCount&&homework.slice(0,hwCount).every(r=>["يحتاج متابعة","غير مكتمل"].includes(r.status)))add(`homework:${student.id}:${homework[0].date}`,"تكرار عدم إنجاز الواجب",`${student.fullName}: لم يكتمل الواجب ${hwCount} مرات متتالية.`,"homework",student.id);
    const behavior=state.behavior.filter(r=>r.studentId===student.id&&r.kind==="يحتاج متابعة").sort((a,b)=>b.date.localeCompare(a.date)),behaviorCount=Number(state.settings.behaviorAlertCount)||3;
    if(behavior.length>=behaviorCount)add(`behavior:${student.id}:${behavior[0].date}`,"متابعة سلوكية",`${student.fullName}: تكررت ملاحظات السلوك ${behaviorCount} مرات أو أكثر.`,"behavior",student.id);
  }
  state.notifications=state.notifications.slice(0,300);persist();if(showToast&&added)toast(`تم إنشاء ${added} تنبيهات ذكية`);return added;
}

function homeworkRates(studentId,classId,subject,date) {
  const chosen=new Date(`${date}T12:00:00`),start=new Date(chosen);start.setDate(chosen.getDate()-chosen.getDay());
  const end=new Date(start);end.setDate(start.getDate()+6);
  const records=Object.entries(state.homework).filter(([key,value])=>{const [d,c,s]=key.split("|");const at=new Date(`${d}T12:00:00`);return c===classId&&s===subject&&value[studentId]&&d.slice(0,7)===date.slice(0,7)&&at>=start&&at<=end;}).map(([,value])=>value[studentId]);
  const monthRecords=Object.entries(state.homework).filter(([key,value])=>{const [d,c,s]=key.split("|");return c===classId&&s===subject&&d.slice(0,7)===date.slice(0,7)&&value[studentId];}).map(([,value])=>value[studentId]);
  const rate=list=>{const assigned=list.filter(record=>!["لا يوجد واجب","غائب"].includes(record.status));return assigned.length?Math.round(assigned.reduce((sum,r)=>sum+(r.notebook?1:0)+(r.workbook?1:0),0)/(assigned.length*2)*100):null;};
  return {week:rate(records),month:rate(monthRecords)};
}

function renderHomework() {
  const classId=routeContext.classId||state.classes.find(c=>c.grade==="الأول")?.id||state.classes[0]?.id||"";
  const subject=routeContext.subject||defaultSubjectForClass(classId),date=routeContext.date||todayISO();
  const pupils=state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const key=`${date}|${classId}|${subject}`;state.homework[key]||={};
  el("main-content").innerHTML=`${renderHeader("متابعة الواجب البيتي", "تسجيل الكتابة في الدفتر وكتاب التمرينات باليوم والتاريخ")}
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="homework-class"><option value="">اختر الصف</option>${state.classes.map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>المادة</label><select id="homework-subject">${classSubjectOptions(byId(state.classes,classId)).map(s=>`<option ${s===subject?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div><div class="field"><label>اليوم والتاريخ</label><input id="homework-date" type="date" value="${date}"></div></div>
    <div class="toolbar no-print"><button id="homework-all" class="btn success">✓ إنجاز الكل</button><button id="save-homework" class="btn primary">حفظ المتابعة</button><button id="print-homework" class="btn secondary">🖨️ طباعة</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>متابعة الواجب • ${subject} • ${fmtDate(date)} • ${classLabel(byId(state.classes,classId))}</p></div>
    ${!classId?emptyState("✍️","اختر الصف","اختر الصف لبدء متابعة الواجب."):!pupils.length?emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ أولاً."):`<div class="table-wrap"><table><thead><tr><th>#</th><th>اسم التلميذ</th><th>الدفتر</th><th>كتاب التمرينات</th><th>التقييم</th><th>الأسبوع</th><th>الشهر</th><th>ملاحظة</th></tr></thead><tbody>${pupils.map((s,i)=>{const r=state.homework[key][s.id]||{};const rates=homeworkRates(s.id,classId,subject,date);return`<tr data-homework-row="${s.id}"><td>${i+1}</td><td>${escapeHTML(s.fullName)}</td><td><input class="homework-notebook" type="checkbox" ${r.notebook?"checked":""}></td><td><input class="homework-workbook" type="checkbox" ${r.workbook?"checked":""}></td><td><select class="table-select homework-status">${["غير مسجل","ممتاز","جيد جداً","جيد","يحتاج متابعة","غائب"].map(v=>`<option ${v===(r.status||"غير مسجل")?"selected":""}>${v}</option>`).join("")}</select></td><td>${rates.week===null?"—":rates.week+"%"}</td><td>${rates.month===null?"—":rates.month+"%"}</td><td><input class="table-input homework-note" value="${escapeHTML(r.note||"")}"></td></tr>`}).join("")}</tbody></table></div>`}`;
  el("homework-class").onchange=e=>{routeContext.classId=e.target.value;routeContext.subject=defaultSubjectForClass(e.target.value);renderHomework();};el("homework-subject").onchange=e=>{routeContext.subject=e.target.value;renderHomework();};el("homework-date").onchange=e=>{routeContext.date=e.target.value;renderHomework();};
  el("homework-all").onclick=()=>{document.querySelectorAll("[data-homework-row]").forEach(row=>{row.querySelector(".homework-notebook").checked=true;row.querySelector(".homework-workbook").checked=true;row.querySelector(".homework-status").value="ممتاز";});saveHomeworkRows(key,pupils);renderHomework();};
  el("save-homework").onclick=()=>{saveHomeworkRows(key,pupils);toast("تم حفظ متابعة الواجب");renderHomework();};el("print-homework").onclick=()=>window.print();
}

function saveHomeworkRows(key,pupils) {
  document.querySelectorAll("[data-homework-row]").forEach(row=>{state.homework[key][row.dataset.homeworkRow]={notebook:row.querySelector(".homework-notebook").checked,workbook:row.querySelector(".homework-workbook").checked,status:row.querySelector(".homework-status").value,note:row.querySelector(".homework-note").value,updatedAt:new Date().toISOString()};});
  logOperation("حفظ متابعة الواجب",`${classLabel(byId(state.classes,pupils[0]?.classId))} – ${key.split("|")[0]}`);
}

function renderStudentProfile() {
  const student=byId(state.students,routeContext.studentId);if(!student){navigate("classes");return;}
  const cls=byId(state.classes,student.classId),subject=defaultSubjectForClass(student.classId),month=routeContext.month||todayISO().slice(0,7);
  const attendance=Object.entries(state.attendance).filter(([,v])=>v[student.id]).map(([k,v])=>({date:k.split("|")[0],classId:k.split("|")[1],...v[student.id]})).sort((a,b)=>b.date.localeCompare(a.date));
  const present=attendance.filter(x=>["حاضر","متأخر"].includes(x.status)).length,absent=attendance.filter(x=>["غائب","غائب بعذر"].includes(x.status)).length,attendanceRate=attendance.length?Math.round(present/attendance.length*100):null;
  const grades=state.grades.filter(g=>g.studentId===student.id).sort((a,b)=>String(b.date).localeCompare(String(a.date))),summary=summaryForStudent(student.id,subject,month);
  const homework=Object.entries(state.homework).filter(([,v])=>v[student.id]).map(([k,v])=>({date:k.split("|")[0],subject:k.split("|")[2],...v[student.id]})).sort((a,b)=>b.date.localeCompare(a.date));
  const behaviors=state.behavior.filter(r=>r.studentId===student.id).sort((a,b)=>b.date.localeCompare(a.date));
  const messages=(state.announcements||[]).filter(a=>a.studentId===student.id).sort((a,b)=>b.at.localeCompare(a.at));
  const timeline=[...attendance.slice(0,20).map(x=>({date:x.date,type:"الحضور",text:x.status})),...grades.slice(0,20).map(x=>({date:x.date,type:"التقييم",text:`${x.subject}: ${x.score}/10`})),...homework.slice(0,20).map(x=>({date:x.date,type:"الواجب",text:`${x.subject}: ${x.status}`})),...behaviors.slice(0,20).map(x=>({date:x.date,type:"السلوك",text:x.kind}))].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30);
  const recentScores=grades.filter(g=>g.assessment==="يومي").slice(0,8).reverse();
  el("main-content").innerHTML=`${renderHeader("ملف التلميذ الشامل",`${classLabel(cls)} • ${student.fullName}`)}
    <div class="toolbar no-print"><button id="back-student-profile" class="btn secondary">→ الصف</button><button id="edit-profile-student" class="btn secondary">تعديل المعلومات</button><button id="profile-whatsapp" class="btn success">WhatsApp</button><button id="profile-telegram" class="btn secondary">Telegram</button><button id="print-profile" class="btn primary">🖨️ طباعة الملف</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${state.settings.teacherName} • ${state.settings.academicYear}</p></div>
    <section class="card profile-card"><div class="student-avatar">${escapeHTML(student.fullName.charAt(0))}</div><div><h2>${escapeHTML(student.fullName)}</h2><p>${escapeHTML(classLabel(cls))} • ولي الأمر: ${escapeHTML(student.guardianName||"—")} • ${escapeHTML(student.phone||"—")}</p><p class="hint">المواليد: ${escapeHTML(student.birthDate||"—")} ${student.notes?`• ${escapeHTML(student.notes)}`:""}</p></div></section>
    <section class="dashboard-grid" style="margin-top:14px"><article class="card stat-card"><span class="label">نسبة الحضور</span><span class="value">${attendanceRate===null?"—":attendanceRate+"%"}</span><span class="hint">غياب ${absent} يوم</span></article><article class="card stat-card"><span class="label">التقييم الشهري</span><span class="value">${displayGrade(summary.monthly)}</span><span class="hint">${escapeHTML(subject)}</span></article><article class="card stat-card"><span class="label">الواجبات</span><span class="value">${homework.length}</span><span class="hint">${homework.filter(x=>x.status==="يحتاج متابعة").length} تحتاج متابعة</span></article><article class="card stat-card"><span class="label">السلوك</span><span class="value">${behaviors.length}</span><span class="hint">${behaviors.filter(x=>x.kind==="إيجابي").length} إيجابي</span></article></section>
    <section class="card" style="margin-top:14px"><h2 class="section-title" style="margin-top:0">اتجاه التقييم اليومي</h2>${recentScores.length?`<div class="score-trend">${recentScores.map(x=>`<div><span style="height:${Math.max(8,Number(x.score)*9)}%"></span><small>${x.score}</small></div>`).join("")}</div>`:'<p class="hint">لا توجد تقييمات يومية بعد.</p>'}</section>
    <h2 class="section-title">السجل الزمني</h2>${timeline.length?`<div class="list">${timeline.map(x=>`<article class="list-item"><div><strong>${escapeHTML(x.type)}</strong><small>${escapeHTML(x.date)}</small><div>${escapeHTML(x.text)}</div></div></article>`).join("")}</div>`:emptyState("🗂️","لا توجد سجلات","ستظهر المتابعات اليومية هنا تلقائياً.")}
    <p class="hint">الرسائل المجهزة لولي الأمر: ${messages.length}</p>`;
  el("back-student-profile").onclick=()=>navigate("classes",{classId:student.classId});
  el("edit-profile-student").onclick=()=>openStudentForm(student,student.classId);el("profile-whatsapp").onclick=()=>shareWhatsApp(student);el("profile-telegram").onclick=()=>shareTelegram(student);el("print-profile").onclick=()=>window.print();
}

function renderImportStudents() {
  const classId=routeContext.classId||state.classes[0]?.id||"",cls=byId(state.classes,classId),rows=routeContext.importRows||[];
  el("main-content").innerHTML=`${renderHeader("استيراد التلاميذ",`${classLabel(cls)} • إدخال جماعي مع كشف التكرار`)}
    <div class="toolbar"><button class="btn secondary" id="back-import">→ العودة إلى الصف</button></div>
    <section class="card"><div class="field"><label>الصق الأسماء — كل تلميذ في سطر</label><textarea id="import-text" placeholder="الاسم الثلاثي، رقم الهاتف، اسم ولي الأمر، تاريخ الميلاد، ملاحظات"></textarea></div><div class="form-actions"><button id="parse-import" class="btn primary">معاينة الأسماء</button><button id="native-spreadsheet" class="btn secondary ${window.Android?.pickStudentSpreadsheet?"":"hidden"}">اختيار Excel أو CSV</button><label class="btn secondary ${window.Android?.pickStudentSpreadsheet?"hidden":""}">اختيار CSV<input id="import-file" type="file" accept=".csv,.txt,text/csv" class="hidden"></label></div><p class="hint">على الهاتف يقرأ التطبيق ملف Excel بصيغة XLSX أو CSV مباشرة. ترتيب الأعمدة: الاسم، الهاتف، ولي الأمر، الميلاد، الملاحظات.</p></section>
    ${rows.length?`<section class="card" style="margin-top:14px"><h2>المعاينة (${rows.length})</h2><div class="table-wrap"><table><thead><tr><th>#</th><th>الاسم</th><th>الهاتف</th><th>ولي الأمر</th><th>الحالة</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${escapeHTML(r.fullName)}</td><td>${escapeHTML(r.phone)}</td><td>${escapeHTML(r.guardianName)}</td><td><span class="pill ${r.valid&&!r.duplicate?"success":"danger"}">${r.duplicate?"مكرر":r.valid?"جاهز":escapeHTML(r.issue||"بيانات غير مكتملة")}</span></td></tr>`).join("")}</tbody></table></div><button id="confirm-import" class="btn success" style="margin-top:12px">إضافة الأسماء السليمة</button></section>`:""}`;
  el("back-import").onclick=()=>navigate("classes",{classId});
  const process=text=>{routeContext.importRows=parseStudentImport(text,classId);renderImportStudents();};
  el("parse-import").onclick=()=>process(el("import-text").value);el("import-file").onchange=e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>process(String(reader.result||""));reader.readAsText(file,"UTF-8");};
  el("native-spreadsheet").onclick=()=>window.Android.pickStudentSpreadsheet();
  el("confirm-import")?.addEventListener("click",()=>{const ready=rows.filter(r=>r.valid&&!r.duplicate);if(!ready.length){toast("لا توجد أسماء صالحة للإضافة");return;}const now=new Date().toISOString();ready.forEach(r=>state.students.push({...r,id:uid("student"),classId,orphan:"غير محدد",fatherJob:"",fatherIlliterate:false,repeated:false,livesWithParents:"نعم",academicLevel:"AVERAGE",learningStyleFlags:[],interventionCounter:0,needsDeeperMultisensory:false,createdAt:now,updatedAt:now}));logOperation("استيراد تلاميذ",`${ready.length} تلميذاً إلى ${classLabel(cls)}`);toast(`تمت إضافة ${ready.length} تلميذاً`);navigate("classes",{classId});});
}

window.__spreadsheetImportResult=(encoded,error)=>{if(error){toast(error);return;}try{routeContext.importRows=parseStudentImport(new TextDecoder().decode(base64ToBytes(encoded)),routeContext.classId);renderImportStudents();}catch{toast("تعذر تحليل الملف");}};

function parseStudentImport(text,classId) {
  const lines=String(text||"").replace(/^\uFEFF/,"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const normalized=value=>String(value||"").trim().replace(/\s+/g," ");
  return lines.filter((line,i)=>!(i===0&&/الاسم|اسم التلميذ/.test(line))).map(line=>{const delimiter=line.includes("\t")?"\t":line.includes(";")?";":",";const parts=splitDelimitedLine(line,delimiter).map(normalized),fullName=parts[0]||"",phone=normalizeImportedPhone(parts[1]||""),guardianName=parts[2]||guardianFromName(fullName),birthDate=normalizeImportedDate(parts[3]||""),notes=parts.slice(4).join("، ");const validName=fullName.split(/\s+/).length>=3,validPhone=/^07\d{9}$/.test(phone),duplicate=state.students.some(s=>s.classId===classId&&normalizeStudentNameKey(s.fullName)===normalizeStudentNameKey(fullName)),issue=!validName?"الاسم غير ثلاثي":!validPhone?"الهاتف غير صحيح":"";return{fullName,phone,guardianName,birthDate,notes,studentNumber:"",valid:validName&&validPhone,duplicate,issue};});
}

function normalizeImportedDate(value){if(!/^\d{4,5}$/.test(value))return value;const date=new Date(Date.UTC(1899,11,30)+Number(value)*86400000);return `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,"0")}-${String(date.getUTCDate()).padStart(2,"0")}`;}
function normalizeImportedPhone(value){let phone=String(value||"").trim();if(/[eE][+-]?\d+/.test(phone))phone=String(Math.round(Number(phone)));phone=phone.replace(/\.0+$/,"");return normalizeGuardianPhone(phone);}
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

function renderGrades() {
  const classId=routeContext.classId||state.classes[0]?.id||"";
  const subject=routeContext.subject||defaultSubjectForClass(classId);
  const assessment=routeContext.assessment||"يومي";
  const date=routeContext.date||todayISO();
  const pupils=state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const islamic=byId(state.classes,classId)?.grade==="الثاني"&&subject==="التربية الإسلامية"&&["نصف السنة","نهاية السنة"].includes(assessment);
  el("main-content").innerHTML=`${renderHeader("سجل الدرجات", "الدرجة من 10 وتظهر رقماً وكتابةً")}
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="grades-class"><option value="">اختر الصف</option>${state.classes.map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>المادة</label><select id="grades-subject">${classSubjectOptions(byId(state.classes,classId)).map(s=>`<option ${s===subject?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div><div class="field"><label>نوع التقييم</label><select id="grades-assessment">${["يومي","أسبوعي","شهري","نصف السنة","نهاية السنة"].map(v=>`<option ${v===assessment?"selected":""}>${v}</option>`).join("")}</select></div><div class="field"><label>التاريخ</label><input id="grades-date" type="date" value="${date}"></div></div>
    ${islamic?'<div class="notice">توزيع الإسلامية: القرآن 5 (حفظ 2، تلاوة 2، معاني 1)، الحديث 2، العقائد والعبادات 1، السيرة 1، الآداب 1.</div>':""}
    <div class="toolbar no-print" style="margin-top:14px"><button id="save-grades" class="btn primary">حفظ الدرجات</button><button id="print-grades" class="btn secondary">🖨️ طباعة السجل</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${subject} • ${assessment} • ${classLabel(byId(state.classes,classId))} • ${state.settings.academicYear}</p></div>
    ${!classId?emptyState("📚","اختر الصف","اختر الصف لعرض سجل الدرجات."):!pupils.length?emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ أولاً."):`<div class="table-wrap"><table><thead><tr><th>#</th><th>اسم التلميذ</th>${islamic?"<th>حفظ /2</th><th>تلاوة /2</th><th>معاني /1</th><th>حديث /2</th><th>عقائد وعبادات /1</th><th>سيرة /1</th><th>آداب /1</th>":""}<th>الدرجة /10</th><th>كتابةً</th></tr></thead><tbody>${pupils.map((s,i)=>{const rec=gradeRecord(s.id,subject,assessment,date)||{};return`<tr data-grade-row="${s.id}"><td>${i+1}</td><td>${escapeHTML(s.fullName)}</td>${islamic?[['memorization',2],['recitation',2],['meanings',1],['hadith',2],['beliefs',1],['sira',1],['adab',1]].map(([k,max])=>`<td><input class="table-input grade-part" data-part="${k}" type="number" min="0" max="${max}" step="0.5" value="${rec[k]??""}"></td>`).join(""):""}<td><input class="table-input grade-score" type="number" min="0" max="10" step="0.5" value="${rec.score??""}" ${islamic?"readonly":""}></td><td class="grade-words">${rec.score!==undefined?numberToArabicWords(rec.score):"—"}</td></tr>`}).join("")}</tbody></table></div>`}`;
  el("grades-class").onchange=e=>{routeContext.classId=e.target.value;routeContext.subject=defaultSubjectForClass(e.target.value);renderGrades();};
  el("grades-subject").onchange=e=>{routeContext.subject=e.target.value;renderGrades();};
  el("grades-assessment").onchange=e=>{routeContext.assessment=e.target.value;renderGrades();};
  el("grades-date").onchange=e=>{routeContext.date=e.target.value;renderGrades();};
  document.querySelectorAll(".grade-score").forEach(input=>input.oninput=()=>input.closest("tr").querySelector(".grade-words").textContent=input.value===""?"—":numberToArabicWords(input.value));
  document.querySelectorAll(".grade-part").forEach(input=>input.oninput=()=>{const row=input.closest("tr");const sum=[...row.querySelectorAll(".grade-part")].reduce((a,x)=>a+(Number(x.value)||0),0);row.querySelector(".grade-score").value=sum;row.querySelector(".grade-words").textContent=numberToArabicWords(sum);});
  el("save-grades").onclick=()=>{
    document.querySelectorAll("[data-grade-row]").forEach(row=>{const studentId=row.dataset.gradeRow;const scoreEl=row.querySelector(".grade-score");if(scoreEl.value==="")return;const score=Number(scoreEl.value);if(score<0||score>10)return;const key=gradeKey(studentId,subject,assessment,date);const item={key,studentId,classId,subject,assessment,date,score,updatedAt:new Date().toISOString()};row.querySelectorAll(".grade-part").forEach(x=>item[x.dataset.part]=Number(x.value)||0);const ix=state.grades.findIndex(g=>g.key===key);if(ix>=0)state.grades[ix]=item;else state.grades.push(item);});
    logOperation("حفظ سجل الدرجات",`${subject} – ${assessment} – ${classLabel(byId(state.classes,classId))}`);toast("تم حفظ الدرجات");renderGrades();
  };
  el("print-grades").onclick=()=>window.print();
}

function average(values) {
  const clean = values.filter(v => Number.isFinite(Number(v))).map(Number);
  return clean.length ? Math.round((clean.reduce((a,b)=>a+b,0)/clean.length)*100)/100 : null;
}

function displayGrade(value) {
  return value === null || value === undefined ? "—" : Number(value).toLocaleString("ar-IQ", {maximumFractionDigits:2});
}

function summaryForStudent(studentId, subject, month) {
  const records = state.grades.filter(g => g.studentId===studentId && g.subject===subject);
  const inMonth = records.filter(g => String(g.date||"").startsWith(month));
  const daily = average(inMonth.filter(g=>g.assessment==="يومي").map(g=>g.score));
  const weeklyExplicit = inMonth.filter(g=>g.assessment==="أسبوعي").map(g=>g.score);
  const weekly = average(weeklyExplicit.length ? weeklyExplicit : daily===null?[]:[daily]);
  const monthlyExplicit = inMonth.filter(g=>g.assessment==="شهري").map(g=>g.score);
  const monthly = average(monthlyExplicit.length ? monthlyExplicit : weekly===null?[]:[weekly]);
  const half = records.filter(g=>g.assessment==="نصف السنة").sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0]?.score ?? null;
  const end = records.filter(g=>g.assessment==="نهاية السنة").sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0]?.score ?? null;
  return {daily,weekly,monthly,half,end,count:inMonth.length};
}

function renderGradebook() {
  const classId=routeContext.classId||state.classes[0]?.id||"";
  const subject=routeContext.subject||defaultSubjectForClass(classId);
  const month=routeContext.month||todayISO().slice(0,7);
  const pupils=state.students.filter(s=>s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  el("main-content").innerHTML=`${renderHeader("سجل الدرجات", "اليومي والأسبوعي والشهري ونصف السنة ونهاية السنة")}
    <div class="tabs gradebook-actions no-print"><button class="tab active">سجل المستويات</button><button class="tab" id="grade-entry">إدخال تقييم</button><button class="tab exam-tab" id="half-year-entry">نصف السنة</button><button class="tab exam-tab" id="end-year-entry">نهاية السنة</button></div>
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="book-class"><option value="">اختر الصف</option>${state.classes.map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>المادة</label><select id="book-subject">${classSubjectOptions(byId(state.classes,classId)).map(s=>`<option ${s===subject?"selected":""}>${escapeHTML(s)}</option>`).join("")}</select></div><div class="field"><label>الشهر</label><input id="book-month" type="month" value="${month}"></div></div>
    <div class="toolbar no-print"><button id="print-book" class="btn secondary">🖨️ طباعة الصف كاملاً</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>${state.settings.teacherName} • سجل ${subject} • ${classLabel(byId(state.classes,classId))} • ${state.settings.academicYear}</p></div>
    ${!classId?emptyState("📚","اختر الصف","اختر الصف لعرض المستويات."):!pupils.length?emptyState("👦🏻","لا يوجد تلاميذ","أضف التلاميذ أولاً."):`<div class="table-wrap"><table><thead><tr><th>صفحة</th><th>اسم التلميذ</th><th>اليومي</th><th>الأسبوعي</th><th>الشهري</th><th>نصف السنة</th><th>نهاية السنة</th><th>التقدير الشهري</th><th class="no-print">تقرير</th></tr></thead><tbody>${pupils.map((s,i)=>{const x=summaryForStudent(s.id,subject,month);return`<tr><td>${i+1}</td><td><strong>${escapeHTML(s.fullName)}</strong></td><td>${displayGrade(x.daily)}</td><td>${displayGrade(x.weekly)}</td><td class="grade-value">${displayGrade(x.monthly)}</td><td>${displayGrade(x.half)}</td><td>${displayGrade(x.end)}</td><td>${x.monthly===null?"—":gradeLabel(x.monthly)}</td><td class="no-print"><button class="btn small secondary" data-pupil-report="${s.id}">عرض/طباعة</button></td></tr>`}).join("")}</tbody></table></div>`}`;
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
  if(n>=9)return "ممتاز"; if(n>=8)return "جيد جداً"; if(n>=7)return "جيد"; if(n>=6)return "متوسط"; if(n>=5)return "مقبول"; return "يحتاج متابعة";
}

function schoolYearMonthRows(selectedMonth) {
  const selectedYear=Number(selectedMonth.slice(0,4)),selectedNumber=Number(selectedMonth.slice(5,7)),startYear=selectedNumber>=9?selectedYear:selectedYear-1;
  return [[9,"أيلول"],[10,"تشرين الأول"],[11,"تشرين الثاني"],[12,"كانون الأول"],[1,"كانون الثاني"],[2,"شباط"],[3,"آذار"],[4,"نيسان"],[5,"أيار"]].map(([number,name])=>({number,name,year:number>=9?startYear:startYear+1,key:`${number>=9?startYear:startYear+1}-${String(number).padStart(2,"0")}`}));
}

function monthlyRegisterData(studentId,subject,selectedMonth) {
  return schoolYearMonthRows(selectedMonth).map(info=>{
    const records=state.grades.filter(g=>g.studentId===studentId&&g.subject===subject&&String(g.date||"").startsWith(info.key));
    const explicit=records.filter(g=>g.assessment==="أسبوعي").sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(g=>g.score);
    const groups=[[],[],[],[]];
    records.filter(g=>g.assessment==="يومي").forEach(g=>{const day=Number(String(g.date).slice(8,10))||1;groups[Math.min(3,Math.floor((day-1)/7))].push(g.score);});
    const weekly=[0,1,2,3].map((_,i)=>explicit[i]??average(groups[i]));
    const monthly=records.filter(g=>g.assessment==="شهري").sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0]?.score??average(records.filter(g=>g.assessment==="يومي").map(g=>g.score))??average(weekly);
    const behavior=state.behavior.filter(r=>r.studentId===studentId&&String(r.date||"").startsWith(info.key));
    const points=behavior.reduce((sum,r)=>sum+Number(r.points||0),0);
    return {...info,weekly,monthly,behavior:behavior.length?(points<0?"يحتاج متابعة":"جيد"):"—"};
  });
}

function primaryGradeRegister(student,subject,month,page) {
  const cls=byId(state.classes,student.classId),rows=monthlyRegisterData(student.id,subject,month),summary=summaryForStudent(student.id,subject,month);
  const classification=["امتياز","جيد جداً","جيد","متوسط","مقبول","ضعيف"],counts=Object.fromEntries(classification.map(x=>[x,0]));
  rows.forEach(row=>{if(row.monthly===null||row.monthly===undefined)return;const n=Number(row.monthly),label=n>=9?"امتياز":n>=8?"جيد جداً":n>=7?"جيد":n>=6?"متوسط":n>=5?"مقبول":"ضعيف";counts[label]++;});
  const tableRows=rows.map((row,index)=>`${index===5?'<tr class="spring-break-row"><td colspan="7">العطلة الربيعية</td></tr>':""}<tr><th>${row.name}</th>${row.weekly.map(displayGrade).map(value=>`<td>${value}</td>`).join("")}<td>${row.behavior}</td><td class="monthly-cell">${displayGrade(row.monthly)}</td></tr>${index===4?`<tr class="register-summary-row"><th>درجة نصف السنة</th><td colspan="6">${displayGrade(summary.half)} ${summary.half===null?"":`— ${numberToArabicWords(summary.half)}`}</td></tr>`:""}${index===rows.length-1?`<tr class="register-summary-row"><th>درجة نهاية السنة</th><td colspan="6">${displayGrade(summary.end)} ${summary.end===null?"":`— ${numberToArabicWords(summary.end)}`}</td></tr>`:""}`).join("");
  return `<div class="primary-register-viewport"><article class="primary-grade-register">
    <header class="primary-register-top"><div class="register-title-box"><strong>سجل الدرجات للصفوف الأولية</strong><span>${escapeHTML(state.settings.schoolName)}</span><small>للعام الدراسي ${escapeHTML(state.settings.academicYear)}</small></div><div class="register-side-box">إدارة المدرسة<br><strong>${escapeHTML(state.settings.schoolName)}</strong></div><div class="register-side-box">رقم الصفحة<strong class="page-number">${page}</strong></div></header>
    <section class="primary-student-info"><div class="wide"><strong>الاسم:</strong> ${escapeHTML(student.fullName)}</div><div><strong>هاتف ولي الأمر:</strong> ${escapeHTML(student.phone||"—")}</div><div><strong>الصف:</strong> ${escapeHTML(classLabel(cls))}</div><div><strong>المادة:</strong> ${escapeHTML(subject)}</div><div><strong>رقم التلميذ:</strong> ${escapeHTML(student.studentNumber||"—")}</div><div><strong>التولد:</strong> ${escapeHTML(student.birthDate||"—")}</div><div><strong>راسب من العام الماضي:</strong> ${student.repeated?"نعم":"لا"}</div><div><strong>يعيش مع والديه:</strong> ${escapeHTML(student.livesWithParents||"—")}</div><div><strong>حالة اليتم:</strong> ${escapeHTML(student.orphan||"غير محدد")}</div></section>
    <div class="primary-register-table-wrap"><table class="primary-register-table"><thead><tr><th rowspan="2">الشهر</th><th colspan="4">التقييم الأسبوعي</th><th rowspan="2">السلوك</th><th rowspan="2">التقييم الشهري</th></tr><tr><th>الأول</th><th>الثاني</th><th>الثالث</th><th>الرابع</th></tr></thead><tbody>${tableRows}</tbody></table></div>
    <section class="classification-strip"><strong>التقييمات الشهرية:</strong>${classification.map(label=>`<div><span>${label}</span><b>${counts[label]}</b></div>`).join("")}</section>
    <section class="register-lower"><div class="register-signatures"><div><strong>مرشد/ة الصف</strong><span>${escapeHTML(state.settings.teacherName)}</span></div><div><strong>مدير/ة المدرسة</strong><span>${escapeHTML(state.settings.teacherName)}</span></div></div><div class="register-notes"><strong>الملاحظات</strong><p>${escapeHTML(student.notes||"لا توجد ملاحظات")}</p></div></section>
    <section class="parent-visits">${[1,2,3].map(i=>`<div><strong>اسم وتوقيع ولي الأمر (${i})</strong><span>${escapeHTML(student.guardianName||"________________")}</span><small>تاريخ الزيارة: ____ / ____ / ______</small></div>`).join("")}</section>
  </article></div>`;
}

function openPupilReport(student, subject, month) {
  const cls=byId(state.classes,student.classId);
  const ordered=state.students.filter(s=>s.classId===student.classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const page=ordered.findIndex(s=>s.id===student.id)+1;
  const summary=summaryForStudent(student.id,subject,month);
  const attendanceRows=Object.entries(state.attendance).filter(([key,val])=>key.includes(`|${student.classId}`)&&val[student.id]).map(([key,val])=>({date:key.split("|")[0],...val[student.id]})).sort((a,b)=>b.date.localeCompare(a.date));
  const absence=attendanceRows.filter(r=>r.status==="غائب").length;
  const behavior=state.behavior.filter(r=>r.studentId===student.id).sort((a,b)=>b.date.localeCompare(a.date));
  const monthRecords=state.grades.filter(g=>g.studentId===student.id&&g.subject===subject&&String(g.date).startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date));
  if(cls?.grade==="الأول"){
    openModal("سجل تلميذ الصف الأول",`${primaryGradeRegister(student,subject,month,page)}<div class="form-actions no-print"><button id="print-pupil-report" class="btn primary">🖨️ طباعة النموذج</button><button id="message-parent-report" class="btn secondary">Telegram</button></div>`,root=>{root.querySelector("#print-pupil-report").onclick=printModal;root.querySelector("#message-parent-report").onclick=()=>shareTelegram(student);});
    return;
  }
  openModal("تقرير التلميذ",`<article class="pupil-report"><div class="print-header" style="display:block"><h2>${escapeHTML(state.settings.schoolName)}</h2><p>${escapeHTML(state.settings.teacherName)} • ${escapeHTML(state.settings.academicYear)} • رقم الصفحة ${page}</p></div><div class="card"><div class="grid two"><div><strong>اسم التلميذ:</strong> ${escapeHTML(student.fullName)}</div><div><strong>الصف:</strong> ${escapeHTML(classLabel(cls))}</div><div><strong>ولي الأمر:</strong> ${escapeHTML(student.guardianName)}</div><div><strong>الهاتف:</strong> ${escapeHTML(student.phone)}</div><div><strong>التولد:</strong> ${escapeHTML(student.birthDate||"—")}</div><div><strong>رقم التلميذ:</strong> ${escapeHTML(student.studentNumber||"—")}</div></div></div><h3>${escapeHTML(subject)} – ${escapeHTML(month)}</h3><div class="table-wrap"><table><thead><tr><th>اليومي</th><th>الأسبوعي</th><th>الشهري</th><th>نصف السنة</th><th>نهاية السنة</th></tr></thead><tbody><tr><td>${displayGrade(summary.daily)}</td><td>${displayGrade(summary.weekly)}</td><td>${displayGrade(summary.monthly)}</td><td>${displayGrade(summary.half)}</td><td>${displayGrade(summary.end)}</td></tr></tbody></table></div><p><strong>الدرجة كتابةً:</strong> ${summary.monthly===null?"—":numberToArabicWords(summary.monthly)} من عشر درجات</p><p><strong>غياب مسجل:</strong> ${absence} يوم • <strong>ملاحظات سلوكية:</strong> ${behavior.length}</p>${monthRecords.length?`<h3>تفاصيل تقييمات الشهر</h3><div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>النوع</th><th>الدرجة</th><th>كتابةً</th></tr></thead><tbody>${monthRecords.map(g=>`<tr><td>${escapeHTML(g.date)}</td><td>${escapeHTML(g.assessment)}</td><td>${displayGrade(g.score)}</td><td>${numberToArabicWords(g.score)}</td></tr>`).join("")}</tbody></table></div>`:""}<section id="legacy-register" class="hidden"><h3>سجل الدرجات التقليدي (اختياري)</h3>${legacyRegisterTable(student.id,subject,month)}</section><h3>الملاحظات</h3><p>${escapeHTML(student.notes||"لا توجد ملاحظات")}</p><div class="grid three signatures"><div>توقيع المعلم: __________</div><div>توقيع المدير: __________</div><div>توقيع ولي الأمر: __________</div></div></article><div class="form-actions no-print"><button id="toggle-legacy" class="btn secondary">إظهار النموذج التقليدي</button><button id="print-pupil-report" class="btn primary">🖨️ طباعة التقرير</button><button id="message-parent-report" class="btn secondary">Telegram</button></div>`,root=>{root.querySelector("#toggle-legacy").onclick=()=>{const section=root.querySelector("#legacy-register"),show=section.classList.toggle("hidden");root.querySelector("#toggle-legacy").textContent=show?"إظهار النموذج التقليدي":"إخفاء النموذج التقليدي";};root.querySelector("#print-pupil-report").onclick=printModal;root.querySelector("#message-parent-report").onclick=()=>shareTelegram(student);});
}

function legacyRegisterTable(studentId,subject,selectedMonth) {
  const selectedYear=Number(selectedMonth.slice(0,4)),selectedNumber=Number(selectedMonth.slice(5,7)),startYear=selectedNumber>=9?selectedYear:selectedYear-1;
  const months=[[9,"أيلول"],[10,"تشرين الأول"],[11,"تشرين الثاني"],[12,"كانون الأول"],[1,"كانون الثاني"],[2,"شباط"],[3,"آذار"],[4,"نيسان"],[5,"أيار"]];
  const rows=months.map(([number,name])=>{const year=number>=9?startYear:startYear+1,key=`${year}-${String(number).padStart(2,"0")}`;const recs=state.grades.filter(g=>g.studentId===studentId&&g.subject===subject&&String(g.date).startsWith(key));const weekly=recs.filter(g=>g.assessment==="أسبوعي").sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);const monthly=recs.filter(g=>g.assessment==="شهري").sort((a,b)=>b.date.localeCompare(a.date))[0]?.score??average(recs.filter(g=>g.assessment==="يومي").map(g=>g.score));return`<tr><td>${name}</td>${[0,1,2,3].map(i=>`<td>${displayGrade(weekly[i]?.score??null)}</td>`).join("")}<td>${displayGrade(monthly)}</td></tr>`;}).join("");
  return `<div class="table-wrap"><table><thead><tr><th>الشهر</th><th>الأسبوع الأول</th><th>الثاني</th><th>الثالث</th><th>الرابع</th><th>التقييم الشهري</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderBehavior() {
  const classId=routeContext.classId||state.classes[0]?.id||"";
  const pupils=state.students.filter(s=>!classId||s.classId===classId).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));
  const records=state.behavior.filter(r=>!classId||r.classId===classId).sort((a,b)=>b.date.localeCompare(a.date));
  el("main-content").innerHTML=`${renderHeader("السلوك والانضباط", "سجل سري للسلوك الإيجابي والحالات التي تحتاج متابعة")}
    <div class="toolbar no-print"><div class="field"><label>الصف</label><select id="behavior-class"><option value="">جميع الصفوف</option>${state.classes.map(c=>`<option value="${c.id}" ${c.id===classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><button id="add-behavior" class="btn primary">＋ تسجيل سلوك</button><button id="print-behavior" class="btn secondary">🖨️ طباعة</button></div>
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
  const body=`<form id="behavior-form"><div class="grid two"><div class="field"><label>الصف</label><select id="behavior-form-class" name="classId">${state.classes.map(c=>`<option value="${c.id}" ${c.id===r.classId?"selected":""}>${classLabel(c)}</option>`).join("")}</select></div><div class="field"><label>التلميذ</label><select id="behavior-student" name="studentId"></select></div></div><div class="grid two"><div class="field"><label>التاريخ</label><input name="date" type="date" value="${r.date}"></div><div class="field"><label>النوع</label><select name="kind"><option ${r.kind==="إيجابي"?"selected":""}>إيجابي</option><option ${r.kind==="يحتاج متابعة"?"selected":""}>يحتاج متابعة</option></select></div></div><div class="grid two"><div class="field"><label>التصنيف</label><select name="category">${["الالتزام والمواظبة","التعاون والمشاركة","احترام الآخرين","أداء الواجب","التأخر","التشويش","الشجار أو الإساءة","إتلاف الممتلكات","مخالفة التعليمات","أخرى"].map(v=>`<option ${v===r.category?"selected":""}>${v}</option>`).join("")}</select></div><div class="field"><label>الشدة</label><select name="severity">${["بسيط","متوسط","شديد"].map(v=>`<option ${v===r.severity?"selected":""}>${v}</option>`).join("")}</select></div></div><div class="field"><label>النقاط</label><input name="points" type="number" min="-20" max="20" value="${r.points}"></div><div class="field"><label>الوصف</label><textarea name="description" required>${escapeHTML(r.description)}</textarea></div><div class="field"><label>الإجراء المتخذ</label><textarea name="action">${escapeHTML(r.action)}</textarea></div><div class="field"><label>متابعة ولي الأمر</label><textarea name="parentFollowup">${escapeHTML(r.parentFollowup)}</textarea></div><label class="check-line"><input name="resolved" type="checkbox" ${r.resolved?"checked":""}> تمت المعالجة</label><div class="form-actions"><button class="btn primary">حفظ</button>${record?'<button id="delete-behavior" class="btn danger" type="button">حذف</button>':""}</div></form>`;
  openModal(record?"تعديل سجل السلوك":"تسجيل سلوك",body,root=>{
    const classSelect=root.querySelector("#behavior-form-class"),studentSelect=root.querySelector("#behavior-student");
    const fill=()=>{const pupils=state.students.filter(s=>s.classId===classSelect.value).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));studentSelect.innerHTML=pupils.map(s=>`<option value="${s.id}" ${s.id===r.studentId?"selected":""}>${escapeHTML(s.fullName)}</option>`).join("");};fill();classSelect.onchange=fill;
    root.querySelector("#behavior-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const item={...r,id:r.id||uid("behavior"),classId:String(fd.get("classId")),studentId:String(fd.get("studentId")),date:String(fd.get("date")),kind:String(fd.get("kind")),category:String(fd.get("category")),severity:String(fd.get("severity")),points:Number(fd.get("points")),description:String(fd.get("description")),action:String(fd.get("action")),parentFollowup:String(fd.get("parentFollowup")),resolved:fd.get("resolved")==="on",updatedAt:new Date().toISOString()};if(!item.studentId){toast("اختر التلميذ");return;}const ix=state.behavior.findIndex(x=>x.id===item.id);if(ix>=0)state.behavior[ix]=item;else state.behavior.push(item);logOperation(record?"تعديل سجل سلوك":"إضافة سجل سلوك",`${byId(state.students,item.studentId)?.fullName}: ${item.category}`);closeModal();renderBehavior();};
    root.querySelector("#delete-behavior")?.addEventListener("click",()=>{if(!confirm("حذف سجل السلوك؟"))return;state.behavior=state.behavior.filter(x=>x.id!==r.id);logOperation("حذف سجل سلوك",byId(state.students,r.studentId)?.fullName||"");closeModal();renderBehavior();});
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
  const p=plan||{date:todayISO(),grade:"الأول",subject:"الرياضيات",title:"",unit:"",chapter:"",pages:"",type:"standard",objectives:"",intro:"",aids:"",method:"",activity:"",evaluation:"",homework:"",notes:"",stage1:"",stage2:"",stage3:"",stage4:"",stage5:"",mathActivities:[],status:"مخطط",font:state.settings.planFont,image:""};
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
      const item={...p,id:p.id||uid("plan"),subject:String(fd.get("subject")),grade:String(fd.get("grade")),date:String(fd.get("date")),type:String(fd.get("type")),title:String(fd.get("title")),unit:String(fd.get("unit")),chapter:String(fd.get("chapter")),pages:String(fd.get("pages")),font:String(fd.get("font")),status:String(fd.get("status")),objectives:String(fd.get("objectives")||""),intro:String(fd.get("intro")||""),aids:String(fd.get("aids")||""),method:String(fd.get("method")||""),activity:String(fd.get("activity")||""),evaluation:String(fd.get("evaluation")||""),stage1:fiveE.engageOutcomes,stage2:fiveE.exploreSteps,stage3:fiveE.textbookQuestions,stage4:String(fd.get("stage4")||""),stage5:fiveE.elaborateLesson,fiveE,homework:String(fd.get("homework")||""),notes:String(fd.get("notes")||""),mathActivities:fd.getAll("mathActivities"),image:imageData,createdAt:p.createdAt||now,updatedAt:now};
      const ix=state.plans.findIndex(x=>x.id===item.id);if(ix>=0)state.plans[ix]=item;else state.plans.push(item);logOperation(plan?"تعديل خطة دراسية":"إضافة خطة دراسية",`${item.subject}: ${item.title}`);closeModal();renderPlans();
    };
    const del=root.querySelector("#delete-plan");if(del)del.onclick=()=>{if(!confirm("حذف هذه الخطة؟"))return;state.plans=state.plans.filter(x=>x.id!==p.id);logOperation("حذف خطة دراسية",p.title);closeModal();renderPlans();};
  });
}

function openPlanPreview(p) {
  const lineItems=value=>String(value||"").split(/\n+/).map(item=>item.trim()).filter(Boolean),f=p.fiveE||{};
  const manualFiveE=p.type==="five"?renderAI5EPlan({basic_information:{page:p.pages||"—",unit:p.unit||"—",chapter:p.chapter||"—",lesson:p.title||"—",day:fmtDate(p.date).split("،")[0]||"—",date:p.date||"—",unit_general_idea:f.unitGeneralIdea||"—",chapter_general_idea:f.chapterGeneralIdea||"—",lesson_main_idea:f.lessonMainIdea||"—",kwl:{what_i_know:lineItems(f.kwlKnow),what_i_want_to_know:lineItems(f.kwlWant),what_i_learned:lineItems(f.kwlLearned)}},engage:{learning_outcomes:lineItems(f.engageOutcomes||p.stage1),warmup_questions:lineItems(f.engageWarmup),prior_vocabulary_connection:lineItems(f.engagePrior),interest_observe_question:lineItems(f.engageInterest)},explore:{activity_goal:f.exploreGoal||"—",materials_tools:lineItems(f.exploreMaterials),prior_preparation:lineItems(f.explorePreparation),work_steps:lineItems(f.exploreSteps||p.stage2),inquiry_type:f.exploreInquiry||"GUIDED",activity_book_reference:f.activityBookReference||"—"},explain:{main_idea:f.explainMain||"—",textbook_page_reference:p.pages||"—",textbook_guiding_questions:lineItems(f.textbookQuestions||p.stage3),board_vocabulary:lineItems(f.boardVocabulary),visual_questions:lineItems(f.visualQuestions),think_and_answer:{cause_and_effect:lineItems(f.causeEffect),critical_thinking:lineItems(f.criticalThinking)}},evaluate:{vocabulary_development:lineItems(f.evaluateVocabulary),scientific_background:f.scientificBackground||"—",kwl_learned:lineItems(f.kwlLearned),assessment_items:p.stage4?[{question:p.stage4,expected_answer:"يحددها المعلم وفق إجابة التلميذ",score:10}]:[]},elaborate:{lesson_questions:lineItems(f.elaborateLesson||p.stage5),chapter_questions:lineItems(f.elaborateChapter),enrichment_tasks:lineItems(f.enrichmentTasks)}},{showIntegration:false}):"";
  const stages=p.type==="five"?[]:[["الأهداف التعليمية",p.objectives],["التمهيد",p.intro],["الوسائل التعليمية",p.aids],["طريقة التدريس",p.method],["النشاط وخطوات الشرح",p.activity],["التقويم",p.evaluation]];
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
  const events=(state.calendar||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
  el("main-content").innerHTML=`${renderHeader("التقويم المدرسي","العطل والامتحانات والاجتماعات والمناسبات")}
    <div class="toolbar"><button class="btn secondary" data-go="scheduleSettings">→ إعدادات الجدول</button></div>
    <form id="calendar-form" class="card"><div class="grid two"><div class="field"><label>التاريخ</label><input name="date" type="date" value="${todayISO()}" required></div><div class="field"><label>النوع</label><select name="type"><option>عطلة</option><option>امتحان</option><option>اجتماع</option><option>استدعاء أولياء الأمور</option><option>مناسبة</option><option>أخرى</option></select></div></div><div class="field"><label>العنوان</label><input name="title" required placeholder="مثال: امتحان الرياضيات"></div><div class="field"><label>التفاصيل</label><textarea name="details" placeholder="الوقت أو الصف أو تعليمات إضافية"></textarea></div><button class="btn primary">إضافة إلى التقويم</button></form>
    <h2 class="section-title">المواعيد المسجلة</h2>${events.length?`<div class="list">${events.map(x=>`<article class="list-item"><div><strong>${escapeHTML(x.title)}</strong><small>${fmtDate(x.date)} • ${escapeHTML(x.type)}</small><div class="hint">${escapeHTML(x.details||"")}</div></div><div class="form-actions"><button class="btn small secondary" data-calendar-message="${x.id}">تبليغ</button><button class="btn small danger" data-delete-calendar="${x.id}">حذف</button></div></article>`).join("")}</div>`:emptyState("📅","لا توجد مواعيد","أضف عطلة أو امتحاناً أو اجتماعاً.")}`;
  el("calendar-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),item={id:uid("event"),date:String(fd.get("date")),type:String(fd.get("type")),title:String(fd.get("title")).trim(),details:String(fd.get("details")||""),createdAt:new Date().toISOString()};state.calendar.push(item);logOperation("إضافة موعد للتقويم",`${item.date}: ${item.title}`);syncNativeBellSchedule();renderCalendar();};
  document.querySelectorAll("[data-delete-calendar]").forEach(b=>b.onclick=()=>{const item=byId(state.calendar,b.dataset.deleteCalendar);if(!confirm(`حذف ${item.title}؟`))return;state.calendar=state.calendar.filter(x=>x.id!==item.id);logOperation("حذف موعد من التقويم",item.title);syncNativeBellSchedule();renderCalendar();});
  document.querySelectorAll("[data-calendar-message]").forEach(b=>b.onclick=()=>{const item=byId(state.calendar,b.dataset.calendarMessage);navigate("announcements",{prefill:{template:item.type==="عطلة"?"يوم عطلة":item.type==="امتحان"?"موعد امتحان":"إعلان عام",date:item.date,subject:item.title,details:item.details}});});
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
  const counts=GRADES.map(g=>{const c=state.classes.find(x=>x.grade===g);return[g,state.students.filter(s=>s.classId===c?.id).length];});
  el("main-content").innerHTML=`${renderHeader("إدارة السنة الدراسية","أرشفة النتائج وترحيل التلاميذ دون إعادة إدخال معلوماتهم")}
    <section class="card"><h2>${escapeHTML(state.settings.academicYear)}</h2><div class="chip-row">${counts.map(([g,n])=>`<span class="chip">${g}: ${n} تلميذ</span>`).join("")}</div><div class="notice warning" style="margin-top:14px">سيُنشئ التطبيق أرشيفاً كاملاً قبل الترحيل. ينتقل تلاميذ الأول إلى الخامس للصف التالي، ويبقى الراسب في صفه، وينتقل السادس إلى الأرشيف.</div><form id="roll-year-form"><div class="field" style="margin-top:12px"><label>السنة الدراسية الجديدة</label><input name="nextYear" value="${escapeHTML(next)}" required></div><label class="check-line"><input name="keepSchedule" type="checkbox"> الاحتفاظ بالجدول الأسبوعي الحالي للسنة الجديدة</label><button class="btn warning">أرشفة السنة وترحيل التلاميذ</button></form></section>
    <h2 class="section-title">أرشيف السنوات السابقة</h2>${archives.length?`<div class="list">${archives.map(a=>`<article class="list-item"><div><strong>${escapeHTML(a.academicYear)}</strong><small>${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(a.createdAt))}</small><div class="hint">${a.data.students.length} تلميذ • ${a.data.grades.length} سجل درجات</div></div><button class="btn small secondary" data-view-archive="${a.id}">عرض</button></article>`).join("")}</div>`:emptyState("🗄️","لا يوجد أرشيف","يظهر هنا أرشيف كل سنة بعد الترحيل.")}`;
  el("roll-year-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget);rollAcademicYear(String(fd.get("nextYear")).trim(),fd.get("keepSchedule")==="on");};
  document.querySelectorAll("[data-view-archive]").forEach(b=>b.onclick=()=>openArchive(byId(state.schoolArchives,b.dataset.viewArchive)));
}

function rollAcademicYear(nextYear,keepSchedule) {
  if(!confirm(`إنهاء ${state.settings.academicYear} وبدء ${nextYear}؟ سيتم إنشاء أرشيف ونسخة أمان داخلية أولاً.`))return;
  safetySnapshot(`قبل ترحيل ${state.settings.academicYear}`);
  const archiveData={students:structuredClone(state.students),attendance:structuredClone(state.attendance),grades:structuredClone(state.grades),behavior:structuredClone(state.behavior),homework:structuredClone(state.homework),plans:structuredClone(state.plans),dailySessions:structuredClone(state.dailySessions),calendar:structuredClone(state.calendar),announcements:structuredClone(state.announcements),schedule:structuredClone(state.schedule)};
  state.schoolArchives.unshift({id:uid("archive"),academicYear:state.settings.academicYear,createdAt:new Date().toISOString(),data:archiveData});state.schoolArchives=state.schoolArchives.slice(0,12);
  const promoted=[];for(const student of state.students){const cls=byId(state.classes,student.classId),index=GRADES.indexOf(cls?.grade);if(index<0)continue;if(index===5)continue;if(!student.repeated){const nextClass=state.classes.find(c=>c.grade===GRADES[index+1]);promoted.push({...student,classId:nextClass?.id||student.classId,repeated:false,previousGrade:cls.grade,previousYear:state.settings.academicYear,updatedAt:new Date().toISOString()});}else promoted.push({...student,repeated:false,previousGrade:cls.grade,previousYear:state.settings.academicYear,updatedAt:new Date().toISOString()});}
  state.students=promoted;state.attendance={};state.grades=[];state.behavior=[];state.parentContacts=[];state.homework={};state.plans=[];state.dailySessions={};state.announcements=[];state.calendar=[];state.teacherAbsences=[];state.substitutions=[];if(!keepSchedule){state.schedule={};state.scheduleHistory=[];}
  state.settings.academicYear=nextYear;logOperation("ترحيل السنة الدراسية",`بدء ${nextYear} • ${promoted.length} تلميذاً نشطاً`);notify("بدأت سنة دراسية جديدة",`تم أرشفة السنة السابقة وترحيل ${promoted.length} تلميذاً.`,"info");syncNativeBellSchedule();renderSchoolYear();
}

function openArchive(archive) {
  if(!archive)return;const counts=GRADES.map(g=>{const cls=state.classes.find(c=>c.grade===g);return[g,archive.data.students.filter(s=>s.classId===cls?.id).length];});
  openModal(`أرشيف ${archive.academicYear}`,`<article class="archive-report"><div class="print-header" style="display:block"><h2>${escapeHTML(state.settings.schoolName)}</h2><p>${escapeHTML(archive.academicYear)}</p></div><div class="dashboard-grid">${counts.map(([g,n])=>`<div class="card stat-card"><span class="label">الصف ${g}</span><span class="value">${n}</span><span class="hint">تلميذ</span></div>`).join("")}</div><div class="table-wrap" style="margin-top:14px"><table><thead><tr><th>#</th><th>اسم التلميذ</th><th>الصف</th><th>عدد التقييمات</th></tr></thead><tbody>${archive.data.students.slice().sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar")).map((s,i)=>`<tr><td>${i+1}</td><td>${escapeHTML(s.fullName)}</td><td>${escapeHTML(classLabel(byId(state.classes,s.classId)))}</td><td>${archive.data.grades.filter(g=>g.studentId===s.id).length}</td></tr>`).join("")}</tbody></table></div></article><div class="form-actions no-print"><button id="print-archive" class="btn primary">🖨️ طباعة</button></div>`,root=>root.querySelector("#print-archive").onclick=printModal);
}

function renderDataSafety() {
  let snapshots=[];try{snapshots=JSON.parse(localStorage.getItem(SAFETY_KEY)||"[]");}catch{}
  el("main-content").innerHTML=`${renderHeader("حماية البيانات وسلة المحذوفات","استعادة الأخطاء والنسخ الداخلية قبل العمليات الكبيرة")}
    <section class="card"><h2>نسخ الأمان الداخلية</h2><p class="hint">تحفظ داخل الهاتف قبل الحذف أو ترحيل السنة، ولا تغني عن النسخة المشفرة الخارجية.</p><button id="manual-snapshot" class="btn primary">إنشاء نقطة استعادة الآن</button>${snapshots.length?`<div class="list" style="margin-top:12px">${snapshots.map(x=>`<article class="list-item"><div><strong>${escapeHTML(x.reason)}</strong><small>${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(x.at))}</small></div><button class="btn small secondary" data-restore-snapshot="${x.id}">استعادة</button></article>`).join("")}</div>`:""}</section>
    <h2 class="section-title">سلة المحذوفات</h2>${state.trash.length?`<div class="list">${state.trash.map(x=>`<article class="list-item"><div><strong>${escapeHTML(x.student.fullName)}</strong><small>حُذف ${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(x.deletedAt))}</small></div><button class="btn small success" data-restore-student="${x.id}">استعادة</button></article>`).join("")}</div>`:emptyState("🗑️","السلة فارغة","يمكن استعادة التلميذ المحذوف وجميع سجلاته من هنا.")}`;
  el("manual-snapshot").onclick=()=>{safetySnapshot("نقطة استعادة يدوية");logOperation("إنشاء نقطة استعادة داخلية",todayISO());renderDataSafety();};
  document.querySelectorAll("[data-restore-snapshot]").forEach(b=>b.onclick=()=>{const snapshot=snapshots.find(x=>x.id===b.dataset.restoreSnapshot);if(!snapshot||!confirm("استعادة نقطة الأمان؟ ستستبدل البيانات الحالية مع إبقاء حساب الدخول الحالي."))return;const security=state.security,archives=state.schoolArchives;state={...structuredClone(DEFAULT_STATE),...structuredClone(snapshot.data),security,schoolArchives:snapshot.data.schoolArchives||archives,settings:{...DEFAULT_STATE.settings,...snapshot.data.settings}};logOperation("استعادة نقطة أمان داخلية",snapshot.reason);navigate("home");});
  document.querySelectorAll("[data-restore-student]").forEach(b=>b.onclick=()=>restoreTrashedStudent(b.dataset.restoreStudent));
}

function restoreTrashedStudent(id) {
  const item=byId(state.trash,id);if(!item)return;if(state.students.some(s=>s.id===item.student.id)){toast("التلميذ موجود بالفعل");return;}state.students.push(item.student);state.grades.push(...item.grades);state.behavior.push(...item.behavior);state.parentContacts.push(...item.parentContacts);for(const [key,value] of Object.entries(item.attendance)){state.attendance[key]||={};state.attendance[key][item.student.id]=value;}for(const [key,value] of Object.entries(item.homework)){state.homework[key]||={};state.homework[key][item.student.id]=value;}state.trash=state.trash.filter(x=>x.id!==id);logOperation("استعادة تلميذ من السلة",item.student.fullName);renderDataSafety();
}

function renderReports() {
  el("main-content").innerHTML=`${renderHeader("التقارير والنسخ الاحتياطي", "طباعة وتصدير واستعادة بيانات التطبيق")}
    <section class="card"><h2 class="section-title" style="margin-top:0">التقارير</h2><div class="grid two"><button class="btn secondary" data-go="classes">قائمة التلاميذ</button><button class="btn secondary" data-go="attendance">سجل الحضور</button><button class="btn secondary" data-go="gradebook">سجل الدرجات</button><button class="btn secondary" data-go="behavior">سجل السلوك</button><button class="btn secondary" data-go="plans">الخطط الدراسية</button><button class="btn secondary" data-go="schedule">الجدول الأسبوعي</button><button class="btn secondary" data-go="schoolYear">إدارة السنة والأرشيف</button><button class="btn secondary" data-go="dataSafety">سلة المحذوفات والاستعادة</button><button class="btn secondary" onclick="window.print()">طباعة الصفحة الحالية</button></div></section>
    <section class="card" style="margin-top:14px"><h2 class="section-title" style="margin-top:0">النسخ الاحتياطي</h2><p class="hint">تحتوي النسخة على الصفوف والتلاميذ والحضور والدرجات والخطط والإعدادات. احفظها في Google Drive أو أرسلها عبر Gmail.</p><div class="field"><label>نقطة الاستعادة الداخلية</label><select id="backup-frequency"><option ${state.settings.backupFrequency==="يومي"?"selected":""}>يومي</option><option ${state.settings.backupFrequency==="أسبوعي"?"selected":""}>أسبوعي</option><option ${state.settings.backupFrequency==="معطل"?"selected":""}>معطل</option></select></div><div class="form-actions"><button id="export-backup" class="btn primary">تنزيل نسخة مشفّرة</button><label class="btn secondary">استعادة نسخة<input id="import-backup" type="file" accept="application/json" class="hidden"></label><button id="share-email" class="btn secondary">فتح Gmail</button></div><p class="hint">تُشفّر النسخة محلياً بكلمة حماية تختارها أنت. لا يمكن استعادتها إذا فُقدت كلمة الحماية. ربط Google Drive التلقائي يحتاج إعداد OAuth عند إنتاج APK.</p></section>
    <section class="card" style="margin-top:14px"><h2 class="section-title" style="margin-top:0">Telegram</h2><p>الحساب: ${escapeHTML(state.settings.telegramUsername||"غير مربوط")} • المجموعة: ${escapeHTML(state.settings.telegramGroup||"غير محددة")}</p><button class="btn secondary" id="test-telegram">اختبار فتح Telegram</button></section>`;
  el("export-backup").onclick=exportBackup;
  el("backup-frequency").onchange=e=>{state.settings.backupFrequency=e.target.value;state.settings.lastAutoSnapshotAt="";logOperation("تغيير تكرار النسخ الداخلية",e.target.value);};
  el("import-backup").onchange=importBackup;
  el("share-email").onclick=()=>{const subject=encodeURIComponent(`نسخة احتياطية - ${state.settings.schoolName}`);const body=encodeURIComponent("أرفق ملف النسخة الاحتياطية الذي تم تنزيله من تطبيق مساعد المعلم.");location.href=`mailto:?subject=${subject}&body=${body}`;};
  el("test-telegram").onclick=()=>openExternal(state.settings.telegramGroup||"https://t.me/");
}

function bytesToBase64(bytes) {
  let binary="";for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary);
}

function base64ToBytes(value) {const binary=atob(value),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes;}

async function backupKey(password,salt) {
  const material=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:210000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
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

async function exportBackup() {
  if(!crypto?.subtle){toast("التشفير غير مدعوم في هذا الجهاز");return false;}
  const password=await requestSecret("حماية النسخة الاحتياطية",{confirmEntry:true,minLength:8});if(password===null)return false;
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const plaintext=new TextEncoder().encode(JSON.stringify({...state,exportedAt:new Date().toISOString()}));
  const cipher=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},await backupKey(password,salt),plaintext));
  const envelope={format:"moalem-encrypted-v1",algorithm:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:210000,salt:bytesToBase64(salt),iv:bytesToBase64(iv),data:bytesToBase64(cipher)};
  const content=JSON.stringify(envelope),filename=`moalem-backup-${todayISO()}.encrypted.json`;
  if(window.Android?.saveTextFile){const saved=await new Promise(resolve=>{nativeSaveResolver=resolve;window.Android.saveTextFile(filename,content);});if(!saved){toast("أُلغي حفظ النسخة");return false;}}
  else{const blob=new Blob([content],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);}
  logOperation("تصدير نسخة احتياطية مشفّرة",todayISO());return true;
}

window.__backupSaveResult=success=>{if(nativeSaveResolver){const resolve=nativeSaveResolver;nativeSaveResolver=null;resolve(!!success);}};

async function importBackup(event) {
  const file=event.target.files[0];if(!file)return;
  if(!confirm("ستُستبدل البيانات الحالية بعد تنزيل نسخة أمان مشفّرة. هل تتابع؟")){event.target.value="";return;}
  if(!await exportBackup()){toast("أُلغيت الاستعادة لأن نسخة الأمان لم تُنشأ");event.target.value="";return;}
  try{
    const parsed=JSON.parse(await file.text());let next=parsed;
    if(parsed.format==="moalem-encrypted-v1"){
      const password=await requestSecret("فتح النسخة الاحتياطية",{minLength:1});if(password===null)throw new Error("cancelled");
      const salt=base64ToBytes(parsed.salt),iv=base64ToBytes(parsed.iv),cipher=base64ToBytes(parsed.data);
      const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv},await backupKey(password,salt),cipher);next=JSON.parse(new TextDecoder().decode(plain));
    }
    if(!next.settings||!Array.isArray(next.students))throw new Error("invalid");
    state={...structuredClone(DEFAULT_STATE),...next,settings:{...DEFAULT_STATE.settings,...next.settings},security:{...DEFAULT_STATE.security,...next.security}};persist();syncNativeBellSchedule();logOperation("استعادة نسخة احتياطية",file.name);toast("تمت استعادة النسخة");navigate("home");
  }catch(error){toast(error.message==="cancelled"?"أُلغيت الاستعادة":"تعذرت الاستعادة: الملف أو كلمة الحماية غير صحيحة");}
  event.target.value="";
}

function renderAnnouncements() {
  ensurePrimaryClasses();
  const prefill=routeContext.prefill||{};
  const recent=(state.announcements||[]).slice().sort((a,b)=>b.at.localeCompare(a.at)).slice(0,20);
  el("main-content").innerHTML=`${renderHeader("الإشعارات والتبليغات", "إنشاء رسالة ومراجعتها ثم فتح WhatsApp أو Telegram للإرسال")}
    <form id="announcement-form" class="card"><div class="grid two"><div class="field"><label>نوع التبليغ</label><select name="template">${["موعد امتحان","يوم عطلة","استدعاء ولي الأمر","تنبيه غياب","إعلان عام"].map(x=>`<option ${prefill.template===x?"selected":""}>${x}</option>`).join("")}</select></div><div class="field"><label>وسيلة الإرسال</label><select name="channel"><option>WhatsApp</option><option>Telegram</option></select></div><div class="field"><label>المستلمون</label><select id="announcement-scope" name="scope"><option value="all">جميع الصفوف</option><option value="class">صف كامل</option><option value="student">تلميذ محدد</option></select></div><div class="field"><label>الصف</label><select id="announcement-class" name="classId">${GRADES.map(g=>state.classes.find(c=>c.grade===g)).filter(Boolean).map(c=>`<option value="${c.id}">${classLabel(c)}</option>`).join("")}</select></div></div><div id="announcement-student-field" class="field hidden"><label>التلميذ</label><select id="announcement-student" name="studentId"></select></div><div class="grid two"><div class="field"><label>التاريخ</label><input name="date" type="date" value="${escapeHTML(prefill.date||todayISO())}"></div><div class="field"><label>المادة/العنوان</label><input name="subject" value="${escapeHTML(prefill.subject||"")}" placeholder="مثال: الرياضيات"></div></div><div class="field"><label>التفاصيل</label><textarea name="details" required placeholder="اكتب وقت الامتحان أو سبب العطلة أو سبب الاستدعاء...">${escapeHTML(prefill.details||"")}</textarea></div><div class="field"><label>معاينة الرسالة</label><textarea id="announcement-preview" readonly></textarea></div><div class="form-actions"><button id="preview-announcement" class="btn secondary" type="button">معاينة</button><button class="btn primary" type="submit">فتح وسيلة الإرسال</button></div><p class="hint">لن تُرسل الرسالة خفيةً أو تلقائياً؛ تُفتح في التطبيق المختار لتراجعها وتؤكد الإرسال.</p></form>
    <h2 class="section-title">آخر التبليغات</h2>${recent.length?`<div class="list">${recent.map(a=>`<article class="list-item"><div><strong>${escapeHTML(a.template)}</strong><small>${escapeHTML(a.channel)} • ${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(a.at))}</small><div class="hint">${escapeHTML(a.message)}</div></div></article>`).join("")}</div>`:emptyState("📣","لا توجد تبليغات","ستظهر الرسائل التي فتحتها للإرسال هنا.")}`;
  const form=el("announcement-form"),classSelect=el("announcement-class"),studentSelect=el("announcement-student"),scope=el("announcement-scope");
  const fillStudents=()=>{const pupils=state.students.filter(x=>x.classId===classSelect.value).sort((a,b)=>a.fullName.localeCompare(b.fullName,"ar"));studentSelect.innerHTML=pupils.map(x=>`<option value="${x.id}">${escapeHTML(x.fullName)}</option>`).join("");};
  const preview=()=>{const fd=new FormData(form),student=byId(state.students,String(fd.get("studentId")||"")),cls=byId(state.classes,String(fd.get("classId")||""));el("announcement-preview").value=announcementMessage({template:String(fd.get("template")),date:String(fd.get("date")),subject:String(fd.get("subject")||""),details:String(fd.get("details")||""),student,cls,scope:String(fd.get("scope"))});};
  fillStudents();classSelect.onchange=()=>{fillStudents();preview();};scope.onchange=()=>{el("announcement-student-field").classList.toggle("hidden",scope.value!=="student");preview();};form.oninput=preview;el("preview-announcement").onclick=preview;preview();
  form.onsubmit=e=>{e.preventDefault();preview();const fd=new FormData(form),channel=String(fd.get("channel")),student=byId(state.students,String(fd.get("studentId")||"")),message=el("announcement-preview").value;if(!String(fd.get("details")||"").trim()){toast("اكتب تفاصيل التبليغ");return;}const item={id:uid("announcement"),at:new Date().toISOString(),template:String(fd.get("template")),channel,scope:scope.value,classId:String(fd.get("classId")||""),studentId:String(fd.get("studentId")||""),message};state.announcements.unshift(item);logOperation("فتح تبليغ للإرسال",`${item.template} عبر ${channel}`);if(channel==="WhatsApp"&&scope.value!=="student"){const recipients=state.students.filter(s=>scope.value==="all"||s.classId===item.classId).filter(s=>s.phone);openBulkWhatsApp(recipients,{template:item.template,date:String(fd.get("date")),subject:String(fd.get("subject")||""),details:String(fd.get("details")||"")});return;}if(channel==="WhatsApp"){const phone=String(student?.phone||"").replace(/[^0-9]/g,"").replace(/^0/,"964");openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`);}else openExternal(`https://t.me/share/url?url=&text=${encodeURIComponent(message)}`);notify("تم تجهيز التبليغ","فُتحت وسيلة التواصل لمراجعة الرسالة وإرسالها.");renderAnnouncements();};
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
  el("main-content").innerHTML=`${renderHeader("سجل العمليات", "كل إضافة وتعديل وحذف داخل البرنامج")}
    <div class="toolbar no-print"><button class="btn secondary" onclick="window.print()">🖨️ طباعة</button><button id="clear-ops" class="btn danger">مسح السجل</button></div>
    <div class="print-header"><h2>${state.settings.schoolName}</h2><p>سجل العمليات • ${state.settings.academicYear}</p></div>
    ${state.operations.length?`<div class="list">${state.operations.map(op=>`<article class="list-item"><div><strong>${escapeHTML(op.action)}</strong><small>${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(op.at))}</small><div class="hint">${escapeHTML(op.details)}</div></div></article>`).join("")}</div>`:emptyState("🧾","السجل فارغ","ستظهر العمليات هنا تلقائياً.")}`;
  el("clear-ops").onclick=()=>{if(!confirm("مسح سجل العمليات بالكامل؟"))return;state.operations=[];persist();toast("تم مسح السجل");renderOperations();};
}

function openSettings() {
  const items=[["🏫","معلومات المدرسة","البيانات ونظام الدوام والتوقيت والاستراحة","info"],["🎨","الثيمات والألوان","الوضع الداكن والخلفية والخطوط","themes"],["🧾","سجل العمليات","كل إضافة وتعديل وحذف وإرسال","operations"],["🖨️","طباعة التقارير كافة","كل تقارير المدرسة والنسخ الاحتياطي","reports"],["💬","التواصل الاجتماعي","WhatsApp وTelegram والمجموعات والبوت","social"],["📣","الإشعارات والتبليغات","امتحان أو عطلة أو استدعاء ولي أمر","announcements"],["🔐","حساب الدخول والحماية","المستخدم وكلمة المرور والقفل والبصمة","password"]];
  openModal("الإعدادات",`<div class="settings-menu">${items.map(([e,t,s,a])=>`<button class="feature-card" data-settings-action="${a}"><span class="emoji">${e}</span><span><strong>${t}</strong><small>${s}</small></span><span>‹</span></button>`).join("")}</div><div class="form-actions"><button id="logout" class="btn danger">تسجيل الخروج</button></div><p class="hint">نظام الدوام وأوقات الحصص والاستراحة داخل «معلومات المدرسة» في تبويب مستقل.</p>`,root=>{
    root.querySelectorAll("[data-settings-action]").forEach(b=>b.onclick=()=>{const a=b.dataset.settingsAction;closeModal();if(a==="info")openSchoolInfoSettings();else if(a==="themes")openThemeSettings();else if(a==="social")openSocialSettings();else if(a==="password")openPasswordChange();else navigate(a);});
    root.querySelector("#logout").onclick=()=>{if(!confirm("تسجيل الخروج من التطبيق؟"))return;sessionStorage.removeItem("moalem_session");closeModal();showAuth();};
  });
}

function openSchoolInfoSettings(initialTab="identity") {
  const s=state.settings;
  openModal("معلومات المدرسة",`<div class="tabs settings-inner-tabs"><button type="button" class="tab" data-school-settings-tab="identity">🏫 بيانات المدرسة</button><button type="button" class="tab" data-school-settings-tab="schedule">🕐 الدوام والتوقيت</button></div>
    <form id="school-info-form">
      <section data-school-settings-panel="identity">
        <div class="field"><label>اسم المدرسة</label><input name="schoolName" required value="${escapeHTML(s.schoolName)}"></div><div class="field"><label>اسم المعلم/المدير</label><input name="teacherName" required value="${escapeHTML(s.teacherName)}"></div>
        <div class="grid two"><div class="field"><label>السنة الدراسية</label><input name="academicYear" required value="${escapeHTML(s.academicYear)}"></div><div class="field"><label>نوع المدرسة</label><select name="schoolGender"><option ${s.schoolGender==="بنين"?"selected":""}>بنين</option><option ${s.schoolGender==="بنات"?"selected":""}>بنات</option><option ${s.schoolGender==="مختلطة"?"selected":""}>مختلطة</option></select></div></div>
        <h3>صورة الهوية في أعلى التطبيق</h3>
        <div class="brand-image-editor"><img id="brand-image-preview" src="${escapeHTML(brandImageSource(s))}" alt="معاينة صورة الهوية"><div><input id="brand-image-input" type="file" accept="image/png,image/jpeg,image/webp"><p class="hint">تُصغّر الصورة تلقائياً وتحفظ داخل التطبيق. الحد الأعلى 8 ميغابايت.</p><button id="reset-brand-image" class="btn small secondary" type="button">استعادة الصورة الأصلية</button></div></div>
        <h3>إعداد الصفحة الرئيسية</h3>
        <div class="grid two"><div class="field"><label>الحصص الظاهرة في موجز الوقت</label><select name="homeLessonScope"><option value="school" ${s.homeLessonScope!=="mine"?"selected":""}>كل حصص المدرسة</option><option value="mine" ${s.homeLessonScope==="mine"?"selected":""}>حصص المعلم/المدير فقط</option></select></div><div class="field"><label>خط واجهة التطبيق</label><select name="uiFont"><option value="modern" ${s.uiFont==="modern"?"selected":""}>عصري واضح</option><option value="naskh" ${s.uiFont==="naskh"?"selected":""}>نسخ عربي</option><option value="system" ${s.uiFont==="system"?"selected":""}>خط الجهاز</option></select></div></div>
        <div class="home-grade-options"><strong>الصفوف الظاهرة في «موادي وتلاميذي»</strong><div class="chip-checks">${GRADES.map(grade=>`<label><input type="checkbox" name="homeSubjectGrades" value="${grade}" ${(s.homeSubjectGrades||["الأول","الثاني","الثالث","الرابع"]).includes(grade)?"checked":""}><span>الصف ${grade}</span></label>`).join("")}</div></div>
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
      let pendingBrandImage=s.brandImageData||"";
      const brandPreview=root.querySelector("#brand-image-preview"),brandInput=root.querySelector("#brand-image-input");
      brandInput.onchange=async()=>{const file=brandInput.files?.[0];if(!file)return;try{brandInput.disabled=true;pendingBrandImage=await optimizeBrandImage(file);brandPreview.src=pendingBrandImage;toast("تم تجهيز صورة الهوية؛ اضغط حفظ لاعتمادها");}catch(error){toast(error.message);}finally{brandInput.disabled=false;}};
      root.querySelector("#reset-brand-image").onclick=()=>{pendingBrandImage="";brandPreview.src="assets/name-bg.jpg";brandInput.value="";};
      const selectTab=tab=>{root.querySelectorAll("[data-school-settings-tab]").forEach(button=>button.classList.toggle("active",button.dataset.schoolSettingsTab===tab));root.querySelectorAll("[data-school-settings-panel]").forEach(panel=>panel.classList.toggle("hidden",panel.dataset.schoolSettingsPanel!==tab));};
      const updateShiftPreview=()=>{const reversed=root.querySelector('[name="schedulePhase"]:checked')?.value==="after";root.querySelector("#school-shift-preview").innerHTML=`<div><strong>المدرسة الأصلية</strong><div class="chip-row">${DAYS.map((day,index)=>`<span class="chip">${day}: ${shiftForSchedulePhase(index,reversed)}</span>`).join("")}</div></div><div><strong>المدرسة الفرعية — دوام معاكس</strong><div class="chip-row">${DAYS.map((day,index)=>`<span class="chip">${day}: ${shiftForSchedulePhase(index,reversed,"secondary")}</span>`).join("")}</div></div>`;};
      root.querySelectorAll("[data-school-settings-tab]").forEach(button=>button.onclick=()=>selectTab(button.dataset.schoolSettingsTab));root.querySelectorAll('[name="schedulePhase"]').forEach(input=>input.onchange=updateShiftPreview);selectTab(initialTab);updateShiftPreview();
      root.querySelector("#school-info-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),periodsPerDay=Number(fd.get("periodsPerDay")),breakAfter=Number(fd.get("breakAfter")),homeSubjectGrades=fd.getAll("homeSubjectGrades").map(String).filter(grade=>GRADES.includes(grade));if(breakAfter>=periodsPerDay){toast("يجب أن تكون الاستراحة قبل الحصة الأخيرة");selectTab("schedule");return;}if(!homeSubjectGrades.length){toast("اختر صفاً واحداً على الأقل للصفحة الرئيسية");selectTab("identity");return;}const phaseChanged=applySchedulePhase(fd.get("schedulePhase")==="after");Object.assign(state.settings,{schoolName:String(fd.get("schoolName")),teacherName:String(fd.get("teacherName")),academicYear:String(fd.get("academicYear")),schoolGender:String(fd.get("schoolGender")),brandImageData:pendingBrandImage,homeLessonScope:String(fd.get("homeLessonScope")||"school"),homeSubjectGrades,uiFont:String(fd.get("uiFont")||"modern"),absenceAlertDays:Number(fd.get("absenceAlertDays")),lowScoreThreshold:Number(fd.get("lowScoreThreshold")),lowScoreAlertCount:Number(fd.get("lowScoreAlertCount")),homeworkAlertCount:Number(fd.get("homeworkAlertCount")),behaviorAlertCount:Number(fd.get("behaviorAlertCount")),morningStart:String(fd.get("morningStart")),eveningStart:String(fd.get("eveningStart")),periodMinutes:Number(fd.get("periodMinutes")),periodGapMinutes:Number(fd.get("periodGapMinutes")),periodsPerDay,breakAfter,breakMinutes:Number(fd.get("breakMinutes")),morningBreakEnabled:fd.get("morningBreakEnabled")==="on",eveningBreakEnabled:fd.get("eveningBreakEnabled")==="on",bellsEnabled:fd.get("bellsEnabled")==="on"});logOperation("تعديل معلومات المدرسة والدوام",`${state.settings.schoolName} • ${phaseChanged?(state.settings.scheduleReversed?"بعد نصف السنة":"قبل نصف السنة"):"دون تغيير مرحلة الدوام"}`);if(phaseChanged)notify("تم تغيير نظام الدوام","تم عكس أيام الدوام وتحديث الجدول والتنبيهات وفق مرحلة السنة.","warning");syncNativeBellSchedule();closeModal();navigate(currentRoute,routeContext);};
      root.querySelector("#manage-school-year").onclick=()=>{closeModal();navigate("schoolYear");};root.querySelector("#open-data-safety").onclick=()=>{closeModal();navigate("dataSafety");};
    });
}

function openThemeSettings() {
  const s=state.settings;
  openModal("الثيمات والألوان",`<form id="theme-form">
    <div class="theme-preview-card"><span>معاينة مباشرة</span><strong id="theme-preview-name">${escapeHTML(THEMES.find(theme=>theme.key===s.themeKey)?.name||"افتراضي")}</strong><small>لن تُحفظ التغييرات إلا بعد الضغط على «حفظ المظهر».</small></div>
    <label class="check-line"><input name="darkMode" type="checkbox" ${s.darkMode?"checked":""}> الوضع الداكن</label>
    <div class="field"><label>قوة ظهور لون الثيم: <output id="theme-intensity-output">${Number(s.themeIntensity)||20}%</output></label><input name="themeIntensity" type="range" min="12" max="34" step="1" value="${Number(s.themeIntensity)||20}"></div>
    <div class="theme-picker">${THEMES.map(theme=>`<label class="theme-option"><input type="radio" name="themeKey" value="${theme.key}" ${(s.themeKey||"default")===theme.key?"checked":""}><span class="theme-swatch" style="--swatch-1:${theme.colors[0]};--swatch-2:${theme.colors[1]};--swatch-3:${theme.colors[2]}"><span>${theme.icon}</span><strong>${theme.name}</strong><small><i></i><i></i><i></i></small></span></label>`).join("")}</div>
    <label class="check-line"><input name="backgroundEnabled" type="checkbox" ${s.backgroundEnabled?"checked":""}> إظهار صورة الهوية كخلفية داخل الصفحات</label>
    <div class="grid two"><div class="field"><label>خط واجهة التطبيق</label><select name="uiFont"><option value="modern" ${s.uiFont==="modern"?"selected":""}>عصري واضح</option><option value="naskh" ${s.uiFont==="naskh"?"selected":""}>نسخ عربي</option><option value="system" ${s.uiFont==="system"?"selected":""}>خط الجهاز</option></select></div><div class="field"><label>الخط الافتراضي للخطة</label><select name="planFont"><option value="school" ${s.planFont==="school"?"selected":""}>يدوي مدرسي</option><option value="ruqaa" ${s.planFont==="ruqaa"?"selected":""}>الرقعة</option><option value="naskh" ${s.planFont==="naskh"?"selected":""}>النسخ</option><option value="formal" ${s.planFont==="formal"?"selected":""}>رسمي</option></select></div></div>
    <div class="form-actions"><button class="btn primary">حفظ المظهر</button><button id="theme-defaults" class="btn secondary" type="button">استعادة المظهر الافتراضي</button><button id="theme-cancel" class="btn secondary" type="button">إلغاء</button></div>
  </form>`,root=>{
    const form=root.querySelector("#theme-form");
    const preview=()=>{const fd=new FormData(form),themeKey=String(fd.get("themeKey")||"default"),intensity=Number(fd.get("themeIntensity"))||20;root.querySelector("#theme-intensity-output").textContent=`${intensity}%`;root.querySelector("#theme-preview-name").textContent=THEMES.find(theme=>theme.key===themeKey)?.name||"افتراضي";applyAppearance({...state.settings,darkMode:fd.get("darkMode")==="on",themeKey,themeIntensity:intensity,backgroundEnabled:fd.get("backgroundEnabled")==="on",uiFont:String(fd.get("uiFont")||"modern"),planFont:String(fd.get("planFont")||"school")});};
    form.oninput=preview;
    form.onchange=preview;
    root.querySelector("#theme-defaults").onclick=()=>{form.elements.darkMode.checked=false;form.elements.themeIntensity.value=20;form.elements.themeKey.value="default";form.elements.backgroundEnabled.checked=true;form.elements.uiFont.value="modern";form.elements.planFont.value="school";preview();};
    root.querySelector("#theme-cancel").onclick=closeModal;
    form.onsubmit=e=>{e.preventDefault();const fd=new FormData(form);Object.assign(state.settings,{darkMode:fd.get("darkMode")==="on",themeKey:String(fd.get("themeKey")||"default"),themeIntensity:Number(fd.get("themeIntensity"))||20,backgroundEnabled:fd.get("backgroundEnabled")==="on",uiFont:String(fd.get("uiFont")||"modern"),planFont:String(fd.get("planFont")||"school")});logOperation("تغيير مظهر التطبيق",`${THEMES.find(t=>t.key===state.settings.themeKey)?.name||""} • قوة اللون ${state.settings.themeIntensity}%`);closeModal();navigate(currentRoute,routeContext);};
    preview();
  });
}

function openSocialSettings() {
  const s=state.settings;
  openModal("التواصل الاجتماعي",`<form id="social-form"><h3>WhatsApp</h3><div class="grid two"><div class="field"><label>رقم واتساب المعلم</label><input name="whatsappNumber" inputmode="tel" value="${escapeHTML(s.whatsappNumber||"")}" placeholder="9647xxxxxxxxx"></div><div class="field"><label>رابط مجموعة واتساب</label><input name="whatsappGroup" value="${escapeHTML(s.whatsappGroup||"")}" placeholder="https://chat.whatsapp.com/..."></div></div><h3>Telegram</h3><div class="grid two"><div class="field"><label>اسم مستخدم المعلم</label><input name="telegramUsername" value="${escapeHTML(s.telegramUsername||"")}" placeholder="@username"></div><div class="field"><label>رابط المجموعة أو القناة</label><input name="telegramGroup" value="${escapeHTML(s.telegramGroup||"")}" placeholder="https://t.me/..."></div><div class="field"><label>رمز البوت (اختياري)</label><input name="telegramBotToken" type="password" value="${escapeHTML(s.telegramBotToken||"")}" autocomplete="off"></div><div class="field"><label>معرّف المجموعة/Chat ID</label><input name="telegramChatId" value="${escapeHTML(s.telegramChatId||"")}"></div></div><p class="hint">الإرسال عبر الحساب الشخصي يفتح التطبيق برسالة جاهزة لتراجعها وتؤكد إرسالها. البوت يُحفظ للربط المباشر في إصدار الخادم الآمن ولا يظهر في التقارير.</p><div class="form-actions"><button class="btn primary">حفظ الربط</button><button id="test-whatsapp" class="btn secondary" type="button">اختبار WhatsApp</button><button id="test-telegram" class="btn secondary" type="button">اختبار Telegram</button></div></form>`,root=>{root.querySelector("#social-form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget);Object.assign(state.settings,{whatsappNumber:String(fd.get("whatsappNumber")||""),whatsappGroup:String(fd.get("whatsappGroup")||""),telegramUsername:String(fd.get("telegramUsername")||""),telegramGroup:String(fd.get("telegramGroup")||""),telegramBotToken:String(fd.get("telegramBotToken")||""),telegramChatId:String(fd.get("telegramChatId")||"")});logOperation("تعديل ربط التواصل","تم تحديث WhatsApp وTelegram");closeModal();navigate(currentRoute,routeContext);};root.querySelector("#test-whatsapp").onclick=()=>openExternal(s.whatsappGroup||"https://wa.me/");root.querySelector("#test-telegram").onclick=()=>openExternal(s.telegramGroup||"https://t.me/");});
}

function openPasswordChange() {
  const biometricAvailable = Boolean(window.Android?.requestBiometricUnlock);
  openModal("حساب الدخول والحماية", `<form id="password-form">
    <div class="field"><label>اسم المستخدم</label><input name="username" required minlength="4" value="${escapeHTML(state.security.username)}"></div>
    <div class="field"><label>كلمة المرور الحالية</label><input name="current" type="password" required></div>
    <div class="field"><label>كلمة مرور جديدة (اتركها فارغة إذا لم ترد تغييرها)</label><input name="next" type="password" minlength="8"></div>
    <div class="field"><label>تأكيد كلمة المرور الجديدة</label><input name="confirm" type="password"></div>
    <label class="check-line"><input id="show-security-passwords" type="checkbox"> إظهار كلمات المرور أثناء الكتابة</label>
    <div class="field"><label>قفل التطبيق بعد عدم الاستخدام</label><select name="sessionTimeoutMinutes">${[[1,"دقيقة"],[5,"٥ دقائق"],[10,"١٠ دقائق"],[30,"٣٠ دقيقة"],[0,"عدم القفل تلقائياً"]].map(([value,label])=>`<option value="${value}" ${Number(state.settings.sessionTimeoutMinutes)===value?"selected":""}>${label}</option>`).join("")}</select></div>
    <label class="check-line"><input name="screenProtectionEnabled" type="checkbox" ${state.settings.screenProtectionEnabled?"checked":""}> منع تصوير الشاشة وإخفاء التطبيق من شاشة التطبيقات الأخيرة</label>
    ${biometricAvailable?`<label class="check-line"><input name="biometricEnabled" type="checkbox" ${state.settings.biometricEnabled?"checked":""}> السماح بالدخول ببصمة الجهاز</label>`:""}
    <label class="check-line"><input name="regenerateRecovery" type="checkbox"> إنشاء رمز استرداد جديد وإبطال الرمز السابق</label>
    <p id="password-error" class="error-text"></p>
    <div class="form-actions"><button class="btn primary">حفظ إعدادات الحماية</button><button id="lock-app-now" class="btn secondary" type="button">قفل التطبيق الآن</button></div>
  </form>`, root => {
    root.querySelector("#show-security-passwords").onchange = event => root.querySelectorAll('input[name="current"],input[name="next"],input[name="confirm"]').forEach(input => input.type = event.target.checked ? "text" : "password");
    root.querySelector("#lock-app-now").onclick = () => { closeModal(); lockSession("تم قفل التطبيق"); };
    root.querySelector("#password-form").onsubmit = async event => {
      event.preventDefault();
      const fd = new FormData(event.currentTarget);
      const current = String(fd.get("current") || "");
      if (!await verifySecret(current,state.security.passwordHash,state.security.passwordSalt,state.security.passwordIterations)) { root.querySelector("#password-error").textContent = "كلمة المرور الحالية غير صحيحة."; return; }
      const username = String(fd.get("username") || "").trim();
      if (username.length < 4) { root.querySelector("#password-error").textContent = "اسم المستخدم قصير جداً."; return; }
      const next = String(fd.get("next") || "");
      if (next && next === current) { root.querySelector("#password-error").textContent = "كلمة المرور الجديدة مطابقة للحالية."; return; }
      if (next && next !== String(fd.get("confirm") || "")) { root.querySelector("#password-error").textContent = "كلمتا المرور الجديدتان غير متطابقتين."; return; }
      if (next) {
        const record = await createSecretRecord(next);
        state.security.passwordHash=record.hash;state.security.passwordSalt=record.salt;state.security.passwordIterations=record.iterations;state.security.hashAlgorithm="PBKDF2-SHA256";
      }
      state.security.username = username;
      state.settings.sessionTimeoutMinutes = Number(fd.get("sessionTimeoutMinutes") || 0);
      state.settings.screenProtectionEnabled = fd.get("screenProtectionEnabled") === "on";
      state.settings.biometricEnabled = biometricAvailable && fd.get("biometricEnabled") === "on";
      let recoveryCode = "";
      if (fd.get("regenerateRecovery") === "on") {
        recoveryCode = createRecoveryCode();
        const recoveryRecord = await createSecretRecord(recoveryCode.replaceAll("-",""));
        state.security.recoveryHash=recoveryRecord.hash;state.security.recoverySalt=recoveryRecord.salt;state.security.recoveryIterations=recoveryRecord.iterations;
      }
      logOperation("تحديث حساب الدخول والحماية", `المستخدم: ${username}`);
      resetSessionGuard();
      closeModal();
      if (recoveryCode) alert(`رمز الاسترداد الجديد:\n${recoveryCode}\n\nتم إبطال الرمز السابق. احتفظ به في مكان آمن.`);
      toast("تم حفظ إعدادات الحماية");
    };
  });
}

function openAlerts() {
  const list=state.notifications;
  openModal("التنبيهات",`${list.length?`<div class="list">${list.map(n=>`<article class="list-item"><div><strong>${escapeHTML(n.title)}</strong><small>${new Intl.DateTimeFormat("ar-IQ",{dateStyle:"medium",timeStyle:"short"}).format(new Date(n.at))}</small><div class="hint">${escapeHTML(n.message)}</div></div><div class="form-actions">${n.studentId?`<button class="btn small primary" data-alert-student="${n.studentId}">فتح الملف</button>`:""}<button class="btn small secondary" data-read-alert="${n.id}">${n.read?"مقروء":"تعليم كمقروء"}</button></div></article>`).join("")}</div>`:emptyState("🔔","لا توجد تنبيهات","ستظهر تنبيهات الغياب والتعارضات هنا.")}<div class="form-actions"><button id="read-all" class="btn secondary">تحديد الكل كمقروء</button><button id="clear-alerts" class="btn danger">حذف الكل</button></div>`,root=>{root.querySelectorAll("[data-read-alert]").forEach(b=>b.onclick=()=>{const n=byId(state.notifications,b.dataset.readAlert);n.read=true;persist();b.textContent="مقروء";});root.querySelectorAll("[data-alert-student]").forEach(b=>b.onclick=()=>{closeModal();navigate("studentProfile",{studentId:b.dataset.alertStudent});});root.querySelector("#read-all").onclick=()=>{state.notifications.forEach(n=>n.read=true);persist();closeModal();};root.querySelector("#clear-alerts").onclick=()=>{if(!confirm("حذف جميع التنبيهات؟"))return;state.notifications=[];persist();closeModal();};});
}

function openModal(title, body, onReady) {
  closeModal();const tpl=el("modal-template").content.cloneNode(true);tpl.querySelector(".modal-title").textContent=title;tpl.querySelector(".modal-body").innerHTML=body;el("modal-root").appendChild(tpl);const root=el("modal-root").firstElementChild;root.querySelector(".modal-close").onclick=closeModal;root.addEventListener("click",e=>{if(e.target===root)closeModal();});onReady?.(root);
}
function closeModal(){el("modal-root").innerHTML="";if(typeof state!=="undefined")applySettings();}
function printModal(){document.body.classList.add("printing-modal");window.print();setTimeout(()=>document.body.classList.remove("printing-modal"),700);}

document.addEventListener("DOMContentLoaded",()=>{
  if (window.Android?.printPage) window.print = () => window.Android.printPage();
  applySettings();
  if(state.security.configured&&sessionStorage.getItem("moalem_session")==="1")startApp();else showAuth();
});

