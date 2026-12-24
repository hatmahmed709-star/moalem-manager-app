import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, "assets/fonts/arabic-fonts.json"), "utf8"));
const appSource = fs.readFileSync(path.join(root, "app.js"), "utf8");
const printFontHelperStart = appSource.indexOf("function buildUnifiedPrintFontCss(");
const printFontHelperEnd = appSource.indexOf("\n\nfunction planFontValue", printFontHelperStart);
if (printFontHelperStart < 0 || printFontHelperEnd < 0) throw new Error("تعذر استخراج مولّد خط الطباعة الفعلي");
const printFontHelperSource = appSource.slice(printFontHelperStart, printFontHelperEnd);
const sample = "مَدْرَسَةُ الْقَادِسِيَّةِ الابتدائية للبنين — أَ إِ أُ، بَ بِ بُ، ١٢٣٤٥٦٧٨٩٠";
const server = spawn(process.execPath, ["tools/serve.mjs"], { cwd: root, stdio: "ignore" });
let browser;
const baseURL = "http://127.0.0.1:4173";

function readStoredZipEntries(bytes) {
  const entries = new Map();
  let offset = 0;
  while (offset + 4 <= bytes.length) {
    const signature = bytes.readUInt32LE(offset);
    if (signature === 0x02014B50 || signature === 0x06054B50) break;
    if (signature !== 0x04034B50 || offset + 30 > bytes.length) {
      throw new Error("بنية ZIP غير صالحة عند الإزاحة " + offset);
    }
    const method = bytes.readUInt16LE(offset + 8);
    const compressedSize = bytes.readUInt32LE(offset + 18);
    const uncompressedSize = bytes.readUInt32LE(offset + 22);
    const nameLength = bytes.readUInt16LE(offset + 26);
    const extraLength = bytes.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const name = bytes.subarray(nameStart, nameStart + nameLength).toString("utf8");
    const dataEnd = dataStart + compressedSize;
    if (method !== 0 || compressedSize !== uncompressedSize || dataEnd > bytes.length || !name) {
      throw new Error("مدخل OOXML غير مدعوم أو مبتور: " + name);
    }
    if (entries.has(name)) throw new Error("مدخل ZIP مكرر: " + name);
    entries.set(name, bytes.subarray(dataStart, dataEnd).toString("utf8"));
    offset = dataEnd;
  }
  if (!entries.size) throw new Error("حزمة OOXML لا تحتوي ملفات");
  return entries;
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(baseURL);
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(250);
  }
  if (!ready) throw new Error("تعذر تشغيل خادم الاختبار المحلي");

  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(baseURL, { waitUntil: "networkidle" });
  const exportIntegration = await page.evaluate(async () => {
    if (typeof exportUnifiedReport !== "function" || !window.MoalemReportFormats || !window.MoalemReportExport) {
      throw new Error("وحدات تصدير التقارير غير متاحة في صفحة التطبيق");
    }
    const captured = [];
    window.Android = {
      saveDocumentFile: (filename, mimeType, base64) => {
        captured.push({ filename, type: mimeType, base64 });
        Promise.resolve().then(() => window.__documentSaveResult(true));
      }
    };
    try {
      state.settings.schoolName = "مدرسة اختبار التصدير";
      state.settings.teacherName = "أكرم حاتم الغزالي";
      state.settings.academicYear = "٢٠٢٦–٢٠٢٧";
      const rows = Array.from({ length: 120 }, (_, index) => '<tr><td>' + (index + 1) + '</td><td>StressPupil-' + String(index + 1).padStart(3, "0") + ' — تلميذ اختبار عربي</td><td>ممتاز</td></tr>').join("");
      const html = '<table><thead><tr><th>ت</th><th>اسم التلميذ</th><th>التقدير</th></tr></thead><tbody>' + rows + '</tbody></table>';
      await exportUnifiedReport("xlsx", "students", html, "قائمة التلاميذ");
      await exportUnifiedReport("docx", "students", html, "قائمة التلاميذ");
      await exportUnifiedReport("png", "students", html, "قائمة التلاميذ");
      await exportUnifiedReport("jpeg", "students", html, "قائمة التلاميذ");
      return captured;
    } finally {
      delete window.Android;
      delete window.__documentSaveResult;
    }
  });
  if (exportIntegration.length !== 4 || !exportIntegration[0].filename.endsWith(".xlsx") || !exportIntegration[1].filename.endsWith(".docx") || !exportIntegration[2].filename.endsWith(".png") || !exportIntegration[3].filename.endsWith(".jpg")) {
    throw new Error("لم ينشئ مركز التقرير ملفي Excel وWord من بيانات التقرير الفعلية");
  }
  const exportTypes = [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg"
  ];
  for (let index = 0; index < exportIntegration.length; index++) {
    const artifact = exportIntegration[index];
    const bytes = Buffer.from(artifact.base64, "base64");
    if (artifact.type !== exportTypes[index] || bytes.length < 500) throw new Error("نوع أو حجم ملف التصدير غير صحيح: " + artifact.filename);
    if (index < 2) {
      if (bytes[0] !== 0x50 || bytes[1] !== 0x4B) throw new Error("ملف التصدير ليس حزمة OOXML صالحة: " + artifact.filename);
      if (!bytes.includes(Buffer.from("تلميذ اختبار عربي")) || !bytes.includes(Buffer.from("StressPupil-120")) || !bytes.includes(Buffer.from("مدرسة اختبار التصدير")) || !bytes.includes(Buffer.from("أكرم حاتم الغزالي"))) {
        throw new Error("فقد ملف التصدير محتوى عربياً أو بيانات المدرسة والمعلم أو آخر سجل: " + artifact.filename);
      }
    } else if (index === 2) {
      if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error("ملف PNG لا يحمل ترويسة صورة صحيحة");
      const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
      if (width < 1600 || height < 2000 || height > 32767) throw new Error("أبعاد صورة التقرير الطويل غير صالحة: " + width + "×" + height);
    } else if (bytes[0] !== 0xFF || bytes[1] !== 0xD8 || bytes[2] !== 0xFF) {
      throw new Error("ملف JPEG لا يحمل ترويسة صورة صحيحة");
    }
  }

  const loadedManifest = await page.evaluate(async () => {
    const response = await fetch("/assets/fonts/arabic-fonts.json");
    if (!response.ok) throw new Error("تعذر تحميل بيان الخطوط");
    return response.json();
  });
  if (loadedManifest.fonts.length !== 20) throw new Error("عدد الخطوط المنشور لا يساوي 20");

  await page.evaluate(({ fonts, sampleText }) => {
    document.body.innerHTML = '<main id="font-test" dir="rtl"><h1>اختبار عرض الخطوط العربية</h1><p id="sample">' + sampleText + '</p><section id="font-grid"></section><section id="print-fixture"><header class="print-header"><h2>مدرسة القادسية الابتدائية للبنين</h2><p>معلم المادة: أكرم حاتم الغزالي • العام الدراسي ٢٠٢٦–٢٠٢٧</p></header><div class="no-print" id="print-toolbar">أدوات المعاينة — لا تظهر في الورق</div><h2>كشف متابعة التلاميذ</h2><table><thead><tr><th>ت</th><th>اسم التلميذ</th><th>التقييم والملاحظات</th></tr></thead><tbody id="print-rows"></tbody></table><footer class="print-footer">صفحة التقرير • مدرسة القادسية</footer></section></main>';
    const grid = document.getElementById("font-grid");
    fonts.forEach(font => {
      const card = document.createElement("article");
      card.className = "font-test-card";
      card.dataset.font = font.key;
      card.style.cssText = 'font-family:"' + font.family + '";width:320px;max-width:100%;padding:12px;margin:8px;border:1px solid var(--border);overflow:hidden;line-height:1.9;overflow-wrap:anywhere';
      const title = document.createElement("strong");
      title.textContent = font.name || font.key;
      const text = document.createElement("p");
      text.className = "font-sample";
      text.textContent = sampleText + " — القراءة والعلوم";
      card.append(title, text);
      grid.append(card);
    });
    const rows = document.getElementById("print-rows");
    for (let i = 1; i <= 90; i++) {
      const tr = document.createElement("tr");
      tr.innerHTML = '<td>' + String(i).replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) + '</td><td>التلميذ رقم ' + i + ' — أَحْمَدُ مُحَمَّدٌ</td><td>ممتاز • متابعة الواجب والنشاط والسلوك</td>';
      rows.append(tr);
    }
  }, { fonts: loadedManifest.fonts, sampleText: sample });

  const fontResults = await page.evaluate(async ({ fonts, text }) => {
    const results = [];
    for (const font of fonts) {
      const loaded = await document.fonts.load('18px "' + font.family + '"', text);
      const card = document.querySelector('[data-font="' + font.key + '"]');
      const sampleNode = card.querySelector(".font-sample");
      const rect = sampleNode.getBoundingClientRect();
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      context.font = '18px "' + font.family + '"';
      const width = context.measureText(text).width;
      results.push({
        key: font.key,
        loaded: loaded.length > 0 && document.fonts.check('18px "' + font.family + '"', text),
        width,
        height: rect.height,
        overflow: sampleNode.scrollWidth > sampleNode.clientWidth + 1
      });
    }
    return results;
  }, { fonts: loadedManifest.fonts, text: sample });
  const failed = fontResults.filter(result => !result.loaded || !Number.isFinite(result.width) || result.width <= 0 || result.height <= 0 || result.overflow);
  if (failed.length) throw new Error("فشل تحميل/قياس أو ظهر قص في الخطوط: " + JSON.stringify(failed));

  const reportAppPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await reportAppPage.goto(baseURL, { waitUntil: "networkidle" });
  await reportAppPage.waitForFunction(() => typeof openUnifiedPrint === "function" && typeof state === "object");
  await reportAppPage.evaluate(() => {
    state.settings.appFontFamily = "amiri";
    state.settings.schoolName = "مدرسة اختبار الطباعة";
    state.settings.printAdministrationName = "إدارة الاختبار";
    state.settings.printSchoolGender = "للبنين";
    state.settings.teacherName = "معلم الاختبار";
    state.settings.academicYear = "٢٠٢٦–٢٠٢٧";
    state.settings.printTitleText = "كشف اختبار الترويسة";
    state.settings.printHeaderEnabled = true;
    state.settings.printFooterEnabled = true;
    state.settings.printPageNumbers = false;
    state.settings.printHeaderFields = {
      administration: { enabled: true, label: "الإدارة", position: "right" },
      school: { enabled: false, label: "", position: "right" },
      schoolGender: { enabled: true, label: "", position: "right" },
      reportTitle: { enabled: true, label: "", position: "center" },
      reportSubtitle: { enabled: false, label: "", position: "center" },
      academicYear: { enabled: true, label: "العام الدراسي", position: "center" },
      term: { enabled: true, label: "الدور", position: "center" },
      class: { enabled: true, label: "الصف", position: "left" },
      subject: { enabled: true, label: "المادة", position: "left" },
      teacher: { enabled: true, label: "معلم المادة", position: "footer" },
      printDate: { enabled: false, label: "", position: "footer" }
    };
    state.classes = [{ id: "print-class", grade: "الأول", hidden: false }];
    state.students = [{
      id: "print-student", classId: "print-class", fullName: "أحمد محمد علي",
      birthDate: "2020-01-15", guardianName: "محمد علي", phone: "07700000000",
      fatherJob: "موظف", fatherIlliterate: false, orphan: "لا", notes: "متابعة القراءة"
    }];
    state.attendance = {
      "2026-12-24|print-class": { "print-student": { status: "حاضر", note: "حضر مبكراً" } }
    };
    state.grades = [{
      studentId: "print-student", date: "2026-12-24", subject: "اللغة العربية",
      assessment: "يومي", score: 9, maxScore: 9, skill: "قراءة الحروف", baseScore: 7, attendanceScore: 1, notebookScore: 2, activityScore: 0, source: "اختبار ميداني", note: "تحقق تفصيلي"
    }];
    state.homework = {
      "2026-12-24|print-class|اللغة العربية": {
        "print-student": { notebookRequired: true, notebook: true, activityRequired: true, workbook: false, status: "متابعة", note: "إكمال النشاط" }
      }
    };
    state.behavior = [{
      studentId: "print-student", date: "2026-12-24", kind: "إيجابي",
      category: "المشاركة", severity: "منخفض", description: "شارك في الدرس",
      action: "تعزيز", parentFollowup: "إبلاغ ولي الأمر", points: 0, resolved: true, notes: "ملاحظة سلوك كاملة"
    }];
    for (let index = 2; index <= 40; index++) {
      const id = "print-student-" + String(index).padStart(2, "0");
      const name = "تلميذ اختبار " + String(index).padStart(2, "0");
      state.students.push({
        id, classId: "print-class", fullName: name,
        birthDate: "2020-02-01", guardianName: "ولي أمر " + index,
        phone: "07700000" + String(index).padStart(3, "0"),
        fatherJob: "موظف", notes: "ملاحظة تلميذ " + index
      });
      state.attendance["2026-12-24|print-class"][id] = {
        status: index % 2 ? "حاضر" : "غائب", note: "تفصيل حضور " + index
      };
      state.grades.push({
        studentId: id, date: "2026-12-24", subject: "اللغة العربية",
        assessment: "يومي", score: index % 10, maxScore: 9, skill: "مهارة اختبار " + index
      });
      state.homework["2026-12-24|print-class|اللغة العربية"][id] = {
        notebookRequired: true, notebook: index % 2 === 0,
        activityRequired: true, workbook: index % 3 === 0,
        status: "متابعة", note: "ملاحظة واجب " + index, source: "دفتر المتابعة", updatedAt: "2026-12-24"
      };
      state.behavior.push({
        studentId: id, date: "2026-12-24", kind: "إيجابي",
        category: "المشاركة", severity: "منخفض",
        description: "وصف سلوك " + index, action: "تعزيز",
        parentFollowup: "متابعة " + index, points: 0, resolved: true
      });
    }
    state.plans = [{
      id: "print-plan-1", classId: "print-class", date: "2026-12-24",
      subject: "اللغة العربية", grade: "الأول", type: "five", title: "خطة اختبار القراءة",
      unit: "الحروف الصديقة", chapter: "الوحدة الأولى", pages: "١٢–١٣", status: "مكتملة", objectives: "تمييز الحروف", intro: "تهيئة", aids: "بطاقات", method: "التعلم النشط", activity: "مطابقة", evaluation: "سؤال شفهي", stage1: "التهيئة", stage2: "الاستكشاف", stage3: "أسئلة الكتاب", stage4: "التفسير", stage5: "التوسع", homework: "قراءة منزلية", mathActivities: ["نشاط ١", "نشاط ٢"], notes: "خطة تجريبية"
    }];
    persist();
    renderUnifiedPrintStudio();
  });

  const reportCompleteness = await reportAppPage.evaluate(() => {
    const reports = {
      students: unifiedGroupPrint("students", byId(state.classes, "print-class"), "اللغة العربية", "2026-12"),
      attendance: unifiedGroupPrint("attendance", byId(state.classes, "print-class"), "اللغة العربية", "2026-12"),
      grades: unifiedGroupPrint("grades", byId(state.classes, "print-class"), "اللغة العربية", "2026-12"),
      behavior: unifiedGroupPrint("behavior", byId(state.classes, "print-class"), "اللغة العربية", "2026-12"),
      homework: unifiedGroupPrint("homework", byId(state.classes, "print-class"), "اللغة العربية", "2026-12"),
      plans: unifiedGroupPrint("plans", byId(state.classes, "print-class"), "اللغة العربية", "2026-12")
    };
    return Object.fromEntries(Object.entries(reports).map(([key, html]) => [key, html]));
  });
  const requiredReportMarkers = {
    students: ["هاتف ولي الأمر", "مهنة الأب", "حالة اليتم", "ملاحظات"],
    attendance: ["تفاصيل السجلات", "حضر مبكراً", "2026-12-24"],
    grades: ["سجل التقييمات التفصيلي", "قراءة الحروف", "تحقق تفصيلي", "الحضور: 1"],
    behavior: ["متابعة ولي الأمر", "ملاحظة سلوك كاملة", "الشدة", "حالة المعالجة"],
    homework: ["متابعة الدفتر", "متابعة النشاط", "المصدر: دفتر المتابعة", "الحالة: منجز"],
    plans: ["الأهداف", "التمهيد", "الوسائل التعليمية", "المرحلة الخامسة", "نشاط ١"]
  };
  for (const [kind, markers] of Object.entries(requiredReportMarkers)) {
    for (const marker of markers) {
      if (!reportCompleteness[kind].includes(marker)) {
        throw new Error("تقرير " + kind + " أسقط الحقل: " + marker);
      }
    }
  }

  const completeReportExports = await reportAppPage.evaluate(async () => {
    const captured = [];
    window.Android = {
      saveDocumentFile: (filename, mimeType, base64) => {
        captured.push({ filename, mimeType, base64 });
        Promise.resolve().then(() => window.__documentSaveResult(true));
      }
    };
    const cls = byId(state.classes, "print-class");
    try {
      for (const type of ["students", "attendance", "grades", "behavior", "homework", "plans"]) {
        const title = "تدقيق اكتمال " + type;
        const content = unifiedGroupPrint(type, cls, "اللغة العربية", "2026-12");
        await exportUnifiedReport("xlsx", type, content, title);
        await exportUnifiedReport("docx", type, content, title);
        await exportUnifiedReport("png", type, content, title);
        await exportUnifiedReport("jpeg", type, content, title);
      }
      const imageDecodes = [];
      for (const artifact of captured.filter(item => item.mimeType.startsWith("image/"))) {
        const binary = atob(artifact.base64);
        const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], { type: artifact.mimeType }));
        const sampleCanvas = document.createElement("canvas");
        sampleCanvas.width = 200;
        sampleCanvas.height = Math.max(1, Math.round(bitmap.height * 200 / bitmap.width));
        const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
        sampleContext.drawImage(bitmap, 0, 0, sampleCanvas.width, sampleCanvas.height);
        const pixels = sampleContext.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data;
        let inkPixels = 0, themeBluePixels=0;
        for (let offset = 0; offset < pixels.length; offset += 4) {
          const red=pixels[offset],green=pixels[offset+1],blue=pixels[offset+2];
          if (red < 220 && green < 220 && blue < 220) inkPixels++;
          if (red < 110 && green < 150 && blue > red + 25) themeBluePixels++;
        }
        imageDecodes.push({ filename: artifact.filename, width: bitmap.width, height: bitmap.height, inkPixels, themeBluePixels });
        bitmap.close();
      }
      return { captured, imageDecodes };
    } finally {
      delete window.Android;
      delete window.__documentSaveResult;
    }
  });
  if (completeReportExports.captured.length !== 24) throw new Error("لم تُنشأ ملفات Excel وWord وصور PNG وJPEG لكل أنواع التقارير الستة");
  if (completeReportExports.imageDecodes.length !== 12 || completeReportExports.imageDecodes.some(image => image.width !== 1600 || image.height < 300 || image.inkPixels < 30 || image.themeBluePixels < 20)) {
    throw new Error("تعذر فك إحدى صور التقارير أو كانت أبعادها غير صالحة");
  }
  const exportMarkers = {
    students: ["هاتف ولي الأمر", "مهنة الأب", "حالة اليتم"],
    attendance: ["تفاصيل السجلات", "حضر مبكراً"],
    grades: ["سجل التقييمات التفصيلي", "تحقق تفصيلي"],
    behavior: ["متابعة ولي الأمر", "ملاحظة سلوك كاملة"],
    homework: ["متابعة الدفتر", "متابعة النشاط", "مطلوب: نعم", "الحالة: منجز", "المصدر: دفتر المتابعة"],
    plans: ["الوسائل التعليمية", "نشاط ١"]
  };
  for (const artifact of completeReportExports.captured) {
    const kind = Object.keys(exportMarkers).find(key => artifact.filename.includes(key));
    if (!kind) throw new Error("اسم تقرير غير متوقع في تصدير البيانات الكاملة: " + artifact.filename);
    const bytes = Buffer.from(artifact.base64, "base64");
    if (artifact.mimeType === "image/png" || artifact.mimeType === "image/jpeg") {
      const validPng = artifact.mimeType === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
      const validJpeg = artifact.mimeType === "image/jpeg" && bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF && bytes[bytes.length - 2] === 0xFF && bytes[bytes.length - 1] === 0xD9;
      if ((!validPng && !validJpeg) || bytes.length < 1000) throw new Error("صورة التقرير ليست ملف PNG/JPEG صالحاً: " + artifact.filename);
      continue;
    }
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4B || bytes.length < 500) {
      throw new Error("ملف تقرير جماعي ليس حزمة OOXML صالحة: " + artifact.filename);
    }
    const zipEntries = readStoredZipEntries(bytes);
    const isWorkbook = artifact.filename.endsWith(".xlsx");
    const requiredEntries = isWorkbook
      ? ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels"]
      : ["[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/styles.xml"];
    for (const entryName of requiredEntries) {
      if (!zipEntries.has(entryName)) throw new Error("ملف " + artifact.filename + " يفتقد مدخل OOXML: " + entryName);
    }
    const contentEntries = [...zipEntries.entries()].filter(([name]) =>
      isWorkbook ? name === "xl/workbook.xml" || /^xl\/worksheets\/sheet\d+\.xml$/.test(name) : name === "word/document.xml");
    if (!contentEntries.length) throw new Error("ملف " + artifact.filename + " لا يحتوي بيانات التقرير الفعلية");
    const xmlContent = contentEntries.map(([, xml]) => xml).join("\n");
    for (const marker of exportMarkers[kind]) {
      if (!xmlContent.includes(marker)) {
        throw new Error("فقد ملف " + artifact.filename + " الحقل " + marker + " داخل XML الفعلي");
      }
    }
    if (isWorkbook && !/<row\b/g.test(xmlContent)) throw new Error("مصنف Excel لا يحتوي صفوف بيانات: " + artifact.filename);
    if (!isWorkbook && !/<w:body[ >]/.test(xmlContent)) throw new Error("مستند Word لا يحتوي متن التقرير: " + artifact.filename);
  }

  const nativePrintPreviewState = await reportAppPage.evaluate(async () => {
    let printCalls = 0;
    const originalOpen = window.open;
    window.open = () => { throw new Error("Android preview must not open a popup window"); };
    window.Android = { printPage: () => { printCalls++; } };
    try {
      openUnifiedPrint("students", "print-class", "", "اللغة العربية", "2026-12", "الأول");
      const overlay = document.getElementById("unified-native-print-preview");
      if (!overlay) throw new Error("لم تُنشأ معاينة الطباعة داخل WebView");
      const rows = overlay.querySelectorAll(".unified-print-table tbody tr").length;
      const hasActions = ["confirm-print", "export-xlsx", "export-docx", "export-png", "export-jpeg", "close-preview"]
        .every(id => !!overlay.querySelector("#" + id));
      await document.fonts.ready;
      overlay.querySelector("#confirm-print").click();
      await new Promise(resolve => setTimeout(resolve, 30));
      const calledNativePrint = printCalls === 1;
      overlay.querySelector("#close-preview").click();
      const closed = !document.getElementById("unified-native-print-preview") &&
        !document.getElementById("unified-native-print-style");
      return { rows, hasActions, calledNativePrint, closed };
    } finally {
      window.open = originalOpen;
      delete window.Android;
    }
  });
  if (nativePrintPreviewState.rows !== 40 || !nativePrintPreviewState.hasActions ||
      !nativePrintPreviewState.calledNativePrint || !nativePrintPreviewState.closed) {
    throw new Error("معاينة Android أو جسر الطباعة الأصلي غير مكتمل: " + JSON.stringify(nativePrintPreviewState));
  }

  await reportAppPage.evaluate(() => {
    const setValue = (id, value) => {
      const node = document.getElementById(id);
      if (!node) throw new Error("Missing print setting control: " + id);
      node.value = value;
      node.dispatchEvent(new Event("change", {bubbles:true}));
    };
    const setChecked = (id, checked) => {
      const node = document.getElementById(id);
      if (!node) throw new Error("Missing print setting checkbox: " + id);
      node.checked = checked;
      node.dispatchEvent(new Event("change", {bubbles:true}));
    };
    setValue("print-admin", "إدارة الطباعة المحفوظة");
    setValue("print-school", "مدرسة اختبار الحفظ");
    setValue("print-teacher", "معلم اختبار الحفظ");
    setValue("print-year", "٢٠٢٦–٢٠٢٧");
    setValue("print-color-mode", "mono");
    setValue("print-paper-mode", "landscape");
    setValue("print-margin-mode", "narrow");
    setValue("print-font-size", "16");
    setChecked("print-header-enabled", true);
    setChecked("print-footer-enabled", false);
    setChecked("print-page-numbers", true);
    setChecked("print-show-subject", false);
    setValue("print-label-class", "الصف المحفوظ");
    setValue("print-position-class", "center");
    document.getElementById("save-print-header").click();
  });
  const savedPrintSettings = await reportAppPage.evaluate(() => ({
    colorMode: state.settings.printColorMode,
    paper: state.settings.printPaperMode,
    margin: state.settings.printMarginMode,
    fontSize: state.settings.printFontSize,
    header: state.settings.printHeaderEnabled,
    footer: state.settings.printFooterEnabled,
    pageNumbers: state.settings.printPageNumbers,
    school: state.settings.schoolName,
    teacher: state.settings.teacherName,
    classField: state.settings.printHeaderFields.class,
    subjectEnabled: state.settings.printHeaderFields.subject.enabled,
    stored: JSON.parse(localStorage.getItem("moalem_manager_v1")).settings.printPaperMode,
    storedColorMode: JSON.parse(localStorage.getItem("moalem_manager_v1")).settings.printColorMode
  }));
  if (savedPrintSettings.colorMode !== "mono" || savedPrintSettings.storedColorMode !== "mono" ||
      savedPrintSettings.paper !== "landscape" || savedPrintSettings.margin !== "narrow" ||
      savedPrintSettings.fontSize !== 16 || !savedPrintSettings.header || savedPrintSettings.footer ||
      !savedPrintSettings.pageNumbers || savedPrintSettings.school !== "مدرسة اختبار الحفظ" ||
      savedPrintSettings.teacher !== "معلم اختبار الحفظ" ||
      savedPrintSettings.classField.position !== "center" ||
      savedPrintSettings.classField.label !== "الصف المحفوظ" || savedPrintSettings.subjectEnabled) {
    throw new Error("حفظ إعدادات الطباعة من واجهة المستخدم لم يكتمل: " + JSON.stringify(savedPrintSettings));
  }
  await reportAppPage.reload({ waitUntil: "networkidle" });
  await reportAppPage.waitForFunction(() => typeof state === "object" && typeof renderUnifiedPrintStudio === "function");
  const restoredPrintSettings = await reportAppPage.evaluate(() => ({
    colorMode: state.settings.printColorMode,
    paper: state.settings.printPaperMode,
    margin: state.settings.printMarginMode,
    fontSize: state.settings.printFontSize,
    header: state.settings.printHeaderEnabled,
    footer: state.settings.printFooterEnabled,
    pageNumbers: state.settings.printPageNumbers,
    school: state.settings.schoolName,
    teacher: state.settings.teacherName,
    classField: state.settings.printHeaderFields.class,
    subjectEnabled: state.settings.printHeaderFields.subject.enabled,
    pupilCount: state.students.length
  }));
  if (JSON.stringify(restoredPrintSettings) !== JSON.stringify({
    colorMode: savedPrintSettings.colorMode, paper: savedPrintSettings.paper, margin: savedPrintSettings.margin, fontSize: savedPrintSettings.fontSize,
    header: savedPrintSettings.header, footer: savedPrintSettings.footer, pageNumbers: savedPrintSettings.pageNumbers,
    school: savedPrintSettings.school, teacher: savedPrintSettings.teacher, classField: savedPrintSettings.classField,
    subjectEnabled: savedPrintSettings.subjectEnabled, pupilCount: 40
  })) {
    throw new Error("لم تُستعد إعدادات الطباعة كاملة بعد إعادة تحميل التطبيق: " + JSON.stringify(restoredPrintSettings));
  }
  await reportAppPage.evaluate(() => renderUnifiedPrintStudio());
  const restoredFormValues = await reportAppPage.evaluate(() => ({
    colorMode: document.getElementById("print-color-mode").value,
    paper: document.getElementById("print-paper-mode").value,
    margin: document.getElementById("print-margin-mode").value,
    fontSize: document.getElementById("print-font-size").value,
    school: document.getElementById("print-school").value,
    classLabel: document.getElementById("print-label-class").value,
    classPosition: document.getElementById("print-position-class").value,
    subjectChecked: document.getElementById("print-show-subject").checked
  }));
  if (restoredFormValues.colorMode !== "mono" || restoredFormValues.paper !== "landscape" || restoredFormValues.margin !== "narrow" ||
      restoredFormValues.fontSize !== "16" || restoredFormValues.school !== "مدرسة اختبار الحفظ" ||
      restoredFormValues.classLabel !== "الصف المحفوظ" || restoredFormValues.classPosition !== "center" ||
      restoredFormValues.subjectChecked) {
    throw new Error("واجهة إعدادات الطباعة لم تعرض القيم المستعادة: " + JSON.stringify(restoredFormValues));
  }
  // Restore baseline fixture before checking the previously existing report assertions.
  await reportAppPage.evaluate(() => {
    state.settings.printPageNumbers = false;
    state.settings.printPaperMode = "auto";
    state.settings.printMarginMode = "auto";
    state.settings.printFontSize = 14;
    state.settings.printColorMode = "color";
    state.settings.printHeaderFields.class.position = "left";
  });

  const printLayoutMatrix = [];
  for (const config of [
    {paper:"landscape", margin:"narrow", fontSize:16, expectedWidth:842, expectedHeight:595},
    {paper:"portrait", margin:"normal", fontSize:10, expectedWidth:595, expectedHeight:842},
    {paper:"auto", margin:"auto", fontSize:14, expectedWidth:595, expectedHeight:842},
    {paper:"portrait", margin:"narrow", fontSize:18, expectedWidth:595, expectedHeight:842}
  ]) {
    await reportAppPage.evaluate(config => {
      state.settings.printPaperMode = config.paper;
      state.settings.printMarginMode = config.margin;
      state.settings.printFontSize = config.fontSize;
      state.settings.printHeaderEnabled = true;
      state.settings.printFooterEnabled = true;
      state.settings.printPageNumbers = true;
    }, config);
    const popupPromise = reportAppPage.waitForEvent("popup");
    await reportAppPage.evaluate(() => openUnifiedPrint("students", "print-class", "", "اللغة العربية", "2026-12", "الأول"));
    const popup = await popupPromise;
    await popup.waitForLoadState("load");
    await popup.evaluate(() => document.fonts.ready);
    const metrics = await popup.evaluate(() => {
      const pageRule = [...document.styleSheets].flatMap(sheet => {
        try { return [...sheet.cssRules].map(rule => rule.cssText); } catch { return []; }
      }).find(rule => rule.startsWith("@page")) || "";
      return {fontSize: parseFloat(getComputedStyle(document.body).fontSize),
        pageRule, bodyWidth: document.body.scrollWidth, bodyClientWidth: document.body.clientWidth};
    });
    const pdfBytes = await popup.pdf({printBackground:true, preferCSSPageSize:true});
    const pdfDoc = await getDocument({data:new Uint8Array(pdfBytes)}).promise;
    const viewport = (await pdfDoc.getPage(1)).getViewport({scale:1});
    const dimensionsMatch = Math.abs(viewport.width-config.expectedWidth)<3 &&
      Math.abs(viewport.height-config.expectedHeight)<3;
    const expectedMargin = config.margin === "narrow" ? "6mm" : config.margin === "normal" ? "14mm" :
      (config.paper === "portrait" ? "14mm" : "6mm");
    if (Math.abs(metrics.fontSize-config.fontSize*4/3)>1 ||
        !metrics.pageRule.includes(config.paper === "auto" ? "portrait" : config.paper) ||
        !metrics.pageRule.includes(expectedMargin) || !dimensionsMatch ||
        metrics.bodyWidth > metrics.bodyClientWidth + 1) {
      throw new Error("إعداد ورق/خط/هوامش غير مطبق كما ينبغي: " + JSON.stringify({config,metrics,viewport:{width:viewport.width,height:viewport.height}}));
    }
    printLayoutMatrix.push({config, fontSizeCss:metrics.fontSize, pageRule:metrics.pageRule,
      pageWidth:Math.round(viewport.width), pageHeight:Math.round(viewport.height), pages:pdfDoc.numPages});
    if (config.paper === "landscape") fs.writeFileSync("artifacts/print-layout-landscape.pdf", pdfBytes);
    if (config.paper === "portrait") fs.writeFileSync("artifacts/print-layout-portrait.pdf", pdfBytes);
    await popup.close();
  }
  await reportAppPage.evaluate(() => {
    state.settings.printPageNumbers = false;
    state.settings.printPaperMode = "auto";
    state.settings.printMarginMode = "auto";
    state.settings.printFontSize = 14;
    state.settings.printHeaderFields.class.position = "left";
  });

  const groupPopupPromise = reportAppPage.waitForEvent("popup");
  await reportAppPage.evaluate(() => openUnifiedPrint("students", "print-class", "", "اللغة العربية", "2026-12", "الأول"));
  const groupPopup = await groupPopupPromise;
  await groupPopup.waitForLoadState("load");
  await groupPopup.evaluate(() => document.fonts.ready);
  const groupPrintState = await groupPopup.evaluate(() => ({
    fontFamily: getComputedStyle(document.body).fontFamily,
    fontLoaded: document.fonts.check('14pt "Moalem-Amiri"', "مدرسة القادسية الابتدائية"),
    schoolHidden: !document.querySelector(".print-field-school"),
    administrationRight: !!document.querySelector(".unified-print-header .right .print-field-administration"),
    titleCentered: !!document.querySelector(".unified-print-header .center .print-field-reportTitle"),
    classLeft: !!document.querySelector(".unified-print-header .left .print-field-class"),
    teacherInFooter: !!document.querySelector(".unified-print-footer .print-field-teacher"),
    pageNumbersDisabled: !document.querySelector("style").textContent.includes("counter(page)"),
    headerBackground: getComputedStyle(document.querySelector(".unified-print-table th")).backgroundColor,
    headerTextColor: getComputedStyle(document.querySelector(".unified-print-table th")).color,
    pupilRows: document.querySelectorAll(".unified-print-table tbody tr").length
  }));
  if (!groupPrintState.fontFamily.includes("Moalem-Amiri") || !groupPrintState.fontLoaded || !groupPrintState.schoolHidden ||
      !groupPrintState.administrationRight || !groupPrintState.titleCentered || !groupPrintState.classLeft || !groupPrintState.teacherInFooter ||
      !groupPrintState.pageNumbersDisabled || groupPrintState.headerBackground !== "rgb(18, 58, 109)" ||
      groupPrintState.headerTextColor !== "rgb(255, 255, 255)" || groupPrintState.pupilRows !== 40) {
    throw new Error("إعدادات التقرير الجماعي لم تنعكس في مستند الطباعة الفعلي: " + JSON.stringify(groupPrintState));
  }
  const groupPdf = await groupPopup.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
  fs.writeFileSync("artifacts/actual-student-list-40-pupils.pdf", groupPdf);
  const groupPdfDocument = await getDocument({ data: new Uint8Array(groupPdf) }).promise;
  if (groupPdfDocument.numPages < 2) throw new Error("قائمة 40 تلميذاً لم تنقسم إلى صفحات متعددة");
  let groupPdfText = "";
  for (let pageNumber = 1; pageNumber <= groupPdfDocument.numPages; pageNumber++) {
    const pdfPage = await groupPdfDocument.getPage(pageNumber);
    const textContent = await pdfPage.getTextContent();
    groupPdfText += textContent.items.map(item => item.str).join(" ");
  }
  const pageTextLengths = [];
  for (let pageNumber = 1; pageNumber <= groupPdfDocument.numPages; pageNumber++) {
    const pdfPage = await groupPdfDocument.getPage(pageNumber);
    const textContent = await pdfPage.getTextContent();
    pageTextLengths.push(textContent.items.map(item => item.str).join("").length);
  }
  if (groupPdfText.length < 500 || !groupPdfText.includes("40") ||
      pageTextLengths.some(length => length === 0) ||
      !groupPrintState.fontFamily.includes("Moalem-Amiri") ||
      groupPrintState.pupilRows !== 40) {
    throw new Error("ملف PDF متعدد الصفحات لا يحتوي نصاً كافياً أو فقد بيانات: " +
      JSON.stringify({ textLength: groupPdfText.length, pageTextLengths, rows: groupPrintState.pupilRows }));
  }
  await groupPopup.close();

  await reportAppPage.evaluate(() => { state.settings.printColorMode = "mono"; });
  const monoPopupPromise = reportAppPage.waitForEvent("popup");
  await reportAppPage.evaluate(() => openUnifiedPrint("students", "print-class", "", "اللغة العربية", "2026-12", "الأول"));
  const monoPopup = await monoPopupPromise;
  await monoPopup.waitForLoadState("load");
  const monoPrintColors = await monoPopup.evaluate(() => ({
    headerBackground: getComputedStyle(document.querySelector(".unified-print-table th")).backgroundColor,
    headerText: getComputedStyle(document.querySelector(".unified-print-table th")).color,
    accent: getComputedStyle(document.querySelector(".unified-print-header")).borderBottomColor
  }));
  if (monoPrintColors.headerBackground !== "rgb(51, 51, 51)" ||
      monoPrintColors.headerText !== "rgb(255, 255, 255)" ||
      monoPrintColors.accent !== "rgb(119, 119, 119)") {
    throw new Error("وضع الأبيض والأسود لم ينعكس على معاينة التقرير: " + JSON.stringify(monoPrintColors));
  }
  await monoPopup.close();
  await reportAppPage.evaluate(() => { state.settings.printColorMode = "color"; });

  const groupReportTypes = ["attendance", "grades", "behavior", "homework", "plans", "schedule"];
  const groupReportResults = {};
  for (const reportType of groupReportTypes) {
    const popupPromise = reportAppPage.waitForEvent("popup");
    await reportAppPage.evaluate(type => openUnifiedPrint(type, "print-class", "", "اللغة العربية", "2026-12", "الأول"), reportType);
    const popup = await popupPromise;
    await popup.waitForLoadState("load");
    groupReportResults[reportType] = await popup.evaluate(type => {
      if (type === "schedule") {
        const table = document.querySelector(".full-schedule-table");
        return {
          tablePresent: !!table,
          rows: table?.querySelectorAll("tbody tr").length || 0,
          hasSunday: document.body.innerText.includes("الأحد"),
          hasThursday: document.body.innerText.includes("الخميس")
        };
      }
      const rows = [...document.querySelectorAll(".unified-print-table tbody tr")];
      return {
        rows: rows.length,
        firstRow: rows[0]?.innerText || "",
        lastRow: rows[rows.length - 1]?.innerText || "",
        hasExpectedData: document.body.innerText.includes(
          type === "attendance" ? "تلميذ اختبار 40" :
          type === "grades" ? "تلميذ اختبار 40" :
          type === "behavior" ? "وصف سلوك 40" :
          type === "homework" ? "ملاحظة واجب 40" : "خطة اختبار القراءة"
        )
      };
    }, reportType);
    if (reportType === "schedule") {
      if (!groupReportResults.schedule.tablePresent || groupReportResults.schedule.rows < 5 ||
          !groupReportResults.schedule.hasSunday || !groupReportResults.schedule.hasThursday) {
        throw new Error("تقرير الجدول المدرسي غير مكتمل: " + JSON.stringify(groupReportResults.schedule));
      }
    } else {
      const expectedRows = reportType === "grades" ? 80 : reportType === "attendance" ? 40 : reportType === "plans" ? 24 :
        reportType === "behavior" || reportType === "homework" ? 40 : 1;
      if (groupReportResults[reportType].rows !== expectedRows || !groupReportResults[reportType].hasExpectedData) {
        throw new Error("تقرير " + reportType + " فقد سجلات أو لم يطابق بياناته: " + JSON.stringify(groupReportResults[reportType]));
      }
    }
    await popup.close();
  }

  await reportAppPage.evaluate(() => { state.settings.printPageNumbers = true; });
  const individualPopupPromise = reportAppPage.waitForEvent("popup");
  await reportAppPage.evaluate(() => openUnifiedPrint("individual", "print-class", "print-student", "اللغة العربية", "2026-12", "الأول"));
  const individualPopup = await individualPopupPromise;
  await individualPopup.waitForLoadState("load");
  const individualPrintState = await individualPopup.evaluate(() => ({
    personalData: document.body.innerText.includes("أحمد محمد علي"),
    attendance: document.body.innerText.includes("حضر مبكراً"),
    grade: document.body.innerText.includes("قراءة الحروف"),
    homework: document.body.innerText.includes("إكمال النشاط"),
    behavior: document.body.innerText.includes("شارك في الدرس"),
    pageNumberRule: document.querySelector("style").textContent.includes("counter(page)")
  }));
  if (Object.entries(individualPrintState).some(([, value]) => value !== true)) {
    throw new Error("الملف الفردي لا يتضمن كل السجلات التجريبية: " + JSON.stringify(individualPrintState));
  }
  const individualPdf = await individualPopup.pdf({format:"A4", printBackground:true, preferCSSPageSize:true});
  fs.writeFileSync("artifacts/individual-baseline.pdf", individualPdf);
  const individualPdfDoc = await getDocument({data:new Uint8Array(individualPdf)}).promise;
  if (individualPdfDoc.numPages < 1) throw new Error("لم يُنتج الملف الفردي PDF صالحاً");
  await individualPopup.close();

  // High-density group report: 120 distinct pupils, including stable ASCII sentinels for PDF text extraction.
  await reportAppPage.evaluate(() => {
    for (let index = 41; index <= 120; index++) {
      const id = "stress-student-" + String(index).padStart(3,"0");
      state.students.push({
        id, classId:"print-class", fullName:"StressPupil-" + String(index).padStart(3,"0"),
        birthDate:"2020-02-01", guardianName:"StressGuardian-" + index,
        phone:"07700000000", fatherJob:"موظف", notes:"Stress note " + index
      });
    }
    state.settings.printHeaderEnabled = false;
    state.settings.printFooterEnabled = false;
    state.settings.printPageNumbers = true;
    state.settings.printPaperMode = "portrait";
    state.settings.printMarginMode = "narrow";
    state.settings.printFontSize = 14;
  });
  const stressGroupPopupPromise = reportAppPage.waitForEvent("popup");
  await reportAppPage.evaluate(() => openUnifiedPrint("students","print-class","","اللغة العربية","2026-12","الأول"));
  const stressGroupPopup = await stressGroupPopupPromise;
  await stressGroupPopup.waitForLoadState("load");
  await stressGroupPopup.evaluate(async () => { await document.fonts.ready; });
  await stressGroupPopup.waitForFunction(() => document.querySelectorAll(".unified-print-table tbody tr").length === 120);
  const stressGroupRows = await stressGroupPopup.evaluate(() => ({
    rows: document.querySelectorAll(".unified-print-table tbody tr").length,
    first: document.querySelector(".unified-print-table tbody tr")?.innerText || "",
    last: [...document.querySelectorAll(".unified-print-table tbody tr")].at(-1)?.innerText || "",
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
  }));
  if (stressGroupRows.rows !== 120 || !stressGroupRows.first.includes("أحمد محمد علي") ||
      !stressGroupRows.last.includes("StressPupil-120") || stressGroupRows.overflow) {
    throw new Error("اختبار القائمة الكثيفة لم يحافظ على 120 تلميذاً أو حدث تجاوز عرض: " + JSON.stringify(stressGroupRows));
  }
  const stressGroupPdf = await stressGroupPopup.pdf({format:"A4", printBackground:true, preferCSSPageSize:true});
  fs.writeFileSync("artifacts/group-list-120-pupils.pdf", stressGroupPdf);
  const stressGroupDoc = await getDocument({data:new Uint8Array(stressGroupPdf)}).promise;
  let stressPdfText = "";
  for (let pageNo=1; pageNo<=stressGroupDoc.numPages; pageNo++) {
    const pageText = await (await stressGroupDoc.getPage(pageNo)).getTextContent();
    stressPdfText += pageText.items.map(item=>item.str).join(" ");
  }
  // PDF.js may reorder mixed RTL/LTR text runs (e.g. "Stress 41" and "Pupil-041").
  // Check the stable identifier fragments independently; exact first/last names are
  // already asserted against the rendered DOM rows above.
  const compactStressPdfText = stressPdfText.replace(/[\s\u200e\u200f\u202a-\u202e]/g, "");
  const pdfHasPupilPrefix = compactStressPdfText.includes("Pupil-");
  const pdfHasFirstSentinel = pdfHasPupilPrefix && compactStressPdfText.includes("041");
  const pdfHasLastSentinel = pdfHasPupilPrefix && compactStressPdfText.includes("120");
  if (stressGroupDoc.numPages < 3 || !pdfHasLastSentinel || !pdfHasFirstSentinel) {
    throw new Error("PDF قائمة 120 تلميذاً فقد بيانات الأطراف أو لم ينقسم لصفحات: " +
      JSON.stringify({pages:stressGroupDoc.numPages, firstFound:pdfHasFirstSentinel,
        lastFound:pdfHasLastSentinel, textLength:stressPdfText.length}));
  }
  await stressGroupPopup.close();

  // Long individual history: 70 dated grade and behavior records must remain in the report.
  await reportAppPage.evaluate(() => {
    for (let index=1; index<=70; index++) {
      const day=String(((index-1)%28)+1).padStart(2,"0");
      const date="2026-12-" + day;
      state.grades.push({
        studentId:"print-student", date, subject:"اللغة العربية",
        assessment:"تاريخي " + index, score:index%10, maxScore:9,
        skill:"HistoricalGrade-" + String(index).padStart(2,"0")
      });
      state.behavior.push({
        studentId:"print-student", date, kind:"إيجابي", category:"المشاركة",
        severity:"منخفض", description:"HistoricalBehavior-" + String(index).padStart(2,"0"),
        action:"تعزيز", parentFollowup:"متابعة", points:0, resolved:true
      });
    }
    state.settings.printPaperMode="portrait";
    state.settings.printMarginMode="narrow";
    state.settings.printFontSize=14;
  });
  const longIndividualPopupPromise = reportAppPage.waitForEvent("popup");
  await reportAppPage.evaluate(() => openUnifiedPrint("individual","print-class","print-student","اللغة العربية","2026-12","الأول"));
  const longIndividualPopup = await longIndividualPopupPromise;
  await longIndividualPopup.waitForLoadState("load");
  const longIndividualState = await longIndividualPopup.evaluate(() => {
    const text=document.body.innerText;
    const sectionRows = heading => {
      const section=[...document.querySelectorAll(".unified-individual section")]
        .find(node => node.querySelector("h3")?.innerText.includes(heading));
      return section ? [...section.querySelectorAll(".unified-print-table tbody tr")].length : 0;
    };
    return {
      gradeRows: sectionRows("الدرجات والتقييمات"),
      behaviorRows: sectionRows("السلوك"),
      hasFirstGrade:text.includes("HistoricalGrade-01"),
      hasLastGrade:text.includes("HistoricalGrade-70"),
      hasFirstBehavior:text.includes("HistoricalBehavior-01"),
      hasLastBehavior:text.includes("HistoricalBehavior-70")
    };
  });
  if (longIndividualState.gradeRows < 70 || longIndividualState.behaviorRows < 70 ||
      !longIndividualState.hasFirstGrade || !longIndividualState.hasLastGrade ||
      !longIndividualState.hasFirstBehavior || !longIndividualState.hasLastBehavior) {
    throw new Error("الملف الفردي الطويل فقد سجلات تاريخية: " + JSON.stringify(longIndividualState));
  }
  const individualExportIntegration = await reportAppPage.evaluate(async () => {
    const captured = [];
    const student = state.students.find(item => item.id === "print-student");
    const content = unifiedIndividualPrint(student);
    window.Android = {
      saveDocumentFile: (filename, mimeType, base64) => {
        captured.push({ filename, type: mimeType, base64 });
        Promise.resolve().then(() => window.__documentSaveResult(true));
      }
    };
    try {
      for (const format of ["xlsx", "docx", "png", "jpeg"]) {
        await exportUnifiedReport(format, "individual", content, "الملف الفردي الطويل");
      }
      return captured;
    } finally {
      delete window.Android;
      delete window.__documentSaveResult;
    }
  });
  if (individualExportIntegration.length !== 4) throw new Error("لم تُنشأ كل صيغ التصدير للملف الفردي الطويل");
  const individualExportTypes = [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg"
  ];
  for (let index = 0; index < individualExportIntegration.length; index++) {
    const artifact = individualExportIntegration[index];
    const bytes = Buffer.from(artifact.base64, "base64");
    if (artifact.type !== individualExportTypes[index] || bytes.length < 500) throw new Error("صيغة أو حجم تصدير الملف الفردي غير صحيح: " + artifact.filename);
    if (index < 2) {
      if (bytes[0] !== 0x50 || bytes[1] !== 0x4B ||
          !bytes.includes(Buffer.from("HistoricalGrade-70")) ||
          !bytes.includes(Buffer.from("HistoricalBehavior-70"))) {
        throw new Error("فقد ملف التصدير الفردي آخر سجل درجات أو سلوك: " + artifact.filename);
      }
    } else if (index === 2) {
      if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
          bytes.readUInt32BE(16) < 1600 || bytes.readUInt32BE(20) < 3000 || bytes.readUInt32BE(20) > 32767) {
        throw new Error("صورة PNG للملف الفردي الطويل لا تحتوي أبعاداً مناسبة");
      }
    } else if (bytes[0] !== 0xFF || bytes[1] !== 0xD8 || bytes[2] !== 0xFF) {
      throw new Error("صورة JPEG للملف الفردي غير صالحة");
    }
  }

  const longIndividualPdf = await longIndividualPopup.pdf({format:"A4", printBackground:true, preferCSSPageSize:true});
  fs.writeFileSync("artifacts/individual-long-history.pdf", longIndividualPdf);
  const longIndividualDoc = await getDocument({data:new Uint8Array(longIndividualPdf)}).promise;
  if (longIndividualDoc.numPages < 3) throw new Error("الملف الفردي ذو السجلات التاريخية لم يمتد إلى صفحات كافية");
  await longIndividualPopup.close();

  const printStressResults = {
    group120: { ...stressGroupRows, pages:stressGroupDoc.numPages,
      firstAndLastSentinelsFound:stressPdfText.includes("StressPupil-041") && stressPdfText.includes("StressPupil-120") },
    individualHistory: { ...longIndividualState, pages:longIndividualDoc.numPages }
  };

  await reportAppPage.evaluate(() => {
    const keys = ["administration","school","schoolGender","reportTitle","reportSubtitle","academicYear","term","class","subject","lesson","date","time","teacher","printDate"];
    state.settings.printHeaderEnabled = true;
    state.settings.printFooterEnabled = true;
    state.settings.printHeaderFields = Object.fromEntries(keys.map(key => [key, {
      enabled: key === "subject" || key === "printDate",
      label: key === "subject" ? "المادة المعدلة" : key === "printDate" ? "تاريخ النسخة" : "",
      position: key === "subject" ? "right" : key === "printDate" ? "footer" : "left"
    }]));
  });
  const customFieldsPopupPromise = reportAppPage.waitForEvent("popup");
  await reportAppPage.evaluate(() => openUnifiedPrint("students", "print-class", "", "اللغة العربية", "2026-12", "الأول"));
  const customFieldsPopup = await customFieldsPopupPromise;
  await customFieldsPopup.waitForLoadState("load");
  const customFieldsState = await customFieldsPopup.evaluate(() => {
    const fields = [...document.querySelectorAll(".print-field")];
    return {
      count: fields.length,
      visibleKeys: fields.map(node => node.className),
      subjectOnRight: !!document.querySelector(".unified-print-header .right .print-field-subject"),
      subjectLabel: document.querySelector(".print-field-subject")?.innerText || "",
      printDateInFooter: !!document.querySelector(".unified-print-footer .print-field-printDate"),
      footerLabel: document.querySelector(".print-field-printDate")?.innerText || ""
    };
  });
  if (customFieldsState.count !== 2 || !customFieldsState.subjectOnRight ||
      !customFieldsState.subjectLabel.includes("المادة المعدلة") ||
      !customFieldsState.printDateInFooter || !customFieldsState.footerLabel.includes("تاريخ النسخة")) {
    throw new Error("خيارات إظهار الحقول وتغيير نصوصها ومواضعها لم تنعكس بدقة: " + JSON.stringify(customFieldsState));
  }
  await customFieldsPopup.close();

  await reportAppPage.evaluate(() => {
    state.settings.printHeaderEnabled = false;
    state.settings.printFooterEnabled = false;
  });
  const hiddenHeaderPopupPromise = reportAppPage.waitForEvent("popup");
  await reportAppPage.evaluate(() => openUnifiedPrint("students", "print-class", "", "اللغة العربية", "2026-12", "الأول"));
  const hiddenHeaderPopup = await hiddenHeaderPopupPromise;
  await hiddenHeaderPopup.waitForLoadState("load");
  const globalVisibilityState = await hiddenHeaderPopup.evaluate(() => ({
    headerHidden: !document.querySelector(".unified-print-header"),
    footerHidden: !document.querySelector(".unified-print-footer")
  }));
  if (!globalVisibilityState.headerHidden || !globalVisibilityState.footerHidden) {
    throw new Error("مفاتيح إخفاء الترويسة والتذييل العامة لا تؤثر في التقرير: " + JSON.stringify(globalVisibilityState));
  }
  await hiddenHeaderPopup.close();
  await reportAppPage.close();

  const printFontPage = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await printFontPage.goto(baseURL, { waitUntil: "networkidle" });
  await printFontPage.evaluate(() => {
    document.querySelectorAll('link[rel="stylesheet"], style').forEach(node => node.remove());
    document.body.innerHTML = '<main id="print-font-test" dir="rtl"></main>';
  });
  await printFontPage.addScriptTag({ content: 'window.ARABIC_FONT_CATALOG = ' + JSON.stringify(loadedManifest.fonts) + ';\n' + printFontHelperSource });
  const printFontResults = await printFontPage.evaluate(async ({ fonts, sampleText }) => {
    const results = [];
    const host = document.getElementById("print-font-test");
    for (const font of fonts) {
      const style = document.createElement("style");
      style.textContent = buildUnifiedPrintFontCss(font.key, location.href);
      document.head.append(style);
      const sampleNode = document.createElement("p");
      sampleNode.style.cssText = 'font-family:"' + font.family + '";font-size:18px;direction:rtl;max-width:600px;overflow-wrap:anywhere';
      sampleNode.textContent = sampleText;
      host.append(sampleNode);
      const loaded = await document.fonts.load('18px "' + font.family + '"', sampleText);
      results.push({
        key: font.key,
        loaded: loaded.length > 0 && document.fonts.check('18px "' + font.family + '"', sampleText),
        sourcePresent: style.textContent.includes(font.file) || style.textContent.includes(encodeURIComponent(font.file)),
        width: sampleNode.getBoundingClientRect().width,
        height: sampleNode.getBoundingClientRect().height
      });
      style.remove();
      sampleNode.remove();
    }
    return results;
  }, { fonts: loadedManifest.fonts, sampleText: sample });
  const printFontFailures = printFontResults.filter(result => !result.loaded || !result.sourcePresent || result.width <= 0 || result.height <= 0);
  if (printFontFailures.length) throw new Error("فشل تحميل الخط المختار في مستند الطباعة المنفصل: " + JSON.stringify(printFontFailures));
  await printFontPage.close();

  await page.screenshot({ path: "artifacts/arabic-fonts-rendering.png", fullPage: true });
  await page.emulateMedia({ media: "print" });
  const printState = await page.evaluate(() => ({
    toolbarDisplay: getComputedStyle(document.getElementById("print-toolbar")).display,
    headerDisplay: getComputedStyle(document.querySelector(".print-header")).display,
    rows: document.querySelectorAll("#print-rows tr").length
  }));
  if (printState.toolbarDisplay !== "none" || printState.headerDisplay === "none" || printState.rows !== 90) {
    throw new Error("فشل تحقق قواعد المعاينة والطباعة: " + JSON.stringify(printState));
  }
  const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
  fs.writeFileSync("artifacts/arabic-print-multipage.pdf", pdf);
  const pdfDocument = await getDocument({ data: new Uint8Array(pdf) }).promise;
  if (pdfDocument.numPages < 2) throw new Error("لم ينتج التقرير التجريبي صفحات متعددة كما هو متوقع");
  if (errors.length) throw new Error("أخطاء JavaScript أثناء اختبار المتصفح: " + errors.join(" | "));

  console.log(JSON.stringify({
    result: "PASS",
    browser: "Chromium headless",
    fontsTested: fontResults.length,
    fontsLoaded: fontResults.filter(result => result.loaded).length,
    printDocumentFontsTested: printFontResults.length,
    printDocumentFontsLoaded: printFontResults.filter(result => result.loaded).length,
    actualGroupPrint: groupPrintState,
    actualIndividualPrint: individualPrintState,
    groupReports: groupReportResults,
    printStressResults,
    groupListPdfPages: groupPdfDocument.numPages,
    savedPrintSettings,
    restoredPrintSettings,
    restoredFormValues,
    printLayoutMatrix,
    customHeaderFieldConfiguration: customFieldsState,
    globalHeaderFooterVisibility: globalVisibilityState,
    overflowFailures: failed.length,
    printToolbarHidden: printState.toolbarDisplay === "none",
    printHeaderVisible: printState.headerDisplay !== "none",
    reportRows: printState.rows,
    pdfPages: pdfDocument.numPages,
    screenshot: "artifacts/arabic-fonts-rendering.png",
    pdf: "artifacts/arabic-print-multipage.pdf"
  }, null, 2));
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
