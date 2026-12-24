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
const printFontHelperEnd = appSource.indexOf("\\n\\nfunction planFontValue", printFontHelperStart);
if (printFontHelperStart < 0 || printFontHelperEnd < 0) throw new Error("تعذر استخراج مولّد خط الطباعة الفعلي");
const printFontHelperSource = appSource.slice(printFontHelperStart, printFontHelperEnd);
const sample = "مَدْرَسَةُ الْقَادِسِيَّةِ الابتدائية للبنين — أَ إِ أُ، بَ بِ بُ، ١٢٣٤٥٦٧٨٩٠";
const server = spawn(process.execPath, ["tools/serve.mjs"], { cwd: root, stdio: "ignore" });
let browser;
const baseURL = "http://127.0.0.1:4173";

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

  const printFontPage = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await printFontPage.goto(baseURL, { waitUntil: "networkidle" });
  await printFontPage.evaluate(() => {
    document.querySelectorAll('link[rel="stylesheet"], style').forEach(node => node.remove());
    document.body.innerHTML = '<main id="print-font-test" dir="rtl"></main>';
  });
  await printFontPage.addScriptTag({ content: 'window.ARABIC_FONT_CATALOG = ' + JSON.stringify(loadedManifest.fonts) + ';\\n' + printFontHelperSource });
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
